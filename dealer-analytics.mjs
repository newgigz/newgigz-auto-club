// Inputs must be authorized aggregates for one dealership and reporting period.
const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const rate=(a,b)=>a!==null&&b!==null&&b>0&&a<=b?a/b:null;
export function dealerMetrics(input={}){
 const views=count(input.listingViews),inquiries=count(input.inquiries),convertingViews=count(input.viewsWithInquiry),sold=count(input.soldVehicles),won=count(input.closedWon),lost=count(input.closedLost),start=count(input.inventoryAtStart),end=count(input.inventoryAtEnd),spend=count(input.adSpendCents);
 const closed=won!==null&&lost!==null?count(won+lost):null;
 const averageInventory=start!==null&&end!==null?start/2+end/2:null;
 return {views,inquiries,sold,viewConversion:rate(convertingViews,views),closedLeadConversion:rate(won,closed),inventoryTurnover:sold!==null&&averageInventory>0?sold/averageInventory:null,costPerInquiryCents:spend!==null&&inquiries>0&&input.currency==='USD'?spend/inquiries:null};
}
