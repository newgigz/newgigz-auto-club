import test from 'node:test';
import assert from 'node:assert/strict';
import {validateVehicleDraft,vinChecksumValid} from '../vehicle-validation.mjs';
const valid={vin:'1HGCM82633A004352',year:'2003',make:'Honda',model:'Accord',mileage:'100000',price:'4999.99'};
test('valid draft',()=>assert.equal(validateVehicleDraft(valid),null));
for(const [field,value] of [['vin','123'],['vin','1HGCM82633I004352'],['year',''],['year','2101'],['year','2003.5'],['make',' '],['model',''],['mileage','-1'],['mileage','1.5'],['mileage',''],['price','-1'],['price','1.234'],['price','Infinity'],['price','']]){
 test('reject '+field+' '+JSON.stringify(value),()=>assert.ok(validateVehicleDraft({...valid,[field]:value})));
}
test('zero mileage and price accepted',()=>assert.equal(validateVehicleDraft({...valid,mileage:'0',price:'0'}),null));

test('valid numeric check digit',()=>assert.equal(vinChecksumValid('1HGCM82633A004352'),true));
test('valid X check digit',()=>assert.equal(vinChecksumValid('1M8GDM9AXKP042788'),true));
test('wrong check digit',()=>assert.equal(vinChecksumValid('1HGCM82643A004352'),false));
test('changed serial digit',()=>assert.equal(vinChecksumValid('1HGCM82633A004353'),false));
test('normalizes lowercase and whitespace',()=>assert.equal(vinChecksumValid(' 1m8gdm9axkp042788 '),true));
test('invalid characters rejected',()=>assert.equal(vinChecksumValid('1HGCM82633I004352'),false));
