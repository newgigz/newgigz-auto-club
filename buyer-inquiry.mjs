// Client validation only; server must repeat validation and resolve dealership from vehicle.
export function validateBuyerInquiry(input){
 const clean=v=>typeof v==='string'?v.trim():'';
 const vehicleId=clean(input?.vehicleId),name=clean(input?.name),email=clean(input?.email),phone=clean(input?.phone),message=clean(input?.message);
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(vehicleId))return {error:'Select a vehicle.'};
 if(!name||name.length>120)return {error:'Enter your name (up to 120 characters).'};
 if(email&&(email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2))return {error:'Enter a valid email address.'};
 if(phone&&(!/^[+0-9(). -]{7,30}$/.test(phone)||phone.replace(/\D/g,'').length<7))return {error:'Enter a valid contact number.'};
 if(!email&&!phone)return {error:'Provide an email address or phone number.'};
 if(!message||message.length>2000)return {error:'Enter a message (up to 2000 characters).'};
 if(input.contactConsent!==true)return {error:'Consent to sharing this inquiry with the dealership is required.'};
 return {data:{vehicleId,name,email:email||null,phone:phone||null,message,contactConsent:true,marketingConsent:input.marketingConsent===true}};
}
