const states=new Set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const count=v=>Number.isSafeInteger(v)&&v>=0;
export function geographicDemand(rows){
 if(!Array.isArray(rows))throw new TypeError('State aggregates required');
 const seen=new Set(),duplicates=new Set(),out=[];
 for(const r of rows){if(states.has(r?.state)){if(seen.has(r.state))duplicates.add(r.state);seen.add(r.state);}}
 for(const r of rows){
 if(!states.has(r?.state)||duplicates.has(r.state)||r.coverageComplete!==true||!count(r.inquiries)||!count(r.publishedVehicles))continue;
 const sufficient=r.inquiries>=20&&r.publishedVehicles>=5;
 out.push({state:r.state,inquiries:r.inquiries,publishedVehicles:r.publishedVehicles,inquiriesPerListing:sufficient?r.inquiries/r.publishedVehicles:null,reason:sufficient?'available':'insufficient_sample'});
 }
 return out.sort((a,b)=>(b.inquiriesPerListing??-1)-(a.inquiriesPerListing??-1)||a.state.localeCompare(b.state));
}
