"""Verify the production desktop stylesheet really waits for entry intent."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://localhost:3001')
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
report = {'checks': [], 'stylesheets': {}}

def check(name, passed, evidence):
    report['checks'].append({'name': name, 'passed': bool(passed), 'evidence': evidence})

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    try:
        page = browser.new_page(viewport={'width': 1440, 'height': 1000})
        requested = []
        page.on('request', lambda request: requested.append(request.url))
        page.goto(args.url, wait_until='networkidle')
        page.wait_for_timeout(1000)
        initial = [url for url in requested if url.split('?')[0].endswith('.css')]
        for url in initial:
            report['stylesheets'][url] = page.request.get(url).text()
        check('initial CSS excludes desktop', all('.mac-wallpaper' not in css for css in report['stylesheets'].values()), initial)
        check('initial room CSS remains available', any('.studio-intro' in css for css in report['stylesheets'].values()), initial)
        page.get_by_role('button', name='Open desktop', exact=True).click()
        page.get_by_role('navigation', name='Application dock', exact=True).wait_for()
        after = [url for url in requested if url.split('?')[0].endswith('.css') and url not in initial]
        for url in after:
            report['stylesheets'][url] = page.request.get(url).text()
        check('entry fetches desktop CSS', any('.mac-wallpaper' in report['stylesheets'][url] for url in after), after)
        check('desktop visibly styled', page.locator('.mac-wallpaper').evaluate('el => getComputedStyle(el).position') == 'absolute', page.locator('.mac-wallpaper').bounding_box())
        check('direct entry makes no GLB requests', not any('.glb' in url for url in requested), [url for url in requested if '.glb' in url])
        page.goto(args.url + '/os', wait_until='networkidle')
        check('direct route styled', page.locator('.mac-wallpaper').evaluate('el => getComputedStyle(el).position') == 'absolute', page.locator('.mac-wallpaper').bounding_box())
    finally:
        browser.close()
        report['stylesheets'] = {url: {'bytes': len(css.encode()), 'containsDesktop': '.mac-wallpaper' in css} for url, css in report['stylesheets'].items()}
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
raise SystemExit(0 if all(item['passed'] for item in report['checks']) else 1)
