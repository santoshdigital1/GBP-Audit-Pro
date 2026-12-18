'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.resolve(__dirname,'../gbp-audit-pro'),C=require(path.join(dir,'core.js'));
const p=C.normalizeProfile({name:'Sunrise Clinic',category:'Clinic',website:'https://example.com',rating:'4.7',reviewCount:'150',status:{photos:'yes',services:'no',appointment:'na'}});
assert.equal(C.audit(p).yes,4);
assert.equal(C.audit(p).no,1);
assert.equal(C.audit(p).score,80);
assert.equal(C.audit(p).coverage,45);
assert.equal(C.audit(p).na,1);
assert.equal(C.audit({}).score,null);
assert.equal(C.audit({}).coverage,0);
assert.equal(C.normalizeProfile({website:'javascript:alert(1)',rating:'9',reviewCount:'-1'}).website,'');
assert.equal(C.normalizeProfile({rating:'8'}).rating,'');
assert.equal(C.normalizeProfile({reviewCount:'-1'}).reviewCount,'');
assert.equal(C.idsFromUrl('https://www.google.com/maps/place/test/data=!4m2!3m1!1s0xabcd:0x123').cid,'291');
assert.equal(C.idsFromUrl('https://www.google.com/maps/search/?api=1&query=clinic&query_place_id=ChIJabcdefghijkl').placeId,'ChIJabcdefghijkl');
assert.equal(C.idsFromUrl('https://maps.app.goo.gl/abc').cid,'');
assert.equal(new URL(C.utm('https://example.com/?a=1#top','google','organic','gbp','','website')).searchParams.get('utm_campaign'),'gbp');
assert.equal(new URL(C.utm('https://example.com/?a=1#top','google','organic','gbp')).hash,'#top');
assert.throws(()=>C.utm('javascript:alert(1)','google','organic','gbp'));
assert.throws(()=>C.utm('https://example.com','','organic','gbp'));
assert.equal(C.reviewLink('ChIJabcdefghijkl'),'https://search.google.com/local/writereview?placeid=ChIJabcdefghijkl');
assert.throws(()=>C.reviewLink('123'));
assert.equal(new URL(C.mapsLink('Sunrise Clinic','Gurgaon','ChIJabcdefghijkl')).searchParams.get('query'),'Sunrise Clinic, Gurgaon');
assert.equal(C.whatsapp('+91 98765 43210','Hello there'),'https://wa.me/919876543210?text=Hello%20there');
assert.throws(()=>C.whatsapp('123','Hi'));
const r=C.parseReviews('5 | yes | friendly staff\n2 | no | wait time\n4 | unknown | friendly staff\n');
assert.deepEqual(r.errors,[]);
const stats=C.reviewStats(r.rows);
assert.equal(stats.avg,'3.7');assert.equal(stats.response,50);assert.equal(stats.observed,2);assert.deepEqual(stats.dist,[0,1,0,1,1]);assert.deepEqual(stats.keywords[0],['friendly',2]);
assert.deepEqual(C.parseReviews('6 | yes\n4 | maybe\n3 | no').errors,[1,2]);
assert.equal(C.phoneMatch('+91 98765 43210',['9876543210']),true);
assert.equal(C.phoneMatch('9876543210',['1111111111']),false);
assert.equal(C.phoneMatch('9876543210',[]),null);
assert.ok(C.csv([['=1+1','a"b','+91 98765']]).includes('"\'=1+1","a""b","\'+91 98765"'));
assert.equal(C.profileRows([p])[0].length,C.profileRows([p])[1].length);
assert.equal(C.esc('<img onerror="alert(1)">'),'&lt;img onerror=&quot;alert(1)&quot;&gt;');
const m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
assert.equal(m.manifest_version,3);
assert.deepEqual(m.permissions,['activeTab','scripting','storage']);
assert.ok(!m.host_permissions);
for(const k of Object.values(m.icons))assert.ok(fs.existsSync(path.join(dir,k)));
for(const html of ['popup.html','report.html']){
 let src=fs.readFileSync(path.join(dir,html),'utf8');
 for(const match of src.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(fs.existsSync(path.join(dir,match[1])),match[1]);
 assert.ok(!/\son\w+=/i.test(src));
}
// Smoke test all views with populated storage in a deterministic mocked extension DOM.
// This does not simulate the real browser or validate live Google selectors.
const nodes=new Map();
function node(sel){if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',textContent:'',hidden:false,className:'',classList:{toggle(){}},style:{},scrollTop:0});return nodes.get(sel);}
const listeners={};
const p2=C.normalizeProfile({name:'<script>alert(1)</script>',phone:'9876543210',status:{replies:'no'}});
const seeded={profiles:[p,p2],selectedId:p.id,rank:[{id:'r',date:'2026-12-17',business:p.name,keyword:'clinic',location:'Delhi',surface:'Local pack',position:'3'}],seo:{url:'https://example.com/',scannedAt:new Date().toISOString(),title:'Sunrise Clinic',description:'Example',h1:['Clinic'],canonical:'https://example.com/',robots:'',viewport:'width=device-width',language:'en',https:true,localTypes:['MedicalClinic'],jsonLd:1,invalidJsonLd:0,phones:['9876543210'],addresses:[],names:['Sunrise Clinic'],imageCount:1,missingAlt:0,hasMapLink:true}};
const context=vm.createContext({console,URL,URLSearchParams,Blob,setTimeout:()=>0,clearTimeout(){},structuredClone,crypto:globalThis.crypto,document:{querySelector:node,querySelectorAll:()=>[],addEventListener:(k,f)=>listeners[k]=f},chrome:{storage:{local:{get:async()=>({gbpAuditProV1:seeded}),set:async()=>{}}}}});
for(const f of ['core.js','capture.js','popup.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),context,{filename:f});
(async()=>{
  await new Promise(resolve=>setImmediate(resolve));
  for(const name of ['overview','audit','compare','reviews','seo','rank','tools','reports']){
    vm.runInContext('page='+JSON.stringify(name)+';render()',context);
    assert.ok(node('#content').innerHTML.includes('<h1>'),name);
    assert.ok(!node('#content').innerHTML.includes('<script>alert(1)</script>'),name);
    assert.ok(!node('#content').innerHTML.includes('undefined'),name+' undefined');
  }
  vm.runInContext("db={profiles:[],selectedId:'',rank:[],seo:null};draft=null",context);
  for(const name of ['overview','audit','compare','reviews','seo','rank','tools','reports']){
    vm.runInContext('page='+JSON.stringify(name)+';render()',context);
    assert.ok(node('#content').innerHTML.includes('<h1>'),name+' empty');
  }
  console.log('PASS: audit math, normalization, URL tools, review stats, safe CSV/HTML, manifest references, all 8 populated and empty panel renders.');
})().catch(e=>{console.error(e);process.exitCode=1;});
