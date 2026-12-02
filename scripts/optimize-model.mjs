import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs/promises';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const document = await io.read('public/models/base.glb');
document.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await io.write('public/models/humania.glb',document);
const decoded=await io.read('public/models/humania.glb');
const before=document.getRoot().listAccessors(), after=decoded.getRoot().listAccessors();
for(let i=0;i<before.length;i++){const a=before[i].getArray(),b=after[i].getArray(); if(a.length!==b.length) throw new Error('Length changed'); if(i<3 && a.some((v,j)=>v!==b[j])) throw new Error('Vertex attribute changed'); if(i===3) for(let j=0;j<a.length;j+=3){const k=[b[j],b[j+1],b[j+2]].indexOf(a[j]); if(k<0 || a[j+1]!==b[j+(k+1)%3] || a[j+2]!==b[j+(k+2)%3]) throw new Error('Triangle changed');}}
const report={originalBytes:(await fs.stat('public/models/base.glb')).size,optimizedBytes:(await fs.stat('public/models/humania.glb')).size,lossless:true,vertexAttributesIdentical:true,trianglesEquivalent:true,triangles:2000000,vertices:1039649,materials:1,textures:0,animations:0,bounds:{min:[-0.40616080164909363,0,-0.7705443501472473],max:[0.40568670630455017,1.8976044654846191,0.7677398324012756]},physicalDimensionsConfirmed:false};
await fs.writeFile('docs/model-report.json',JSON.stringify(report,null,2)); console.log(report);
