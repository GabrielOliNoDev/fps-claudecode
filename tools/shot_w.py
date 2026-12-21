import sys, base64, json, asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={'width':900,'height':600})
        pg.on('console', lambda m: print('CONSOLE', m.text[:6000]) if m.text.startswith('INFO') or m.type in('error','warning') else None)
        pg.on('pageerror', lambda e: print('PAGEERROR', e))
        await pg.goto('http://localhost:8765/tools/weights.html')
        await pg.wait_for_function('window.__shotsReady===true', timeout=60000)
        shots = await pg.evaluate('window.__shots')
        for k,v in shots.items():
            open(f'/tmp/claude-0/-home-claude/923ba35b-2ccd-514c-9508-b92f45d6c1e1/scratchpad/glb/{k}.png','wb').write(base64.b64decode(v.split(',')[1]))
        await b.close()
asyncio.run(main())
