import { documentsReady } from './dealer-document-readiness.mjs';
import { subscriptionEntitlement } from './subscription-entitlement.mjs';
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
// Use only the browser-safe publishable key for THIS Auto Club Supabase project.
// Never put a service_role or sb_secret_ key in browser code.
const PROJECT_URL = 'https://nxlovetjigddieykrzny.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_jGV44_1rCOu4IyA-ZEcjFQ_WoMWq9HJ';
const el = (id) => document.getElementById(id);
const notice = (msg) => { el('notice').textContent = msg; };
const configured = PUBLISHABLE_KEY.startsWith('sb_publishable_') || PUBLISHABLE_KEY.startsWith('eyJ');
const client = configured ? createClient(PROJECT_URL, PUBLISHABLE_KEY) : null;
if (!configured) notice('Setup needed: add your Supabase publishable key to admin.js before uploading.');
function node(tag, text, className) { const n = document.createElement(tag); if (text !== undefined) n.textContent = String(text ?? ''); if(className)n.className=className;return n; }
function detail(parent, label, value) { const d=node('div');d.append(node('strong',label),node('span',value ?? 'Not supplied'));parent.append(d); }
let accessGeneration=0, adminUserId=null, refreshSequence=0;
function setLoggedIn(user) { adminUserId=user?.id||null;el('login-panel').hidden=!!user;el('dashboard').hidden=!user; if(user)el('admin-email').textContent=user.email||'';else{el('admin-email').textContent='';el('applications').replaceChildren();el('dashboard').querySelectorAll('[role=status]').forEach(n=>{if(n.textContent.startsWith('Subscription:'))n.textContent='Subscription details not loaded.';});} }
async function refresh() {
  if(!client||!adminUserId)return;
  const token=accessGeneration, request=++refreshSequence, owner=adminUserId;
  const active=()=>token===accessGeneration&&request===refreshSequence&&owner===adminUserId;
  const auth=await client.auth.getUser(), role=await client.rpc('is_auto_club_admin');
  if(!active())return;
  if(auth.error||auth.data?.user?.id!==owner||role.error||role.data!==true){accessGeneration++;setLoggedIn(null);notice('Administrator authorization could not be confirmed.');return;}
  const {data,error}=await client.from('dealerships').select('id,legal_name,contact_name,email,phone,city,state,dealer_license_number,status,created_at').order('created_at',{ascending:false}).limit(100);
  if(!active())return;
  if(error){notice('Unable to load applications. Check administrator permissions.');return;}
  const list=el('applications');list.replaceChildren();
  if(!data.length){list.append(node('p','No applications found.'));return;}
  for(const d of data){
    const card=node('article',undefined,'application');
    card.append(node('h3',d.legal_name),node('span',d.status,'pill'));
    const meta=node('div',undefined,'meta');
    detail(meta,'Contact',d.contact_name);detail(meta,'Email',d.email);detail(meta,'Phone',d.phone);detail(meta,'City / State',[d.city,d.state].filter(Boolean).join(', '));detail(meta,'License number',d.dealer_license_number);detail(meta,'Submitted',new Date(d.created_at).toLocaleString());card.append(meta);const subscriptionInfo=node('p','Subscription details not loaded.');subscriptionInfo.setAttribute('role','status');const subscriptionButton=node('button','View subscription','secondary');subscriptionButton.type='button';subscriptionButton.onclick=()=>showSubscription(d.id,subscriptionInfo,subscriptionButton);card.append(subscriptionButton,subscriptionInfo);
    const verify=node('div',undefined,'verify');const checkbox=node('input');checkbox.type='checkbox';checkbox.id='verified-'+d.id;
    const label=node('label','I independently verified this dealership’s active license and legal identity. This is not a test application.');label.htmlFor=checkbox.id;verify.append(checkbox,label);card.append(verify);
    const notesBox=node('div',undefined,'review-notes');const notesLabel=node('label','Review notes (required for every decision)');const notes=node('textarea');notes.id='notes-'+d.id;notes.maxLength=2000;notes.placeholder='Document the verification source and date, or explain the rejection / suspension.';notesLabel.htmlFor=notes.id;notesBox.append(notesLabel,notes);card.append(notesBox);
    const actions=node('div',undefined,'actions');const buttons=[];
    const updateButtons=()=>{for(const [btn,status] of buttons){btn.disabled=(status==='approved'&&!checkbox.checked)||!notes.value.trim();}};
    for(const [status,title,cls] of [['approved','Approve',''],['rejected','Reject','danger'],['suspended','Suspend','secondary'],['pending','Set pending','secondary']]){
      const btn=node('button',title,cls);btn.type='button';buttons.push([btn,status]);
      btn.addEventListener('click',async()=>{
        const reviewNotes=notes.value.trim();
        if(!reviewNotes){notice('Review notes are required.');notes.focus();return;}
        if(status==='approved'&&!checkbox.checked){notice('Independent license verification is required before approval.');return;}
        if(!confirm(`Change ${d.legal_name} to ${status}? This decision will be recorded.`))return;
        for(const [b] of buttons)b.disabled=true;
        const auth=await client.auth.getUser(), role=await client.rpc('is_auto_club_admin');
        if(!active())return;
        if(auth.error||auth.data?.user?.id!==owner||role.error||role.data!==true){accessGeneration++;setLoggedIn(null);notice('Administrator authorization could not be confirmed.');return;}
        if(status==='approved'){
          try{
            const docs=await client.from('dealership_documents').select('document_type,is_current,review_status,verified_at,verified_by').eq('dealership_id',d.id).order('version_number',{ascending:false});
            if(!active())return;
            if(docs.error||!documentsReady(docs.data,['formation','dealer_license'])){notice('Approval blocked: both current documents must be independently verified.');updateButtons();return;}
          }catch{if(active()){notice('Approval blocked: document verification could not be confirmed.');updateButtons();}return;}
        }
        if(!active())return;
        const {error}=await client.rpc('review_dealership',{p_dealership_id:d.id,p_status:status,p_license_verified:checkbox.checked,p_review_notes:reviewNotes});
        if(!active())return;
        if(error){notice(`Update failed: ${error.message}`);updateButtons();return;}
        notice(`Decision recorded: ${d.legal_name} changed to ${status}.`);await refresh();
      });actions.append(btn);
    }
    checkbox.addEventListener('change',updateButtons);notes.addEventListener('input',updateButtons);updateButtons();
    card.append(actions);list.append(card);
  }
}
async function checkAccess(){if(!client)return;const token=++accessGeneration;setLoggedIn(null);const {data:{user},error}=await client.auth.getUser();if(token!==accessGeneration)return;if(error||!user){setLoggedIn(null);return;}const {data,error:roleError}=await client.rpc('is_auto_club_admin');if(token!==accessGeneration)return;if(roleError||data!==true){setLoggedIn(null);notice('This account is not authorized as a NEWGIGZ Auto Club administrator.');await client.auth.signOut();return;}setLoggedIn(user);await refresh();}
el('login').addEventListener('submit',async(e)=>{e.preventDefault();if(!client)return;notice('Signing in...');const {error}=await client.auth.signInWithPassword({email:el('email').value.trim(),password:el('password').value});if(error){notice('Unable to sign in. Check your credentials.');return;}notice('');await checkAccess();});
el('refresh').addEventListener('click',refresh);
el('logout').addEventListener('click',async()=>{accessGeneration++;setLoggedIn(null);if(client)await client.auth.signOut();notice('Signed out.');});
if(client){client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){accessGeneration++;setLoggedIn(null);}});checkAccess();}

async function showSubscription(dealerId, output, button){
 if(button.disabled)return;
 button.disabled=true;output.textContent='Loading subscription...';
 try{
  const auth=await client.auth.getUser(), role=await client.rpc('is_auto_club_admin');
  if(auth.error||!auth.data?.user||role.error||role.data!==true)throw Error('Unauthorized');
  const [sub,usage]=await Promise.all([
   client.from('dealership_subscriptions').select('status,trial_started_at,trial_ends_at,trial_listing_limit,paid_started_at,paid_ends_at,paid_listing_limit').eq('dealership_id',dealerId).maybeSingle(),
   client.from('vehicles').select('id',{count:'exact',head:true}).eq('dealership_id',dealerId).eq('status','published')
  ]);
  const latest=await client.auth.getUser();
  if(!output.isConnected||el('dashboard').hidden||latest.error||latest.data?.user?.id!==auth.data.user.id)return;
  if(sub.error||usage.error||!sub.data||!Number.isSafeInteger(usage.count))throw Error('Unavailable');
  const result=subscriptionEntitlement(sub.data,usage.count);
  output.textContent='Subscription: '+sub.data.status+' | Published: '+usage.count+' | '+(result.eligible?'Limit: '+result.limit+' | Remaining: '+result.remaining+' | Ends: '+new Date(result.endsAt).toLocaleString():result.reason.replaceAll('_',' '));
 }catch{if(output.isConnected&&!el('dashboard').hidden)output.textContent='Subscription information unavailable. Check administrator permissions.';}
 finally{button.disabled=false;}
}
