import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from 'esbuild';
const {outputFiles} = await build({stdin:{contents:`export {anatomyGroup, anatomyGroups} from './src/shared/anatomyGroups'; export {sanitizeSession} from './src/shared/sessionModel';`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false,platform:'node'});
const {anatomyGroup,anatomyGroups,sanitizeSession}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const make=(layer,latin,dutchSynonyms=[])=>({layer,latin,dutch:'',dutchSynonyms});
for(const [layer,name,expect] of [
 ['vessels','Arteria radialis','arteries'],['vessels','Vena cava inferior','veins'],['vessels','Aorta','arteries'],
 ['nerves','Plexus brachialis','plexuses'],['nerves','Nervus medianus','peripheral'],['nerves','Medulla spinalis','central'],
 ['muscles','Tendo calcaneus','tendons'],['muscles','Fascia lata','fascia'],['muscles','tendon sheath','bursae'],
 ['joints','Cartilago articularis','cartilage'],['joints','Meniscus medialis','discs'],['organs','pulmo','respiratory'],
 ['organs','Hepar','digestive'],['organs','Ren','urinary'],['organs','Uterus','reproductive'],['organs','Skin','other'],
 ['skin','Cutis',undefined]
])assert.equal(anatomyGroup(make(layer,name)),expect,name);
const session=sanitizeSession({version:1,layers:{skin:{visible:true,opacity:.5}},tools:{anatomyGroupsOff:['vessels:arteries','vessels:arteries','skin:veins','nonsense']}});
assert.deepEqual(session.tools.anatomyGroupsOff,['vessels:arteries']);assert.equal(session.layers.skin.visible,true);
for(const folder of ['data','data-bp']){
 if(!fs.existsSync(folder+'/layers.json'))continue;
 const counts={};
 for(const layer of JSON.parse(fs.readFileSync(folder+'/layers.json')).layers){
  if(!fs.existsSync(folder+'/'+layer.dataFile))continue;
  const structures=JSON.parse(fs.readFileSync(folder+'/'+layer.dataFile)).structures??[];
  for(const s of structures){const g=anatomyGroup(s);if(g){assert(anatomyGroups.some(d=>d.id===g&&d.layers.includes(s.layer)));counts[g]=(counts[g]??0)+1;}}
 }
 console.log(folder,counts);
}
if(fs.existsSync('data-bp/skin.json')){
 const {structures}=JSON.parse(fs.readFileSync('data-bp/skin.json'));assert.equal(structures[0].id,'organs.cutis');assert.equal(structures[0].bodyparts3dFile,'FJ2810');
 assert(fs.statSync('models/bodyparts3d-set/skin.glb').size>1000);
}
console.log('Anatomical sublayer, session and skin model checks passed');
