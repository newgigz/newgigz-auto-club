const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:320,height:800}});
 // No production requests. External modules are intentionally blocked.
 await page.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:8765'?route.continue():route.abort());
 await page.goto('http://127.0.0.1:8765/dealer.html');
 assert.equal(await page.locator('html').getAttribute('lang'),'en');
 assert.equal(await page.locator('h1').count(),1);
 assert.equal(await page.locator('#signup').isVisible(),true);
 assert.equal(await page.locator('#inventory').isVisible(),false);
 assert.equal(await page.locator('#signup-email').evaluate(e=>e.labels.length),1);
 assert.equal(await page.locator('#signup-password').getAttribute('minlength'),'12');
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')),'#main');
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'main');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'320px horizontal overflow');
 await page.setViewportSize({width:1280,height:800});
 await page.goto('http://127.0.0.1:8765/index.html');
 assert.equal(await page.locator('h1').count(),1);
 for(const id of ['discover','how','dealers','faq','contact']){
  assert.equal(await page.locator('#'+id).count(),1,'Missing marketplace section '+id);
 }
 await page.locator('a[href="dealer.html"]').first().click();
 assert.equal(new URL(page.url()).pathname,'/dealer.html');
 assert.equal(await page.locator('#signup').isVisible(),true);
 assert.equal(await page.locator('#login').isVisible(),false);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Desktop horizontal overflow');
 const mock=await browser.newPage();
 const pageErrors=[];
 mock.on('pageerror',error=>{pageErrors.push(error.message);console.error('Mock page error:',error.message);});
 await mock.route('**/*',route=>{
  const url=route.request().url();
  if(url==='https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/1HGCM82633A004352?format=json')return route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({Results:[{VIN:'1HGCM82633A004352',Make:'HONDA',Model:'Accord',ModelYear:'2003',Manufacturer:'Synthetic manufacturer',BodyClass:'Sedan',ErrorCode:'0'}]})});
  if(url==='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm') return route.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:`
   export function createClient(){return {from(table){if(table==='vehicle_photos')return {select(){return this;},eq(column,value){if(column!=='vehicle_id'||value!=='cccccccc-cccc-4ccc-8ccc-cccccccccccc')throw Error('Unexpected photo scope');return this;},async order(){return {data:window.__mockPhotos||[],error:null};},async insert(record){if(record.vehicle_id!=='cccccccc-cccc-4ccc-8ccc-cccccccccccc'||record.uploaded_by!=='22222222-2222-4222-8222-222222222222'||record.display_order!==1||!record.is_primary)throw Error('Unexpected photo record');window.__mockPhotos=[{...record,id:'synthetic-photo',status:'pending'}];return {error:null};}};if(table==='dealership_subscriptions'||table==='vehicles'){let countOnly=false,vinFilter=null,statusFilter=null,updateValues=null,scopes={};return {select(columns,options){countOnly=options?.head===true;return this;},eq(column,value){scopes[column]=value;if(column==='vin')vinFilter=value;if(column==='status')statusFilter=value;if(column==='dealership_id'&&value!=='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')throw Error('Unexpected dealership scope');return this;},order(){return this;},async range(start,end){if(window.__paginationFixture){window.__lastRange=[start,end];return {data:window.__paginationFixture.slice(start,end+1),error:null};}return {data:window.__mockDraft&&(!statusFilter||window.__mockDraft.status===statusFilter)?[{id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',...window.__mockDraft}]:[],error:null};},async limit(){return {data:window.__mockDraft?.vin===vinFilter?[{id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc'}]:[],error:null};},async insert(record){if(table!=='vehicles'||record.status!=='draft'||record.dealership_id!=='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')throw Error('Unexpected draft write');window.__mockDraft=record;window.__mockWrites=(window.__mockWrites||0)+1;return {error:null};},update(values){updateValues=values;return this;},async maybeSingle(){if(updateValues){if(table!=='vehicles'||scopes.id!=='cccccccc-cccc-4ccc-8ccc-cccccccccccc'||scopes.dealership_id!=='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'||scopes.status!=='draft')throw Error('Unsafe draft update scope');window.__mockDraft={...window.__mockDraft,...updateValues};return {data:{id:scopes.id},error:null};}return {data:{status:'trial',trial_started_at:new Date(Date.now()-86400000).toISOString(),trial_ends_at:new Date(Date.now()+150*86400000).toISOString(),trial_listing_limit:20},error:null};},then(resolve,reject){return Promise.resolve(countOnly?{count:3,error:null}:{data:[],error:null}).then(resolve,reject);}};}if(table!=='dealerships')throw Error('Unexpected mock table '+table);return {select(){return this;},eq(column,value){if(column!=='owner_user_id'||value!=='22222222-2222-4222-8222-222222222222')throw Error('Unexpected owner scope');return this;},async maybeSingle(){return {data:{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',legal_name:'Synthetic Motors',city:'Atlanta',state:'GA',status:location.search.includes('approved')?'approved':'pending',created_at:'2026-01-01T00:00:00Z'},error:null};}};},storage:{from(bucket){if(bucket!=='vehicle-photos')throw Error('Unexpected bucket');return {async list(){return {data:window.__mockObjects||[],error:null};},async upload(path,blob,options){if(!path.startsWith('cccccccc-cccc-4ccc-8ccc-cccccccccccc/')||blob.type!=='image/jpeg'||blob.size>524288||options.upsert!==false)throw Error('Unexpected upload');window.__mockObjects=[{name:path.split('/').pop()}];return {error:null};},async createSignedUrl(){return {data:{signedUrl:'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'},error:null};}};}},auth:{
    onAuthStateChange(cb){queueMicrotask(()=>cb('INITIAL_SESSION',null));return {data:{subscription:{unsubscribe(){}}}};},
    async getUser(){return {data:{user:window.__mockUser||null},error:null};},
    async signUp(args){window.__mockSignup=args.email;return {data:{},error:null};},
    async signInWithPassword(args){window.__mockLogin=args.email;if(args.password==='synthetic-valid-password'){window.__mockUser={id:'22222222-2222-4222-8222-222222222222',email:args.email};return {data:{user:window.__mockUser},error:null};}return {data:{},error:{message:'synthetic invalid credentials'}};}
   }};}
  `});
  return new URL(url).origin==='http://127.0.0.1:8765'?route.continue():route.abort();
 });
 await mock.goto('http://127.0.0.1:8765/dealer.html');
 // Initial signed-out render selects login; wait for actual module initialization.
 await mock.waitForFunction(()=>document.querySelector('#tab-login').getAttribute('aria-pressed')==='true' && !document.querySelector('#login').hidden, null, {timeout:10000}).catch(error=>{throw new Error('Initial auth render failed: '+pageErrors.join('; ')+' '+error.message);});
 await mock.locator('#login-email').fill('synthetic@example.test');
 await mock.locator('#login-password').fill('synthetic-password');
 await mock.locator('#login button[type=submit]').click();
 await mock.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Unable to sign in'));
 assert.equal(await mock.evaluate(()=>window.__mockLogin),'synthetic@example.test');
 assert.equal(await mock.locator('#inventory').isVisible(),false);
 await mock.locator('#tab-signup').click();
 await mock.locator('#signup-email').fill('synthetic@example.test');
 await mock.locator('#signup-password').fill('synthetic-password');
 await mock.locator('#signup button[type=submit]').click();
 await mock.waitForFunction(()=>document.querySelector('#notice').textContent.includes('email confirmation link'));
 assert.equal(await mock.evaluate(()=>window.__mockSignup),'synthetic@example.test');
 await mock.locator('#tab-login').click();
 await mock.locator('#login-email').fill('synthetic@example.test');
 await mock.locator('#login-password').fill('synthetic-valid-password');
 await mock.locator('#login button[type=submit]').click();
 await mock.waitForFunction(()=>document.querySelector('#application-result').textContent.includes('Pending review')&&!document.querySelector('#application-result').hidden);
 assert.equal(await mock.locator('#authenticated').isVisible(),true);
 assert.equal(await mock.locator('#user-email').textContent(),'synthetic@example.test');
 assert.equal(await mock.locator('#inventory').isVisible(),false);
 assert.equal(await mock.locator('#application').isVisible(),false);
 await mock.goto('http://127.0.0.1:8765/dealer.html?approved');
 await mock.waitForFunction(()=>document.querySelector('#tab-login').getAttribute('aria-pressed')==='true'&&!document.querySelector('#login').hidden);
 await mock.locator('#login-email').fill('synthetic@example.test');
 await mock.locator('#login-password').fill('synthetic-valid-password');
 await mock.locator('#login button[type=submit]').click();
 await mock.waitForFunction(()=>document.querySelector('#subscription-summary').textContent.includes('Available: 17'));
 assert.equal(await mock.locator('#inventory').isVisible(),true);
 assert.match(await mock.locator('#subscription-summary').textContent(),/Published: 3 \/ 20/);
 assert.match(await mock.locator('#subscription-summary').textContent(),/Founding dealership trial/);
 await mock.waitForFunction(()=>document.querySelector('#vehicle-list').textContent.includes('No vehicles match'));
 assert.equal(await mock.locator('#inventory-prev').isDisabled(),true);
 assert.equal(await mock.locator('#inventory-next').isDisabled(),true);
 async function fillDraft(){
 for(const [id,value] of Object.entries({'vehicle-vin':'1HGCM82633A004352','vehicle-year':'2003','vehicle-make':'Honda','vehicle-model':'Accord','vehicle-mileage':'120000','vehicle-price':'5000'}))await mock.locator('#'+id).fill(value);
 }
 await fillDraft();
 await mock.locator('#vehicle-submit').click();
 await mock.waitForFunction(()=>document.querySelector('#vehicle-notice').textContent.includes('Draft saved successfully'));
 await mock.waitForFunction(()=>document.querySelector('#vehicle-list').textContent.includes('2003 Honda Accord'));
 assert.equal(await mock.evaluate(()=>window.__mockDraft.status),'draft');
 assert.equal(await mock.evaluate(()=>window.__mockWrites),1);
 await fillDraft();
 await mock.locator('#vehicle-submit').click();
 await mock.waitForFunction(()=>document.querySelector('#vehicle-notice').textContent.includes('VIN already exists'));
 assert.equal(await mock.evaluate(()=>window.__mockWrites),1);
 await mock.getByRole('button',{name:'Edit draft details'}).click();
 await mock.locator('#vehicle-list').getByLabel('Asking price (USD)').fill('4750');
 await mock.locator('#vehicle-list').getByLabel('Mileage',{exact:true}).fill('121000');
 await mock.locator('#vehicle-list').getByLabel('Description').fill('Synthetic updated draft');
 await mock.getByRole('button',{name:'Save draft changes'}).click();
 await mock.waitForFunction(()=>document.querySelector('#vehicle-notice').textContent.includes('Draft changes saved'));
 await mock.waitForFunction(()=>document.querySelector('#vehicle-list').textContent.includes('$4,750'));
 assert.equal(await mock.evaluate(()=>window.__mockDraft.mileage),121000);
 assert.equal(await mock.evaluate(()=>window.__mockDraft.status),'draft');
 await mock.locator('#inventory-status-filter').selectOption('published');
 await mock.waitForFunction(()=>document.querySelector('#vehicle-list').textContent.includes('No vehicles match'));
 await mock.locator('#inventory-status-filter').selectOption('draft');
 await mock.waitForFunction(()=>document.querySelector('#vehicle-list').textContent.includes('2003 Honda Accord'));
 await mock.locator('#vehicle-vin').fill('1HGCM82633A004352');
 await mock.locator('#vehicle-make').fill('Manual make');
 await mock.locator('#vehicle-model').fill('');
 await mock.locator('#vehicle-year').fill('');
 await mock.locator('#decode-vin').click();
 await mock.waitForFunction(()=>document.querySelector('#decode-notice').textContent.includes('Review returned information'));
 assert.equal(await mock.locator('#vehicle-make').inputValue(),'Manual make');
 assert.equal(await mock.locator('#vehicle-model').inputValue(),'Accord');
 assert.equal(await mock.locator('#vehicle-year').inputValue(),'2003');
 await mock.locator('#vehicle-vin').fill('1HGCM82633A004353');
 await mock.locator('#decode-vin').click();
 await mock.waitForFunction(()=>document.querySelector('#decode-notice').textContent.includes('Enter vehicle details manually'));
 assert.equal(await mock.locator('#vehicle-make').inputValue(),'Manual make');
 assert.equal(await mock.evaluate(()=>window.__mockWrites),1);
 await mock.getByRole('button',{name:/Manage photographs for/}).click();
 await mock.waitForFunction(()=>document.querySelector('.photo-status').textContent.includes('0 of 10'));
 await mock.getByLabel('Select photographs').setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')});
 await mock.waitForFunction(()=>document.querySelector('.photo-feedback').textContent.includes('choose JPEG'));
 assert.equal(await mock.evaluate(()=>window.__mockPhotos?.length||0),0);
 await mock.getByLabel('Select photographs').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')});
 await mock.getByRole('button',{name:'Upload selected photographs'}).click();
 await mock.waitForFunction(()=>document.querySelector('.photo-status').textContent.includes('1 of 10'));
 assert.equal(await mock.evaluate(()=>window.__mockPhotos[0].is_primary),true);
 assert.equal(await mock.evaluate(()=>window.__mockObjects.length),1);
 await mock.getByRole('button',{name:'Close photograph manager'}).click();
 assert.equal(await mock.locator('.photo-manager').isVisible(),false);
 await mock.evaluate(()=>{window.__paginationFixture=Array.from({length:26},(_,i)=>({...window.__mockDraft,id:'synthetic-'+i,model:'Pagination '+(i+1)}));});
 await mock.locator('#inventory-status-filter').selectOption("");
 await mock.waitForFunction(()=>document.querySelector('#vehicle-list').textContent.includes('Pagination 25')&&!document.querySelector('#inventory-next').disabled);
 assert.deepEqual(await mock.evaluate(()=>window.__lastRange),[0,25]);
 assert.equal(await mock.locator('#inventory-prev').isDisabled(),true);
 assert.equal(await mock.locator('#vehicle-list').textContent().then(t=>t.includes('Pagination 26')),false);
 await mock.locator('#inventory-next').click();
 await mock.waitForFunction(()=>document.querySelector('#vehicle-list').textContent.includes('Pagination 26')&&document.querySelector('#inventory-next').disabled);
 assert.deepEqual(await mock.evaluate(()=>window.__lastRange),[25,50]);
 await mock.locator('#inventory-prev').click();
 await mock.waitForFunction(()=>document.querySelector('#vehicle-list').textContent.includes('Pagination 25')&&document.querySelector('#inventory-prev').disabled);
 assert.deepEqual(await mock.evaluate(()=>window.__lastRange),[0,25]);
 assert.deepEqual(pageErrors,[]);
 await mock.close();
 const admin=await browser.newPage();
 const adminErrors=[];
 admin.on('pageerror',error=>{adminErrors.push(error.message);console.error('Admin page error:',error.message);});
 await admin.route('**/*',route=>{
  const url=route.request().url();
  if(url==='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')return route.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:`
   const callbacks=[];
   export function createClient(){window.__adminReady=true;return {
    auth:{async getUser(){return {data:{user:window.__adminUser||null},error:null};},async signInWithPassword(args){window.__adminUser={id:'synthetic-admin',email:args.email};window.__allowed=args.email==='admin@example.test';callbacks.forEach(cb=>cb('SIGNED_IN',{user:window.__adminUser}));return {error:null};},async signOut(){window.__adminUser=null;window.__allowed=false;callbacks.forEach(cb=>cb('SIGNED_OUT',null));return {error:null};},onAuthStateChange(cb){callbacks.push(cb);return {data:{subscription:{unsubscribe(){}}}};}},
    async rpc(name){if(name==='is_auto_club_admin')return {data:window.__allowed===true,error:null};if(name==='reject_dealership_document'&&window.__allowed){const args=arguments[1];const doc=window.__docs.find(d=>d.id===args.p_document_id);if(!doc||doc.review_status!=='pending'||args.p_reason.length<15)throw Error('Invalid rejection');Object.assign(doc,{review_status:'rejected',rejection_reason:args.p_reason});window.__docWrites++;return {error:null};}if(name==='review_dealership'&&window.__allowed){const args=arguments[1];window.__approvalCalls=(window.__approvalCalls||0)+1;if(args.p_dealership_id!=='synthetic-dealer'||args.p_status!=='approved'||args.p_license_verified!==true||!args.p_review_notes||!window.__docs.every(d=>d.review_status==='verified'))throw Error('Unsafe approval');window.__dealerApproved=true;return {error:null};}if(name==='review_vehicle_photo'&&window.__allowed){const args=arguments[1];if(args.p_photo_id!=='synthetic-photo'||args.p_status!=='approved'||!args.p_review_notes)throw Error('Invalid photo review');window.__photoApproved=true;window.__photoReviewCalls=(window.__photoReviewCalls||0)+1;return {error:null};}if(name==='review_vehicle'&&window.__allowed){const args=arguments[1];if(args.p_vehicle_id!=='synthetic-vehicle'||args.p_status!=='published'||!args.p_review_notes||!window.__photoApproved)throw Error('Unsafe publication');window.__published=true;window.__publicationCalls=(window.__publicationCalls||0)+1;return {error:null};}throw Error('Unexpected admin RPC '+name);},
    from(table){if(!window.__allowed)throw Error('Unauthorized table access');if(table==='vehicles')return {select(){return this;},order(){return this;},async limit(){return {data:[{id:'synthetic-vehicle',dealership_id:'synthetic-dealer',vin:'1HGCM82633A004352',year:2003,make:'Honda',model:'Accord',status:window.__published?'published':'pending_review',created_at:'2026-01-01T00:00:00Z'}],error:null};}};if(table==='vehicle_photos')return {select(){return this;},eq(key,value){if(key!=='vehicle_id'||value!=='synthetic-vehicle')throw Error('Invalid photo scope');return this;},async order(){return {data:[{id:'synthetic-photo',vehicle_id:'synthetic-vehicle',storage_path:'synthetic/photo.jpg',display_order:1,is_primary:true,status:window.__photoApproved?'approved':'pending'}],error:null};}};if(table==='dealerships')return {select(){return this;},order(){return this;},async in(key,ids){if(key!=='id'||ids[0]!=='synthetic-dealer')throw Error('Invalid dealer scope');return {data:[{id:'synthetic-dealer',legal_name:'Synthetic Admin Motors',status:'approved'}],error:null};},async limit(){window.__adminReads=(window.__adminReads||0)+1;return {data:[{id:'synthetic-dealer',legal_name:'Synthetic Admin Motors',status:window.__dealerApproved?'approved':'pending',created_at:'2026-01-01T00:00:00Z'}],error:null};}};if(table==='dealership_documents'){let scope={},values=null;return {select(){return this;},eq(key,value){scope[key]=value;return this;},async order(){if(scope.dealership_id!=='synthetic-dealer')throw Error('Unexpected document scope');return {data:window.__docs||[],error:null};},update(v){values=v;return this;},async single(){const doc=window.__docs.find(d=>d.id===scope.id);if(!doc)throw Error('Missing document');if(values){if(scope.is_current!==true||scope.review_status!=='pending'||doc.review_status!=='pending'||values.verified_by!=='synthetic-admin'||values.verification_notes.length<15)throw Error('Unsafe verification');Object.assign(doc,values,{review_status:'verified'});window.__docWrites++;}return {data:doc,error:null};}};}throw Error('Unexpected admin table '+table);}
   };}
  `});
  return new URL(url).origin==='http://127.0.0.1:8765'?route.continue():route.abort();
 });
 await admin.goto('http://127.0.0.1:8765/admin.html');
 await admin.waitForFunction(()=>window.__adminReady===true);
 assert.equal(await admin.locator('#dashboard').isVisible(),false);
 async function adminLogin(email){await admin.locator('#email').fill(email);await admin.locator('#password').fill('synthetic-password');await admin.locator('#login button[type=submit]').click();}
 await adminLogin('dealer@example.test');
 await admin.waitForFunction(()=>document.querySelector('#notice').textContent.includes('not authorized'));
 assert.equal(await admin.locator('#dashboard').isVisible(),false);
 assert.equal(await admin.evaluate(()=>window.__adminReads||0),0);
 await admin.evaluate(()=>{window.__docWrites=0;window.__docs=['formation','dealer_license'].map(type=>({id:'synthetic-'+type,document_type:type,storage_path:'synthetic/'+type+'.pdf',original_filename:type+'.pdf',uploaded_at:'2026-01-01T00:00:00Z',review_status:'pending',version_number:1,is_current:true}));});
 await adminLogin('admin@example.test');
 await admin.waitForFunction(()=>document.querySelector('#applications').textContent.includes('Synthetic Admin Motors'));
 assert.equal(await admin.locator('#dashboard').isVisible(),true);
 assert.equal(await admin.locator('#admin-email').textContent(),'admin@example.test');
 assert.equal(await admin.locator('#applications').getByRole('button',{name:'Approve',exact:true}).isDisabled(),true);
 const docs=admin.locator('#document-review-panel');
 await admin.waitForFunction(()=>document.querySelector('#doc-review-list').textContent.includes('Document verification incomplete'));
 const formation=docs.locator('section').filter({has:admin.getByRole('heading',{name:'Business formation document',exact:true})});
 const license=docs.locator('section').filter({has:admin.getByRole('heading',{name:'Dealership license',exact:true})});
 await formation.getByRole('button',{name:'Mark document verified'}).click();
 await admin.waitForFunction(()=>document.querySelector('#doc-review-notice').textContent.includes('at least 15'));
 await formation.locator('textarea').fill('Synthetic official record verification');
 await formation.getByRole('button',{name:'Mark document verified'}).click();
 await admin.waitForFunction(()=>document.querySelector('#doc-review-notice').textContent.includes('Confirm independent verification'));
 assert.equal(await admin.evaluate(()=>window.__docWrites),0);
 await formation.getByRole('checkbox').check();
 admin.once('dialog',dialog=>dialog.accept());
 await formation.getByRole('button',{name:'Mark document verified'}).click();
 await admin.waitForFunction(()=>document.querySelector('#doc-review-list').textContent.includes('Status: Verified'));
 assert.equal(await admin.evaluate(()=>window.__docWrites),1);
 await license.locator('textarea').fill('Synthetic license record does not match');
 admin.once('dialog',dialog=>dialog.accept());
 await license.getByRole('button',{name:'Reject document'}).click();
 await admin.waitForFunction(()=>document.querySelector('#doc-review-list').textContent.includes('Awaiting corrected document submission'));
 assert.equal(await admin.evaluate(()=>window.__docWrites),2);
 assert.match(await docs.textContent(),/Document verification incomplete/);
 const application=admin.locator('#applications');
 await application.getByRole('checkbox').check();
 await application.locator('textarea').fill('Synthetic independent license and legal identity verification');
 admin.once('dialog',dialog=>dialog.accept());
 await application.getByRole('button',{name:'Approve',exact:true}).click();
 await admin.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Approval blocked'));
 assert.equal(await admin.evaluate(()=>window.__approvalCalls||0),0);
 await admin.evaluate(()=>{const doc=window.__docs.find(d=>d.document_type==='dealer_license');Object.assign(doc,{review_status:'pending',version_number:2,original_filename:'corrected-license.pdf',rejection_reason:null});});
 await docs.getByRole('button',{name:'Refresh document reviews'}).click();
 await license.locator('textarea').fill('Synthetic corrected license independently verified');
 await license.getByRole('checkbox').check();
 admin.once('dialog',dialog=>dialog.accept());
 await license.getByRole('button',{name:'Mark document verified'}).click();
 await admin.waitForFunction(()=>document.querySelector('#doc-review-list').textContent.includes('Document verification requirements satisfied'));
 admin.once('dialog',dialog=>dialog.accept());
 await application.getByRole('button',{name:'Approve',exact:true}).click();
 await admin.waitForFunction(()=>document.querySelector('#notice').textContent.includes('changed to approved'));
 assert.equal(await admin.evaluate(()=>window.__approvalCalls),1);
 await admin.waitForFunction(()=>document.querySelector('#applications .pill').textContent==='approved');
 await admin.locator('#logout').click();
 await admin.waitForFunction(()=>document.querySelector('#dashboard').hidden);
 assert.equal(await admin.locator('#applications').textContent(),'');
 assert.equal(await admin.locator('#admin-email').textContent(),'');
 assert.deepEqual(adminErrors,[]);
 await admin.goto('http://127.0.0.1:8765/vehicle-review.html');
 await admin.waitForFunction(()=>window.__adminReady===true);
 await adminLogin('admin@example.test');
 await admin.waitForFunction(()=>document.querySelector('#vehicles').textContent.includes('Approved primary photograph required'));
 const vehicle=admin.locator('#vehicles > article');
 const publish=vehicle.getByRole('button',{name:'Publish',exact:true});
 const photo=vehicle.locator('.admin-photo-card');
 await vehicle.getByLabel('Vehicle review notes (required for every decision)').fill('Synthetic vehicle details independently checked');
 assert.equal(await publish.isDisabled(),true);
 assert.equal(await photo.getByRole('button',{name:'Approve photograph'}).isDisabled(),true);
 await photo.locator('textarea').fill('Synthetic primary photograph reviewed');
 admin.once('dialog',dialog=>dialog.accept());
 await photo.getByRole('button',{name:'Approve photograph'}).click();
 await admin.waitForFunction(()=>document.querySelector('#vehicles').textContent.includes('Approved primary photograph recorded'));
 assert.equal(await admin.evaluate(()=>window.__photoReviewCalls),1);
 await vehicle.getByLabel('Vehicle review notes (required for every decision)').fill('Synthetic publication review complete');
 assert.equal(await publish.isDisabled(),false);
 admin.once('dialog',dialog=>dialog.accept());
 await publish.click();
 await admin.waitForFunction(()=>document.querySelector('#vehicles .pill').textContent==='published');
 assert.equal(await admin.evaluate(()=>window.__publicationCalls),1);
 await admin.locator('#logout').click();
 await admin.waitForFunction(()=>document.querySelector('#dashboard').hidden);
 assert.equal(await admin.locator('#vehicles').textContent(),'');
 assert.deepEqual(adminErrors,[]);
 await admin.close();
 console.log('PASS: isolated dealer markup, keyboard skip link and narrow viewport smoke checks');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
