/* These functions run in the selected tab's isolated world. No fetches, background
   activity, scrolling or navigation. Only the current, user-selected page. */
function captureProfile() {
  const host=location.hostname;
  if(!/^(?:www\.|maps\.)?google\.(?:com|[a-z]{2,3}|(?:co|com)\.[a-z]{2})$/i.test(host)) return {error:'Open a single listing on Google Maps or Google Search first.'};
  const maps=host.startsWith('maps.') || location.pathname.startsWith('/maps');
  const visible=e=>!!e && e.getClientRects().length>0 && getComputedStyle(e).visibility!=='hidden';
  const tidy=x=>String(x||'').replace(/\s+/g,' ').trim();
  const first=(scope,selectors)=>{for(const s of selectors){for(const e of scope.querySelectorAll(s)){if(visible(e))return e;}}return null;};
  const txt=e=>tidy(e?.innerText||e?.textContent||'');
  const get=(scope,selectors)=>txt(first(scope,selectors));
  const label=e=>tidy(e?.getAttribute('aria-label')||e?.getAttribute('title')||'');
  const strip=(x,pattern)=>tidy(x.replace(pattern,''));
  const safeHref=e=>{try{let u=new URL(e?.href||'',location.href);if(u.hostname===host&&u.pathname==='/url'){u=new URL(u.searchParams.get('q')||u.searchParams.get('url')||'');}return ['http:','https:'].includes(u.protocol)&&e?.href?u.href:'';}catch{return '';}};
  const panel=maps?first(document,['div[role="main"]']):first(document,['.kp-wholepage','.knowledge-panel','[data-attrid="title"]']);
  if(!panel)return {error:'No single business panel detected. Select a business in Maps, or enter the details manually.'};
  const scope=maps?panel:(panel.matches('[data-attrid="title"]')?panel.closest('.kp-wholepage,.knowledge-panel')||panel.parentElement?.parentElement||panel:panel);
  const name=maps?get(scope,['h1.DUwDvf','h1']):get(scope,['[data-attrid="title"]','h2[data-attrid="title"]','.kno-ecr-pt']);
  if(!name || (maps && /^(results|search results|google maps)$/i.test(name)) || (maps && !location.pathname.includes('/place/') && !first(scope,['[data-item-id="address"]','[data-item-id^="phone:tel:"]','a[data-item-id="authority"]']))) return {error:'No individual business listing detected. Open a specific business, then retry.'};
  const out={name,source:maps?'Google Maps (visible panel)':'Google Search (visible panel)',status:{}};
  const readItem=(selectors,prefix)=>{const e=first(scope,selectors);return strip(label(e)||txt(e),prefix);};
  if(maps){
    out.category=get(scope,['button[jsaction*="category"]','button.DkEaL']);
    out.address=readItem(['button[data-item-id="address"]','[data-item-id="address"]'],/^address\s*:\s*/i);
    out.phone=readItem(['button[data-item-id^="phone:tel:"]','[data-item-id^="phone:tel:"]'],/^phone\s*:\s*/i);
    out.website=safeHref(first(scope,['a[data-item-id="authority"]','a[aria-label^="Website:"]']));
    out.appointment=safeHref(first(scope,['a[data-item-id*="appointment"]','a[aria-label^="Appointments:"]','a[aria-label^="Appointment:"]']));
    out.hours=readItem(['[aria-label^="Hours:"]','[aria-label^="Open hours"]','.t39EBf'],/^hours\s*:\s*/i);
    out.description=get(scope,['[data-item-id="description"]','.PYvSYb']);
    const rating=first(scope,['[role="img"][aria-label*="stars"]','span[aria-label*="stars"]']);
    const m=label(rating).match(/([0-5](?:[.,]\d+)?)\s*(?:stars?|out of)/i);
    if(m)out.rating=m[1].replace(',','.');
    else {const r=get(scope,['.F7nice > span[aria-hidden="true"]','.F7nice span[aria-hidden="true"]']);if(/^[0-5](?:[.,]\d+)?$/.test(r))out.rating=r.replace(',','.');}
    const rc=first(scope,['.F7nice [aria-label*="reviews"]','.F7nice [aria-label*="review"]','[aria-label*=" reviews"]','[aria-label*=" review"]']);
    const count=(label(rc)||txt(rc)).match(/([\d,.\s]+)\s+reviews?\b/i);
    const fallback=get(scope,['.F7nice span[aria-label*="reviews"]','.F7nice span[aria-label*="review"]']);
    const raw=count?.[1]||(fallback.match(/\(([\d,\s]+)\)/)||[])[1];
    if(raw && /^[\d,\s.]+$/.test(raw))out.reviewCount=raw.replace(/[^\d]/g,'');
    out.mapsUrl=location.href;
    if(first(scope,['button[aria-label^="Photo"]','button[aria-label*="photos"]']))out.status.photos='yes';
  }else{
    const attr=(part)=>first(scope,['[data-attrid*="'+part+'"]']);
    const value=(part,prefix)=>strip(txt(attr(part)),prefix);
    out.category=value('subtitle',/^category\s*:\s*/i);
    out.address=value('address',/^address\s*:\s*/i);
    out.phone=value('phone',/^phone\s*:\s*/i);
    out.hours=value('hours',/^hours\s*:\s*/i);
    out.description=value('description',/^description\s*:\s*/i);
    const links=[...scope.querySelectorAll('a[href]')].filter(visible);
    out.website=safeHref(links.find(e=>/^website$/i.test(txt(e)||label(e))));
    out.appointment=safeHref(links.find(e=>/^(appointments?|book appointment)$/i.test(txt(e)||label(e))));
    const score=get(scope,['.Aq14fc','span[aria-label*="Rated"]']);
    if(/^[0-5](?:[.,]\d+)?$/.test(score))out.rating=score.replace(',','.');
    const r=get(scope,['.hqzQac','[data-attrid*="review"]']);
    const m=r.match(/([\d,]+)\s+(?:Google\s+)?reviews?/i);if(m)out.reviewCount=m[1].replace(/,/g,'');
    out.mapsUrl=safeHref(links.find(e=>/google\.[^/]+\/maps\//i.test(e.href)));
    // Knowledge panels exist for non-business entities too; require a local signal.
    if(!out.address&&!out.phone&&!out.website&&!out.category&&!out.mapsUrl)return {error:'No local-business fields detected in this search panel. Use Maps or manual entry.'};
  }
  for(const k of Object.keys(out))if(typeof out[k]==='string')out[k]=out[k].slice(0,4000);
  return {profile:out,sourceUrl:out.mapsUrl||location.href};
}
function captureWebsite() {
  if(!/^https?:$/.test(location.protocol))return {error:'Open an accessible HTTP or HTTPS website.'};
  const meta=n=>document.querySelector('meta[name="'+n+'" i]')?.content?.trim()||'';
  const visible=e=>e.getClientRects().length>0 && getComputedStyle(e).visibility!=='hidden';
  const tidy=x=>String(x||'').replace(/\s+/g,' ').trim();
  const localTypes=[],schemaPhones=[],schemaNames=[],schemaAddresses=[];
  let jsonLd=0,invalidJsonLd=0;
  const local=/^(?:LocalBusiness|MedicalBusiness|MedicalClinic|Physician|Dentist|Hospital|HealthAndBeautyBusiness|ProfessionalService|LegalService|Restaurant|Store|AutomotiveBusiness|RealEstateAgent|LodgingBusiness|FoodEstablishment|HairSalon|BeautySalon|Plumber|Electrician|HomeAndConstructionBusiness)$/i;
  function walk(o,depth=0){if(!o||typeof o!=='object'||depth>18)return;if(Array.isArray(o)){o.forEach(x=>walk(x,depth+1));return;}let types=[o['@type']||[]].flat().map(t=>String(t).split('/').pop());if(types.some(t=>local.test(t))){localTypes.push(...types.filter(t=>local.test(t)));if(o.telephone)schemaPhones.push(String(o.telephone));if(o.name)schemaNames.push(String(o.name));if(o.address){schemaAddresses.push(typeof o.address==='string'?o.address:[o.address.streetAddress,o.address.addressLocality,o.address.addressRegion,o.address.postalCode,o.address.addressCountry].filter(Boolean).join(', '));}}Object.values(o).forEach(v=>walk(v,depth+1));}
  document.querySelectorAll('script[type="application/ld+json"]').forEach(el=>{jsonLd++;try{walk(JSON.parse(el.textContent));}catch{invalidJsonLd++;}});
  document.querySelectorAll('[itemtype]').forEach(el=>{const t=el.getAttribute('itemtype').split('/').pop();if(local.test(t))localTypes.push(t);});
  const imgs=[...document.images];const tel=[...document.querySelectorAll('a[href^="tel:"]')].filter(visible).map(a=>a.getAttribute('href').slice(4));
  const addresses=[...document.querySelectorAll('address,[itemprop="streetAddress"]')].filter(visible).map(e=>tidy(e.innerText)).filter(Boolean);
  return {url:location.origin+location.pathname,scannedAt:new Date().toISOString(),title:document.title.trim(),description:meta('description'),h1:[...document.querySelectorAll('h1')].filter(visible).map(e=>tidy(e.innerText)).filter(Boolean).slice(0,20),canonical:document.querySelector('link[rel~="canonical" i]')?.href||'',robots:[meta('robots'),meta('googlebot')].filter(Boolean).join(', '),viewport:meta('viewport'),language:document.documentElement.lang||'',https:location.protocol==='https:',localTypes:[...new Set(localTypes)],jsonLd,invalidJsonLd,phones:[...new Set([...tel,...schemaPhones])].slice(0,20),addresses:[...new Set([...addresses,...schemaAddresses])].slice(0,10),names:[...new Set(schemaNames)].slice(0,10),imageCount:imgs.length,missingAlt:imgs.filter(e=>!e.hasAttribute('alt')).length,hasMapLink:[...document.querySelectorAll('a[href],iframe[src]')].some(e=>/google\.[^/]+\/maps|maps\.app\.goo\.gl|maps\.google\./i.test(e.href||e.src||''))};
}

function captureVisibleReviewSample() {
  if(!/^(?:www\.|maps\.)?google\.(?:com|[a-z]{2,3}|(?:co|com)\.[a-z]{2})$/i.test(location.hostname)||!location.pathname.includes('/maps')){
    return {error:'Open the Reviews tab of a single Google Maps listing.'};
  }
  // Only cards in the viewport. Read the star label, not author names or review text.
  const inView=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth&&getComputedStyle(e).visibility!=='hidden';};
  const cards=[...document.querySelectorAll('[data-review-id]')].filter(el=>inView(el)&&!el.parentElement?.closest('[data-review-id]'));
  const rows=[];
  for(const card of cards){
    const star=[...card.querySelectorAll('[role="img"][aria-label*="star"],[aria-label*="stars"]')].find(inView);
    const match=star?.getAttribute('aria-label')?.match(/\b([1-5])\s+stars?\b/i);
    if(!match)continue;
    // Explicit visible owner-reply label only; absence is unknown.
    const response=[...card.querySelectorAll('[aria-label],[role="heading"],.CDe7pd')].some(el=>inView(el)&&/^response from the owner\b|^owner response\b/i.test((el.getAttribute('aria-label')||el.textContent||'').trim()));
    rows.push({stars:Number(match[1]),reply:response?'yes':'unknown',note:''});
    if(rows.length>=30)break;
  }
  if(!rows.length)return {error:'No visible review stars detected. Open the listing’s Reviews tab, or enter a sample manually.'};
  const name=document.querySelector('h1.DUwDvf,div[role="main"] h1')?.innerText?.trim()||'';
  return {name,rows};
}
