// Client-supplied raster only. Re-encoding removes metadata; no EXIF or third-party URL.
export function safeCatalogPhoto(value:unknown):string|undefined{
  return typeof value==='string'&&value.length<=220000&&/^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)?value:undefined;
}
export async function catalogPhoto(file:File):Promise<string>{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024||file.size<=0)throw new Error('Use foto JPG, PNG ou WebP de até 5 MB.');
  const bitmap=await createImageBitmap(file);
  try{
    if(bitmap.width<1||bitmap.height<1)throw new Error('Foto inválida.');
    const canvas=document.createElement('canvas'),scale=Math.min(1,480/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Não foi possível preparar a foto.');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL('image/jpeg',.72);
    if(!safeCatalogPhoto(data))throw new Error('Foto muito grande após redução. Escolha outra imagem.');
    return data;
  }finally{bitmap.close();}
}
