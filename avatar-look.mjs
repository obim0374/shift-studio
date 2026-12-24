// Styling is independent of facial tracking, and images remain in this session.
export const OUTFITS={
  hoodie:{name:'Hoodie',top:'#43516d',bottom:'#242e46',trim:'#a8c9f3'},
  tee:{name:'T-shirt',top:'#e4e1d6',bottom:'#a09e97',trim:'#f5f3ed'},
  jacket:{name:'Jacket',top:'#48554d',bottom:'#202922',trim:'#b0bda7'}
};
export const BACKGROUNDS={
  studio:null,
  slate:['#46515b','#161b23'],
  warm:['#cfb18a','#5b493d'],
  night:['#173651','#101621']
};
export function coverRect(sourceW,sourceH,x,y,w,h){
  if(![sourceW,sourceH,w,h].every(n=>Number.isFinite(n)&&n>0))return null;
  const scale=Math.max(w/sourceW,h/sourceH);
  const dw=sourceW*scale,dh=sourceH*scale;
  return [x+(w-dw)/2,y+(h-dh)/2,dw,dh];
}
export function drawCover(ctx,img,x,y,w,h){
  const rect=coverRect(img?.width,img?.height,x,y,w,h);
  if(rect)ctx.drawImage(img,...rect);
}
export async function loadLookImage(file){
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024||file.size===0)
    throw new Error('Choose a JPG, PNG or WebP image up to 8 MB.');
  const bitmap=await createImageBitmap(file);
  if(bitmap.width<32||bitmap.height<32||bitmap.width>4096||bitmap.height>4096){
    bitmap.close();throw new Error('Choose an image between 32 and 4096 pixels per side.');
  }
  return bitmap;
}
