import test from 'node:test';
import assert from 'node:assert/strict';
import {marketingEligibility as check} from '../marketing-eligibility.mjs';
const now=Date.parse('2026-12-24T00:00:00Z');
const base={email:'buyer@example.test',emailVerified:true,marketingConsent:true,suppressed:false,unsubscribed:false,hardBounced:false,complaint:false,consentAt:'2026-12-23T00:00:00Z',noticeVersion:'v1'};
test('eligible recipient',()=>assert.equal(check(base,now).eligible,true));
for(const [field,value] of [['suppressed',true],['unsubscribed',true],['hardBounced',true],['complaint',true],['suppressed',undefined],['marketingConsent',false],['emailVerified',false],['email','invalid'],['consentAt','invalid'],['consentAt','2027-01-01'],['noticeVersion','']])test('reject '+field+' '+String(value),()=>assert.equal(check({...base,[field]:value},now).eligible,false));
