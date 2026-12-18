/* Shared, dependency-free utilities used by popup, reports and unit tests. */
const Core = (() => {
  const checks = [
    ['name','Business name','name'], ['category','Primary category','category'], ['address','Address / service area','address'],
    ['phone','Phone number','phone'], ['website','Website link','website'], ['hours','Business hours','hours'],
    ['description','Business description','description'], ['appointment','Appointment link','appointment'],
    ['photos','Photos'], ['services','Services / products'], ['updates','Recent updates'], ['replies','Owner review responses']
  ];
  const fields = ['name','category','address','phone','website','hours','description','appointment','rating','reviewCount','mapsUrl','placeId','cid','notes'];
  const esc = x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
  const clean = x => String(x ?? '').trim();
  function httpUrl(x) { try { const u = new URL(clean(x)); return ['http:','https:'].includes(u.protocol) && !u.username && !u.password ? u.href : ''; } catch { return ''; } }
  function normalizeProfile(data={}) {
    const out = {id:clean(data.id)||uid(), checkedAt:clean(data.checkedAt)||new Date().toISOString(), status:{}, reviews:Array.isArray(data.reviews)?data.reviews:[], source:clean(data.source)||'Manual'};
    for (const field of fields) out[field]=clean(data[field]);
    for (const field of ['website','appointment','mapsUrl']) out[field]=httpUrl(out[field]);
    if (out.rating && (!Number.isFinite(Number(out.rating)) || Number(out.rating)<0 || Number(out.rating)>5)) out.rating='';
    if (out.reviewCount && (!/^\d+$/.test(out.reviewCount) || !Number.isSafeInteger(Number(out.reviewCount)))) out.reviewCount='';
    for (const [key] of checks) out.status[key]=['yes','no','na','unknown'].includes(data.status?.[key])?data.status[key]:'unknown';
    return out;
  }
  function audit(profile={}) {
    const items=checks.map(([key,label,field])=>{
      let state=profile.status?.[key]||'unknown';
      if (field && clean(profile[field])) state='yes';
      return {key,label,state};
    });
    const yes=items.filter(i=>i.state==='yes').length, no=items.filter(i=>i.state==='no').length, unknown=items.filter(i=>i.state==='unknown').length, na=items.filter(i=>i.state==='na').length;
    return {items,yes,no,unknown,na,score:yes+no?Math.round(yes/(yes+no)*100):null,coverage:items.length-na?Math.round((yes+no)/(items.length-na)*100):null};
  }
  function idsFromUrl(url) {
    const r={placeId:'',cid:''};
    try {
      const u=new URL(url);
      const pid=u.searchParams.get('query_place_id')||u.searchParams.get('place_id')||u.searchParams.get('placeid')||'';
      if (/^[A-Za-z0-9_-]{10,}$/.test(pid)) r.placeId=pid;
      const cid=u.searchParams.get('cid')||u.searchParams.get('ludocid')||'';
      if (/^\d+$/.test(cid)) r.cid=cid;
      if(!r.cid){const m=decodeURIComponent(u.href).match(/0x[\da-f]+:0x([\da-f]+)/i);if(m)r.cid=BigInt('0x'+m[1]).toString();}
    } catch {}
    return r;
  }
  function utm(url,source,medium,campaign,term='',content='') {
    const base=httpUrl(url); if(!base) throw Error('Enter a valid http:// or https:// website URL.');
    if(!clean(source)||!clean(medium)||!clean(campaign)) throw Error('Source, medium and campaign are required.');
    const u=new URL(base); for(const [k,v] of Object.entries({source,medium,campaign,term,content})) {if(clean(v))u.searchParams.set('utm_'+k,clean(v));else if(['term','content'].includes(k))u.searchParams.delete('utm_'+k);}
    return u.href;
  }
  function reviewLink(pid) { if(!/^[A-Za-z0-9_-]{10,}$/.test(clean(pid)))throw Error('Enter a verified Google Place ID (not a CID).');return 'https://search.google.com/local/writereview?placeid='+encodeURIComponent(clean(pid)); }
  function mapsLink(name,address,placeId='') {
    const query=[name,address].map(clean).filter(Boolean).join(', ');if(!query)throw Error('Enter a business name or address.');
    const u=new URL('https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set('query',query);if(placeId){if(!/^[A-Za-z0-9_-]{10,}$/.test(clean(placeId)))throw Error('Invalid Place ID.');u.searchParams.set('query_place_id',clean(placeId));}return u.href;
  }
  function whatsapp(phone,message) { const d=clean(phone).replace(/[\s()+-]/g,'');if(!/^[1-9]\d{7,14}$/.test(d))throw Error('Enter the phone number with country code (8–15 digits).');return 'https://wa.me/'+d+(clean(message)?'?text='+encodeURIComponent(clean(message)):''); }
  function parseReviews(input) {
    const rows=[]; const errors=[];
    String(input||'').split(/\r?\n/).forEach((line,i)=>{
      if(!line.trim())return;
      const [stars,reply,...notes]=line.split('|').map(clean); const n=Number(stars); const state=(reply||'unknown').toLowerCase();
      if(!Number.isInteger(n)||n<1||n>5||!['yes','no','unknown'].includes(state)){errors.push(i+1);return;}
      rows.push({stars:n,reply:state,note:notes.join(' | ').slice(0,500)});
    });return {rows,errors};
  }
  function reviewStats(rows=[]) {
    const valid=rows.filter(x=>Number.isInteger(x.stars)&&x.stars>=1&&x.stars<=5);
    const count=valid.length; const dist=[1,2,3,4,5].map(n=>valid.filter(x=>x.stars===n).length);
    const replied=valid.filter(x=>x.reply==='yes').length, observed=valid.filter(x=>['yes','no'].includes(x.reply)).length;
    const freq=Object.create(null);const stop=new Set('the and for was were with from this that very have has had are but you our not all they their them good great about would also its into there than been one can more'.split(' '));
    valid.forEach(x=>{for(const word of new Set((String(x.note||'').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]))){if(!stop.has(word))freq[word]=(freq[word]||0)+1;}});
    return {count,dist,avg:count?(valid.reduce((s,x)=>s+x.stars,0)/count).toFixed(1):null,replied,observed,response:observed?Math.round(replied/observed*100):null,keywords:Object.entries(freq).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,10)};
  }
  function csv(rows) {return '\ufeff'+rows.map(row=>row.map(value=>{let s=String(value??'');if(/^[\u0000-\u0020]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}).join(',')).join('\r\n');}
  function profileRows(profiles) {return [['Business','Category','Address / service area','Phone','Website','Hours','Description','Appointment','Rating','Review count','Maps URL','Place ID','CID','Confirmed score %','Coverage %','Present','Missing','Unknown','Not applicable','Source','Checked at','Notes',...checks.map(c=>c[1]+' status')],...profiles.map(p=>{const a=audit(p);return [p.name,p.category,p.address,p.phone,p.website,p.hours,p.description,p.appointment,p.rating,p.reviewCount,p.mapsUrl,p.placeId,p.cid,a.score??'',a.coverage??'',a.yes,a.no,a.unknown,a.na,p.source,p.checkedAt,p.notes,...a.items.map(i=>i.state)];})];}
  function phoneMatch(p,phones=[]) {const norm=x=>String(x||'').replace(/\D/g,'');const a=norm(p);if(a.length<7)return null;const match=phones.some(x=>{const b=norm(x);return b===a || (b.length>=10 && a.length>=10 && b.slice(-10)===a.slice(-10));});return phones.length?match:null;}
  return {checks,fields,esc,uid,clean,httpUrl,normalizeProfile,audit,idsFromUrl,utm,reviewLink,mapsLink,whatsapp,parseReviews,reviewStats,csv,profileRows,phoneMatch};
})();
if(typeof module!=='undefined')module.exports=Core;
