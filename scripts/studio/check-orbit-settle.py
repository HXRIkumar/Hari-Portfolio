"""Regression: paused Home reset must finish even when animation frames are slow.

This deliberately delays rAF callbacks by 500ms after the initial camera settles.
It is a correctness stress test, not a performance or frame-rate measurement.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://localhost:3001')
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
args.output.parent.mkdir(parents=True, exist_ok=True)
report = {'checks': [], 'frameDelayMs': 500}
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    try:
        page = browser.new_page(viewport={'width': 1440, 'height': 1000})
        page.add_init_script('''window.__orbitDraws=0;
          for(const C of [WebGLRenderingContext,WebGL2RenderingContext]) {
            for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
              if(!Object.hasOwn(C.prototype,name)) continue;
              const draw=C.prototype[name];
              C.prototype[name]=function(...args){window.__orbitDraws++;return draw.apply(this,args)};
            }
          }''')
        page.goto(args.url, wait_until='networkidle')
        page.get_by_role('button', name='Pause motion', exact=True).click()
        page.wait_for_selector('.studio[data-ready="true"] canvas', timeout=45000)
        page.get_by_role('button', name='Explore — manual camera', exact=True).click()
        page.mouse.move(20, 500)
        room = page.get_by_role('group', name='Office preview', exact=True)
        room.focus()
        for _ in range(8): room.press('ArrowRight')
        page.wait_for_timeout(3500)
        before = page.evaluate('window.__orbitDraws')
        page.wait_for_timeout(600)
        baseline = page.evaluate('window.__orbitDraws') - before
        report['checks'].append({'name': 'baseline settles before stress', 'passed': baseline == 0, 'draws': baseline})
        page.evaluate('''() => {
          const raf=window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame=callback=>raf(()=>setTimeout(()=>callback(performance.now()),500));
        }''')
        room.press('Home')
        page.wait_for_timeout(3500)
        before = page.evaluate('window.__orbitDraws')
        page.wait_for_timeout(1100)
        after = page.evaluate('window.__orbitDraws')
        report['checks'].append({'name': 'slow-frame Home reset stops drawing', 'passed': after == before, 'draws': after-before})
        page.screenshot(path=str(args.output.with_suffix('.png')))
    finally:
        browser.close()
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
raise SystemExit(0 if len(report['checks']) == 2 and all(c['passed'] for c in report['checks']) else 1)
