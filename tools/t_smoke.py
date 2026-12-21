async def run():
    ids=['pistol','deagle','colt','m4a1','winchester','carcano','m14','scar','mp5sd','l118a1']
    for n,i in enumerate(ids):
        r = await pg.evaluate(f"""(()=>{{const f=window.__fps;const w=f.weapon;
          try{{ if(w.state==='unarmed') w.select('{i}'); f.step(1/30,40); return w.id+' '+w.state; }}catch(e){{return 'ERR '+e.stack.slice(0,400)}} }})()""")
        print(i, r)
        await pg.screenshot(path=OUT+f'smoke_{i}.png')
        await pg.evaluate("(()=>{const w=window.__fps.weapon; w.toggleEquip(); window.__fps.step(1/30,40);})()")
