import asyncio, base64, json
from playwright.async_api import async_playwright
OUT='/tmp/claude-0/-home-claude/923ba35b-2ccd-514c-9508-b92f45d6c1e1/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={'width':1000,'height':360})
        pg.on('pageerror', lambda e: print('PAGEERROR', e))
        pg.on('console', lambda m: print('CONSOLE', m.text) if m.type in ('error','warning') else None)
        await pg.goto('http://localhost:8765/tools/wview.html')
        await pg.wait_for_function('window.__ready===true', timeout=240000)
        shots = await pg.evaluate('window.__shots'); info = await pg.evaluate('window.__info')
        for k,v in shots.items(): open(OUT+'w_'+k+'.png','wb').write(base64.b64decode(v.split(',')[1]))
        json.dump(info, open(OUT+'winfo.json','w'), indent=1)
        await b.close()
asyncio.run(main())
