import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateLaunchReadiness} from '../scripts/check-launch-readiness.mjs';
const fixture=()=>JSON.parse(readFileSync(new URL('../docs/launch-gates.json',import.meta.url),'utf8'));
const pending=()=>({gates:fixture().gates.map(g=>({...g,status:'pending',evidence:null}))});
const verified=()=>({gates:fixture().gates.map(g=>({...g,status:'verified',evidence:'Synthetic test evidence only'}))});
test('all pending gates block launch',()=>assert.equal(evaluateLaunchReadiness(pending()).blocked.length,10));
test('all verified with evidence pass evaluator',()=>assert.deepEqual(evaluateLaunchReadiness(verified()),{ready:true,blocked:[]}));
for(const evidence of [null,'short','                 ',42]){
 test('reject insufficient evidence '+JSON.stringify(evidence),()=>{const d=verified();d.gates[0].evidence=evidence;assert.deepEqual(evaluateLaunchReadiness(d),{ready:false,blocked:[d.gates[0].id]});});
}
for(const [name,mutate] of [
 ['missing',d=>d.gates.pop()],['duplicate',d=>d.gates[0]=d.gates[1]],['unknown ID',d=>d.gates[0].id='unknown'],['unknown status',d=>d.gates[0].status='passed'],['null gate',d=>d.gates[0]=null]
]){
 test('reject '+name,()=>{const d=pending();mutate(d);assert.throws(()=>evaluateLaunchReadiness(d),/Invalid gate manifest/);});
}
test('pending remains blocked even with evidence',()=>{const d=verified();d.gates[0].status='pending';assert.equal(evaluateLaunchReadiness(d).ready,false);});
