// Client-side policy only. Server authorization must independently enforce transitions.
export function dealerInventoryTransitions(status) {
 switch(status){
  case 'draft': case 'pending_review': case 'rejected': return ['archived'];
  case 'published': return ['sold','archived'];
  default: return [];
 }
}
export function canDealerTransition(from,to){
 return dealerInventoryTransitions(from).includes(to);
}
