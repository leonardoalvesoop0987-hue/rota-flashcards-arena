// Lê dimensões do cabeçalho sem executar ou buscar recursos externos.
function activityImageSize(mime,base64){
  let raw;
  try{raw=atob(base64);}catch{throw Error('Base64 de imagem inválido.');}
  const b=Uint8Array.from(raw,c=>c.charCodeAt(0)),v=new DataView(b.buffer);
  const tag=(i,s)=>[...s].every((c,j)=>b[i+j]===c.charCodeAt(0));
  let width=0,height=0;
  if(mime==='image/png'&&b.length>=24&&b[0]===137&&tag(1,'PNG\r\n\x1a\n')&&tag(12,'IHDR')){
    width=v.getUint32(16);height=v.getUint32(20);
  }else if(mime==='image/jpeg'&&b[0]===255&&b[1]===216){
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
