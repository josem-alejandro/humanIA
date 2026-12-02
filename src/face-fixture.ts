/** Development only. Official MediaPipe portrait, never included in the public exhibition. */
export async function fixtureStream(){
 if(new URLSearchParams(location.search).get('face-fixture')==='denied')throw new DOMException('Development denial','NotAllowedError');
 const image=new Image();image.src='/__humania-face-fixture';await image.decode();
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const ctx=canvas.getContext('2d')!;
 const stream=canvas.captureStream(24);let frame=0;const paint=()=>{if(stream.getTracks()[0].readyState!=='live')return;ctx.fillStyle='#222';ctx.fillRect(0,0,640,480);const scale=Math.min(640/image.width,480/image.height);ctx.drawImage(image,(640-image.width*scale)/2,(480-image.height*scale)/2,image.width*scale,image.height*scale);frame=requestAnimationFrame(paint)};paint();
 stream.getTracks()[0].addEventListener('ended',()=>cancelAnimationFrame(frame));
 const label=document.createElement('p');label.textContent='PRUEBA LOCAL: retrato oficial de MediaPipe. Cámara física apagada.';label.style.cssText='position:fixed;top:0;left:0;right:0;padding:8px;background:#fff;color:#111;font:700 12px sans-serif;z-index:5000;text-align:center;pointer-events:none';document.body.append(label);
 return stream;
}
