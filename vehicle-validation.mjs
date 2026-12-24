export function vinChecksumValid(value) {
 const vin=String(value??'').trim().toUpperCase();
 if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin))return false;
 const weights=[8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
 const letters={A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9};
 const remainder=[...vin].reduce((sum,c,i)=>sum+weights[i]*(letters[c]??Number(c)),0)%11;
 return vin[8]===(remainder===10?'X':String(remainder));
}
export function validateVehicleDraft(input) {
 const vin=String(input.vin??'').trim().toUpperCase();
 if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin))return 'Enter a valid 17-character VIN (excluding I, O and Q).';
 const number=(v)=>String(v??'').trim()===''?NaN:Number(v);
 const year=number(input.year), mileage=number(input.mileage), price=number(input.price);
 if(!Number.isInteger(year)||year<1900||year>2100)return 'Enter a valid model year.';
 if(!String(input.make??'').trim()||!String(input.model??'').trim())return 'Enter the vehicle make and model.';
 if(!Number.isSafeInteger(mileage)||mileage<0)return 'Enter nonnegative whole-number mileage.';
 if(!Number.isFinite(price)||price<0||!/^\d+(\.\d{1,2})?$/.test(String(input.price).trim()))return 'Enter a nonnegative asking price with at most two decimal places.';
 return null;
}
