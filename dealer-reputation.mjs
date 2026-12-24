// Proposed client-side review contract; verification and moderation must be server-controlled.
export function validateReview(input){
 const rating=input?.rating, body=typeof input?.body==='string'?input.body.trim():'';
 if(!Number.isInteger(rating)||rating<1||rating>5)return {error:'Select a rating from 1 to 5.'};
 if(body.length<10||body.length>2000)return {error:'Write a review of 10 to 2000 characters.'};
 return {data:{rating,body}};
}
export function reputationSummary(rows){
 if(!Array.isArray(rows))throw new TypeError('Review array required');
 const distribution=[0,0,0,0,0], seen=new Set();
 let count=0,sum=0;
 for(const row of rows){
  if(row?.status!=='approved'||row.verifiedInteraction!==true||!Number.isInteger(row.rating)||row.rating<1||row.rating>5||typeof row.id!=='string'||!row.id.trim()||seen.has(row.id))continue;
  seen.add(row.id);distribution[row.rating-1]++;count++;sum+=row.rating;
 }
 return {count,average:count?sum/count:null,distribution};
}
