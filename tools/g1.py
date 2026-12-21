async def snap(name):
    await pg.screenshot(path=OUT+name+'.png')
async def run():
    ev = lambda s: pg.evaluate(s)
    await ev("window.__fps.step(0.016,3)")
    await snap('g_unarmed')
    await ev("window.__fps.down('Digit1')")
    for i,(n) in enumerate([0.25,0.25,0.25,0.25,0.4]):
        await ev(f"window.__fps.step(0.016,{int(n/0.016)})")
        await snap(f'g_draw{i}')
    print(await ev("window.__fps.weapon.state"))
    await ev("window.__fps.setMouse(2,true); window.__fps.step(0.016,30)")
    await snap('g_ads')
    await ev("window.__fps.fireOnce(); window.__fps.step(0.016,2)")
    await snap('g_fire')
    await ev("window.__fps.step(0.016,30)")
    print(await ev("[window.__fps.weapon.mag, window.__fps.weapon.chamber]"))
