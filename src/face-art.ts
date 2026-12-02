import {art} from './experience-config';
import type {Face} from './face-service';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{n=clamp(n);return n*n*(3-2*n)};
const noise=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
export class FaceArt{
 private ctx:CanvasRenderingContext2D;private buffer=document.createElement('canvas');private mask=document.createElement('canvas');
 private w=1;private h=1;private ratio=1;private smoothed:number[][]=[];private sources?:Float32Array;private count:number;
 private slow=0;private reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 constructor(readonly canvas:HTMLCanvasElement){this.ctx=canvas.getContext('2d')!;this.count=this.reduced?650:matchMedia('(pointer:coarse)').matches?art.particlesMobile:art.particlesDesktop;}
 resize(){const r=this.canvas.getBoundingClientRect();const oldW=this.w,oldH=this.h;this.w=r.width;this.h=r.height;if(this.sources)for(let i=0;i<this.sources.length;i+=2){this.sources[i]*=this.w/oldW;this.sources[i+1]*=this.h/oldH;}this.ratio=Math.min(devicePixelRatio,1.5);this.canvas.width=Math.round(this.w*this.ratio);this.canvas.height=Math.round(this.h*this.ratio);this.buffer.width=Math.round(this.w);this.buffer.height=Math.round(this.h);this.mask.width=Math.round(this.w);this.mask.height=Math.round(this.h);}
 clear(){this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);this.smoothed=[];this.sources=undefined;this.buffer.getContext('2d')!.clearRect(0,0,this.w,this.h);this.mask.getContext('2d')!.clearRect(0,0,this.w,this.h)}
 private map(point:number[],video:HTMLVideoElement,time:number){
  const change=smooth((time-18)/2),portrait=this.h>this.w;
  const width=this.w*(1-change*(portrait?0:.42)),height=this.h*(1-change*(portrait?.43:0));
  const scale=Math.min(width/(video.videoWidth||640),height/(video.videoHeight||480));
  return [width-(point[0]*(video.videoWidth||640)*scale+(width-(video.videoWidth||640)*scale)/2),point[1]*(video.videoHeight||480)*scale+(height-(video.videoHeight||480)*scale)/2];
 }
 draw(time:number,face:Face|undefined,edges:number[][],video:HTMLVideoElement,destination:{x:number,y:number}){
  const start=performance.now(),ctx=this.ctx,w=this.w,h=this.h;ctx.setTransform(this.ratio,0,0,this.ratio,0,0);ctx.clearRect(0,0,w,h);
  if(face){if(this.smoothed.length!==face.points.length)this.smoothed=face.points.map(p=>p.slice());else face.points.forEach((p,i)=>p.forEach((v,j)=>this.smoothed[i][j]+=(v-this.smoothed[i][j])*.55));}
  if(!this.smoothed.length||time>=25)return;
  const points=this.smoothed.map(p=>this.map(p,video,time));
  const change=smooth((time-18)/2),portrait=h>w,fw=w*(1-change*(portrait?0:.42)),fh=h*(1-change*(portrait?.43:0));
  if(time<20&&video.readyState>=2){
   const b=this.buffer.getContext('2d')!;b.clearRect(0,0,w,h);b.save();b.filter=time>10?`grayscale(${clamp((time-10)/3)})`:'none';b.translate(fw,0);b.scale(-1,1);
   const scale=Math.min(fw/video.videoWidth,fh/video.videoHeight),vw=video.videoWidth*scale,vh=video.videoHeight*scale;b.drawImage(video,(fw-vw)/2,(fh-vh)/2,vw,vh);b.restore();
   if(time>15){
    // Spatially staggered erosion: the live portrait dissolves into many soft-edged cells.
    const m=this.mask.getContext('2d')!;m.clearRect(0,0,w,h);const progress=clamp((time-15)/5),cell=this.reduced?34:18;
    for(let y=0;y<fh;y+=cell)for(let x=0;x<fw;x+=cell){const threshold=noise(Math.floor(x/cell)+Math.floor(y/cell)*113);const alpha=clamp((threshold-progress)*7+.5);if(alpha){m.fillStyle=`rgba(255,255,255,${alpha})`;m.fillRect(x,y,cell+1,cell+1)}}
    b.globalCompositeOperation='destination-in';b.drawImage(this.mask,0,0);b.globalCompositeOperation='source-over';
   }
   ctx.drawImage(this.buffer,0,0,w,h);
  }
  const reveal=clamp((time-5)/5),transfer=clamp((time-20)/5);
  if(reveal>0&&time<24){
   ctx.strokeStyle=`rgba(244,245,239,${art.lineOpacity*reveal*(1-transfer)})`;ctx.lineWidth=.65;ctx.beginPath();const stride=this.reduced?8:art.geometryStride;
   for(let i=0;i<edges.length*reveal;i+=stride){const [a,b]=edges[i];if(!points[a]||!points[b])continue;ctx.moveTo(points[a][0],points[a][1]);ctx.lineTo(points[b][0],points[b][1])}ctx.stroke();
   ctx.fillStyle=`rgba(255,255,248,${.8*reveal*(1-transfer)})`;ctx.beginPath();for(let i=0;i<points.length*reveal;i+=this.reduced?4:2){ctx.moveTo(points[i][0]+art.pointSize,points[i][1]);ctx.arc(points[i][0],points[i][1],art.pointSize,0,Math.PI*2)}ctx.fill();
   if(time>=10&&time<19){ctx.font='600 12px Manrope, sans-serif';ctx.fillStyle='#fff';for(const i of [1,33,152]){const p=this.smoothed[i],xy=points[i];if(p)ctx.fillText(`${p[0].toFixed(3)}, ${p[1].toFixed(3)}, ${p[2].toFixed(3)}`,Math.max(12,Math.min(w-190,xy[0]+10)),Math.max(20,Math.min(h-60,xy[1]-10)))}}
  }
  if(time>=20){
   if(!this.sources){this.sources=new Float32Array(this.count*2);for(let i=0;i<this.count;i++){const edge=edges[Math.floor(noise(i+71)*edges.length)],a=points[edge?.[0]??i%points.length],b=points[edge?.[1]??i%points.length],u=noise(i+12);this.sources[i*2]=a[0]+(b[0]-a[0])*u;this.sources[i*2+1]=a[1]+(b[1]-a[1])*u;}}
   ctx.fillStyle='#e9ede7';ctx.beginPath();const count=this.slow>25?Math.floor(this.count*.65):this.count;
   for(let i=0;i<count;i++){
    const p=clamp((transfer-noise(i+1)*.36)/.64),ease=p*p*(3-2*p);if(p>=1)continue;
    const ox=this.sources[i*2],oy=this.sources[i*2+1],bend=(noise(i+99)-.5)*(this.reduced?25:140)*Math.sin(p*Math.PI);
    const x=ox+(destination.x-ox)*ease+bend,y=oy+(destination.y-oy)*ease-Math.sin(p*Math.PI)*(this.reduced?15:90);const size=(1-p)*1.4+.35;
    ctx.moveTo(x+size,y);ctx.arc(x,y,size,0,Math.PI*2);
   }ctx.fill();
  }
  if(performance.now()-start>23)this.slow++;
 }
}
