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
