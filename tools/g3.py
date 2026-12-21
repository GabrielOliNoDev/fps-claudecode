async def run():
    ev = lambda s: pg.evaluate(s)
    await ev("window.__fps.down('Digit1'); window.__fps.step(0.016,80)")
    await ev("window.__fps.down('ShiftLeft'); window.__fps.down('KeyW'); window.__fps.step(0.016,40)")
    await pg.screenshot(path=OUT+'s_sprint.png')
    await ev("window.__fps.up('ShiftLeft'); window.__fps.up('KeyW'); window.__fps.step(0.016,60)")
    await ev("window.__fps.down('KeyH'); window.__fps.up('KeyH')")
    for i in range(6):
        await ev("window.__fps.step(0.016,10)")
        await pg.screenshot(path=OUT+f'h_f{i:02d}.png')
    await ev("window.__fps.step(0.016,40)")
    print(await ev("window.__fps.weapon.state"))
    # tiros no alvo: conta buracos
    await ev("window.__fps.down('KeyH'); window.__fps.up('KeyH'); window.__fps.step(0.016,100)")
    await ev("window.__fps.setMouse(2,true); window.__fps.step(0.016,40)")
    for i in range(5):
        await ev("window.__fps.fireOnce(); window.__fps.step(0.016,12)")
    await pg.screenshot(path=OUT+'s_hits.png')
