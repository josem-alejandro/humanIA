import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const target='public/vision/wasm';await mkdir(target,{recursive:true});
for(const name of ['vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_nosimd_internal.js','vision_wasm_nosimd_internal.wasm'])await copyFile(`node_modules/@mediapipe/tasks-vision/wasm/${name}`,`${target}/${name}`);
const path='public/models/face_landmarker.task',hash='64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff';
let bytes;try{bytes=await readFile(path)}catch{const r=await fetch('https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task');if(!r.ok)throw Error('Face model download failed');bytes=Buffer.from(await r.arrayBuffer());}
if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Unexpected face model checksum');
await mkdir('public/models',{recursive:true});await writeFile(path,bytes);
console.log('Local vision resources ready.');
