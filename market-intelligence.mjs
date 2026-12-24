// Asking prices only, not transaction values or appraisals.
export function priceBenchmark(rows,target){
 const norm=v=>typeof v==='string'?v.trim().toLowerCase():'';
 if(!Array.isArray(rows)||!norm(target?.make)||!norm(target?.model)||!Number.isInteger(target?.year)||!norm(target?.state))return {count:0,median:null,reason:'invalid_scope'};
 const seen=new Set(), prices=[];
 for(const r of rows){
 if(!r||typeof r.id!=='string'||!r.id.trim()||seen.has(r.id)||r.status!=='published'||r.currency!=='USD'||norm(r.make)!==norm(target.make)||norm(r.model)!==norm(target.model)||r.year!==target.year||norm(r.state)!==norm(target.state)||!Number.isSafeInteger(r.priceCents)||r.priceCents<=0)continue;
 seen.add(r.id);prices.push(r.priceCents);
 }
 prices.sort((a,b)=>a-b);
 const count=prices.length;
 if(count<5)return {count,median:null,reason:'insufficient_sample'};
 const mid=Math.floor(count/2);
 return {count,median:count%2?prices[mid]:prices[mid-1]/2+prices[mid]/2,reason:'available'};
}
