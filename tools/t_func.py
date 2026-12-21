async def run():
    ids=['mp5sd','scar']
    for i in ids:
        r = await pg.evaluate(f"""(()=>{{const f=window.__fps;const w=f.weapon; const log=[];
          try{{
          if(w.state==='unarmed') w.select('{i}'); f.step(1/30,45);
          const st=()=>`${{w.mag}}+${{w.chamber}}/${{w.reserve}} ${{w.state}}`;
          log.push('start '+st());
          for(let n=0;n<3;n++){{ w.press(); w.release(); f.step(1/30,60); }}
          log.push('3 shots '+st());
          w.reload(); f.step(1/30,3); log.push('reload begins '+w.state);
          for(let n=0;n<20 && w.state==='reloading';n++) f.step(1/30,30);
          log.push('after reload '+st());
          // esvazia
          for(let n=0;n<8 && (w.mag+w.chamber)>0;n++){{ w.press(); w.release(); f.step(1/30,55); }}
          log.push('empty '+st()+' locked='+w.locked);
          w.press(); w.release(); f.step(1/30,60);
          w.reload(); for(let n=0;n<30 && w.state==='reloading';n++) f.step(1/30,30);
          log.push('reload2 '+st());
          w.press(); w.release(); f.step(1/30,50); log.push('fire '+st());
          }}catch(e){{log.push('ERR '+e.stack.slice(0,500));}}
          w.toggleEquip(); f.step(1/30,45);
          return log.join(' | ');}})()""")
        print(i,r)
