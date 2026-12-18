'use strict';
(async()=>{
  const E=Core.esc,report=document.querySelector('#report');
  document.querySelector('#print').addEventListener('click',()=>window.print());
  try {
    const db=(await chrome.storage.local.get('gbpAuditProV1')).gbpAuditProV1;
    const id=new URLSearchParams(location.search).get('id');
    const p=db?.profiles?.find(x=>x.id===id);if(!p){report.textContent='This saved profile is unavailable. Open the extension and save a profile first.';return;}
    document.title=p.name+' – GBP Audit Report';
    const a=Core.audit(p),r=Core.reviewStats(p.reviews||[]);
    const rows=[['Business name',p.name],['Primary category',p.category],['Address / service area',p.address],['Phone',p.phone],['Website',p.website],['Appointment link',p.appointment],['Hours',p.hours],['Description',p.description],['Google rating',p.rating],['Google review count',p.reviewCount],['Maps URL',p.mapsUrl],['Place ID',p.placeId],['CID',p.cid]];
    const metric=(v,l)=>'<div class="metric"><strong>'+E(v)+'</strong><span>'+E(l)+'</span></div>';
    const states={yes:'Present',no:'Confirmed missing',unknown:'Not verified',na:'Not applicable'};
    const gaps=a.items.filter(i=>i.state==='no'),unknown=a.items.filter(i=>i.state==='unknown');
    report.innerHTML='<h1>'+E(p.name)+'</h1><p class="meta">Profile audit · '+E(new Date(p.checkedAt).toLocaleString())+' · '+E(p.source)+'</p>'+
      '<div class="metrics">'+metric(a.score===null?'—':a.score+'%','Confirmed completeness')+metric(a.coverage===null?'—':a.coverage+'%','Verification coverage')+metric(a.no,'Confirmed gaps')+'</div>'+
      '<p>Completeness is present items divided by verified applicable items. Coverage is verified items divided by applicable checks. This checklist is not a Google ranking score.</p>'+
      '<h2>Business information</h2><table><tbody>'+rows.map(([k,v])=>'<tr><th>'+E(k)+'</th><td>'+E(v||'Not verified')+'</td></tr>').join('')+'</tbody></table>'+
      '<h2>Verification checklist</h2><table><tbody>'+a.items.map(i=>'<tr><th>'+E(i.label)+'</th><td class="pill '+({yes:'ok',no:'bad',unknown:'unknown',na:'na'}[i.state])+'">'+E(states[i.state])+'</td></tr>').join('')+'</tbody></table>'+
      '<h2>Priorities</h2><p><b>Confirmed gaps:</b> '+E(gaps.length?gaps.map(x=>x.label).join('; '):'None confirmed.')+'</p><p><b>Still to verify:</b> '+E(unknown.length?unknown.map(x=>x.label).join('; '):'None.')+'</p>'+
      (p.notes?'<h2>Audit notes</h2><p class="break">'+E(p.notes)+'</p>':'')+
      (r.count?'<h2>Review sample</h2><div class="metrics">'+metric(r.count,'Sample reviews')+metric(r.avg,'Sample average')+metric(r.response===null?'—':r.response+'%','Reply rate among known responses')+'</div><p>Reply status known for '+r.observed+' of '+r.count+' sampled reviews. This is not an analysis of all Google reviews.</p>':'')+
      '<p class="foot">Prepared with GBP Audit Pro, a standalone toolkit not affiliated with Google. Captured fields are best-effort and should be independently verified. Local ranking observations and website audit CSVs are available separately.</p>';
  } catch(err){report.textContent='Could not open report: '+err.message;}
})();
