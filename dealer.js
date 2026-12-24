import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { createPhotoManager } from './dealer-photos.js';
import { validateVehicleDraft, vinChecksumValid } from './vehicle-validation.mjs';
import { decodeVin } from './vin-decoder.mjs';
import { subscriptionEntitlement } from './subscription-entitlement.mjs';
const PROJECT_URL = 'https://nxlovetjigddieykrzny.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_jGV44_1rCOu4IyA-ZEcjFQ_WoMWq9HJ';
const $ = id => document.getElementById(id);
const notice = message => { $('notice').textContent = message; };
const vehicleNotice = message => { $('vehicle-notice').textContent = message; };
const supabase = createClient(PROJECT_URL,PUBLISHABLE_KEY,{auth:{detectSessionInUrl:true,persistSession:true}});
const photos = createPhotoManager(supabase);
const validDealerStates = new Set(['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY']);
const statusLabels = {pending:'Pending review',approved:'Approved',rejected:'Not approved',suspended:'Suspended'};
let currentDealership=null, generation=0, currentUser=null;
function setTab(tab){$('signup').hidden=tab!=='signup';$('login').hidden=tab!=='login';$('tab-signup').setAttribute('aria-pressed',String(tab==='signup'));$('tab-login').setAttribute('aria-pressed',String(tab==='login'));notice('');}
$('tab-signup').addEventListener('click',()=>setTab('signup'));
$('tab-login').addEventListener('click',()=>setTab('login'));
let inventoryRequest=0, inventoryPage=0;
const inventoryPageSize=25;
$('inventory-prev').addEventListener('click',()=>{if(inventoryPage>0)loadVehicles(inventoryPage-1);});
$('inventory-next').addEventListener('click',()=>loadVehicles(inventoryPage+1));
async function loadVehicles(page=0){
 const requestId=++inventoryRequest;
 const dealer=currentDealership, token=generation;
 if(!dealer||dealer.status!=='approved')return;
 let query=supabase.from('vehicles').select('id,year,make,model,vin,price,mileage,description,status,created_at').eq('dealership_id',dealer.id);
 const filter=$('inventory-status-filter').value;
 if(['draft','pending_review','published','sold','rejected','archived'].includes(filter))query=query.eq('status',filter);
 $('inventory-prev').disabled=true;$('inventory-next').disabled=true;
 const offset=page*inventoryPageSize;
 let data,error;try{({data,error}=await query.order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+inventoryPageSize));}catch{error=true;}
 if(token!==generation||requestId!==inventoryRequest)return;
 const list=$('vehicle-list');list.replaceChildren();
 if(error||!Array.isArray(data)){ $('inventory-page').textContent='Inventory unavailable. Change the filter or sign in again to retry.';vehicleNotice('Unable to load vehicle inventory.');return;}
 inventoryPage=page;$('inventory-prev').disabled=page===0;$('inventory-next').disabled=data.length<=inventoryPageSize;$('inventory-page').textContent='Page '+(page+1);data=data.slice(0,inventoryPageSize);
 if(!data.length){const p=document.createElement('p');p.textContent='No vehicles match this inventory filter.';list.append(p);return;}
 for(const v of data){const item=document.createElement('div');const p=document.createElement('p');p.textContent=`${v.year} ${v.make} ${v.model} | VIN ${v.vin} | $${Number(v.price).toLocaleString('en-US')} | ${v.status}`;item.append(p);if(v.status==='draft'){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Manage photographs';b.setAttribute('aria-label',`Manage photographs for ${v.year} ${v.make} ${v.model}, VIN ${v.vin}`);b.addEventListener('click',()=>{if(token===generation&&currentDealership?.id===dealer.id)photos.open(v);});item.append(b);const edit=document.createElement('button');edit.type='button';edit.className='secondary';edit.textContent='Edit draft details';edit.addEventListener('click',()=>{if(token===generation&&currentDealership?.id===dealer.id)openDraftEditor(item,v,dealer,token);});item.append(edit);}list.append(item);}
}
async function render(user){
 const token=++generation; inventoryPage=0;$('inventory-prev').disabled=true;$('inventory-next').disabled=true;$('inventory-page').textContent=''; currentUser=user?.id||null;photos.close();currentDealership=null;$('subscription-summary').textContent='Subscription information unavailable.';
 $('authenticated').hidden=!user;$('signup').hidden=!!user;$('login').hidden=true;$('tab-signup').hidden=!!user;$('tab-login').hidden=!!user;$('inventory').hidden=true;$('vehicle-list').replaceChildren();$('application').hidden=true;$('application-result').hidden=true;
 if(!user){setTab('login');return;}
 $('user-email').textContent=user.email||'';$('contact-email').value=user.email||'';
 const {data,error}=await supabase.from('dealerships').select('id,legal_name,city,state,status,created_at').eq('owner_user_id',user.id).maybeSingle();
 if(token!==generation)return;
 if(error){notice('Could not check your application. Please try again.');return;}
 if(data){$('application-result').hidden=false;$('application-result').textContent=`${data.legal_name} (${data.city}, ${data.state}) — ${statusLabels[data.status]||data.status}. Submitted ${new Date(data.created_at).toLocaleDateString()}.`;if(data.status==='approved'){currentDealership=data;$('inventory').hidden=false;await Promise.all([loadVehicles(),loadSubscription()]);}}else $('application').hidden=false;
}
$('signup').addEventListener('submit',async e=>{e.preventDefault();const email=$('signup-email').value.trim(),password=$('signup-password').value;const {error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:new URL('dealer.html',location.href).href}});notice(error?'Unable to create account. Check your details and try again.':'If this address can register, you will receive an email confirmation link. After confirming, return here and sign in.');});
$('login').addEventListener('submit',async e=>{e.preventDefault();const {data,error}=await supabase.auth.signInWithPassword({email:$('login-email').value.trim(),password:$('login-password').value});if(error)return notice('Unable to sign in. Check your credentials and confirm your email.');notice('Signed in.');if(currentUser!==data.user.id)await render(data.user);});
$('logout').addEventListener('click',async()=>{photos.close();const {error}=await supabase.auth.signOut();if(error)return notice('Unable to sign out. Please try again.');await render(null);location.reload();});
let applicationSubmitting=false;
$('application').addEventListener('submit',async e=>{
 e.preventDefault();
 if(applicationSubmitting || $('application').hidden)return;
 const token=generation, owner=currentUser, form=$('application'), button=form.querySelector('button[type="submit"]');
 const record={owner_user_id:owner,legal_name:$('legal-name').value.trim(),contact_name:$('contact-name').value.trim(),email:$('contact-email').value.trim(),phone:$('phone').value.trim()||null,city:$('city').value.trim(),state:$('dealer-state').value,dealer_license_number:$('license').value.trim(),status:'pending'};
 if(!owner)return notice('Please sign in first.');
 if(!validDealerStates.has(record.state))return notice('Please select a valid U.S. state.');
 if(!record.legal_name||!record.contact_name||!record.city||!record.dealer_license_number||!record.email)return notice('Complete all required dealership fields.');
 if(!form.reportValidity())return;
 applicationSubmitting=true;button.disabled=true;
 try{
  const {data,error:authError}=await supabase.auth.getUser();
  if(token!==generation||currentUser!==owner)return;
  if(authError||data?.user?.id!==owner)return notice('Please sign in again.');
  const {error}=await supabase.from('dealerships').insert(record);
  if(token!==generation||currentUser!==owner)return;
  if(error){
   if(error.code==='23505'){await render(data.user);return notice('An application may already exist. Check your application status before retrying.');}
   return notice('Unable to submit your application. Please check your application status before retrying.');
  }
  await render(data.user);
  notice('Application received. Submit your business formation and dealer license documents for independent verification before approval.');
 }catch{
  if(token===generation)notice('Submission could not be confirmed. Check your application status before retrying.');
 }finally{applicationSubmitting=false;button.disabled=false;}
});
$('vehicle-form').addEventListener('submit',async e=>{e.preventDefault();if($('vehicle-submit').disabled)return;if(!currentDealership||currentDealership.status!=='approved')return vehicleNotice('An approved dealership is required.');const token=generation;const vin=$('vehicle-vin').value.trim().toUpperCase();const validation=validateVehicleDraft({vin,year:$('vehicle-year').value,make:$('vehicle-make').value,model:$('vehicle-model').value,mileage:$('vehicle-mileage').value,price:$('vehicle-price').value});if(validation)return vehicleNotice(validation);if(!vinChecksumValid(vin)&&!window.confirm('This VIN does not match the North American check digit rule. Check the VIN against the vehicle documents. Some imported vehicles use different rules. Save as an unpublished draft anyway?'))return vehicleNotice('Check the VIN before saving.');if(!$('vehicle-form').reportValidity())return;const record={dealership_id:currentDealership.id,vin,year:Number($('vehicle-year').value),make:$('vehicle-make').value.trim(),model:$('vehicle-model').value.trim(),trim:$('vehicle-trim').value.trim()||null,mileage:Number($('vehicle-mileage').value),price:Number($('vehicle-price').value),description:$('vehicle-description').value.trim()||null,status:'draft'};const button=$('vehicle-submit');button.disabled=true;vehicleNotice('Saving draft...');try{const {data:existing,error:lookupError}=await supabase.from('vehicles').select('id').eq('dealership_id',record.dealership_id).eq('vin',vin).limit(1);if(token!==generation)return;if(lookupError||!Array.isArray(existing))return vehicleNotice('Unable to check existing inventory. Refresh before retrying.');if(existing.length)return vehicleNotice('This VIN already exists in your inventory. Review the existing vehicle instead of creating another draft.');const {error}=await supabase.from('vehicles').insert(record);if(token!==generation)return;if(error)return vehicleNotice(error.code==='23505'?'A conflicting vehicle record exists. Refresh your inventory or contact support.':'Unable to save draft. Check the vehicle details and dealership approval status.');$('vehicle-form').reset();vehicleNotice('Draft saved successfully. It is not published. Select Manage photographs to add images.');await loadVehicles();}catch{if(token===generation)vehicleNotice('Save could not be confirmed. Refresh inventory before retrying.');}finally{button.disabled=false;}});
supabase.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){render(null);return;}if(event==='INITIAL_SESSION'||event==='SIGNED_IN'||event==='USER_UPDATED'){setTimeout(()=>{if(event==='INITIAL_SESSION'||currentUser!==(session?.user?.id||null))render(session?.user||null).catch(()=>notice('Unable to load account.'));},0);}});

$('decode-vin').addEventListener('click',async()=>{
 if(!currentDealership||currentDealership.status!=='approved')return;
 const token=generation, vin=$('vehicle-vin').value.trim().toUpperCase(), button=$('decode-vin'), status=$('decode-notice');
 if(button.disabled)return;
 button.disabled=true;status.textContent='Retrieving vehicle information...';
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),12000);
 try{
  const result=await decodeVin(vin,globalThis.fetch,controller.signal);
  if(token!==generation||$('vehicle-vin').value.trim().toUpperCase()!==vin)return;
  for(const [id,value] of [['vehicle-make',result.make],['vehicle-model',result.model],['vehicle-year',result.year]])if(value&&!$(id).value.trim())$(id).value=value;
  status.textContent='Review returned information before saving. '+[result.manufacturer,result.bodyClass,result.warning].filter(Boolean).join(' | ');
 }catch{if(token===generation)status.textContent='VIN information unavailable. Enter vehicle details manually.';}
 finally{clearTimeout(timer);button.disabled=false;}
});

function openDraftEditor(item,vehicle,dealer,token){
 if(item.querySelector('form'))return;
 const form=document.createElement('form');
 const fields={};
 for(const [key,label,value] of [['price','Asking price (USD)',vehicle.price],['mileage','Mileage',vehicle.mileage],['description','Description',vehicle.description??'']]){
  const wrapper=document.createElement('label');wrapper.textContent=label;
  const input=document.createElement(key==='description'?'textarea':'input');
  if(key==='description'){input.maxLength=3000;}else{input.type='number';input.min='0';input.step=key==='price'?'0.01':'1';input.required=true;}
  input.value=value??'';fields[key]=input;wrapper.append(input);form.append(wrapper);
 }
 const save=document.createElement('button');save.type='submit';save.textContent='Save draft changes';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>form.remove();form.append(save,cancel);item.append(form);
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(save.disabled||token!==generation||currentDealership?.id!==dealer.id)return;
  const error=validateVehicleDraft({...vehicle,price:fields.price.value,mileage:fields.mileage.value});
  if(error)return vehicleNotice(error);
  save.disabled=true;cancel.disabled=true;
  try{
   const {data,error}=await supabase.from('vehicles').update({price:Number(fields.price.value),mileage:Number(fields.mileage.value),description:fields.description.value.trim()||null}).eq('id',vehicle.id).eq('dealership_id',dealer.id).eq('status','draft').select('id').maybeSingle();
   if(token!==generation)return;
   if(error||!data)return vehicleNotice('Draft update not confirmed. Refresh inventory before retrying.');
   vehicleNotice('Draft changes saved.');await loadVehicles();
  }catch{if(token===generation)vehicleNotice('Draft update could not be confirmed. Refresh inventory.');}
  finally{save.disabled=false;cancel.disabled=false;}
 });
}

$('inventory-status-filter').addEventListener('change',()=>loadVehicles().catch(()=>vehicleNotice('Unable to load inventory.')));

let subscriptionRequest=0;
async function loadSubscription(){
 const token=generation, dealer=currentDealership, request=++subscriptionRequest;
 const summary=$('subscription-summary');
 if(!dealer||dealer.status!=='approved'){summary.textContent='Subscription information unavailable.';return;}
 const active=()=>token===generation&&request===subscriptionRequest&&currentDealership?.id===dealer.id;
 summary.textContent='Loading subscription information...';
 try{
  const [sub,usage]=await Promise.all([
   supabase.from('dealership_subscriptions').select('status,trial_started_at,trial_ends_at,trial_listing_limit,paid_started_at,paid_ends_at,paid_listing_limit').eq('dealership_id',dealer.id).maybeSingle(),
   supabase.from('vehicles').select('id',{count:'exact',head:true}).eq('dealership_id',dealer.id).eq('status','published')
  ]);
  if(!active())return;
  if(sub.error||usage.error||!sub.data||!Number.isSafeInteger(usage.count)){summary.textContent='Subscription information unavailable. Contact NEWGIGZ or refresh.';return;}
  const result=subscriptionEntitlement(sub.data,usage.count);
  const plan=sub.data.status==='trial'?'Founding dealership trial':sub.data.status==='active'?'Paid subscription':'Inactive subscription';
  summary.textContent=result.eligible?plan+' | Published: '+usage.count+' / '+result.limit+' | Available: '+result.remaining+' | Ends: '+new Date(result.endsAt).toLocaleString():plan+' | '+result.reason.replaceAll('_',' ')+' | Contact NEWGIGZ for assistance.';
 }catch{if(active())summary.textContent='Subscription information unavailable. Refresh or contact NEWGIGZ.';}
}
$('subscription-refresh').addEventListener('click',loadSubscription);
