"""Inspect the v5 studio in real native Chrome, including extreme camera views.

This records screenshots and interaction evidence; it does not claim photorealism
or measure presentation frame rate. Run after the Blender bake/render finishes.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url',default='http://localhost:3001')
parser.add_argument('--output-dir',type=Path,required=True)
args=parser.parse_args();args.output_dir.mkdir(parents=True,exist_ok=True)
report={'checks':[],'errors':[]}
def check(name,passed):
    report['checks'].append({'name':name,'passed':bool(passed)})
    if not passed:raise AssertionError(name)

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    try:
        page=browser.new_page(viewport={'width':1440,'height':1000},device_scale_factor=1)
        page.on('pageerror',lambda e:report['errors'].append(str(e)))
        page.goto(args.url,wait_until='networkidle')
        page.get_by_role('button',name='Pause motion',exact=True).click()
        page.wait_for_selector('.studio[data-ready="true"] canvas',timeout=60000)
        page.mouse.move(10,500);page.wait_for_timeout(1800)
        page.screenshot(path=str(args.output_dir/'room.png'))
        check('v5 model loaded',page.evaluate("performance.getEntriesByType('resource').some(e=>e.name.includes('hari-office-v5.glb'))"))
        page.get_by_role('button',name='Explore — manual camera',exact=True).click()
        room=page.get_by_role('group',name='Office preview',exact=True)
        room.focus()
        for _ in range(12):room.press('ArrowLeft')
        page.wait_for_timeout(2200);page.screenshot(path=str(args.output_dir/'orbit-left.png'))
        room.press('Home')
        for _ in range(12):room.press('ArrowRight')
        page.wait_for_timeout(2200);page.screenshot(path=str(args.output_dir/'orbit-right.png'))
        room.press('Home');page.mouse.move(720,500);page.wait_for_timeout(1500)
        page.get_by_role('button',name='Explore the desk',exact=True).click()
        guide=page.get_by_role('complementary',name='Desk guide',exact=True)
        guide.get_by_role('button',name='System studies',exact=True).click()
        page.mouse.move(10,500);page.wait_for_timeout(1600)
        page.screenshot(path=str(args.output_dir/'system-study.png'))
        check('study visible',guide.get_by_role('heading',name='Sketch. Build. Revisit.',exact=True).is_visible())
        guide.get_by_role('button',name='Field journal',exact=True).click()
        page.wait_for_timeout(1600);page.screenshot(path=str(args.output_dir/'desk-details.png'))
        guide.get_by_role('button',name='Read field notes',exact=True).click()
        page.get_by_role('dialog',name='Field notes',exact=True).wait_for(timeout=20000)
        page.screenshot(path=str(args.output_dir/'notes-entry.png'))
        check('actual notes app opens',page.get_by_role('dialog',name='Field notes',exact=True).is_visible())
        page.close()
        mobile=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
        mobile.goto(args.url,wait_until='networkidle')
        mobile.screenshot(path=str(args.output_dir/'phone-poster.png'))
        check('phone avoids webgl',mobile.locator('canvas').count()==0)
        check('phone has no overflow',mobile.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        check('no desktop errors',len(report['errors'])==0)
        mobile.close()
    finally:
        browser.close()
        (args.output_dir/'report.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
