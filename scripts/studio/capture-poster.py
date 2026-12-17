"""Capture the final WebGL room as its exact no-WebGL/first-paint poster.

The room was authored in Blender. Capturing the runtime renderer avoids a color
or lighting jump when the browser replaces the still image with the live scene.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3001'
target = Path(sys.argv[2] if len(sys.argv) > 2 else 'assets/studio/office-poster-v2.png')
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    page = browser.new_page(viewport={'width': 1600, 'height': 1000}, device_scale_factor=1)
    page.goto(base, wait_until='networkidle')
    page.get_by_role('button', name='Pause motion', exact=True).click()
    page.wait_for_selector('.studio[data-ready="true"]', timeout=45000)
    page.wait_for_timeout(2000)
    page.mouse.move(20, 500)
    page.wait_for_timeout(1500)
    # Element screenshots clip the composed page, so hide overlaid DOM text.
    page.add_style_tag(content='.studio-intro,.studio-display,.studio-screen-controls,.studio-restore,nextjs-portal{visibility:hidden!important}')
    page.locator('.studio-canvas canvas').screenshot(path=str(target))
    print(f'Runtime-matched poster: {target}')
    browser.close()
