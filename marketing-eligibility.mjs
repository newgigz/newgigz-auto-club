// Policy helper only. Recheck current consent and suppression server-side immediately before sending.
export function marketingEligibility(recipient,now=Date.now()){
 if(!recipient||!Number.isFinite(now))return {eligible:false,reason:'unavailable'};
 if(recipient.suppressed!==false||recipient.unsubscribed!==false||recipient.hardBounced!==false||recipient.complaint!==false)return {eligible:false,reason:'suppressed_or_unknown'};
 if(recipient.marketingConsent!==true||recipient.emailVerified!==true)return {eligible:false,reason:'consent_or_verification_missing'};
 const email=typeof recipient.email==='string'?recipient.email.trim():'';
 if(email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2)return {eligible:false,reason:'invalid_email'};
 const consentAt=typeof recipient.consentAt==='string'?Date.parse(recipient.consentAt):NaN;
 if(!Number.isFinite(consentAt)||consentAt>now||typeof recipient.noticeVersion!=='string'||!recipient.noticeVersion.trim())return {eligible:false,reason:'consent_evidence_missing'};
 return {eligible:true,reason:'eligible'};
}
