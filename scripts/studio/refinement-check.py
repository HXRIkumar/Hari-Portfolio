"""Fast, red-capable visual refinement checks against an already-running server.

This deliberately does not build or start the app. Browser geometry is observed
from the rendered DOM; the glass inset estimate comes from the model calibration
source unless the runtime exposes its projected glass dimensions. A DOM rectangle
alone cannot prove the appearance of a WebGL bezel, so screenshots remain part of
the evidence. Run against a build matching the local calibration source.
"""

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import sys

from playwright.sync_api import sync_playwright


PROJECT = Path(__file__).resolve().parents[2]


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://localhost:3001")
    parser.add_argument("--output-dir", type=Path, default=PROJECT / "assets/studio/qa/refinement")
    parser.add_argument("--chrome", default="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    parser.add_argument("--wallpaper", default="/wallpapers/graphite.jpg")
    parser.add_argument("--dock-icon-max", type=float, default=42)
    parser.add_argument("--desktop-icon-max", type=float, default=44)
    parser.add_argument("--built-inset-x", type=float, help="Explicit known inset in the running build, when local source has moved on")
    parser.add_argument("--built-inset-y", type=float, help="Explicit known inset in the running build, when local source has moved on")
    return parser.parse_args()


def main():
    args = arguments()
    # Never overwrite a previous baseline when a dev server/build changes during
    # a visual iteration. Each invocation retains its own report and captures.
    if (args.output_dir / "report.json").exists():
        args.output_dir = args.output_dir / datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    args.output_dir.mkdir(parents=True, exist_ok=True)
    calibration = (PROJECT / "src/components/three/macbook/macbookConfig.ts").read_text()
    inset_x = args.built_inset_x if args.built_inset_x is not None else float(re.search(r"insetX:\s*([\d.]+)", calibration).group(1))
    inset_y = args.built_inset_y if args.built_inset_y is not None else float(re.search(r"insetY:\s*([\d.]+)", calibration).group(1))
    result = {"at": datetime.now(timezone.utc).isoformat(), "url": args.url, "checks": [], "pageErrors": []}

    def check(name, passed, observed, target):
        result["checks"].append({"name": name, "passed": bool(passed), "observed": observed, "target": target})

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, executable_path=args.chrome)
        try:
            page = browser.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
            page.on("pageerror", lambda error: result["pageErrors"].append(str(error)))
            page.goto(args.url + "/os", wait_until="networkidle")
            page.get_by_role("navigation", name="Application dock").wait_for()
            page.wait_for_timeout(700)
            desktop = page.evaluate("""() => {
              const wallpaper = document.querySelector('.mac-wallpaper');
              const bounds = selector => [...document.querySelectorAll(selector)].map(el => {
                const rect = el.getBoundingClientRect();
                return {width: rect.width, height: rect.height};
              });
              return {
                backgroundImage: wallpaper ? getComputedStyle(wallpaper).backgroundImage : null,
                wallpaperImages: wallpaper ? [...wallpaper.querySelectorAll('img')].map(img => img.currentSrc) : [],
                dockIcons: bounds('.mac-dock .app-icon'),
                desktopIcons: bounds('.desktop-files .app-icon'),
                dockButtons: [...document.querySelectorAll('.mac-dock button')].map(el => el.getAttribute('aria-label') || el.textContent),
                overflow: document.documentElement.scrollWidth > innerWidth,
              };
            }""")
            result["desktop"] = desktop
            page.screenshot(path=str(args.output_dir / "desktop.png"))
            wallpaper_sources = str(desktop["backgroundImage"]) + " ".join(desktop["wallpaperImages"])
            check("supplied-wallpaper", args.wallpaper in wallpaper_sources, wallpaper_sources, args.wallpaper)
            dock_max = max((icon["width"] for icon in desktop["dockIcons"]), default=0)
            file_max = max((icon["width"] for icon in desktop["desktopIcons"]), default=0)
            check("compact-dock-icons", 0 < dock_max <= args.dock_icon_max + 0.1, dock_max, args.dock_icon_max)
            check("compact-desktop-icons", 0 < file_max <= args.desktop_icon_max + 0.1, file_max, args.desktop_icon_max)
            for name, pattern in [("settings-app", r"settings"), ("field-notes-app", r"field notes")]:
                matches = [label for label in desktop["dockButtons"] if re.search(pattern, label, re.I)]
                check(name, len(matches) > 0, matches, "An accessible dock launcher")
            removed_games = [label for label in desktop["dockButtons"] if re.search(r"game|arcade|2048", label, re.I)]
            check("arcade-removed", not removed_games, removed_games, [])
            check("desktop-no-horizontal-overflow", not desktop["overflow"], desktop["overflow"], False)

            page.goto(args.url, wait_until="networkidle")
            page.screenshot(path=str(args.output_dir / "entry.png"))
            visible_buttons = page.get_by_role("button").evaluate_all("els => els.map(el => ({name: el.getAttribute('aria-label') || el.textContent, visible: !!el.getClientRects().length}))")
            result["entryButtons"] = visible_buttons
            for mode in ["auto", "manual"]:
                found = [button["name"] for button in visible_buttons if button["visible"] and re.search(mode, button["name"], re.I)]
                check("camera-" + mode, len(found) > 0, found, "Accessible camera mode control")
            page.get_by_role("button", name="Enter my workspace", exact=True).hover()
            page.wait_for_selector('.studio[data-ready="true"] canvas', timeout=45000)
            page.wait_for_timeout(400)
            page.screenshot(path=str(args.output_dir / "room.png"))
            page.get_by_role("button", name="Enter my workspace", exact=True).click()
            page.wait_for_selector('.studio[data-phase="desktop"]', timeout=20000)
            page.wait_for_timeout(700)
            fitted = page.locator('.studio-display').evaluate("""el => {
              const rect = el.getBoundingClientRect();
              return {
                rect: {x: rect.x, y: rect.y, width: rect.width, height: rect.height},
                expanded: el.classList.contains('studio-display-expanded'),
                variables: Object.fromEntries(['x', 'y', 'w', 'h'].map(key => [key, el.style.getPropertyValue('--screen-' + key)])),
                data: {...el.dataset}, viewport: {width: innerWidth, height: innerHeight}
              };
            }""")
            rect = fitted["rect"]
            fitted["aspectRatio"] = rect["width"] / rect["height"]
            fitted["sourceCalibration"] = {
                "insetX": inset_x, "insetY": inset_y,
                "displayToGlassWidth": 1 - 2 * inset_x,
                "displayToGlassHeight": 1 - 2 * inset_y,
                "estimatedGlassInsetPerSidePx": {
                    "x": rect["width"] / (1 - 2 * inset_x) * inset_x,
                    "y": rect["height"] / (1 - 2 * inset_y) * inset_y,
                },
                "evidence": "Known running-build calibration supplied by CLI; not direct raster measurement." if args.built_inset_x is not None else "Source-calibrated estimate, not direct raster measurement; requires build/source match.",
            }
            result["fittedDisplay"] = fitted
            check("real-fitted-handoff", not fitted["expanded"], fitted["expanded"], False)
            check("mac-display-aspect", abs(fitted["aspectRatio"] - 1512 / 982) < 0.03, fitted["aspectRatio"], {"ratio": 1512 / 982, "tolerance": 0.03})
            data = fitted["data"]
            glass = {key: float(data["glass" + key.title()]) if "glass" + key.title() in data else None for key in ["x", "y", "width", "height"]}
            fitted["runtimeProjectedGlass"] = glass
            width_ratio = rect["width"] / glass["width"] if glass["width"] else 0
            height_ratio = rect["height"] / glass["height"] if glass["height"] else 0
            center_error = {
                "x": abs(rect["x"] + rect["width"] / 2 - glass["x"] - glass["width"] / 2) if glass["x"] is not None and glass["width"] else None,
                "y": abs(rect["y"] + rect["height"] / 2 - glass["y"] - glass["height"] / 2) if glass["y"] is not None and glass["height"] else None,
            }
            check("thin-display-glass-insets", 0.975 <= width_ratio < 1 and 0.965 <= height_ratio < 1,
                  {"displayToGlassWidth": width_ratio, "displayToGlassHeight": height_ratio, "glass": glass},
                  {"minWidthRatio": 0.975, "minHeightRatio": 0.965, "evidence": "Independent runtime glass projection and real DOM bounds"})
            check("screen-centered-on-glass", all(value is not None and value < 2 for value in center_error.values()), center_error, "Less than 2px error per axis")
            check("fitted-screen-in-viewport", rect["x"] >= 0 and rect["y"] >= 0 and rect["x"] + rect["width"] <= 1441 and rect["y"] + rect["height"] <= 1001, rect, "Contained inside 1440×1000")
            page.screenshot(path=str(args.output_dir / "fitted-screen.png"))
            check("no-page-errors", not result["pageErrors"], result["pageErrors"], [])
        except Exception as error:
            result["error"] = str(error)
            check("browser-flow", False, str(error), "Complete baseline flow")
        finally:
            browser.close()

    report = args.output_dir / "report.json"
    report.write_text(json.dumps(result, indent=2) + "\n")
    for item in result["checks"]:
        print(("PASS" if item["passed"] else "FAIL") + " " + item["name"] + ": " + json.dumps(item["observed"]))
    print("Report: " + str(report))
    return 1 if any(not item["passed"] for item in result["checks"]) else 0


if __name__ == "__main__":
    sys.exit(main())
