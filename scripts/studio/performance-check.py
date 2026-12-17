"""Measure the running production studio in headless Chrome, then run Lighthouse.

Usage: python performance-check.py --help
The server lifecycle is managed separately. Run only against a fresh production
build while other browser/build/render workloads are idle. This script does not
modify runtime source or Blender assets. Reports describe this browser/machine;
rAF samples are browser callback cadence, not GPU or display presentation times.
"""

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import platform
import statistics
import subprocess
import sys
from urllib.parse import unquote, urlsplit

PROJECT = Path(__file__).resolve().parents[2]
DEFAULT_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

INSTRUMENT = r"""(() => {
  const state = { drawCalls: 0, methods: {}, transition: null };
  for (const name of ['WebGLRenderingContext', 'WebGL2RenderingContext']) {
    const proto = window[name]?.prototype;
    if (!proto) continue;
    for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      if (!Object.prototype.hasOwnProperty.call(proto, method)) continue;
      const original = proto[method];
      if (typeof original !== 'function') continue;
      proto[method] = function(...args) {
        state.drawCalls++;
        state.methods[method] = (state.methods[method] || 0) + 1;
        return original.apply(this, args);
      };
    }
  }
  window.__studioPerformance = state;
  window.__armStudioTransition = () => {
    const studio = document.querySelector('.studio');
    if (!studio) throw new Error('Studio root not found');
    if (studio.dataset.phase !== 'office') throw new Error('Transition must begin in the office');
    let raf = 0;
    const run = {
      start: null, end: null, started: false, done: false, frames: [],
      drawStart: state.drawCalls, drawEnd: null,
    };
    state.transition = run;
    const sample = timestamp => {
      run.frames.push({ timestamp, drawCalls: state.drawCalls });
      if (!run.done) raf = requestAnimationFrame(sample);
    };
    const observer = new MutationObserver(() => {
      if (studio.dataset.phase === 'entering' && !run.started) {
        run.started = true;
        run.start = performance.now();
        run.drawStart = state.drawCalls;
        raf = requestAnimationFrame(sample);
      }
      if (studio.dataset.phase === 'desktop' && run.started && !run.done) {
        run.end = performance.now();
        run.drawEnd = state.drawCalls;
        run.done = true;
        cancelAnimationFrame(raf);
        observer.disconnect();
      }
    });
    observer.observe(studio, { attributes: true, attributeFilter: ['data-phase'] });
  };
})();
"""


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://localhost:3001")
    parser.add_argument("--chrome", default=DEFAULT_CHROME)
    parser.add_argument("--runs", type=int, default=3)
    parser.add_argument("--device-scale-factor", type=float, default=1, help="Playwright scene-sampling DPR (default 1); Lighthouse keeps its own preset DPR")
    parser.add_argument("--output-dir", type=Path, default=PROJECT / "assets/studio/qa/performance")
    parser.add_argument("--skip-lighthouse", action="store_true")
    return parser.parse_args()


def percentile(values, fraction):
    if not values:
        return None
    ordered = sorted(values)
    at = (len(ordered) - 1) * fraction
    low = int(at)
    high = min(low + 1, len(ordered) - 1)
    return ordered[low] + (ordered[high] - ordered[low]) * (at - low)


def interval_summary(values):
    if not values:
        return {"samples": 0}
    return {
        "samples": len(values),
        "meanMs": statistics.mean(values),
        "medianMs": statistics.median(values),
        "p95Ms": percentile(values, 0.95),
        "p99Ms": percentile(values, 0.99),
        "maximumMs": max(values),
        "observedCallbackRateHz": 1000 / statistics.mean(values),
        "intervalsOver25Ms": sum(value > 25 for value in values),
        "intervalsOver50Ms": sum(value > 50 for value in values),
    }


def idle_observation(page, duration=1500):
    raw = page.evaluate("""duration => new Promise(resolve => {
      const state = window.__studioPerformance;
      const start = performance.now(), drawStart = state.drawCalls;
      const frames = [];
      let raf = 0;
      const sample = timestamp => {
        frames.push({timestamp, drawCalls: state.drawCalls});
        raf = requestAnimationFrame(sample);
      };
      raf = requestAnimationFrame(sample);
      setTimeout(() => {
        cancelAnimationFrame(raf);
        resolve({durationMs: performance.now() - start,
          webglDrawCalls: state.drawCalls - drawStart, frames});
      }, duration);
    })""", duration)
    intervals = [right["timestamp"] - left["timestamp"] for left, right in zip(raw["frames"], raw["frames"][1:])]
    return {
        "durationMs": raw["durationMs"], "webglDrawCalls": raw["webglDrawCalls"],
        "sampledFramesWithDrawActivity": sum(right["drawCalls"] > left["drawCalls"] for left, right in zip(raw["frames"], raw["frames"][1:])),
        "raf": interval_summary(intervals),
        "note": "Observer rAF callbacks continue even when the scene is idle; only WebGL draw counts establish scene activity.",
    }


def resource_evidence(page, responses):
    entries = page.evaluate("""performance.getEntriesByType('resource').map(entry => ({
      url: entry.name, initiator: entry.initiatorType, durationMs: entry.duration,
      transferSize: entry.transferSize, encodedBodySize: entry.encodedBodySize,
      decodedBodySize: entry.decodedBodySize
    }))""")
    models = []
    for response in responses:
        path = unquote(urlsplit(response.url).path)
        if not path.startswith("/models/") or not path.endswith(".glb"):
            continue
        body = response.body()
        local_file = PROJECT / "public" / path.lstrip("/")
        local_hash = hashlib.sha256(local_file.read_bytes()).hexdigest() if local_file.is_file() else None
        fetched_hash = hashlib.sha256(body).hexdigest()
        models.append({
            "path": path, "status": response.status, "bodyBytes": len(body),
            "sha256": fetched_hash, "localSha256": local_hash,
            "matchesCurrentLocalFile": fetched_hash == local_hash,
        })
    return {
        "models": models,
        "modelBodyBytes": sum(model["bodyBytes"] for model in models),
        "resourceEntries": entries,
        "scriptEncodedBytes": sum(entry["encodedBodySize"] for entry in entries if entry["initiator"] == "script"),
        "scriptDecodedBytes": sum(entry["decodedBodySize"] for entry in entries if entry["initiator"] == "script"),
        "note": "Resource Timing transferSize includes headers; encoded/decoded sizes are browser-reported. Model body hashes compare actual HTTP bytes with current local files.",
    }


def browser_audit(args, output):
    from playwright.sync_api import sync_playwright

    errors, responses, runs, all_intervals = [], [], [], []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, executable_path=args.chrome)
        try:
            page = browser.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=args.device_scale_factor, reduced_motion="no-preference")
            page.add_init_script(INSTRUMENT)
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("response", lambda response: responses.append(response) if "/models/" in response.url else None)
            document_response = page.goto(args.url, wait_until="networkidle", timeout=60000)
            # Read the real rendered entry before interacting with it.
            entry = page.get_by_role("button", name="Enter my workspace", exact=True)
            entry.wait_for(state="visible")
            page.wait_for_timeout(1200)
            before_intent = page.evaluate("""() => ({
              canvasCount: document.querySelectorAll('.studio canvas').length,
              modelRequests: performance.getEntriesByType('resource').filter(entry => /\\.glb(?:\\?|$)/.test(entry.name)).map(entry => entry.name),
              scripts: performance.getEntriesByType('resource').filter(entry => entry.initiatorType === 'script').map(entry => ({url: entry.name, encodedBodySize: entry.encodedBodySize}))
            })""")
            page.screenshot(path=str(output / "entry-before-intent.png"))
            # Explicit visitor intent warms the scene; the audit is still of a
            # real room-to-screen transition, not an already-open desktop.
            entry.hover()
            page.wait_for_selector('.studio[data-ready="true"] canvas', timeout=45000)
            page.wait_for_timeout(1800)
            graphics = page.evaluate("""() => {
              const canvas = document.querySelector('.studio canvas');
              const gl = canvas?.getContext('webgl2');
              if (!gl) return {error: 'No active WebGL2 context'};
              const debug = gl.getExtension('WEBGL_debug_renderer_info');
              return {
                vendor: gl.getParameter(gl.VENDOR), renderer: gl.getParameter(gl.RENDERER),
                unmaskedVendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : null,
                unmaskedRenderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
                version: gl.getParameter(gl.VERSION), hardwareConcurrency: navigator.hardwareConcurrency,
                deviceMemory: navigator.deviceMemory ?? null, devicePixelRatio,
                viewport: {width: innerWidth, height: innerHeight},
                drawingBuffer: {width: gl.drawingBufferWidth, height: gl.drawingBufferHeight},
                userAgent: navigator.userAgent
              };
            }""")
            page.screenshot(path=str(output / "warm-room.png"))
            # The refined office intentionally renders its automatic orbit and
            # steam. Measure that separately from a settled paused room.
            active_room = idle_observation(page)
            page.get_by_role("button", name="Pause motion", exact=True).click()
            page.wait_for_selector('.studio[data-motion-paused="true"]')
            page.wait_for_timeout(2000)
            paused_room = idle_observation(page)
            page.get_by_role("button", name="Resume motion", exact=True).click()
            page.wait_for_selector('.studio[data-motion-paused="false"]')
            page.wait_for_timeout(500)
            resources = resource_evidence(page, responses)

            for index in range(args.runs):
                page.evaluate("window.__armStudioTransition()")
                entry.click()
                page.wait_for_function("window.__studioPerformance.transition?.done === true", timeout=20000)
                raw = page.evaluate("window.__studioPerformance.transition")
                intervals = [right["timestamp"] - left["timestamp"] for left, right in zip(raw["frames"], raw["frames"][1:])]
                all_intervals.extend(intervals)
                fitted = page.evaluate("""() => {
                  const display = document.querySelector('.studio-display');
                  const rect = display.getBoundingClientRect();
                  return {
                    ready: document.querySelector('.studio').dataset.ready,
                    expanded: display.classList.contains('studio-display-expanded'),
                    rect: {x: rect.x, y: rect.y, width: rect.width, height: rect.height},
                    screenWidthProperty: display.style.getPropertyValue('--screen-w')
                  };
                }""")
                runs.append({
                    "run": index + 1, "phaseDurationMs": raw["end"] - raw["start"],
                    "firstFrameDelayMs": raw["frames"][0]["timestamp"] - raw["start"] if raw["frames"] else None,
                    "lastFrameToHandoffMs": raw["end"] - raw["frames"][-1]["timestamp"] if raw["frames"] else None,
                    "webglDrawCalls": raw["drawEnd"] - raw["drawStart"],
                    "sampledFramesWithDrawActivity": sum(right["drawCalls"] > left["drawCalls"] for left, right in zip(raw["frames"], raw["frames"][1:])),
                    "raf": interval_summary(intervals), "raw": raw, "desktopHandoff": fitted,
                })
                print(f"Transition {index + 1}: {json.dumps(runs[-1]['raf'])}", flush=True)
                page.wait_for_timeout(900)
                if index == 0:
                    page.screenshot(path=str(output / "fitted-desktop.png"))
                if index < args.runs - 1:
                    page.get_by_role("button", name="Back to the room", exact=True).click()
                    page.wait_for_selector('.studio[data-phase="office"]')
                    # Phase flips before the reverse camera travel has settled.
                    page.wait_for_timeout(3400)

            desktop_idle = idle_observation(page)
            return {
                "httpStatus": document_response.status if document_response else None,
                "browserVersion": browser.version, "graphics": graphics,
                "beforeSceneIntent": before_intent,
                "activeRoomObservation": active_room, "pausedRoomIdle": paused_room,
                "settledDesktopIdle": desktop_idle,
                "runs": runs, "allTransitionIntervals": interval_summary(all_intervals),
                "resources": resources, "pageErrors": errors,
                "method": f"{args.runs} warm-scene entries after explicit entry-button hover, no CPU/network throttling, 1440x1000 CSS viewport at requested DPR {args.device_scale_factor}. Actual devicePixelRatio and renderer drawing-buffer dimensions are recorded separately. Uninteracted state is recorded first, then active automatic office and settled paused-room draw counts; motion is resumed before transitions. rAF sampling covers the entering phase; draw-method counters verify WebGL work. Instrumentation has overhead. This does not measure GPU execution, compositor presentation, production network latency, every display refresh rate or every visitor device. Lighthouse uses its own preset DPR, not this scene-sampling option.",
            }
        finally:
            browser.close()


def lighthouse_audit(args, output):
    cli = PROJECT / "node_modules/lighthouse/cli/index.js"
    if args.skip_lighthouse:
        return {"skipped": "Requested --skip-lighthouse"}
    if not cli.is_file():
        return {"skipped": "Local Lighthouse CLI is not installed"}
    reports = {}
    environment = os.environ.copy()
    environment["CHROME_PATH"] = args.chrome
    for preset in ["desktop", "mobile"]:
        prefix = output / f"lighthouse-{preset}"
        command = [
            "node", str(cli), args.url, "--output=json", "--output=html",
            f"--output-path={prefix}", "--chrome-flags=--headless=new", "--quiet",
            "--only-categories=performance,accessibility,best-practices,seo",
        ]
        if preset == "desktop":
            command.append("--preset=desktop")
        print(f"Lighthouse {preset} starting", flush=True)
        completed = subprocess.run(command, cwd=PROJECT, env=environment, capture_output=True, text=True, timeout=180)
        (output / f"lighthouse-{preset}.log").write_text(completed.stdout + completed.stderr)
        report_path = Path(str(prefix) + ".report.json")
        if completed.returncode != 0 or not report_path.is_file():
            reports[preset] = {"error": "Lighthouse did not produce a complete report", "exitCode": completed.returncode, "log": str(output / f"lighthouse-{preset}.log")}
            continue
        report = json.loads(report_path.read_text())
        audits = report.get("audits", {})
        network_items = audits.get("network-requests", {}).get("details", {}).get("items", [])
        reports[preset] = {
            "lighthouseVersion": report.get("lighthouseVersion"),
            "fetchTime": report.get("fetchTime"), "environment": report.get("environment"),
            "configSettings": report.get("configSettings"),
            "scores": {key: value.get("score") for key, value in report.get("categories", {}).items()},
            "metrics": {key: {"value": audits.get(key, {}).get("numericValue"), "display": audits.get(key, {}).get("displayValue")} for key in ["largest-contentful-paint", "first-contentful-paint", "total-blocking-time", "cumulative-layout-shift", "speed-index"]},
            "failedAudits": [{"id": key, "title": value.get("title"), "score": value.get("score"), "display": value.get("displayValue")} for key, value in audits.items() if value.get("score") is not None and value["score"] < 1 and value.get("scoreDisplayMode") not in ["informative", "manual", "notApplicable"]],
            "runWarnings": report.get("runWarnings"), "runtimeError": report.get("runtimeError"),
            "modelRequests": [item for item in network_items if urlsplit(item.get("url", "")).path.endswith(".glb")],
            "fontRequests": [{key: item.get(key) for key in ["url", "transferSize", "resourceSize", "statusCode"]} for item in network_items if item.get("resourceType") == "Font"],
            "jsonReport": str(report_path), "htmlReport": str(prefix) + ".report.html",
        }
        print(f"Lighthouse {preset}: {json.dumps(reports[preset]['scores'])}", flush=True)
    return reports


def main():
    args = arguments()
    if args.runs < 1:
        raise SystemExit("--runs must be at least 1")
    if not 0 < args.device_scale_factor <= 3:
        raise SystemExit("--device-scale-factor must be greater than 0 and at most 3")
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    output = args.output_dir.resolve() / stamp
    output.mkdir(parents=True, exist_ok=False)
    build_file = PROJECT / ".next/BUILD_ID"
    report = {
        "recordedAt": stamp, "url": args.url, "outputDirectory": str(output),
        "platform": {"system": platform.system(), "release": platform.release(), "machine": platform.machine()},
        "localBuildId": build_file.read_text().strip() if build_file.is_file() else None,
        "scope": "Local production audit; localBuildId identifies filesystem build, not independently the server process. Not field telemetry or a cross-device performance guarantee.",
    }
    status = 0
    try:
        report["browser"] = browser_audit(args, output)
    except Exception as error:
        report["browserError"] = str(error)
        status = 1
        print(f"Audit error: {error}", file=sys.stderr, flush=True)
    try:
        report["lighthouse"] = lighthouse_audit(args, output)
    except Exception as error:
        report["lighthouseError"] = str(error)
        status = 1
        print(f"Lighthouse error: {error}", file=sys.stderr, flush=True)
    finally:
        target = output / "performance.json"
        target.write_text(json.dumps(report, indent=2))
        print(f"Report: {target}", flush=True)
    raise SystemExit(status)


if __name__ == "__main__":
    main()
