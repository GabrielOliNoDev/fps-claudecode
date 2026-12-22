import json, heapq, sys, math
import numpy as np
from scipy.ndimage import binary_dilation
M = json.load(open('src/map/porto.json'))
W, H = M['size']; S = 0.5; R = 0.4
nx, ny = int(W/S), int(H/S)
occ = np.zeros((ny, nx), bool)
occ[0,:]=occ[-1,:]=occ[:,0]=occ[:,-1]=True
for o in M['walls'] + M['cover']:
    x0,z0,x1,z1 = o['r']; occ[int(z0/S):int(math.ceil(z1/S)), int(x0/S):int(math.ceil(x1/S))] = True
k = int(math.ceil(R/S)); yy,xx = np.ogrid[-k:k+1,-k:k+1]
blocked = binary_dilation(occ, structure=(xx*xx+yy*yy<=k*k))
def cell(p): return (int(p[1]/S), int(p[0]/S))
def dist(src):
    d = np.full((ny,nx), np.inf); s = cell(src); d[s]=0; q=[(0,s)]
    while q:
        c,(r,cc)=heapq.heappop(q)
        if c>d[r,cc]: continue
        for dr in (-1,0,1):
            for dc in (-1,0,1):
                if not(dr or dc): continue
                r2,c2=r+dr,cc+dc
                if 0<=r2<ny and 0<=c2<nx and not blocked[r2,c2]:
                    if dr and dc and (blocked[r+dr,cc] or blocked[r,cc+dc]): continue
                    n=c+S*math.hypot(dr,dc)
                    if n<d[r2,c2]: d[r2,c2]=n; heapq.heappush(q,(n,(r2,c2)))
    return d
ctr = lambda r: ((r[0]+r[2])/2,(r[1]+r[3])/2)
pts = {'A': ctr(M['sites']['A']['plant']), 'B': ctr(M['sites']['B']['plant']), 'Meio':(50,46), 'Praca':(50,22)}
RUN, WALK = 5.4, 3.1
ok = True
for team in ('TR','CT'):
    for sp in M['spawns'][team]:
        d = dist(sp)
        for n,p in pts.items():
            if not np.isfinite(d[cell(p)]): print('INALCANCAVEL',team,sp,n); ok=False
    cx = np.mean(M['spawns'][team],axis=0); d = dist(cx)
    print(team, ' '.join(f"{n}: {d[cell(p)]:.0f}m/{d[cell(p)]/RUN:.1f}s" for n,p in pts.items()))
dA = dist(pts['A']); print('Rotacao A->B (corrida): %.0fm / %.1fs' % (dA[cell(pts['B'])], dA[cell(pts['B'])]/RUN))
# plant zones livres
for s,v in M['sites'].items():
    x0,z0,x1,z1=v['plant']; free=(~blocked[int(z0/S):int(z1/S), int(x0/S):int(x1/S)]).mean()
    print(f'plant {s}: {free*100:.0f}% livre'); ok &= free>0.7
# regioes isoladas
d = dist(M['spawns']['TR'][0]); free = ~blocked; unreach = free & ~np.isfinite(d)
print('celulas livres inalcancaveis:', int(unreach.sum())); ok &= unreach.sum()==0
print('OK' if ok else 'FALHOU')
# planta
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
def draw(path, labels):
    fig, ax = plt.subplots(figsize=(10,8)); ax.set_facecolor('#1b2430' if not labels else '#e9e4d6')
    ax.add_patch(Rectangle((0,0),W,H,fill=False,ec='k',lw=2))
    col={'building':'#444','wall':'#222','container':'#b5651d','crate':'#a98','low':'#c9b','high':'#666'}
    for o in M['walls']+M['cover']:
        x0,z0,x1,z1=o['r']; ax.add_patch(Rectangle((x0,z0),x1-x0,z1-z0,fc=col[o['k']] if labels else '#9fb3c8',ec='k',lw=.6))
    for s,v in M['sites'].items():
        x0,z0,x1,z1=v['plant']; ax.add_patch(Rectangle((x0,z0),x1-x0,z1-z0,fc='#e0443e',alpha=.35,ec='#e0443e',lw=2,ls='--'))
        ax.text((x0+x1)/2,(z0+z1)/2,s,ha='center',va='center',fontsize=26,weight='bold',color='#a00' if labels else '#fff')
    for t,c in (('TR','#d9822b'),('CT','#2b7bd9')):
        for p in M['spawns'][t]: ax.plot(*p,'o',color=c,ms=7)
    if labels:
        for a in M['areas']: ax.text(*a['p'],a['n'],ha='center',va='center',fontsize=8,style='italic',color='#123')
        ax.text(50,76.5,'TR',ha='center',fontsize=14,weight='bold',color='#d9822b'); ax.text(50,3.2,'CT',ha='center',fontsize=14,weight='bold',color='#2b7bd9')
    ax.set_xlim(-2,W+2); ax.set_ylim(H+2,-2); ax.set_aspect('equal'); ax.set_xticks(range(0,W+1,10)); ax.set_yticks(range(0,H+1,10)); ax.grid(alpha=.2)
    ax.set_title(M['name']+(' - planta tatica' if labels else ' - radar'))
    fig.savefig(path,dpi=110,bbox_inches='tight',facecolor=fig.get_facecolor()); plt.close(fig)
draw('dist/planta_tatica.png', True); draw('dist/radar.png', False)
