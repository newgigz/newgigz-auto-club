import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const required=['schema_recovery','database_security','dealer_verification','inventory_publication','subscription_entitlement','buyer_inquiry_privacy','backup_restore','browser_end_to_end','accessibility','deployment_rollback'];
export function evaluateLaunchReadiness(doc){
 if(!Array.isArray(doc?.gates)||doc.gates.length!==required.length||doc.gates.some(g=>!g||!required.includes(g.id)||!['pending','verified'].includes(g.status))||new Set(doc.gates.map(g=>g.id)).size!==required.length)throw Error('Invalid gate manifest');
 const blocked=required.filter(id=>!doc.gates.some(g=>g.id===id&&g.status==='verified'&&typeof g.evidence==='string'&&g.evidence.trim().length>=15));
 return {ready:blocked.length===0,blocked};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=evaluateLaunchReadiness(JSON.parse(readFileSync(new URL('../docs/launch-gates.json',import.meta.url),'utf8')));
 console.log(JSON.stringify(report,null,2));
 if(!report.ready)process.exitCode=1;
}
