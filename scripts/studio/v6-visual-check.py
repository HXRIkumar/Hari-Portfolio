"""Capture the actual v6 room, its camera limits, and the work-first handoff.

These are interaction/visual checks, not GPU presentation or user-study results.
Run against the final production server after Blender finishes baking/rendering.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://localhost:3001')
parser.add_argument('--output-dir', type=Path, required=True)
args = parser.parse_args()
args.output_dir.mkdir(parents=True, exist_ok=True)
report = {'checks': [], 'errors': []}

def check(name, passed):
    report['checks'].append({'name': name, 'passed': bool(passed)})
    if not passed:
        raise AssertionError(name)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    try:
        page = browser.new_page(viewport={'width': 1440, 'height': 1000}, device_scale_factor=1)
        page.on('pageerror', lambda error: report['errors'].append(str(error)))
        page.goto(args.url, wait_until='networkidle')
        page.get_by_role('button', name='Pause motion', exact=True).click()
        page.wait_for_selector('.studio[data-ready="true"] canvas', timeout=60000)
        page.mouse.move(10, 500)
        page.wait_for_timeout(1800)
        page.screenshot(path=str(args.output_dir / 'room.png'))
        check('v6 model loaded', page.evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('hari-office-v6.glb'))"))
        page.get_by_role('button', name='Explore — manual camera', exact=True).click()
        room = page.get_by_role('group', name='Office preview', exact=True)
        room.focus()
        for direction, image in [('ArrowLeft', 'orbit-left.png'), ('ArrowRight', 'orbit-right.png')]:
            room.press('Home')
            for _ in range(12):
                room.press(direction)
            page.wait_for_timeout(2200)
            page.screenshot(path=str(args.output_dir / image))
        room.press('Home')
        page.mouse.move(720, 500)
        page.wait_for_timeout(1500)
        page.get_by_role('button', name='Explore the desk', exact=True).click()
        guide = page.get_by_role('complementary', name='Desk guide', exact=True)
        guide.get_by_role('button', name='Process board', exact=True).click()
        page.mouse.move(10, 500)
        page.wait_for_timeout(1600)
        page.screenshot(path=str(args.output_dir / 'process-board.png'))
        check('process story visible', guide.get_by_role('heading', name='Make it useful.', exact=True).is_visible())
        guide.get_by_role('button', name='Field journal', exact=True).click()
        page.wait_for_timeout(1600)
        page.screenshot(path=str(args.output_dir / 'desk-details.png'))
        guide.get_by_role('button', name='Read field notes', exact=True).click()
        page.get_by_role('dialog', name='Field notes', exact=True).wait_for(timeout=20000)
        check('explicit discovery opens Notes instead of Start here', page.get_by_role('dialog', name='Start here', exact=True).count() == 0)
        page.get_by_role('button', name='Back to the room', exact=True).click()
        page.get_by_role('button', name='Enter my workspace', exact=True).click()
        page.get_by_role('dialog', name='Start here', exact=True).wait_for(timeout=20000)
        page.locator('.desktop-welcome').wait_for(state='hidden')
        page.screenshot(path=str(args.output_dir / 'fitted-start-here.png'))
        check('normal entry opens selected work', page.get_by_role('heading', name='PulsePoll', exact=True).is_visible())
        page.close()
        mobile = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, reduced_motion='reduce')
        mobile.goto(args.url, wait_until='networkidle')
        mobile.screenshot(path=str(args.output_dir / 'phone-poster.png'))
        check('phone avoids WebGL', mobile.locator('canvas').count() == 0)
        check('phone has no horizontal overflow', mobile.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        check('no page errors', not report['errors'])
        mobile.close()
    finally:
        browser.close()
        (args.output_dir / 'report.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
