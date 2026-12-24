// Display-only calculation. Database publication guards remain authoritative.
export function subscriptionEntitlement(subscription, publishedCount, now=Date.now()){
 const unavailable={eligible:false,limit:0,remaining:0,reason:'unavailable'};
 if(!subscription||!Number.isSafeInteger(publishedCount)||publishedCount<0||!Number.isFinite(now))return unavailable;
 const prefix=subscription.status==='trial'?'trial':subscription.status==='active'?'paid':null;
 if(!prefix)return {...unavailable,reason:'inactive'};
 const start=Date.parse(subscription[prefix+'_started_at']??''),end=Date.parse(subscription[prefix+'_ends_at']??''),limit=subscription[prefix+'_listing_limit'];
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!Number.isSafeInteger(limit)||limit<=0)return unavailable;
 if(now<start)return {...unavailable,reason:'not_started'};
 if(now>=end)return {...unavailable,reason:'expired'};
 return {eligible:true,limit,remaining:Math.max(0,limit-publishedCount),reason:publishedCount>=limit?'limit_reached':'active',endsAt:subscription[prefix+'_ends_at']};
}
