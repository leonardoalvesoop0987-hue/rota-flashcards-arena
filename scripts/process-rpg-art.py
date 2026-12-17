import argparse, hashlib, json
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps

POSES = ['guard','punch','kick','special','hit','win']
ENEMY_POSES = ['guard','attack','hit','laugh','fall']

# Boundaries in source pixels, from top to bottom. The second boundary in
# sheet 2 follows the gap between the shield and the next extended hand.
FISCAL_ENEMY_BOUNDARIES = {
    1: [[(0,0),(0,724)], [(390,0),(390,350),(420,500),(420,724)], [(970,0),(970,724)],
        [(1330,0),(1330,724)], [(1710,0),(1710,724)], [(2172,0),(2172,724)]],
    2: [[(0,0),(0,724)], [(300,0),(300,724)],
        [(730,0),(730,330),(795,470),(795,724)],
        [(1320,0),(1320,724)], [(1715,0),(1715,724)], [(2172,0),(2172,724)]],
    4: [[(0,0),(0,724)], [(375,0),(375,724)],
        [(920,0),(920,724)], [(1340,0),(1340,724)],
        [(1780,0),(1780,724)], [(2172,0),(2172,724)]],
    5: [[(0,0),(0,732)], [(335,0),(335,732)], [(905,0),(905,732)],
        [(1285,0),(1285,732)], [(1700,0),(1700,732)], [(2146,0),(2146,732)]],
    6: [[(0,0),(0,724)], [(310,0),(310,300),(380,500),(380,724)],
        [(880,0),(880,724)], [(1250,0),(1250,724)], [(1640,0),(1640,724)], [(2172,0),(2172,724)]],
}

def repair_fiscal_enemies(root):
    """Rebuild only the affected sheets, retaining the other manifest entries."""
    manifest_path=root/'manifest.json'
    manifest=json.loads(manifest_path.read_text(encoding='utf8'))
    entries={entry['path']:entry for entry in manifest['assets']}
    for number,boundaries in FISCAL_ENEMY_BOUNDARIES.items():
        source=f'sources/fiscal-enemy-{number}.webp'
        im=Image.open(root/source).convert('RGBA')
        expected=(2146,732) if number==5 else (2172,724)
        if im.size!=expected:raise ValueError(f'Dimensões inesperadas: {source}')
        frames=[]
        for i in range(5):
            polygon=boundaries[i]+list(reversed(boundaries[i+1]))
            mask=Image.new('L',im.size)
            ImageDraw.Draw(mask).polygon(polygon,fill=255)
            frame=im.copy()
            from PIL import ImageChops
            frame.putalpha(ImageChops.multiply(frame.getchannel('A'),mask))
            box=frame.getchannel('A').point(lambda p:255 if p>32 else 0).getbbox()
            if not box:raise ValueError(f'Pose vazia: {number}/{i}')
            frames.append((frame.crop(box),polygon,box))
        scale=min(475/max(frame.width for frame,_,_ in frames),
                  488/max(frame.height for frame,_,_ in frames))
        for pose,(frame,polygon,box) in zip(ENEMY_POSES,frames):
            frame=frame.resize((round(frame.width*scale),round(frame.height*scale)),Image.Resampling.LANCZOS)
            out=Image.new('RGBA',(512,512))
            out.alpha_composite(frame,((512-frame.width)//2,502-frame.height))
            path=f'enemies/enemy-{number}-{pose}.webp'
            out.save(root/path,'WEBP',quality=84,method=1)
            b=(root/path).read_bytes()
            entries[path].update(sha256=hashlib.sha256(b).hexdigest(),bytes=len(b),
                width=512,height=512,anchor=[0.5,0.98],
                source={'path':source,'polygon':polygon,'bounds':list(box),'size':list(im.size)})
    manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

def cell(image, cols, rows, index):
    w,h=image.size
    x,y=index%cols,index//cols
    return image.crop((round(x*w/cols),round(y*h/rows),round((x+1)*w/cols),round((y+1)*h/rows)))

def strip_cell(im, index):
    a=im.convert('RGBA').getchannel('A').point(lambda p:255 if p>100 else 0)
    w,h=im.size
    values=list(a.resize((w,1),Image.Resampling.BOX).getdata())
    gaps=[];start=None
    for x,v in enumerate(values+[255]):
        if v<5 and start is None:start=x
        if v>=5 and start is not None:
            if x-start>=5 and start>w*.03 and x<w*.98:gaps.append((start,x))
            start=None
    best=sorted(sorted(gaps,key=lambda g:g[1]-g[0],reverse=True)[:4])
    cuts=[0]+[(a+b)//2 for a,b in best]+[w] if len(best)==4 else [round(w*i/5) for i in range(6)]
    return im.crop((cuts[index],0,cuts[index+1],h))

def sprite(im):
    im=im.convert('RGBA')
    mask=im.getchannel('A').point(lambda p:255 if p>32 else 0)
    box=mask.getbbox()
    if box: im=im.crop(box)
    im.thumbnail((475,488),Image.Resampling.LANCZOS)
    out=Image.new('RGBA',(512,512))
    out.alpha_composite(im,((512-im.width)//2,502-im.height))
    return out

def form(base, level, police, index):
    if level==1: return base
    out=base.copy()
    if police:
        draw=ImageDraw.Draw(out)
        colors=[(116,139,157,235),(197,170,99,240),(218,194,119,245)]
        c=colors[level-2]
        x=238+(index%3-1)*15
        y=161 if index<3 else 166
        draw.polygon([(x,y),(x+15,y),(x+16,y+13),(x+8,y+19),(x,y+13)],fill=c)
        for n in range(level-1):
            draw.line((x-4,y+24+n*4,x+14,y+24+n*4),fill=c,width=2)
        out=ImageEnhance.Contrast(out).enhance(1+(level-1)*0.035)
    else:
        halo=Image.new('RGBA',out.size)
        d=ImageDraw.Draw(halo)
        col=[(61,193,175,105),(225,161,61,105),(154,105,229,105)][index%3]
        for j in range(level):
            d.arc((85-j*5,38-j*4,426+j*5,504+j*2),195,345,fill=col,width=2+j)
            d.arc((85-j*5,38-j*4,426+j*5,504+j*2),15,155,fill=col,width=2+j)
        halo=halo.filter(ImageFilter.GaussianBlur(2))
        halo.alpha_composite(out);out=halo
    return out

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('inputs',nargs='?');ap.add_argument('output',nargs='?')
    ap.add_argument('--repair-fiscal-enemies',type=Path)
    args=ap.parse_args()
    if args.repair_fiscal_enemies:
        repair_fiscal_enemies(args.repair_fiscal_enemies)
        return
    if not args.inputs or not args.output:ap.error('Informe inputs e output.')
    paths=json.loads(Path(args.inputs).read_text(encoding='utf8'))
    root=Path(args.output)/'assets'/'universes'
    records={'operacao':[],'fiscal':[]}
    def save(pack, relative, im, origin, anchor=None, quality=84):
        p=root/pack/relative;p.parent.mkdir(parents=True,exist_ok=True)
        im.save(p,'WEBP',quality=quality,method=1)
        b=p.read_bytes()
        records[pack].append({'path':relative,'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),
          'width':im.width,'height':im.height,'anchor':anchor,'origin':'GPT image generation: '+origin})
    heroes={'pc-f':'operacao','pf-m':'operacao','pf-f':'operacao','prf-m':'operacao','prf-f':'operacao',
      'pp-m':'operacao','pp-f':'operacao','pm-m':'operacao','pm-f':'operacao','pc-m':'operacao',
      'fiscal-1':'fiscal','fiscal-2':'fiscal','fiscal-3':'fiscal'}
    for key,path in paths.items():
        im=Image.open(path)
        pack=heroes.get(key,key.split('-')[0])
        save(pack,'sources/'+key+'.webp',im,key,quality=85)
        if key in heroes:
            for i,pose in enumerate(POSES):
                base=sprite(cell(im,3,2,i))
                for level in range(1,5):
                    save(pack,'heroes/'+key+'/form-'+str(level)+'-'+pose+'.webp',
                      form(base,level,pack=='operacao',i),key,[0.5,0.98])
        elif key.endswith('-world'):
            save(pack,'maps/world.webp',im,key,quality=88)
        elif '-scene-' in key:
            n=key.rsplit('-',1)[1]
            for i,kind in enumerate(['map','arena']):
                save(pack,'maps/scene-'+n+'-'+kind+'.webp',cell(im,1,2,i) if key=='operacao-scene-0' else cell(im,2,1,i),key,quality=87)
        elif '-enemy-' in key:
            n=key.rsplit('-',1)[1]
            for i,pose in enumerate(ENEMY_POSES):
                save(pack,'enemies/enemy-'+n+'-'+pose+'.webp',sprite(strip_cell(im,i)),key,[0.5,0.98])
        elif key.endswith('-boss'):
            for i,pose in enumerate(POSES):
                save(pack,'enemies/boss-'+pose+'.webp',sprite(cell(im,3,2,i)),key,[0.5,0.98])
        elif key.endswith('-guide'):
            save(pack,'ui/guide.webp',im,key)
        else:
            family,n=key.split('-')[1:]
            cols,rows=(4,3) if family=='items' else (3,2)
            for i in range(cols*rows):
                save(pack,family+'/'+str(n)+'-'+str(i)+'.webp',cell(im,cols,rows,i),key)
    for pack,entries in records.items():
        p=root/pack/'manifest.json'
        p.write_text(json.dumps({'version':1,'pack':pack,'assets':entries},ensure_ascii=False,indent=2),encoding='utf8')
    print('Processed',sum(map(len,records.values())),'assets',flush=True)

if __name__=='__main__': main()
