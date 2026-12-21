"""Uso: python3 tools/pw.py <js que retorna dataURL ou lista> <prefixo>"""
import sys, base64, json, asyncio
from playwright.async_api import async_playwright
OUT='/tmp/claude-0/-home-claude/923ba35b-2ccd-514c-9508-b92f45d6c1e1/scratchpad/shots/'
async def main(jsfile, prefix, pre=''):
    import os; os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={'width':960,'height':540})
        pg.on('console', lambda m: print('LOG', m.text[:3000]) if (m.type in('error','warning','log') and 'GPU stall' not in m.text and 'GL Driver' not in m.text) else None)
        pg.on('pageerror', lambda e: print('PAGEERROR', e))
        await pg.goto('http://localhost:8765/tools/dbg.html')
        await pg.wait_for_function('window.__ready===true', timeout=90000)
        if pre: await pg.evaluate(pre)
        res = await pg.evaluate(open(jsfile).read())
        for k,v in res.items():
            open(OUT+f'{prefix}_{k}.png','wb').write(base64.b64decode(v.split(',')[1]))
            print('saved', f'{prefix}_{k}.png')
        await b.close()
asyncio.run(main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv)>3 else ''))
