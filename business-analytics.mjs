// Inputs must be authorized server aggregates for the same reporting scope and period.
const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const ratio=(a,b)=>a!==null&&b!==null&&b>0&&a<=b?a/b:null;
export function executiveMetrics(input={}){
 const dealerships=count(input.dealerships),approved=count(input.approvedDealerships),published=count(input.publishedVehicles),capacity=count(input.listingCapacity),visits=count(input.eligibleVisits),convertingVisits=count(input.convertingVisits),won=count(input.closedWon),lost=count(input.closedLost);
 const closed=won!==null&&lost!==null?count(won+lost):null;
 const revenue=count(input.verifiedRevenueCents);
 return {dealerships,approved,published,capacity,approvalRate:ratio(approved,dealerships),inventoryUtilization:ratio(published,capacity),visitorConversion:ratio(convertingVisits,visits),closedLeadConversion:ratio(won,closed),verifiedRevenueCents:revenue,currency:revenue!==null&&input.currency==='USD'?'USD':null};
}
