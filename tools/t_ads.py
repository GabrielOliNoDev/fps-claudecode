async def run():
    ids=['pistol','deagle','colt','m4a1','winchester','carcano','m14','scar','mp5sd','l118a1']
    for i in ids:
        await pg.evaluate(f"""(()=>{{const f=window.__fps;const w=f.weapon; if(w.state==='unarmed') w.select('{i}'); f.step(1/30,45); w.adsWant=true; f.step(1/30,25);}})()""")
        await pg.screenshot(path=OUT+f'ads_{i}.png')
        await pg.evaluate("(()=>{const f=window.__fps,w=f.weapon; w.adsWant=false; f.step(1/30,10); w.toggleEquip(); f.step(1/30,45);})()")
