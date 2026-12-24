export async function decodeVin(value, fetcher=globalThis.fetch, signal) {
 const vin=String(value??'').trim().toUpperCase();
 if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin))throw new Error('Enter a valid 17-character VIN.');
 const response=await fetcher('https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/'+encodeURIComponent(vin)+'?format=json',{signal,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw new Error('VIN decoding service unavailable.');
 const payload=await response.json(), row=payload?.Results?.[0];
 if(!row||String(row.VIN??'').toUpperCase()!==vin)throw new Error('No matching VIN information returned.');
 const clean=v=>typeof v==='string'?v.trim():'';
 const year=Number(row.ModelYear);
 return {vin,make:clean(row.Make),model:clean(row.Model),year:Number.isInteger(year)&&year>=1900&&year<=2100?year:null,manufacturer:clean(row.Manufacturer),bodyClass:clean(row.BodyClass),warning:clean(row.ErrorCode)==='0'?'':clean(row.ErrorText)||'Decoder returned incomplete or uncertain information.'};
}
