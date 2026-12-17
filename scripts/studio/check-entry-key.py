"""Exercise Enter from the page and focusable studio surfaces, without GPU work."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://localhost:3001')
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
report = {'url': args.url, 'checks': [], 'errors': []}

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    try:
        for target in ['body', 'skip-link-main', 'room-surface']:
            page = browser.new_page(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce')
            page.on('pageerror', lambda error: report['errors'].append(str(error)))
            page.goto(args.url, wait_until='networkidle')
            if target == 'skip-link-main':
                page.get_by_role('link', name='Skip to content', exact=True).focus()
                page.keyboard.press('Enter')
            elif target == 'room-surface':
                page.get_by_role('group', name='Office preview', exact=True).focus()
            focused = page.evaluate("({tag:document.activeElement.tagName,id:document.activeElement.id,role:document.activeElement.getAttribute('role')})")
            page.keyboard.press('Enter')
            try:
                page.get_by_role('navigation', name='Application dock', exact=True).wait_for(timeout=3500)
                passed = True
            except PlaywrightTimeout:
                passed = False
            report['checks'].append({'target': target, 'focusedBefore': focused, 'entered': passed, 'phase': page.locator('.studio').get_attribute('data-phase')})
            page.close()
    finally:
        browser.close()
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
raise SystemExit(0 if all(c['entered'] for c in report['checks']) and not report['errors'] else 1)
