import {readFileSync} from 'node:fs';
const required=['schema_recovery','database_security','dealer_verification','inventory_publication','subscription_entitlement','buyer_inquiry_privacy','backup_restore','browser_end_to_end','accessibility','deployment_rollback'];
const doc=JSON.parse(readFileSync(new URL('../docs/launch-gates.json',import.meta.url),'utf8'));
if(!Array.isArray(doc.gates)||doc.gates.length!==required.length||new Set(doc.gates.map(g=>g.id)).size!==required.length)throw Error('Invalid gate manifest');
const blocked=required.filter(id=>!doc.gates.some(g=>g.id===id&&g.status==='verified'&&typeof g.evidence==='string'&&g.evidence.trim().length>=15));
console.log(JSON.stringify({ready:blocked.length===0,blocked},null,2));
if(blocked.length)process.exitCode=1;
