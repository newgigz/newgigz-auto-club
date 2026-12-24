import {marketingEligibility} from './marketing-eligibility.mjs';
// Planning only. Persist unique keys and recheck eligibility at dispatch.
export function planTrialReminder(subscription,now=Date.now()){
 if(subscription?.status!=='trial'||!Number.isFinite(now)||typeof subscription.id!=='string'||!subscription.id.trim())return null;
 const start=Date.parse(subscription.trial_started_at),end=Date.parse(subscription.trial_ends_at);
 if(!Number.isFinite(start)||!Number.isFinite(end)||now<start||now>=end)return null;
 const days=Math.ceil((end-now)/86400000);
 if(![30,7,1].includes(days))return null;
 return {kind:'trial_expiration_notice',days,key:JSON.stringify([subscription.id,end,days])};
}
export function planPromotion(campaign,recipient,now=Date.now()){
 if(campaign?.status!=='approved'||typeof campaign.id!=='string'||!campaign.id.trim()||typeof recipient?.id!=='string'||!recipient.id.trim()||!marketingEligibility(recipient,now).eligible)return null;
 return {kind:'promotion',key:JSON.stringify([campaign.id,recipient.id])};
}
