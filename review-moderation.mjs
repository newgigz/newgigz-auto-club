// Presentation policy only; server must authorize actors and verify evidence.
export function moderationDecision({status,decision,verifiedInteraction,reason}={}){
 if(!['pending','approved','rejected','hidden'].includes(status))return false;
 if(typeof reason!=='string'||reason.trim().length<15||reason.trim().length>2000)return false;
 const allowed={pending:['approved','rejected'],approved:['hidden'],rejected:['pending'],hidden:['pending']};
 return allowed[status].includes(decision)&&(decision!=='approved'||verifiedInteraction===true);
}
export function validateDealerResponse(value){
 const body=typeof value==='string'?value.trim():'';
 return body.length>=10&&body.length<=2000?{data:body}:{error:'Response must contain 10 to 2000 characters.'};
}
