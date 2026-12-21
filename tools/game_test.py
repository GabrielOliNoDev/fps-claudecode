import sys, asyncio, json
from playwright.async_api import async_playwright
OUT='/tmp/claude-0/-home-claude/923ba35b-2ccd-514c-9508-b92f45d6c1e1/scratchpad/shots/'
SCRIPT = sys.argv[1]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required"])
        pg = await b.new_page(viewport={'width':960,'height':540})
        pg.on('console', lambda m: print('LOG', m.text[:1500]) if m.type in('error','warning','log') and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None)
        pg.on('pageerror', lambda e: print('PAGEERROR', e))
        await pg.goto('http://localhost:8765/dist/fps-armas.html')
        await pg.wait_for_function('window.__ready===true', timeout=120000)
        await pg.evaluate("document.getElementById('overlay').style.display='none'; window.__fps.manual=true; window.__fps.forceInput=true;")
        ns = {'pg':pg,'OUT':OUT}
        exec(open(SCRIPT).read(), ns)
        await ns['run']()
        await b.close()
asyncio.run(main())
