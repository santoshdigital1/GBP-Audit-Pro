'use strict';
const $=s=>document.querySelector(s), E=Core.esc;
const stateKey='gbpAuditProV1';
let db={profiles:[],selectedId:'',rank:[],seo:null}, page='overview', draft=null, noticeTimer;
const pages={overview:'Workspace',audit:'Business profile',compare:'Competitor analysis',reviews:'Reputation',seo:'Local website SEO',rank:'Local visibility',tools:'Marketing tools',reports:'Data & reports'};
const $content=$('#content');
function selected(){return db.profiles.find(p=>p.id===db.selectedId)||null;}
async function persist(){await chrome.storage.local.set({[stateKey]:db});}
function msg(text,error=false){const el=$('#notice');el.textContent=text;el.hidden=false;el.className=error?'error':'';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,7000);}
function heading(title,sub=''){return '<h1>'+E(title)+'</h1>'+(sub?'<p class="sub">'+E(sub)+'</p>':'');}
function btn(action,label,style='secondary'){return '<button type="button" class="'+style+'" data-action="'+action+'">'+E(label)+'</button>';}
function metric(value,label){return '<div class="metric"><strong>'+E(value)+'</strong><span>'+E(label)+'</span></div>';}
function pill(state){const labels={yes:['ok','Present'],no:['bad','Confirmed missing'],unknown:['','Not verified'],na:['','N/A']};const [c,l]=labels[state]||labels.unknown;return '<span class="pill '+c+'">'+l+'</span>';}
function field(name,label,value='',placeholder='',type='text',wide=false,extra=''){return '<label class="field'+(wide?' full':'')+'">'+E(label)+'<input name="'+E(name)+'" type="'+type+'" value="'+E(value)+'" placeholder="'+E(placeholder)+'" '+extra+'></label>';}
function textarea(name,label,value='',placeholder='',wide=true){return '<label class="field'+(wide?' full':'')+'">'+E(label)+'<textarea name="'+E(name)+'" placeholder="'+E(placeholder)+'" rows="3">'+E(value)+'</textarea></label>';}
function profilePicker(label='Business',id='profileSelect'){
  return '<label class="field">'+E(label)+'<select id="'+id+'">'+(db.profiles.length?db.profiles.map(p=>'<option value="'+E(p.id)+'" '+(p.id===db.selectedId?'selected':'')+'>'+E(p.name)+'</option>').join(''):'<option value="">No saved profiles</option>')+'</select></label>';
}
function score(p){const a=Core.audit(p);return a.score===null?'—':a.score+'%';}
function dateText(d){try{return new Date(d).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});}catch{return d;}}
function setPage(next,{preserveDraft=false}={}){if(page==='audit'&&draft&&next!=='audit'&&!preserveDraft)readAudit();page=next;render();$('main').scrollTop=0;}
function render(){
  $('#crumb').textContent=pages[page].toUpperCase();
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
  const views={overview, audit:auditPage,compare:comparePage,reviews:reviewsPage,seo:seoPage,rank:rankPage,tools:toolsPage,reports:reportsPage};
  $content.innerHTML=views[page]();
}
function overview(){
  const p=selected(),a=p?Core.audit(p):null;
  return heading('Local SEO workspace','Audit listings, compare competitors and organise your client reports.')+
    '<div class="hero"><h2>Audit a Google Business Profile</h2><p>Open one business in Google Maps or Search. Capture visible details, verify them, then save your audit.</p><div class="row">'+btn('capture','Capture profile','primary')+btn('new','Enter manually')+'</div></div>'+
    '<div class="metric-grid">'+metric(db.profiles.length,'Saved businesses')+metric(p?score(p):'—','Selected audit score')+metric(a&&a.coverage!==null?a.coverage+'%':'—','Audit coverage')+'</div>'+
    '<div class="card"><div class="between"><h2>Saved profiles</h2><span class="badgecount">'+db.profiles.length+' records</span></div>'+
    (db.profiles.length?db.profiles.slice().reverse().map(p=>'<div class="profileline"><div class="avatar">'+E(p.name.charAt(0).toUpperCase())+'</div><div class="grow"><strong>'+E(p.name)+'</strong><small>'+E([p.category,p.rating?('★ '+p.rating):'',p.reviewCount? p.reviewCount+' reviews':''].filter(Boolean).join(' · ')||'Manual record')+'</small></div><span class="pill">'+score(p)+'</span><button class="small secondary" data-open="'+E(p.id)+'">Open</button></div>').join(''):'<div class="empty">No profiles saved yet. Capture your first listing or enter the business details manually.</div>')+'</div>';
}
function auditPage(){
  if(!draft)draft=selected()?structuredClone(selected()):Core.normalizeProfile();
  const p=draft,a=Core.audit(p);
  const values=[
    field('name','Business name',p.name,'e.g. City Dental Clinic','text',true,'required maxlength="200"'),
    field('category','Primary category',p.category,'e.g. Dental clinic'),field('phone','Phone number',p.phone,'Include country code','tel'),
    field('address','Address / service area',p.address,'Street, city, PIN code','text',true),
    field('website','Website URL',p.website,'https://example.com','url'),field('appointment','Appointment URL',p.appointment,'https://…','url'),
    field('rating','Google rating',p.rating,'0–5','number',false,'min="0" max="5" step="0.1"'),field('reviewCount','Total Google reviews',p.reviewCount,'e.g. 125','number',false,'min="0" step="1"'),
    field('hours','Business hours',p.hours,'e.g. Mon–Sat 9 AM–6 PM','text',true),
    textarea('description','Business description',p.description,'Visible profile description'),
    field('mapsUrl','Google Maps URL',p.mapsUrl,'https://www.google.com/maps/…','url',true),
    field('placeId','Verified Place ID',p.placeId,'If available'),field('cid','CID',p.cid,'If available'),
    textarea('notes','Audit notes',p.notes,'Follow-up priorities, corrections or client observations')
  ].join('');
  const checkRows=Core.checks.map(([key,label,prop])=>{
    const has=prop&&p[prop];const val=has?'yes':p.status?.[key]||'unknown';
    return '<div class="check-row"><span class="checktext">'+E(label)+'</span><select aria-label="'+E(label)+' verification" name="check_'+key+'" '+(has?'data-detected="true"':'')+'><option value="unknown" '+(val==='unknown'?'selected':'')+'>Not verified</option><option value="yes" '+(val==='yes'?'selected':'')+'>Present</option><option value="no" '+(val==='no'?'selected':'')+'>Confirmed missing</option><option value="na" '+(val==='na'?'selected':'')+'>Not applicable</option></select></div>';
  }).join('');
  return heading('Profile audit','Review the details and confirm any missing fields before saving.')+
    '<div class="row">'+btn('capture','Capture current profile','primary')+btn('new','New profile')+(db.profiles.length?btn('loadSelected','Edit selected'):'')+'</div>'+
    (db.profiles.length?'<div class="sectionspace">'+profilePicker('Saved profile (switch selection)')+'</div>':'')+
    '<div class="metric-grid">'+metric(a.score===null?'—':a.score+'%','Confirmed completeness')+metric(a.coverage===null?'—':a.coverage+'%','Coverage')+metric(a.no,'Confirmed gaps')+'</div>'+
    '<p class="hint">Source: '+E(p.source)+' · Score excludes unverified and not-applicable items. It is not a Google ranking score.</p>'+
    '<form id="auditForm"><div class="card"><h2>Business information</h2><div class="grid">'+values+'</div><p class="hint">Blank fields mean not detected, not necessarily missing. Save before closing the popup. Extract IDs from a Maps URL using Link tools.</p></div>'+
    '<div class="card"><h2>Verification checklist</h2><p class="hint">Populated fields count as present. Clear a field before marking it missing; confirm other items yourself.</p>'+checkRows+'</div>'+
    '<div class="formactions">'+btn('refreshScore','Refresh score')+'<button type="submit" class="primary">Save profile &amp; audit</button></div></form>';
}
function readAudit(){
  const f=$('#auditForm');if(!f||!draft)return;
  const data=new FormData(f),p={...draft,status:{...draft.status}};
  for(const key of Core.fields)p[key]=data.get(key)||'';
  for(const [key,,prop] of Core.checks){
    const ui=f.elements['check_'+key],val=ui?.value||'unknown';
    // A field originally detected as present should revert to unknown when cleared
    // unless the user explicitly changes its selection.
    p.status[key]=val==='yes'&&ui?.dataset.detected==='true'&&prop&&!p[prop]?'unknown':val;
  }
  draft=p;
}
function comparePage(){
  const rows=db.profiles;
  const table=rows.length?'<div class="tablewrap"><table><thead><tr><th>Business</th><th>★ Rating</th><th>Reviews</th><th>Website</th><th>Score</th><th>Coverage</th></tr></thead><tbody>'+rows.map(p=>{const a=Core.audit(p);return '<tr><td><strong>'+E(p.name)+'</strong><br><span class="mini">'+E(p.category||'Category unverified')+'</span></td><td>'+E(p.rating||'—')+'</td><td>'+E(p.reviewCount||'—')+'</td><td>'+pill(a.items.find(i=>i.key==='website').state)+'</td><td>'+score(p)+'</td><td>'+E(a.coverage===null?'—':a.coverage+'%')+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="empty">Save at least two profiles to compare competitors.</div>';
  const known=rows.filter(p=>p.reviewCount!==''),max=known.length?Math.max(...known.map(p=>Number(p.reviewCount)),1):1;
  return heading('Competitor comparison','Compare your saved, individually captured or manually entered businesses.')+
    '<div class="row">'+btn('capture','Capture another business','primary')+btn('new','Add manually')+btn('exportProfiles','Export CSV')+'</div><div class="card"><h2>Profile comparison</h2>'+table+'<p class="hint">Scores use confirmed items only; compare coverage before drawing conclusions. Unknown ratings and review counts are left blank.</p></div>'+
    (known.length?'<div class="card"><h2>Review volume</h2>'+known.slice().sort((a,b)=>Number(b.reviewCount)-Number(a.reviewCount)).map(p=>'<div class="between"><strong class="checktext">'+E(p.name)+'</strong><span>'+E(p.reviewCount)+'</span></div><div class="bar"><span style="width:'+Math.round(Number(p.reviewCount)/max*100)+'%"></span></div>').join('')+'</div>':'')+
    (rows.length?'<div class="card"><h2>Confirmed gaps</h2>'+rows.map(p=>'<div class="profileline"><div class="grow"><strong>'+E(p.name)+'</strong><small>'+E(Core.audit(p).items.filter(i=>i.state==='no').map(i=>i.label).join(', ')||'No confirmed gaps; inspect coverage.')+'</small></div><button class="small secondary" data-open="'+E(p.id)+'">Audit</button></div>').join('')+'</div>':'');
}
function reviewsPage(){
  const p=selected();const r=Core.reviewStats(p?.reviews||[]);const content=(p?.reviews||[]).map(x=>[x.stars,x.reply,x.note||''].join(' | ')).join('\n');
  return heading('Review analysis','Analyse a manually entered, anonymised sample of reviews.')+'<div class="card">'+profilePicker()+
    (p?'<div class="metric-grid">'+metric(p.rating||'—','Google rating')+metric(p.reviewCount||'—','Total Google reviews')+metric(r.count,'Sample size')+'</div><div class="metric-grid">'+metric(r.avg??'—','Sample average')+metric(r.response===null?'—':r.response+'%','Sample reply rate')+metric(r.observed,'Reply status known')+'</div>':'<p class="hint">Save a profile first.</p>')+'</div>'+
    (p?'<div class="card"><h2>Sample rating distribution</h2>'+r.dist.map((n,i)=>({n,i})).reverse().map(({n,i})=>'<div class="between"><span>'+E(i+1)+' ★</span><span>'+n+'</span></div><div class="bar"><span style="width:'+(r.count?Math.round(n/r.count*100):0)+'%"></span></div>').join('')+
    (r.keywords.length?'<h3 class="sectionspace">Frequent words in your notes</h3><div class="taglist">'+r.keywords.map(([w,n])=>'<span>'+E(w)+' ('+n+')</span>').join('')+'</div>':'')+'</div><form id="reviewForm" class="card"><h2>Review sample</h2><div class="row">'+btn('captureReviews','Capture visible review stars','secondary')+'</div><p class="hint">Optional: open the selected business’s Reviews tab in Maps first. Only visible star ratings and explicit owner-reply labels are captured; verify before saving.</p><p class="hint">One review per line: rating | yes/no/unknown (owner response) | optional anonymised service note. Do not include names, contact details or patient information.</p>'+textarea('sample','Sample entries',content,'5 | yes | friendly reception\n3 | no | waiting time\n4 | unknown | appointment')+'<div class="formactions">'+btn('exportReviews','Export sample')+'<button class="primary">Save sample</button></div><p class="hint">Sample statistics do not represent every Google review and are not a sentiment analysis.</p></form>':'');
}
function seoPage(){
  const s=db.seo,p=selected();
  const item=(label,pass,detail)=>'<div class="check-row"><div class="checktext"><b>'+E(label)+'</b><small>'+E(detail)+'</small></div><span class="pill '+(pass===true?'ok':pass===false?'warn':'')+'">'+(pass===true?'Detected':pass===false?'Review':'Unknown')+'</span></div>';
  if(!s)return heading('Website SEO audit','Inspect the currently open business website. No crawling or remote requests.')+'<div class="hero"><h2>Check a website page</h2><p>Open the client website in Chrome, invoke this extension there, then run the page audit.</p>'+btn('scanSeo','Scan current website','primary')+'</div>';
  const phonematch=p?.phone?Core.phoneMatch(p.phone,s.phones):null;
  const norm=x=>String(x||'').toLowerCase().replace(/[\p{P}\s]/gu,'');
  const nameMatch=p?.name&&s.names.length?s.names.some(n=>norm(n)===norm(p.name)):null;
  const addrMatch=p?.address&&s.addresses.length?s.addresses.some(n=>norm(n)===norm(p.address)):null;
  return heading('Website SEO audit','A snapshot of the page loaded in Chrome, not the whole domain.')+
    '<div class="row">'+btn('scanSeo','Scan current website','primary')+btn('exportSeo','Export CSV')+'</div><div class="card"><h2>Page scanned</h2><div class="output">'+E(s.url)+'</div><p class="hint">'+E(dateText(s.scannedAt))+'</p>'+
    item('HTTPS',s.https,s.https?'Secure URL':'Page uses HTTP')+
    item('Page title',!!s.title,s.title?s.title+' ('+s.title.length+' chars)':'Not detected')+
    item('Meta description',!!s.description,s.description?s.description+' ('+s.description.length+' chars)':'Not detected')+
    item('Visible H1',s.h1.length===1,s.h1.length?s.h1.join(' | ')+' ('+s.h1.length+')':'No visible H1')+
    item('Canonical',!!s.canonical,s.canonical||'No canonical element detected')+
    item('Indexing directive',!/\bnoindex\b/i.test(s.robots),s.robots||'No robots meta detected; headers/index status not checked')+
    item('Mobile viewport',!!s.viewport,s.viewport||'No viewport meta')+
    item('Document language',!!s.language,s.language||'No lang attribute')+
    item('Image alt attributes',s.missingAlt===0,s.missingAlt+' of '+s.imageCount+' images lack an alt attribute; empty alt may be intentional')+'</div>'+
    '<div class="card"><h2>Local SEO signals</h2>'+profilePicker('Compare NAP with saved profile')+
    item('Recognised local-business schema',s.localTypes.length>0,s.localTypes.join(', ')||'No recognised local-business type detected (heuristic)')+
    item('JSON-LD validity',s.jsonLd?s.invalidJsonLd===0:null,s.jsonLd+' blocks; '+s.invalidJsonLd+' could not be parsed')+
    item('Phone signal',s.phones.length>0,s.phones.join(' · ')||'No visible tel link or recognised schema phone')+
    item('Address signal',s.addresses.length>0,s.addresses.join(' · ')||'No address element or recognised schema address')+
    item('Google Maps link/embed',s.hasMapLink,s.hasMapLink?'Maps link or embed detected':'Not detected')+
    item('Business name consistency',nameMatch,nameMatch===null?'Need saved name and recognised schema name':nameMatch?'Exact normalised match':'Compare schema/business name manually')+
    item('Phone consistency',phonematch,phonematch===null?'Need saved phone and site phone signal':phonematch?'Matching phone digits (heuristic)':'Potential difference — verify manually')+
    item('Address consistency',addrMatch,addrMatch===null?'Need saved address and site address signal':addrMatch?'Exact normalised match':'Potential format or address difference — verify manually')+
    '</div><p class="hint">Detection is heuristic. This is not a Google index, performance, full-schema validation or ranking test.</p>';
}
function rankPage(){
  const p=selected();
  const rows=db.rank.slice().reverse();
  return heading('Local rank tracker','Log manual map-pack or Maps observations for a specific keyword and location.')+
    '<form class="card" id="rankForm"><h2>Add observation</h2><div class="grid">'+profilePicker('Saved business')+
    field('keyword','Search keyword','','e.g. pain specialist near me','text',false,'required')+
    field('location','Search location','','e.g. Sector 88A, Gurgaon','text',false,'required')+
    '<label class="field">Surface<select name="surface"><option>Google Maps</option><option>Local pack</option></select></label>'+
    field('position','Observed position (1–100)','','Leave blank if not found','number',false,'min="1" max="100" step="1"')+
    field('date','Observation date',[new Date().getFullYear(),String(new Date().getMonth()+1).padStart(2,'0'),String(new Date().getDate()).padStart(2,'0')].join('-'),'','date',false,'required')+
    textarea('notes','Notes (optional)','','Device, search context, checked depth')+'</div><div class="formactions"><button class="primary" '+(!p?'disabled':'')+'>Save observation</button></div><p class="hint">This is manual tracking, not automatic geogrid rank measurement. Results vary by location, device, time and personalisation.</p></form>'+
    '<div class="card"><div class="between"><h2>Observation history</h2>'+btn('exportRanks','CSV','small secondary')+'</div>'+
    (rows.length?'<div class="tablewrap"><table><thead><tr><th>Date</th><th>Business / keyword</th><th>Location / surface</th><th>Rank</th><th></th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+E(r.date)+'</td><td><b>'+E(r.business)+'</b><br>'+E(r.keyword)+'</td><td>'+E(r.location)+'<br><span class="mini">'+E(r.surface)+'</span></td><td>'+E(r.position||'Not found')+'</td><td><button class="small danger" data-rank-delete="'+E(r.id)+'" aria-label="Delete observation">×</button></td></tr>').join('')+'</tbody></table></div>':'<div class="empty">No observations saved.</div>')+'</div>';
}
function toolsPage(){
  const p=selected()||{};
  return heading('Link & ID tools','Generate useful links for Google Business Profile campaigns.')+
    '<form id="idForm" class="card"><h2>Place ID &amp; CID from URL</h2>'+field('url','Google Maps or Search URL',p.mapsUrl||'','Paste URL','url',true,'required')+'<div class="formactions"><button class="primary">Extract available IDs</button></div><div id="idOut" class="output" hidden></div><p class="hint">Only explicit Place IDs or CID/hex identifiers in the URL can be extracted. Not all Maps links include them.</p></form>'+
    '<form id="reviewLinkForm" class="card"><h2>Direct Google review link</h2>'+field('placeId','Verified Google Place ID',p.placeId,'Enter verified Place ID','text',true,'required')+'<div class="formactions"><button class="primary">Generate review link</button></div><div id="reviewOut" class="output" hidden></div><div class="formactions" id="reviewCopy" hidden></div><p class="hint">Alternatively, use Google Business Profile → Read reviews → Get more reviews to copy the official link. Test the generated link before sharing.</p></form>'+
    '<form id="mapsLinkForm" class="card"><h2>Google Maps search link</h2><div class="grid">'+field('name','Business name',p.name)+field('address','Address',p.address)+field('placeId','Place ID (optional)',p.placeId,'','text',true)+'</div><div class="formactions"><button class="primary">Generate Maps link</button></div><div id="mapsOut" class="output" hidden></div></form>'+
    '<form id="utmForm" class="card"><h2>GBP website UTM builder</h2><div class="grid">'+field('url','Website URL',p.website,'https://example.com','url',true,'required')+field('source','Source','google','','text',false,'required')+field('medium','Medium','organic','','text',false,'required')+field('campaign','Campaign','gbp','','text',false,'required')+field('term','Term (optional)')+field('content','Content (optional)','website','','text',true)+'</div><div class="formactions"><button class="primary">Build tracking URL</button></div><div id="utmOut" class="output" hidden></div></form>'+
    '<form id="waForm" class="card"><h2>WhatsApp contact link</h2><div class="grid">'+field('phone','Phone with country code',p.phone,'e.g. 919876543210','tel',true,'required')+textarea('message','Prefilled message','Hello, I would like to book an appointment.','Enter message')+'</div><div class="formactions"><button class="primary">Generate WhatsApp link</button></div><div id="waOut" class="output" hidden></div></form>';
}
function reportsPage(){
  return heading('Reports & exports','Download saved data or create a printable profile audit report.')+
    '<div class="card"><h2>Profile reports</h2>'+profilePicker()+'<div class="row sectionspace">'+btn('print','Open printable report','primary')+btn('exportProfiles','Profiles & competitors CSV')+'</div><p class="hint">Print or save the report as PDF in Chrome. CSV files open in Excel or Google Sheets.</p></div>'+
    '<div class="card"><h2>Additional exports</h2><div class="row">'+btn('exportReviews','Selected review sample')+btn('exportRanks','Rank observations')+btn('exportSeo','Latest website SEO')+btn('exportJson','All data JSON')+'</div></div>'+
    '<div class="card"><h2>Manage profiles</h2>'+(db.profiles.length?db.profiles.map(p=>'<div class="profileline"><div class="grow"><strong>'+E(p.name)+'</strong><small>'+E(dateText(p.checkedAt))+'</small></div><button class="small danger" data-delete="'+E(p.id)+'">Delete</button></div>').join(''):'<p class="hint">No profiles saved.</p>')+'</div>'+
    '<p class="hint">Records remain on your device until deleted or the extension is uninstalled. Export important reports before removing the extension. Deleted profile rank observations remain as historical entries.</p>';
}
async function currentCapture(func){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab?.id)throw Error('No active browser tab found.');
  const results=await chrome.scripting.executeScript({target:{tabId:tab.id},func});
  const r=results?.[0]?.result;if(!r)throw Error('No data returned from this page.');
  if(r.error)throw Error(r.error);return r;
}
async function capture(){
  msg('Reading the visible business panel…');
  try{
    const result=await currentCapture(captureProfile);
    const ids=Core.idsFromUrl(result.sourceUrl);
    draft=Core.normalizeProfile({...result.profile,...ids});
    setPage('audit',{preserveDraft:true});msg('Profile captured. Verify extracted details and save.');
  }catch(err){msg('Capture unavailable: '+err.message+' You can enter details manually.',true);}
}
async function scanSeo(){
  msg('Inspecting the current website…');
  try{db.seo=await currentCapture(captureWebsite);await persist();setPage('seo');msg('Website audit saved. Review the detected signals.');}
  catch(err){msg('Website scan unavailable: '+err.message+' Open a normal website and invoke the extension there.',true);}
}
function download(name,content,type='text/csv;charset=utf-8'){
  const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);msg('Export started: '+name);
}
const day=()=>new Date().toISOString().slice(0,10);
function dlCsv(name,rows){download(name+'-'+day()+'.csv',Core.csv(rows));}
function exportProfiles(){if(!db.profiles.length)return msg('Save a profile first.',true);dlCsv('gbp-profiles',Core.profileRows(db.profiles));}
function exportReviews(){const p=selected();if(!p?.reviews?.length)return msg('Save a review sample first.',true);dlCsv('gbp-review-sample',[['Business','Stars','Owner reply','Anonymised note'],...p.reviews.map(r=>[p.name,r.stars,r.reply,r.note])]);}
function exportRanks(){if(!db.rank.length)return msg('Save a rank observation first.',true);dlCsv('gbp-rank-observations',[['Date','Business','Keyword','Location','Surface','Observed position','Notes'],...db.rank.map(r=>[r.date,r.business,r.keyword,r.location,r.surface,r.position||'Not found',r.notes])]);}
function exportSeo(){if(!db.seo)return msg('Scan a website first.',true);dlCsv('local-website-seo',[['Metric','Value'],...Object.entries(db.seo).map(([k,v])=>[k,Array.isArray(v)?v.join(' | '):v])]);}
function showOutput(id,txt,link=false){
  const el=$('#'+id);el.hidden=false;el.replaceChildren(document.createTextNode(txt));
  const actions=document.createElement('div');actions.className='row sectionspace';
  const c=document.createElement('button');c.type='button';c.className='small secondary';c.textContent='Copy';c.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(txt);msg('Copied to clipboard.');}catch{msg('Clipboard unavailable. Select and copy the output manually.',true);}});actions.append(c);
  if(link&&Core.httpUrl(txt)){const a=document.createElement('button');a.type='button';a.className='small secondary';a.textContent='Open link';a.addEventListener('click',()=>chrome.tabs.create({url:txt}));actions.append(a);}el.append(actions);
}
async function submitForm(event){
  event.preventDefault();const form=event.target;const v=Object.fromEntries(new FormData(form));
  try{
    switch(form.id){
      case 'auditForm':{
        readAudit();
        for(const f of ['website','appointment','mapsUrl'])if(draft[f]&&!Core.httpUrl(draft[f]))throw Error('Enter a valid HTTP or HTTPS URL for '+f+'.');
        if(!draft.name.trim())throw Error('Business name is required.');
        if(draft.mapsUrl){const ids=Core.idsFromUrl(draft.mapsUrl);draft.placeId||=ids.placeId;draft.cid||=ids.cid;}
        const existing=db.profiles.find(x=>x.id===draft.id);
        const p=Core.normalizeProfile({...draft,reviews:existing?.reviews||draft.reviews,checkedAt:new Date().toISOString()});
        const i=db.profiles.findIndex(x=>x.id===p.id);if(i<0)db.profiles.push(p);else db.profiles[i]=p;db.selectedId=p.id;draft=structuredClone(p);await persist();render();msg('Saved '+p.name+' and its audit.');break;}
      case 'reviewForm':{
        const p=selected();if(!p)throw Error('Save a profile first.');
        const {rows,errors}=Core.parseReviews(v.sample);if(errors.length)throw Error('Fix review sample lines: '+errors.join(', ')+'. Use 1–5 | yes/no/unknown | note.');
        p.reviews=rows;await persist();render();msg('Saved '+rows.length+' sampled reviews.');break;}
      case 'rankForm':{
        const p=selected();if(!p)throw Error('Save a profile first.');
        if(!v.keyword.trim()||!v.location.trim()||!v.date)throw Error('Keyword, location and date are required.');
        if(v.position&&(!Number.isInteger(+v.position)||+v.position<1||+v.position>100))throw Error('Position must be 1–100 or blank.');
        db.rank.push({id:Core.uid(),business:p.name,profileId:p.id,keyword:v.keyword.trim(),location:v.location.trim(),surface:v.surface,position:v.position,date:v.date,notes:v.notes});await persist();render();msg('Observation saved.');break;}
      case 'idForm':{
        const ids=Core.idsFromUrl(v.url);showOutput('idOut','Place ID: '+(ids.placeId||'Not found in URL')+'\nCID: '+(ids.cid||'Not found in URL'));break;}
      case 'reviewLinkForm':showOutput('reviewOut',Core.reviewLink(v.placeId),true);break;
      case 'mapsLinkForm':showOutput('mapsOut',Core.mapsLink(v.name,v.address,v.placeId),true);break;
      case 'utmForm':showOutput('utmOut',Core.utm(v.url,v.source,v.medium,v.campaign,v.term,v.content),true);break;
      case 'waForm':showOutput('waOut',Core.whatsapp(v.phone,v.message),true);break;
    }
  }catch(e){msg(e.message,true);}
}
document.addEventListener('submit',e=>{if(e.target.id)submitForm(e);});
document.addEventListener('change',async e=>{
  if(e.target.id==='profileSelect'){if(page==='audit')readAudit();db.selectedId=e.target.value;draft=selected()?structuredClone(selected()):null;try{await persist();render();}catch(err){msg(err.message,true);}}
  if(e.target.name?.startsWith('check_'))e.target.dataset.detected='false';
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  try{
    if(b.dataset.page){setPage(b.dataset.page);return;}
    if(b.id==='help'){$('#helpDialog').showModal();return;}
    if(b.dataset.open){db.selectedId=b.dataset.open;draft=structuredClone(selected());await persist();setPage('audit',{preserveDraft:true});return;}
    if(b.dataset.delete){const p=db.profiles.find(x=>x.id===b.dataset.delete);if(p&&confirm('Delete '+p.name+' and its review sample?')){db.profiles=db.profiles.filter(x=>x.id!==p.id);if(db.selectedId===p.id)db.selectedId=db.profiles[0]?.id||'';draft=null;await persist();render();msg('Profile deleted.');}return;}
    if(b.dataset.rankDelete){if(confirm('Delete this observation?')){db.rank=db.rank.filter(x=>x.id!==b.dataset.rankDelete);await persist();render();msg('Observation deleted.');}return;}
    const action=b.dataset.action;
    switch(action){
      case 'capture':await capture();break;
      case 'new':draft=Core.normalizeProfile();setPage('audit',{preserveDraft:true});break;
      case 'loadSelected':draft=selected()?structuredClone(selected()):Core.normalizeProfile();setPage('audit',{preserveDraft:true});break;
      case 'refreshScore':readAudit();render();msg('Score refreshed. Save to keep changes.');break;
      case 'scanSeo':await scanSeo();break;
      case 'captureReviews':{
        const p=selected();if(!p)throw Error('Save a profile first.');
        const result=await currentCapture(captureVisibleReviewSample);
        if(result.name && result.name.toLowerCase()!==p.name.toLowerCase() && !confirm('The visible listing is “'+result.name+'” but the selected record is “'+p.name+'”. Continue only if they are the same business.'))break;
        const area=$('#reviewForm textarea');
        if(area.value.trim()&&!confirm('Replace the current sample preview with visible star ratings? Your saved sample will change only when you save.'))break;
        area.value=result.rows.map(r=>r.stars+' | '+r.reply+' | ').join('\n');
        msg('Captured '+result.rows.length+' visible ratings. Check they belong to '+p.name+', then save the sample.');break;
      }
      case 'exportProfiles':exportProfiles();break;
      case 'exportReviews':exportReviews();break;
      case 'exportRanks':exportRanks();break;
      case 'exportSeo':exportSeo();break;
      case 'exportJson':download('gbp-audit-data-'+day()+'.json',JSON.stringify(db,null,2),'application/json');break;
      case 'print':if(!selected())return msg('Save a profile first.',true);await chrome.tabs.create({url:chrome.runtime.getURL('report.html')+'?id='+encodeURIComponent(selected().id)});break;
    }
  }catch(err){msg(err.message,true);}
});
(async()=>{
  try{const stored=(await chrome.storage.local.get(stateKey))[stateKey];if(stored){db={...db,...stored};db.profiles=db.profiles.map(Core.normalizeProfile);if(!selected())db.selectedId=db.profiles[0]?.id||'';}render();}
  catch(e){render();msg('Could not load stored records: '+e.message,true);}
})();
