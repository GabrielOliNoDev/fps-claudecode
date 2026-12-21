import sys
from PIL import Image
d='/tmp/claude-0/-home-claude/923ba35b-2ccd-514c-9508-b92f45d6c1e1/scratchpad/shots/'
prefix=sys.argv[1]; n=int(sys.argv[2]); cols=int(sys.argv[3]) if len(sys.argv)>3 else 4
w,h=int(sys.argv[4]) if len(sys.argv)>4 else 320, int(sys.argv[5]) if len(sys.argv)>5 else 180
ims=[Image.open(d+f'{prefix}_f{i:02d}.png').resize((w,h)) for i in range(n)]
rows=(n+cols-1)//cols
sheet=Image.new('RGB',(w*cols,h*rows))
for i,im in enumerate(ims): sheet.paste(im,((i%cols)*w,(i//cols)*h))
sheet.save(d+f'sheet_{prefix}.png'); print('ok')
