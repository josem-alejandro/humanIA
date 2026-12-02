import fs from 'node:fs/promises';
import validator from 'gltf-validator';
const bytes=await fs.readFile('public/models/base.glb');
const report=await validator.validateBytes(new Uint8Array(bytes),{uri:'base.glb',maxIssues:100});
await fs.writeFile('docs/gltf-validation.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report.issues,null,2));
if(report.issues.numErrors)process.exit(1);
