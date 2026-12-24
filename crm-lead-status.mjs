// Proposed CRM contract, not a database authorization mechanism.
const transitions={new:['contacted','closed_lost'],contacted:['qualified','closed_lost'],qualified:['appointment','closed_won','closed_lost'],appointment:['qualified','closed_won','closed_lost'],closed_won:[],closed_lost:[]};
export function leadTransitions(status){return Object.hasOwn(transitions,status)?[...transitions[status]]:[];}
export function leadMetrics(rows){
 if(!Array.isArray(rows))throw new TypeError('Lead array required');
 const counts=Object.fromEntries(Object.keys(transitions).map(k=>[k,0]));
 let unknown=0;
 for(const row of rows){if(Object.hasOwn(counts,row?.status))counts[row.status]++;else unknown++;}
 const closed=counts.closed_won+counts.closed_lost;
 return {total:rows.length,counts,unknown,open:counts.new+counts.contacted+counts.qualified+counts.appointment,closedConversionRate:closed?counts.closed_won/closed:null};
}
