import * as THREE from 'three';

/** A removable overlay inside the real monitor bezel. The original artwork is never edited. */
export class Interpretation {
  private screen?:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>;
  clear(){if(!this.screen)return;this.screen.removeFromParent();this.screen.geometry.dispose();this.screen.material.map?.dispose();this.screen.material.dispose();this.screen=undefined;}
  setVisible(visible:boolean){if(this.screen)this.screen.visible=visible;}
  place(text:string,model:THREE.Group){
    if(Array.from(text).length>48)throw new Error('Tu respuesta puede tener hasta 48 caracteres.');
    this.clear();model.updateMatrixWorld(true);
    // This point and the inner-screen dimensions were measured from base.glb, not a generic prop.
    const origin=model.localToWorld(new THREE.Vector3(-.08,1.68,-2));
    const direction=new THREE.Vector3(0,0,1).transformDirection(model.matrixWorld);
    const ray=new THREE.Raycaster(origin,direction);const hit=ray.intersectObject(model,true)[0];
    if(!hit?.face)throw new Error('No pudimos ubicar la pantalla. Vuelve a intentarlo.');
    const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();if(normal.dot(direction)>0)normal.negate();
    const x=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),normal).normalize();const y=new THREE.Vector3().crossVectors(normal,x).normalize();
    const worldRotation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,normal));
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=640;const ctx=canvas.getContext('2d')!;
    let fontSize=90,lines:string[]=[];
    while(fontSize>=38){ctx.font=`800 ${fontSize}px Manrope`;lines=[];let line='';
      for(const word of text.split(' ')){const candidate=line?line+' '+word:word;
        if(ctx.measureText(candidate).width>650&&line){lines.push(line);line=word;}else line=candidate;
        if(ctx.measureText(line).width>650){let chunk='';for(const char of Array.from(line)){if(ctx.measureText(chunk+char).width>650){lines.push(chunk);chunk=char}else chunk+=char}line=chunk;}
      }if(line)lines.push(line);
      if(lines.length*fontSize*1.25<520)break;fontSize-=4;
    }
    ctx.fillStyle='#111715';ctx.fillRect(0,0,768,640);ctx.font=`800 ${fontSize}px Manrope`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f4f3eb';const lineHeight=fontSize*1.25;const start=320-(lines.length-1)*lineHeight/2;
    lines.forEach((line,index)=>ctx.fillText(line,384,start+index*lineHeight));
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const material=new THREE.MeshBasicMaterial({map,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,toneMapped:false,side:THREE.DoubleSide});
    this.screen=new THREE.Mesh(new THREE.PlaneGeometry(.225,.20),material);this.screen.name='respuesta-en-la-pantalla';this.screen.position.copy(model.worldToLocal(hit.point.clone().addScaledVector(normal,.028)));
    this.screen.quaternion.copy(model.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(worldRotation));this.screen.renderOrder=2;model.add(this.screen);
  }
}
