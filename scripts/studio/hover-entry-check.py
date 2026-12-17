"""Fail if clicking a hovered MacBook pulls the actual WebGL camera backwards.

Run against an already-running, fresh production build. The coordinates describe
the inspected 1440×1000 scene; override them when the composition intentionally
changes. Matrix samples, screenshots and pass/fail evidence are retained. This
checks spatial continuity, not GPU frame presentation or universal smoothness.
"""
import argparse
from datetime import datetime, timezone
import json
import math
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

INSTRUMENT = """window.__cameraSamples=[];
      for(const C of [WebGLRenderingContext,WebGL2RenderingContext]) {
        const names=new WeakMap();const get=C.prototype.getUniformLocation;
        C.prototype.getUniformLocation=function(p,n){const l=get.call(this,p,n);if(l)names.set(l,n);return l};
        const set=C.prototype.uniformMatrix4fv;
        C.prototype.uniformMatrix4fv=function(l,t,v,...rest){
          if(window.__captureCamera && names.get(l)==='viewMatrix') {
            const x=-(v[0]*v[12]+v[1]*v[13]+v[2]*v[14]);
            const y=-(v[4]*v[12]+v[5]*v[13]+v[6]*v[14]);
            const z=-(v[8]*v[12]+v[9]*v[13]+v[10]*v[14]);
            const phase=document.querySelector('.studio')?.dataset.phase;
            const previous=window.__cameraSamples.at(-1);
            if(!previous || previous.phase!==phase || Math.hypot(previous.x-x,previous.y-y,previous.z-z)>.00001)
              window.__cameraSamples.push({at:performance.now(),phase,x,y,z});
          }return set.call(this,l,t,v,...rest)
        };
      }
    """


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://localhost:3001')
    parser.add_argument('--output', type=Path, default=Path('assets/studio/qa/hover-entry/report.json'))
    parser.add_argument('--chrome', default='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    parser.add_argument('--device-scale-factor', type=float, default=1)
    parser.add_argument('--hover-x', type=float, default=.514, help='Laptop hit point as a fraction of canvas width')
    parser.add_argument('--hover-y', type=float, default=.435, help='Laptop hit point as a fraction of canvas height')
    parser.add_argument('--max-pullback-ratio', type=float, default=1.01)
    return parser.parse_args()


def radius(sample):
    return math.sqrt((sample['x'] + .6) ** 2 + (sample['y'] + .8) ** 2 + (sample['z'] - .2) ** 2)


def main():
    args = arguments()
    target = args.output
    if target.exists():
        target = target.parent / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ') / target.name
    target.parent.mkdir(parents=True, exist_ok=True)
    report = {'url': args.url, 'at': datetime.now(timezone.utc).isoformat(), 'checks': [], 'pageErrors': []}

    def check(name, passed, observed, expected):
        report['checks'].append({'name': name, 'passed': bool(passed), 'observed': observed, 'expected': expected})

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=args.chrome)
        try:
            page = browser.new_page(viewport={'width': 1440, 'height': 1000}, device_scale_factor=args.device_scale_factor)
            page.on('pageerror', lambda error: report['pageErrors'].append(str(error)))
            page.add_init_script(INSTRUMENT)
            page.goto(args.url, wait_until='networkidle')
            page.get_by_role('button', name='Pause motion', exact=True).click()
            page.wait_for_selector('.studio[data-ready="true"] canvas', timeout=45000)
            page.mouse.move(10, 10)
            page.wait_for_timeout(1700)
            page.screenshot(path=str(target.parent / 'before-hover.png'))
            page.evaluate('window.__captureCamera=true')
            canvas = page.locator('.studio canvas').bounding_box()
            if not canvas:
                raise RuntimeError('The rendered studio canvas has no bounds')
            x, y = canvas['x'] + canvas['width'] * args.hover_x, canvas['y'] + canvas['height'] * args.hover_y
            report['hoverPoint'] = {'x': x, 'y': y}
            page.mouse.move(x, y)
            page.wait_for_timeout(1700)
            page.screenshot(path=str(target.parent / 'before-entry.png'))
            hovered = page.evaluate('window.__cameraSamples')
            office = [sample for sample in hovered if sample['phase'] == 'office']
            if len(office) < 3:
                raise RuntimeError('The laptop hit point did not produce a measurable hover camera move')
            before = radius(office[-1])
            check('hover-actually-zooms', before < radius(office[0]) * .8, before / radius(office[0]), '< 0.8 of pre-hover radius')
            page.mouse.click(x, y)
            page.wait_for_selector('.studio[data-phase="desktop"]', timeout=20000)
            page.get_by_role('button', name='Expand desktop', exact=True).wait_for()
            page.screenshot(path=str(target.parent / 'after-entry.png'))
            samples = page.evaluate('window.__cameraSamples')
            entering = [sample for sample in samples if sample['phase'] == 'entering']
            if len(entering) < 3:
                raise RuntimeError('Entry did not submit enough camera matrices to verify the transition')
            maximum = max(map(radius, entering))
            report.update({'beforeRadius': before, 'maxEntryRadius': maximum, 'pullbackRatio': maximum / before, 'samples': samples})
            check('no-entry-pullback', maximum / before <= args.max_pullback_ratio, maximum / before, f'≤ {args.max_pullback_ratio}')
            check('entry-reaches-the-screen', radius(entering[-1]) < before * .6, radius(entering[-1]) / before, '< 0.6 of hovered radius')
            check('no-page-errors', not report['pageErrors'], report['pageErrors'], [])
        except Exception as error:
            report['error'] = str(error)
            check('browser-flow', False, str(error), 'Complete hover → click → fitted desktop')
        finally:
            browser.close()

    target.write_text(json.dumps(report, indent=2) + '\n')
    for item in report['checks']:
        print(('PASS' if item['passed'] else 'FAIL') + ' ' + item['name'] + ': ' + json.dumps(item['observed']))
    print('Report: ' + str(target))
    return 1 if any(not item['passed'] for item in report['checks']) else 0


if __name__ == '__main__':
    sys.exit(main())
