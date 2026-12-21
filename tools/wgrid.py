import asyncio, base64, sys, urllib.parse
from playwright.async_api import async_playwright
OUT='/tmp/claude-0/-home-claude/923ba35b-2ccd-514c-9508-b92f45d6c1e1/scratchpad/shots/'
# uso: wgrid.py "n=deagle,colt&k=gate:1" tag
q = sys.argv[1] if len(sys.argv)>1 else ''
tag = sys.argv[2] if len(sys.argv)>2 else 'g'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={'width':1100,'height':420})
        pg.on('pageerror', lambda e: print('PAGEERROR', e))
        pg.on('console', lambda m: print('CONSOLE', m.text) if m.type=='error' else None)
        await pg.goto('http://localhost:8765/tools/wgrid.html?'+q)
        await pg.wait_for_function('window.__ready===true', timeout=240000)
        shots = await pg.evaluate('window.__shots')
        for k,v in shots.items(): open(OUT+f'{tag}_{k}.png','wb').write(base64.b64decode(v.split(',')[1])); print(k)
        await b.close()
asyncio.run(main())
