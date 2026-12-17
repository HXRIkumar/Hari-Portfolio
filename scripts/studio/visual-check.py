"""Browser verification captures for the studio; uses the running local server."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3001'
out = Path('assets/studio/qa')
out.mkdir(parents=True, exist_ok=True)
errors = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, device_scale_factor=1)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(base, wait_until='networkidle')
    page.screenshot(path=str(out / '01-entry.png'))
    page.get_by_role('button', name='Enter my workspace', exact=True).hover()
    try:
        page.wait_for_selector('.studio[data-ready="true"]', timeout=20000)
        page.wait_for_timeout(1000)
        page.screenshot(path=str(out / '02-room.png'))
    except Exception as error:
        errors.append('3D readiness: ' + str(error)[:300])
    page.get_by_role('button', name='Enter my workspace', exact=True).click()
    page.wait_for_selector('.studio[data-phase="desktop"]', timeout=20000)
    page.wait_for_timeout(1500)
    page.screenshot(path=str(out / '03-macbook.png'))
    print('screen', page.locator('.studio-display').bounding_box())
    page.goto(base + '/os', wait_until='networkidle')
    page.wait_for_timeout(1200)
    page.screenshot(path=str(out / '04-desktop.png'))
    page.get_by_role('button', name='Open Projects', exact=True).click()
    page.wait_for_timeout(500)
    page.screenshot(path=str(out / '05-projects.png'))
    page.keyboard.press('Control+k')
    page.get_by_role('textbox', name='Search projects and apps').fill('pulse')
    page.screenshot(path=str(out / '06-search.png'))
    page.keyboard.press('Enter')
    page.wait_for_timeout(500)
    page.screenshot(path=str(out / '07-project.png'))
    mobile = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=1)
    mobile.on('pageerror', lambda error: errors.append(str(error)))
    mobile.goto(base + '/os', wait_until='networkidle')
    mobile.wait_for_timeout(1200)
    mobile.screenshot(path=str(out / '08-mobile.png'))
    mobile.get_by_role('button', name='Open Projects', exact=True).click()
    mobile.wait_for_timeout(500)
    mobile.screenshot(path=str(out / '09-mobile-projects.png'))
    print('mobile overflow', mobile.evaluate('document.documentElement.scrollWidth > innerWidth'))
    print('page errors', json.dumps(errors))
    browser.close()
