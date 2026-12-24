// No transmission or persistent identifiers. Server must independently validate.
const events=new Set(['page_view','vehicle_view','vehicle_search','inquiry_submitted']);
const pages=new Set(['home','inventory','vehicle','dealership','other']);
const sources=new Set(['direct','organic','referral','paid','social','unknown']);
export function trafficEvent(input,consent){
 if(consent!==true||!events.has(input?.event)||!pages.has(input?.page))return null;
 const event={event:input.event,page:input.page,source:sources.has(input.source)?input.source:'unknown'};
 if(input.event==='vehicle_view'||input.event==='inquiry_submitted'){
  if(typeof input.vehicleId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.vehicleId))return null;
  event.vehicleId=input.vehicleId.toLowerCase();
 }
 return event;
}
