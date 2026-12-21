async def run():
    ev = lambda s: pg.evaluate(s)
    await ev("window.__fps.down('Digit1'); window.__fps.step(0.016,80)")
    # esvazia o pente
    for i in range(14):
        await ev("window.__fps.fireOnce(); window.__fps.step(0.016,10)")
    print('apos tiros', await ev("[window.__fps.weapon.mag, window.__fps.weapon.chamber, window.__fps.weapon.locked]"))
    await pg.screenshot(path=OUT+'r_locked.png')
    await ev("window.__fps.down('KeyR'); window.__fps.up('KeyR')")
    print('clip', await ev("window.__fps.weapon.clip && window.__fps.weapon.clip.name"))
    for i in range(14):
        await ev("window.__fps.step(0.016,10)")
        await pg.screenshot(path=OUT+f're_f{i:02d}.png')
    await ev("window.__fps.step(0.016,60)")
    print('final', await ev("[window.__fps.weapon.state, window.__fps.weapon.mag, window.__fps.weapon.chamber, window.__fps.weapon.reserve]"))
    # tatica
    await ev("window.__fps.fireOnce(); window.__fps.step(0.016,30)")
    await ev("window.__fps.down('KeyR'); window.__fps.up('KeyR')")
    print('clip', await ev("window.__fps.weapon.clip && window.__fps.weapon.clip.name"))
    for i in range(16):
        await ev("window.__fps.step(0.016,11)")
        await pg.screenshot(path=OUT+f'rt_f{i:02d}.png')
    await ev("window.__fps.step(0.016,60)")
    print('final', await ev("[window.__fps.weapon.state, window.__fps.weapon.mag, window.__fps.weapon.chamber, window.__fps.weapon.reserve, window.__fps.dynamic.length]"))
