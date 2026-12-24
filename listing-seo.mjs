// Only use records from the authorized public inventory query.
export function vehicleStructuredData(vehicle,canonicalUrl){
 if(vehicle?.status!=='published'||vehicle.dealershipStatus!=='approved')return null;
 let url;try{url=new URL(canonicalUrl);}catch{return null;}
 if(url.protocol!=='https:'||url.username||url.password||url.hash||url.search)return null;
 const clean=v=>typeof v==='string'?v.trim():'';
 const make=clean(vehicle.make),model=clean(vehicle.model);
 if(!make||!model||!Number.isInteger(vehicle.year)||vehicle.year<1900||vehicle.year>2100||!Number.isSafeInteger(vehicle.priceCents)||vehicle.priceCents<=0||vehicle.currency!=='USD')return null;
 return {'@context':'https://schema.org','@type':'Car',name:[vehicle.year,make,model].join(' '),brand:{'@type':'Brand',name:make},model,vehicleModelDate:String(vehicle.year),url:url.href,offers:{'@type':'Offer',price:(vehicle.priceCents/100).toFixed(2),priceCurrency:'USD',availability:'https://schema.org/InStock',url:url.href}};
}
export function serializeStructuredData(value){return JSON.stringify(value).replace(/</g,'\\u003c');}
