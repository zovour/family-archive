import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {validate} from './model.mjs';
const dir=fileURLToPath(new URL('../assets/',import.meta.url));
const sample=()=>JSON.parse(readFileSync(new URL('../assets/demo.json',import.meta.url)));
test('demo supports uncertain evidence and inline local media',()=>{
 const data=validate(sample(),dir);
 assert(data.images.tree.startsWith('data:image/webp;base64,'));
 assert(data.ties.some(t=>t.status==='unverified'));
});
for(const [label,change] of [
 ['unknown relative',d=>d.ties[0].to='oops'],
 ['parent cycle',d=>d.ties.push({...d.ties[0],from:'kit',to:'rose'})],
 ['sourceless story',d=>d.stories[0].refs=[]],
 ['unknown portrait',d=>d.people[0].portrait='missing'],
 ['duplicate ID',d=>d.people.push(d.people[0])],
 ['untrusted URL scheme',d=>d.sources[0].url='javascript:void(0)'],
 ['nonstring URL',d=>d.sources[0].url=['https://example.com']],
 ['backwards journey',d=>d.journeys[0].stops.reverse()],
 ['impossible coordinates',d=>d.journeys[0].stops[0].lat=170],
 ['escaping path',d=>d.media[0].file='../oak.webp'],
 ['conflicting dates',d=>d.people[0].died=1950]
]){
 test('reject '+label,()=>{const d=sample();change(d);assert.throws(()=>validate(d,dir))});
}
