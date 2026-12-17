// Lê dimensões do cabeçalho sem executar ou buscar recursos externos.
function activityImageSize(mime,base64){
  let raw;
  try{raw=atob(base64);}catch{throw Error('Base64 de imagem inválido.');}
  const b=Uint8Array.from(raw,c=>c.charCodeAt(0)),v=new DataView(b.buffer);
  const tag=(i,s)=>[...s].every((c,j)=>b[i+j]===c.charCodeAt(0));
  let width=0,height=0;
  if(mime==='image/png'&&b.length>=24&&b[0]===137&&tag(1,'PNG\r\n\x1a\n')&&tag(12,'IHDR')){
    width=v.getUint32(16);height=v.getUint32(20);
    const crc=(start,end)=>{let c=0xffffffff;for(let j=start;j<end;j++){c^=b[j];for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
    let pos=8,header=false,data=false,end=false;
    while(pos+12<=b.length){
      const len=v.getUint32(pos),last=pos+12+len;
      if(last>b.length||crc(pos+4,last-4)!==v.getUint32(last-4))throw Error('PNG incompleto ou inválido.');
      if(tag(pos+4,'IHDR')){if(pos!==8||len!==13)throw Error('Cabeçalho PNG inválido.');header=true;}
      if(tag(pos+4,'IDAT'))data=true;
      if(tag(pos+4,'IEND')){end=len===0&&last===b.length;break;}
      pos=last;
    }
    if(!header||!data||!end)throw Error('PNG incompleto ou inválido.');
  }else if(mime==='image/jpeg'&&b[0]===255&&b[1]===216){
    if(b.at(-2)!==255||b.at(-1)!==217||!b.some((x,j)=>x===255&&b[j+1]===218))throw Error('JPEG incompleto ou inválido.');
    let i=2;
    while(i+4<=b.length){
      if(b[i++]!==255)break;
      while(b[i]===255)i++;
      const marker=b[i++];
      if(marker===0xda||marker===0xd9)break;
      if(marker===0x01||marker>=0xd0&&marker<=0xd7)continue;
      if(i+2>b.length)break;
      const len=v.getUint16(i);
      if(len<2||i+len>b.length)break;
      if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&len>=8){
        height=v.getUint16(i+3);width=v.getUint16(i+5);break;
      }
      i+=len;
    }
  }else if(mime==='image/webp'&&b.length>=30&&tag(0,'RIFF')&&tag(8,'WEBP')){
    if(v.getUint32(4,true)+8!==b.length)throw Error('WebP incompleto ou inválido.');
    let pos=12;
    while(pos+8<=b.length){const n=v.getUint32(pos+4,true);pos+=8+n+(n%2);}
    if(pos!==b.length)throw Error('WebP incompleto ou inválido.');
    const u24=i=>b[i]|b[i+1]<<8|b[i+2]<<16;
    if(tag(12,'VP8X')){width=1+u24(24);height=1+u24(27);}
    else if(tag(12,'VP8 ')&&b[23]===0x9d&&b[24]===0x01&&b[25]===0x2a){
      width=v.getUint16(26,true)&0x3fff;height=v.getUint16(28,true)&0x3fff;
    }else if(tag(12,'VP8L')&&b[20]===0x2f){
      const n=v.getUint32(21,true);width=(n&0x3fff)+1;height=((n>>>14)&0x3fff)+1;
    }
  }
  if(!width||!height||width>8192||height>8192||width*height>25000000)throw Error('Formato ou dimensões de imagem inválidos.');
  return {width,height,bytes:b.length};
}
async function decodeActivityImages(doc){
  for(const a of doc?.assets??[]){
    try{
      const size=activityImageSize(a.mimeType,a.dataBase64),bytes=Uint8Array.from(atob(a.dataBase64),c=>c.charCodeAt(0));
      const blob=new Blob([bytes],{type:a.mimeType});
      if(typeof createImageBitmap==='function'){
        const bitmap=await createImageBitmap(blob);
        try{if(bitmap.width!==size.width||bitmap.height!==size.height)throw Error('Dimensões divergentes.');}finally{bitmap.close();}
      }else if(typeof Image==='function'){
        const url=URL.createObjectURL(blob);
        try{
          const image=new Image();image.src=url;await image.decode();
          if(image.naturalWidth!==size.width||image.naturalHeight!==size.height)throw Error('Dimensões divergentes.');
        }finally{URL.revokeObjectURL(url);}
      }
    }catch{throw Error('Não foi possível decodificar a imagem '+a.id+'.');}
  }
}
