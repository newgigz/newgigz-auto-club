import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBuyerInquiry as validate} from '../buyer-inquiry.mjs';
const base={vehicleId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',name:'Test Buyer',email:'buyer@example.test',message:'Is this available?',contactConsent:true};
test('valid inquiry defaults marketing off',()=>assert.equal(validate(base).data.marketingConsent,false));
test('marketing opt in separate',()=>assert.equal(validate({...base,marketingConsent:true}).data.marketingConsent,true));
test('phone only accepted',()=>assert.equal(validate({...base,email:'',phone:'+1 404 555 0100'}).data.email,null));
for(const [field,value] of [['vehicleId','bad'],['name',' '],['email','bad'],['phone','.......'],['email',''],['message',''],['message','a'.repeat(2001)],['contactConsent',false],['contactConsent','true']]){
 test('reject invalid '+field+' '+String(value).slice(0,10),()=>assert.ok(validate({...base,[field]:value}).error));
}
