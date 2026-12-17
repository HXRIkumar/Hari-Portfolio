"""Isolated, bounded hover settling diagnostic against a running production build."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://localhost:3001')
parser.add_argument('--chrome', default='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
parser.add_argument('--output', default='assets/studio/qa/hover-check.json')
args = parser.parse_args()
samples = []
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=args.chrome)
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, device_scale_factor=1)
    page.add_init_script("""window.__draws=0; for(const C of [WebGLRenderingContext,WebGL2RenderingContext]) {
      for(const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
        if(!Object.prototype.hasOwnProperty.call(C.prototype,key)) continue;
        const f=C.prototype[key]; C.prototype[key]=function(...a){window.__draws++;return f.apply(this,a)}
      }
    }""")
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(args.url, wait_until='networkidle')
    page.get_by_role('button', name='Pause motion', exact=True).click()
    page.wait_for_selector('.studio[data-ready="true"] canvas', timeout=45000)
    page.mouse.move(10, 10)
    page.wait_for_timeout(2000)
    renderer = page.evaluate("""() => {
      const g=document.querySelector('canvas').getContext('webgl2');
      const e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)
    }""")
    page.mouse.move(740.16, 435)
    for second in range(20):
        before = page.evaluate('window.__draws')
        page.wait_for_timeout(1000)
        sample = page.evaluate('({draws:window.__draws,cursor:document.body.style.cursor,paused:document.querySelector(".studio").dataset.motionPaused})')
        sample.update(second=second+1, delta=sample['draws']-before)
        samples.append(sample)
        print(json.dumps(sample), flush=True)
    target = Path(args.output)
    target.parent.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=str(target.with_suffix('.png')))
    target.write_text(json.dumps({'renderer':renderer,'samples':samples,'errors':errors},indent=2))
    browser.close()
