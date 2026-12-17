"""Native-browser visual review of the purposeful desktop, without WebGL."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://localhost:3001')
parser.add_argument('--out', default='assets/studio/qa/v6-desktop')
args = parser.parse_args()
out = Path(args.out)
out.mkdir(parents=True, exist_ok=True)
report = {'url': args.url, 'checks': [], 'screens': []}

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, channel='chrome')
    for name, width, height in [('desktop', 1440, 1000), ('phone', 320, 568)]:
        context = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion='reduce')
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'{args.url}/os', wait_until='networkidle')
        page.get_by_role('dialog', name='Start here', exact=True).wait_for()

        def capture(stage):
            page.screenshot(path=str(out / f'{name}-{stage}.png'), full_page=True)
            report['screens'].append(f'{name}-{stage}.png')
            report['checks'].append({'check': f'{name} {stage} no page overflow', 'pass': page.evaluate('document.documentElement.scrollWidth <= innerWidth')})

        capture('start')
        dock = page.get_by_role('navigation', name='Application dock')
        dock.get_by_role('button', name='Open Projects', exact=True).click()
        finder = page.get_by_role('dialog', name='Projects', exact=True)
        capture('gallery')
        finder.get_by_role('button', name='List view', exact=True).click()
        finder.get_by_role('combobox', name='Sort projects', exact=True).select_option('name')
        capture('list')
        finder.get_by_role('button', name='Quick Look: PulsePoll — live polling that recovers', exact=True).click()
        preview = page.get_by_role('dialog', name='Quick Look: PulsePoll — live polling that recovers', exact=True)
        preview.wait_for()
        capture('quick-look')
        report['checks'].append({'check': f'{name} preview no horizontal overflow', 'pass': preview.evaluate('(element) => element.scrollWidth <= element.clientWidth')})
        preview.get_by_role('button', name='Close Quick Look', exact=True).click()
        dock.get_by_role('button', name='Open Contact', exact=True).click()
        page.get_by_role('link', name='Write an email', exact=True).wait_for()
        capture('contact')
        report['checks'].append({'check': f'{name} no JavaScript errors', 'pass': not errors, 'errors': errors})
        context.close()
    browser.close()

(out / 'report.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
if not all(check['pass'] for check in report['checks']):
    raise SystemExit(1)
