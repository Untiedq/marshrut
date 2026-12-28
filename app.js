"use strict";
function publicProfileKey() {
    const currentKey = "courier-route-public-1.4.5";
    const previousKey = "courier-route-v1";
    try {
        if (localStorage.getItem(currentKey) === null && localStorage.getItem(previousKey) !== null) {
            return previousKey;
        }
    } catch (_) {
        // readState handles browsers that restrict access to storage.
    }
    return currentKey;
}
const KEY=window.AndroidBridge ? (window.ROUTE_STORAGE || "marshrut-store") : publicProfileKey(), $=id=>document.getElementById(id), TOUR_KEY="courier-route-tour-v1", firstInstall=(()=>{try{return !localStorage.getItem(KEY)}catch(_){return false}})();
const districts0=window.ROUTE_DISTRICTS || [];
const seed=Array.isArray(window.ROUTE_SEED)?window.ROUTE_SEED:[], now=new Date(), today=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10), APP_VERSION=window.ROUTE_RELEASE.version;
const DEFAULT_BASE=window.ROUTE_BASE || {address:"",lat:"",lon:""};
const CHANGELOG=window.ROUTE_RELEASE.history;
if ($("openWebVersion") && window.ROUTE_RELEASE.webUrl) {
    $("openWebVersion").href = window.ROUTE_RELEASE.webUrl;
}
const uid=p=>String(p||"x")+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function defaultDistrictCode(name){return (window.ROUTE_CODES || {})[name] || ""}
function empty(){return{districts:districts0.slice(),districtCodes:districts0.map(defaultDistrictCode),contacts:(window.ROUTE_CONTACTS||[]).map(x=>({...x})),clients:seed.map(c=>addSeedClient(c,c.district)),plans:{},activeStops:{},base:{...DEFAULT_BASE},activeDistrict:0,shifts:{...(window.ROUTE_30?.shifts||{})},settings:{uiScale:1,themeMode:"system",portraitLock:false,reminderEnabled:false,reminderTime:"19:00",navigationApp:"ask"},barcodes:(window.ROUTE_BARCODES || []).map(b=>({...b})),directoryLayoutVersion:1,seedVersion:window.ROUTE_SEED_VERSION || 0,...(window.ROUTE_DIRECTORY_FLAGS || {})}}
function normalizeState(s,restore=false){if(!s||!Array.isArray(s.clients)||!Array.isArray(s.districts))return empty();// Versions of the public site shipped eight empty, numbered placeholder districts.
if(!window.ROUTE_STORAGE && !s.directoryLayoutVersion && s.districts.length===8 && s.districts.every((name,i)=>name==="Район "+(i+1)) &&
   s.clients.length===0 && !(s.districtCodes||[]).some(Boolean) &&
   !Object.values(s.plans||{}).some(rows=>rows.length) && !Object.values(s.shifts||{}).some(v=>String(v).startsWith("D:"))) {
    s.districts=[]; s.districtCodes=[];
}
s.contacts = Array.isArray(s.contacts) ? s.contacts.filter(c => c && ["name","role","phone"].every(k => typeof c[k]==="string")) : [];
s.directoryLayoutVersion=1;
s.districts=s.districts.filter(x=>String(x||"").trim()).map(x=>String(x).trim());s.districtCodes=Array.isArray(s.districtCodes)?s.districtCodes:[];s.districtCodes=s.districts.map((d,i)=>String(s.districtCodes[i]??defaultDistrictCode(d)).toUpperCase().slice(0,8));s.plans=s.plans&&typeof s.plans==="object"?s.plans:{};s.activeStops=s.activeStops&&typeof s.activeStops==="object"?s.activeStops:{};s.base={...DEFAULT_BASE,...(s.base&&typeof s.base==="object"?s.base:{})};s.shifts=s.shifts&&typeof s.shifts==="object"?s.shifts:{};s.settings={uiScale:1,themeMode:"system",portraitLock:false,reminderEnabled:false,reminderTime:"19:00",navigationApp:"ask",...(s.settings&&typeof s.settings==="object"?s.settings:{})};s.barcodes=Array.isArray(s.barcodes)?s.barcodes:[];s.activeDistrict=Math.max(0,Math.min(Number(s.activeDistrict)||0,s.districts.length-1));for(const c of s.clients){c.phone=String(c.phone||"");c.inactive=!!c.inactive;c.worksSaturday=!!c.worksSaturday;c.callBefore=!!c.callBefore;if(!Array.isArray(c.addresses)||!c.addresses.length)c.addresses=[{id:uid("a"),label:"Основной",address:c.address||"",lat:c.lat||"",lon:c.lon||""}];c.addresses=c.addresses.map(a=>({receiving:Array.isArray(a.receiving)?a.receiving.slice(0,5):[],id:a.id||uid("a"),label:String(a.label||"Адрес"),address:String(a.address||""),lat:String(a.lat||""),lon:String(a.lon||"")}));if(!c.addresses.some(a=>a.id===c.defaultAddressId))c.defaultAddressId=c.addresses[0].id;const a=c.addresses.find(x=>x.id===c.defaultAddressId),seeded=seed.find(x=>x.id===c.id);if(!restore&&seeded&&a.address.trim()===String(seeded.address||"").trim()&&seeded.lat&&seeded.lon&&!a.lat&&!a.lon&&String(c.name||"").trim()===String(seeded.name||"").trim()){a.lat=seeded.lat;a.lon=seeded.lon}c.address=a.address;c.lat=a.lat;c.lon=a.lon;c.district=c.archivedFrom?-1:Math.max(0,Math.min(Number(c.district)||0,s.districts.length-1))}const extra=window.ROUTE_EXTRA_ADDRESS;
if(!restore && extra && !s[extra.versionFlag]){
    const c=s.clients.find(c=>c.id===extra.clientId || c.name===extra.name);
    if(c && !c.addresses.some(a=>a.id===extra.address.id || (Number(a.lat)===Number(extra.address.lat) && Number(a.lon)===Number(extra.address.lon)))) c.addresses.push({...extra.address});
    s[extra.versionFlag]=1;
}
for(const rows of Object.values(s.plans)) if(Array.isArray(rows)) for(const row of rows){
    if(!row.addressId) row.addressId=s.clients.find(c=>c.id===row.id)?.defaultAddressId;
}
if (restore) { s.seedVersion=window.ROUTE_SEED_VERSION || 0; if(extra)s[extra.versionFlag]=1; }
else applyDirectoryUpdate(s);
return s}
function readState(){try{return normalizeState(JSON.parse(localStorage.getItem(KEY)||"null"))}catch(_){return empty()}}
let state=readState(),toastTimer,scanStream,scanFrame;
if(languageCodes.includes(state.settings.language))document.documentElement.lang=state.settings.language;
$("dateInput").value=today;
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(s){$("toast").textContent=tr(s);$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2800)}
function client(id){return state.clients.find(c=>c.id===id&&!c.inactive&&!c.archivedFrom)}function pkey(date=$("dateInput").value,d=state.activeDistrict){return date+"|"+d}function plan(){if(!Array.isArray(state.plans[pkey()]))state.plans[pkey()]=[];return state.plans[pkey()]}
function save(){localStorage.setItem(KEY,JSON.stringify(state));syncNativeReminder()}
function addSeedClient(source,districtIndex){
    const {mainLabel,otherAddresses=[],...fields}=source;
    const address={id:uid("a"),label:mainLabel||"Основной",address:source.address||"",lat:source.lat||"",lon:source.lon||""};
    const addresses=[address,...otherAddresses.map(a=>({...a}))];
    if(window.ROUTE_EXTRA_ADDRESS?.clientId===source.id)addresses.push({...window.ROUTE_EXTRA_ADDRESS.address});
    return {...fields,district:districtIndex,addresses,defaultAddressId:address.id,worksSaturday:!!source.worksSaturday,callBefore:!!source.callBefore};
}

function applyDirectoryUpdate(){}
function clientStatus(c){return c.archivedFrom?"Архив":c.inactive?"Закрыт":"Активен";}

function addressFor(c,id){if(!c)return{label:"",address:"",lat:"",lon:""};return c.addresses.find(a=>a.id===id)||c.addresses.find(a=>a.id===c.defaultAddressId)||c.addresses[0]||{label:"",address:c.address||"",lat:c.lat||"",lon:c.lon||""}}
function phoneTarget(v){return String(v||"").replace(/[^\d+]/g,"")}
function parseCoords(value){let s=String(value||"").trim();try{s=decodeURIComponent(s)}catch(_){}const y=s.match(/[?&](?:ll|pt|whatshere\[point\])=\s*(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,2}(?:\.\d+)?)/i);if(y){const lon=Number(y[1]),lat=Number(y[2]);if(Math.abs(lat)<=90&&Math.abs(lon)<=180)return{lat:String(lat),lon:String(lon)}}const m=s.match(/(-?\d{1,2}(?:\.\d+)?)\s*[,;]\s*(-?\d{1,3}(?:\.\d+)?)/);if(!m)return null;let a=Number(m[1]),b=Number(m[2]);if(Math.abs(a)<=90&&Math.abs(b)<=180)return{lat:String(a),lon:String(b)};if(Math.abs(b)<=90&&Math.abs(a)<=180)return{lat:String(b),lon:String(a)};return null}
function addressCoords(v){const s=String(v||"").trim();return /^-?\d{1,3}(?:\.\d+)?\s*[,;]\s*-?\d{1,3}(?:\.\d+)?$/.test(s)||/[?&](?:ll|pt|rtext|whatshere\[point\])=/i.test(s)?parseCoords(s):null}
function coords(c,addressId){const a=addressFor(c,addressId);let lat=String(a.lat||"").trim(),lon=String(a.lon||"").trim();if(!lat||!lon){const p=addressCoords(a.address);if(p){lat=p.lat;lon=p.lon}}if(!lat||!lon){const p=parseCoords(lat);if(p){lat=p.lat;lon=p.lon}}const n=Number(lat.replace(",",".")),m=Number(lon.replace(",","."));return lat&&lon&&Number.isFinite(n)&&Number.isFinite(m)&&Math.abs(n)<=90&&Math.abs(m)<=180?n.toFixed(6)+","+m.toFixed(6):null}
function districtAbbr(name,index){const i=index==null?state.districts.indexOf(name):Number(index);return (i>=0&&state.districtCodes[i])||String(name||"Район")}
function render(){const tabs=$("tabs");tabs.innerHTML=state.districts.map((d,i)=>'<button class="tab '+(i===state.activeDistrict?"active":"")+'" data-tab="'+i+'">'+esc(d)+' <span>'+state.clients.filter(c=>c.district===i&&!c.inactive).length+'</span></button>').join("");$("district").innerHTML=state.districts.map((d,i)=>'<option value="'+i+'">'+esc(d)+'</option>').join("");renderClients();renderPlan();if(!$("settingsPage").hidden)renderArchive();save()}
function routeKey(x){return encodeURIComponent(x.id)+"|"+encodeURIComponent(x.addressId||"")}function routeParts(key){try{return String(key||"").split("|").map(decodeURIComponent)}catch(_){return["",""]}}let saturdayOnly=false;
$("saturdayBtn").addEventListener("click",()=>{
    saturdayOnly=!saturdayOnly;
    $("saturdayBtn").setAttribute("aria-pressed",String(saturdayOnly));
    renderClients();
});
function renderClients(){const all=state.clients.filter(c=>c.district===state.activeDistrict&&!c.inactive),q=$("search").value.trim().toLowerCase(),pl=plan();const shown=all.filter(c=>(!saturdayOnly||c.worksSaturday)&&(!q||(c.name+" "+c.addresses.map(a=>a.label+" "+a.address).join(" ")+" "+c.phone+" "+(c.note||"")+" "+(c.worksSaturday?"работает в выходной ":"")+(c.callBefore?"звонить перед выездом":"")).toLowerCase().includes(q)));$("clientCount").textContent=tr("Клиенты")+" · "+shown.length+" / "+all.length;if(!shown.length){$("clients").innerHTML='<div class="empty"><b>'+(all.length?"Ничего не найдено":"В этом районе пока нет клиентов")+'</b><p>'+(all.length?"Измените поиск или фильтр клиентов.":"Добавьте карточку или импортируйте список.")+'</p><button class="btn btn-lime" id="emptyAdd">＋ Добавить клиента</button></div>';return}$("clients").innerHTML=shown.map(c=>{const stops=pl.filter(x=>x.id===c.id),row=stops[0],n=row?pl.findIndex(x=>routeKey(x)===routeKey(row))+1:"",tel=phoneTarget(c.phone),addressId=row?row.addressId:c.defaultAddressId,a=addressFor(c,addressId),flags=(c.worksSaturday?'<span class="client-flag">Работает в выходной</span>':"")+(c.callBefore?'<span class="client-flag call">Звонить перед выездом</span>':""),multiple=c.addresses.length>1;let selector="";if(multiple){selector='<div class="route-address-options"><div class="route-address-title">Адреса для маршрута</div>'+c.addresses.map(x=>'<label class="route-address-option"><input class="check" type="checkbox" data-select="'+esc(routeKey({id:c.id,addressId:x.id}))+'" '+(stops.some(r=>r.addressId===x.id)?"checked":"")+'><span><b>'+esc(x.label||"Адрес")+'</b><small>'+esc(x.address||"Адрес не указан")+'</small></span></label>').join("")+"</div>"}const check=multiple?'<span class="check-spacer" aria-hidden="true"></span>':'<input class="check" type="checkbox" data-select="'+esc(routeKey({id:c.id,addressId:c.defaultAddressId}))+'" '+(stops.some(r=>r.addressId===c.defaultAddressId)?"checked":"")+' aria-label="Добавить адрес в маршрут">';return '<article class="client '+(stops.length?"selected":"")+'">'+check+'<div class="client-info"><div class="name">'+(row?'<span class="ord">'+n+'</span>':"")+esc(c.name)+'</div><div class="addr">'+esc(a.address||"Адрес не указан")+'</div><div class="contact-buttons"><button type="button" class="map-point" data-show-map="'+esc(c.id)+'" data-map-address="'+esc(a.id)+'">⌖ Показать на карте</button>'+(tel?'<a class="phone-link" href="tel:'+esc(tel)+'">☎ '+esc(c.phone)+'</a>':"")+'</div>'+selector+(c.note?'<div class="note">'+esc(c.note)+'</div>':"")+(flags?'<div class="client-flags-view">'+flags+'</div>':"")+'</div><div class="client-actions"><span class="geo '+(coords(c,a.id)?"yes":"no")+'">'+(coords(c,a.id)?"ТОЧКА ЕСТЬ":"НУЖНА ТОЧКА")+'</span><button class="edit" data-edit="'+esc(c.id)+'" aria-label="Редактировать">✎</button></div></article>'}).join("")}
function routeURL(rows,web){const r="~"+rows.map(x=>coords(client(x.id),x.addressId)).join("~");return web?"https://yandex.ru/maps/?mode=routes&rtext="+encodeURIComponent(r)+"&rtt=auto":"yandexmaps://maps.yandex.ru/?rtext="+encodeURIComponent(r)+"&rtt=auto"}
function navigatorURL(rows){const points=rows.map(x=>coords(client(x.id),x.addressId)).filter(Boolean).map(p=>p.split(",").map(v=>v.trim()));if(!points.length)return"yandexnavi://";const last=points[points.length-1],params=new URLSearchParams({lat_to:last[0],lon_to:last[1]});points.slice(0,-1).forEach((p,i)=>{params.set("lat_via_"+i,p[0]);params.set("lon_via_"+i,p[1])});return"yandexnavi://build_route_on_map?"+params.toString()}
function mapPointURL(c,web,addressId){const p=coords(c,addressId);if(!p)return mapSearch(c,web,addressId);const [lat,lon]=p.split(","),q="ll="+encodeURIComponent(lon+","+lat)+"&z=17&pt="+encodeURIComponent(lon+","+lat+",pm2rdm");return(web?"https://yandex.ru/maps/?":"yandexmaps://maps.yandex.ru/?")+q}
function mapSearch(c,web,addressId){let address=String(addressFor(c,addressId).address||c.name||"").trim();if(window.formatRouteAddress)address=window.formatRouteAddress(c,address);return(web?"https://yandex.ru/maps/?text=":"yandexmaps://maps.yandex.ru/?text=")+encodeURIComponent(address)}
function basePoint(){let lat=String(state.base.lat||"").trim(),lon=String(state.base.lon||"").trim();if(!lat||!lon){const p=parseCoords(lat)||addressCoords(state.base.address);if(p){lat=p.lat;lon=p.lon}}const a=Number(lat.replace(",",".")),b=Number(lon.replace(",","."));return lat&&lon&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180?a.toFixed(6)+","+b.toFixed(6):null}
function navigateToBase(){const p=basePoint(),app=state.settings.navigationApp;if(app==="navigator")location.href=p?"yandexnavi://build_route_on_map?lat_to="+encodeURIComponent(p.split(",")[0])+"&lon_to="+encodeURIComponent(p.split(",")[1]):"yandexnavi://map_search?text="+encodeURIComponent(state.base.address);else if(p)location.href="yandexmaps://maps.yandex.ru/?rtext=~"+encodeURIComponent(p)+"&rtt=auto";else location.href="yandexmaps://maps.yandex.ru/?text="+encodeURIComponent(state.base.address)}
function confirmBase(){
    if ((state.base.address || state.base.lat) && !$("baseConfirmDialog").open) $("baseConfirmDialog").showModal();
}
function promptBase(){
    const missed=plan().filter(row=>row.skipped && client(row.id));
    if (!missed.length) { confirmBase(); return; }
    $("missedMessage").textContent="Пропущено точек: "+missed.length+". Проверьте их перед возвращением на базу.";
    if (!$("missedDialog").open) $("missedDialog").showModal();
}
$("reviewMissed").addEventListener("click",()=>{
    $("missedDialog").close();
    document.querySelector(".stop.skipped .stopnum")?.focus();
});
$("continueBase").addEventListener("click",()=>{ $("missedDialog").close(); confirmBase(); });
function stopKey(x){return routeKey(x)}function resolvedStop(x){return !!(x.done||x.skipped)}function pendingStops(){return plan().filter(x=>!resolvedStop(x)&&client(x.id))}function getActiveStop(pl=plan()){const value=state.activeStops[pkey()]||"";return pl.find(x=>!resolvedStop(x)&&(stopKey(x)===value||x.id+"::"+x.addressId===value))||pl.find(x=>x.id===value&&!resolvedStop(x))||null}function nextPendingAfter(pl,current){const i=pl.indexOf(current);return pl.slice(i+1).find(x=>!resolvedStop(x)&&client(x.id))||pl.find(x=>!resolvedStop(x)&&client(x.id))||null}function suggestOrder(){
 const pending=pendingStops();
 if(!pending.length)return toast("Добавьте точки в маршрут");
 const point=x=>coords(client(x.id),x.addressId)?.split(",").map(Number);
 const last=plan().filter(x=>x.done).at(-1);
 const origin=last?point(last):[Number(state.base.lat),Number(state.base.lon)];
 if(!origin||!origin.every(Number.isFinite)||(!last&&(!state.base.lat||!state.base.lon))||pending.some(x=>!point(x)))return toast("Проверьте координаты базы и точек");
 const clock=n=>String(Math.floor(n/60)%24).padStart(2,"0")+":"+String(n%60).padStart(2,"0")+(n>=1440?" +"+Math.floor(n/1440)+" дн.":"");
 const now=new Date();
 const departure=prompt("Время выезда "+(last?"от последней выполненной точки":"с базы")+" (ЧЧ:ММ)",clock(now.getHours()*60+now.getMinutes()));
 if(departure===null)return;
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(departure))return toast("Введите время в формате ЧЧ:ММ");
 const min=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
 const jobs=pending.map(x=>{
  const c=client(x.id),a=addressFor(c,x.addressId);
  const [from,to,lunch,end,duration]=a.receiving||[];
  return {x,pos:point(x),name:c.name+" · "+a.label,from:from?min(from):0,to:to?min(to):Infinity,lunch:lunch?min(lunch):Infinity,end:end?min(end):0,duration:duration?Number(duration):10};
 });
 function run(order,details=false){
  let pos=origin,time=min(departure),late=0,miss=0,drive=0,rows=[];
  for(const a of order){
   const km=111.2*Math.hypot(pos[0]-a.pos[0],(pos[1]-a.pos[1])*Math.cos((pos[0]+a.pos[0])*Math.PI/360));
   const travel=Math.ceil(km*1.3*60/30);
   drive+=travel;
   const arrival=time+travel;
   let start=Math.max(arrival,a.from);
   if(start<a.end&&start+a.duration>a.lunch)start=a.end;
   time=start+a.duration;
   pos=a.pos;
   if(time>a.to){miss++;late+=time-a.to}
   if(details)rows.push(clock(arrival)+" → "+clock(time)+"  "+a.name+(start>arrival?" · ожидание "+(start-arrival)+" мин":"")+(time>a.to?" · ⚠ опоздание "+(time-a.to)+" мин":""));
  }
  return {miss,late,time,drive,rows};
 }
 const better=(a,b)=>a.miss!==b.miss?a.miss<b.miss:a.late!==b.late?a.late<b.late:a.time!==b.time?a.time<b.time:a.drive<b.drive;
 let best=jobs,score=run(jobs);
 for(const initial of [jobs,[...jobs].sort((a,b)=>a.to-b.to)]){
  let order=initial,base=run(order);
  for(let pass=0;pass<8;pass++){
   let next=order;
   for(let i=0;i<order.length;i++)for(let k=0;k<order.length;k++){
    if(i===k)continue;
    const alt=order.slice();alt.splice(k,0,alt.splice(i,1)[0]);
    const v=run(alt);
    if(better(v,base)){base=v;next=alt}
   }
   if(order===next)break;
   order=next;
  }
  if(better(base,score)){best=order;score=base}
 }
 const summary=v=>"финиш "+clock(v.time)+", в пути "+v.drive+" мин, опозданий "+v.miss+" ("+v.late+" мин)";
 const d=document.createElement("dialog");
 d.style.cssText="max-height:85dvh;width:min(94vw,540px);overflow:auto;padding:18px;border:0;border-radius:20px";
 d.innerHTML='<h3>План доставки</h3><p>Оценка без пробок. По прямой × 1,3 при 30 км/ч. Разгрузка по умолчанию 10 мин.</p><p>Сейчас · '+summary(run(jobs))+'</p><b>'+(best===jobs?"Оставить порядок":"Предложение · "+summary(score))+'</b><p>Прибытие → конец разгрузки</p>'+run(best,true).rows.map((r,i)=>'<p>'+ (i+1)+'. '+esc(r)+'</p>').join("")+'<button class="mini-btn">Закрыть</button> '+(best===jobs?"":'<button class="mini-btn">Применить порядок</button>');
 document.body.append(d);
 d.onclose=()=>d.remove();
 d.querySelector("button").onclick=()=>d.close();
 if(best!==jobs)d.querySelectorAll("button")[1].onclick=()=>{
  let idx=0;
  state.plans[pkey()]=plan().map(x=>pending.includes(x)?best[idx++].x:x);
  state.activeStops[pkey()]=stopKey(best[0].x);
  render();d.close();
 };
 d.showModal();
}
$("suggestOrder").onclick=suggestOrder;
function renderPlan(){const pl=plan().filter(x=>client(x.id)),done=pl.filter(x=>x.done).length,skipped=pl.filter(x=>x.skipped).length,resolved=done+skipped;let active=getActiveStop(pl);if(active&&state.activeStops[pkey()]!==stopKey(active))state.activeStops[pkey()]=stopKey(active);const activeId=active?stopKey(active):"";$("routeCount").textContent=pl.length;$("doneCount").textContent=document.documentElement.lang==="ru"?done+" выполнено · "+skipped+" пропущено":"✓ "+done+" · × "+skipped;$("totalCount").textContent=document.documentElement.lang==="ru"?pl.length+(pl.length===1?" точка":pl.length>1&&pl.length<5?" точки":" точек"):tr("Маршрут")+" · "+pl.length;$("fill").style.width=(pl.length?Math.round(resolved/pl.length*100):0)+"%";$("routeTitle").textContent=$("dateInput").value===today?"На сегодня":"На "+new Date($("dateInput").value+"T12:00:00").toLocaleDateString(document.documentElement.lang,{day:"numeric",month:"short"});$("routeList").innerHTML=pl.length?pl.map((x,i)=>{const c=client(x.id),a=addressFor(c,x.addressId),idx=plan().indexOf(x),cls=x.skipped?"skipped":x.done?"done":"";return '<div class="stop '+cls+(stopKey(x)===activeId&&!resolvedStop(x)?" current":"")+'" data-stop-index="'+idx+'"><button class="stopnum" data-done="'+idx+'">'+(x.skipped?"×":x.done?"✓":i+1)+'</button><div><div class="stopname">'+esc(c.name)+" · "+esc(a.label)+'</div><div class="stopaddr">'+esc(a.address||"Адрес не указан")+'</div><div class="stopaddr" style="font-weight:600">Приём · '+esc(hoursText(a))+'</div></div><div class="reorder"><button class="drag-handle" type="button" aria-label="Перетащить точку">⠿</button><button data-move="-1" data-index="'+idx+'" aria-label="Выше">↑</button><button data-move="1" data-index="'+idx+'" aria-label="Ниже">↓</button></div></div>'}).join(""):'<div class="routeempty">Отметьте клиентов слева.<br>Очередь сохраняется для выбранной даты.</div>';const pending=pendingStops().slice(0,19),ready=pending.length&&pending.every(x=>coords(client(x.id),x.addressId));$("openRoute").textContent=pending.length||!pl.length?"Начать маршрут":"Маршрут завершён";$("openRoute").href="#";$("webRoute").href=ready?routeURL(pending,true):"https://yandex.ru/maps/";$("nextStop").textContent="Доставлено — к следующей";$("nextStop").disabled=!active||resolvedStop(active);$("skipStop").disabled=!active||resolvedStop(active);$("baseRoute").hidden=!(pl.length&&resolved===pl.length)}
$("tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(b){state.activeDistrict=Number(b.dataset.tab);$("search").value="";render()}});$("dateInput").addEventListener("change",render);$("search").addEventListener("input",renderClients);$("clients").addEventListener("click",e=>{const b=e.target.closest("[data-show-map]");if(!b)return;const c=client(b.dataset.showMap);if(c)location.href=mapPointURL(c,false,b.dataset.mapAddress)});
window.onVoiceSearchResult=text=>{if(text){$("search").value=text;renderClients()}else toast("Не удалось распознать речь.")};
let voiceAudio, browserSpeech, voiceActive=false;
window.voiceState=active=>{
    if(active===voiceActive)return;
    voiceActive=active;
    $("voiceBtn").classList.toggle("listening",active);
    $("voiceBtn").setAttribute("aria-pressed",String(active));
    if(!voiceAudio)return;
    try{
        const ctx=voiceAudio, start=ctx.currentTime;
        const tone=ctx.createOscillator(), gain=ctx.createGain();
        tone.frequency.setValueAtTime(active?540:900,start);
        tone.frequency.exponentialRampToValueAtTime(active?900:540,start+0.14);
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(0.18,start+0.012);
        gain.gain.linearRampToValueAtTime(0,start+0.15);
        tone.connect(gain);gain.connect(ctx.destination);
        tone.start(start);tone.stop(start+0.16);
    }catch(_){}
};
$("voiceBtn").addEventListener("click",()=>{
    try{
        voiceAudio ||= new (window.AudioContext||window.webkitAudioContext)();
        voiceAudio.resume().catch(()=>{});
    }catch(_){}
    if(window.AndroidBridge?.startVoiceSearch){AndroidBridge.startVoiceSearch();return}
    if(browserSpeech){browserSpeech.stop();return}
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){toast("Голосовой поиск недоступен в этом браузере.");return}
    const rec=browserSpeech=new SR();
    rec.lang="ru-RU";rec.interimResults=false;
    rec.onstart=()=>window.voiceState(true);
    rec.onaudioend=()=>window.voiceState(false);
    rec.onend=()=>{browserSpeech=null;window.voiceState(false)};
    rec.onerror=()=>{window.voiceState(false);toast("Не удалось распознать речь.")};
    rec.onresult=e=>window.onVoiceSearchResult(e.results[0][0].transcript);
    try{rec.start()}catch(_){rec.onend();toast("Не удалось включить микрофон.")}
});
$("clients").addEventListener("change",e=>{const b=e.target.closest("[data-select]");if(!b)return;const[id,addressId]=routeParts(b.dataset.select);if(!id||!addressId)return;const key=routeKey({id,addressId}),p=plan();if(b.checked){if(!p.some(x=>routeKey(x)===key))p.push({id,addressId,done:false})}else{state.plans[pkey()]=p.filter(x=>routeKey(x)!==key);if(state.activeStops[pkey()]===key)delete state.activeStops[pkey()]}render()});$("clients").addEventListener("click",e=>{if(e.target.closest("#emptyAdd")){openForm();return}const b=e.target.closest("[data-edit]");if(b)openForm(client(b.dataset.edit))});

$("routeList").addEventListener("click",e=>{const done=e.target.closest("[data-done]");if(done){const item=plan()[Number(done.dataset.done)],wasActive=item&&getActiveStop(plan())===item;if(item){if(item.skipped){item.skipped=false;item.done=false}else item.done=!item.done;if(item.done&&wasActive){const next=nextPendingAfter(plan(),item);if(next)state.activeStops[pkey()]=stopKey(next);else delete state.activeStops[pkey()]}const stops=plan().filter(x=>client(x.id));if(stops.length&&stops.every(resolvedStop)){render();promptBase();return}}render();return}const b=e.target.closest("[data-move]");if(!b)return;const p=plan(),i=Number(b.dataset.index),j=i+Number(b.dataset.move);if(i>=0&&j>=0&&j<p.length){[p[i],p[j]]=[p[j],p[i]];render()}});
function receivingFields(a){
 const h=a.receiving||{};
 return '<details class="field full" data-hours style="grid-column:1/-1"><summary>Время приёма · '+esc(hoursText(a))+'</summary><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:10px 0">'+
 ["От","До","Обед с","Обед до","Разгрузка, мин"].map((name,i)=>'<label class="field">'+name+'<input style="min-width:0;width:100%" type="'+(i===4?'number" min="0" max="480" placeholder="10':'time')+'" value="'+esc(String(h[i]??""))+'"></label>').join("")+'</div></details>';
}
function hoursText(a){
 const [from,to,lunch,end,minutes]=Array.isArray(a.receiving)?a.receiving:[];
 return (from&&to?from+"–"+to:to?"до "+to:from?"с "+from:"без ограничений")+(lunch?" · обед "+lunch+"–"+end:"")+(minutes!==""&&minutes!=null?" · "+minutes+" мин":"");
}
function readHours(row){
 const values=Array.from(row.querySelectorAll("[data-hours] input"),input=>input.value);
 const [from,to,start,end]=values;
 if((from&&to&&from>=to)||!!start!==!!end||(start&&(start>=end||start<from||(to&&end>to)))){
   row.querySelector("details").open=true;
   toast("Проверьте начало и конец приёма и обеда в пределах дня.");
   return null;
 }
 return values;
}
function extraAddressHTML(a={}){return '<div class="extra-address" data-extra-address data-address-id="'+esc(a.id||"")+'"><label class="field">Название<input data-addr-label maxlength="60" value="'+esc(a.label||"")+'" placeholder="Сервис"></label><label class="field">Адрес<input data-addr-value maxlength="220" value="'+esc(a.address||"")+'" placeholder="Улица, дом"></label><label class="field full">Координаты DD (широта, долгота)<input data-addr-coords value="'+esc(a.lat&&a.lon?a.lat+", "+a.lon:a.lat||"")+'" inputmode="decimal" placeholder="55.000000, 40.000000"></label>'+receivingFields(a)+'<button class="mini-btn delete-address" type="button" data-remove-extra>Удалить адрес</button></div>'}
function openForm(c){if(!state.districts.length){$("addDistrictHomeBtn").click();toast("Сначала добавьте район для клиента.");return}$("clientForm").reset();$("id").value=c?c.id:"";$("dialogTitle").textContent=c?"Карточка клиента":"Новый клиент";$("name").value=c?c.name:"";const a=c?addressFor(c,c.defaultAddressId):{label:"Основной",address:"",lat:"",lon:""};$("addressLabel").value=a.label||"Основной";$("address").value=a.address||"";$("phone").value=c?(c.phone||""):"";$("worksSaturday").checked=!!(c&&c.worksSaturday);$("callBefore").checked=!!(c&&c.callBefore);$("note").value=c?(c.note||""):"";$("lat").value=a.lat&&a.lon?a.lat+", "+a.lon:a.lat||"";$("district").value=c?String(c.district):String(state.activeDistrict);$("primaryHours").innerHTML=receivingFields(a);$("extraAddresses").innerHTML=c?c.addresses.filter(x=>x.id!==a.id).map(extraAddressHTML).join(""):"";$("deleteBtn").hidden=!c;$("archiveClientBtn").hidden=!c;$("clientDialog").showModal()}
$("addBtn").addEventListener("click",()=>openForm());$("addAddressBtn").addEventListener("click",()=>$("extraAddresses").insertAdjacentHTML("beforeend",extraAddressHTML()));$("extraAddresses").addEventListener("click",e=>{if(e.target.closest("[data-remove-extra]"))e.target.closest("[data-extra-address]").remove()});
$("clientForm").addEventListener("submit",e=>{e.preventDefault();let lat=$("lat").value.trim(),lon="";const point=parseCoords(lat);if(point){lat=point.lat;lon=point.lon}else if(!lat){const point=addressCoords($("address").value);if(point){lat=point.lat;lon=point.lon}}const old=client($("id").value),oldMain=old?addressFor(old,old.defaultAddressId):null;const mainHours=readHours($("primaryHours"));
if(!mainHours)return;
for(const el of document.querySelectorAll("[data-extra-address]"))if(!readHours(el))return;
const addresses=[{receiving:mainHours,id:oldMain?oldMain.id:uid("a"),label:$("addressLabel").value.trim()||"Основной",address:$("address").value.trim(),lat,lon}];document.querySelectorAll("[data-extra-address]").forEach(row=>{let coordinates=row.querySelector("[data-addr-coords]").value.trim(),al="",ao="",address=row.querySelector("[data-addr-value]").value.trim();const pair=parseCoords(coordinates);if(pair){al=pair.lat;ao=pair.lon}else if(!coordinates){const p=addressCoords(address);if(p){al=p.lat;ao=p.lon}}else al=coordinates;if(address)addresses.push({receiving:readHours(row),id:row.dataset.addressId||uid("a"),label:row.querySelector("[data-addr-label]").value.trim()||"Дополнительный",address,lat:al,lon:ao})});const data={id:$("id").value||uid("c"),name:$("name").value.trim(),address:addresses[0].address,addresses,defaultAddressId:addresses.some(x=>x.id===old?.defaultAddressId)?old.defaultAddressId:addresses[0].id,phone:$("phone").value.trim(),worksSaturday:$("worksSaturday").checked,callBefore:$("callBefore").checked,note:$("note").value.trim(),lat:addresses[0].lat,lon:addresses[0].lon,district:Number($("district").value)};if(old)Object.assign(old,data);else state.clients.push(data);state.activeDistrict=data.district;$("clientDialog").close();render();toast(old?"Карточка обновлена.":"Клиент добавлен.")});
$("deleteBtn").addEventListener("click",()=>{const c=client($("id").value);if(!c||!confirm("Удалить клиента «"+c.name+"» и убрать его из маршрутов?"))return;state.clients=state.clients.filter(x=>x.id!==c.id);Object.keys(state.plans).forEach(k=>state.plans[k]=state.plans[k].filter(x=>x.id!==c.id));Object.keys(state.activeStops).forEach(k=>{if(state.activeStops[k]===c.id)delete state.activeStops[k]});$("clientDialog").close();render();toast("Клиент удалён.")});
function launchRouteWith(app) {
    const rows = pendingStops().slice(0,19);
    if (!rows.length) return;
    const first = rows[0], c = client(first.id);
    const complete = rows.every(x => coords(client(x.id),x.addressId));
    const section = complete ? rows : [first];
    const point = coords(c, first.addressId);
    let url;
    if (point) url = app === "navigator" ? navigatorURL(section) : routeURL(section,false);
    else if (app === "navigator") url = "yandexnavi://map_search?text=" + encodeURIComponent(addressFor(c,first.addressId).address || c.name);
    else url = mapSearch(c,false,first.addressId);
    if (window.AndroidBridge?.startNavigation) {
        if (!AndroidBridge.startNavigation(app,url)) {
            toast("Приложение недоступно. Измените выбор в настройках или откройте карты в браузере.");
            return;
        }
    } else location.href = url;
    state.activeStops[pkey()] = stopKey(first);
    (state.routeApps ||= {})[pkey()] = app;
    render();
    if (!complete) toast("В участке есть адрес без координат. Открыта первая точка.");
}

function beginRoute(){const p=pendingStops().slice(0,19);if(!p.length){toast("Добавьте доставки в очередь.");return}const app=state.settings.navigationApp||"ask";if(app==="ask"){$("navigationChoiceDialog").showModal();return}launchRouteWith(app)}$("chooseMapsBtn").addEventListener("click",()=>{state.settings.navigationApp="maps";save();$("navigationChoiceDialog").close();launchRouteWith("maps")});$("chooseNavigatorBtn").addEventListener("click",()=>{state.settings.navigationApp="navigator";save();$("navigationChoiceDialog").close();launchRouteWith("navigator")});$("openRoute").addEventListener("click",e=>{e.preventDefault();beginRoute()});$("webRoute").addEventListener("click",e=>{const p=pendingStops().slice(0,19);if(p.length&&p.every(x=>coords(client(x.id),x.addressId))){state.activeStops[pkey()]=stopKey(p[0]);(state.routeApps ||= {})[pkey()]="browser";render();return}e.preventDefault();toast("Для маршрута в браузере нужны координаты всех точек.")});function advanceActiveStop(skipped){const pl=plan(),active=getActiveStop(pl);if(!active){toast("Сначала нажмите «Начать маршрут».");return}active.done=!skipped;active.skipped=!!skipped;const next=nextPendingAfter(pl,active);if(next)state.activeStops[pkey()]=stopKey(next);else delete state.activeStops[pkey()];render();save();if(!next){promptBase();return}
    if(!skipped){
        const app=state.routeApps?.[pkey()] || state.settings.navigationApp;
        if(window.AndroidBridge?.resumeNavigation && (app==="maps"||app==="navigator")) AndroidBridge.resumeNavigation(app);
        else if(app==="maps"||app==="navigator") location.href=app==="navigator"?"yandexnavi://":"yandexmaps://";
        else if(app==="browser" && !window.AndroidBridge) window.open("", "courierRouteMap")?.focus();
    }}$("nextStop").addEventListener("click",()=>advanceActiveStop(false));$("skipStop").addEventListener("click",()=>advanceActiveStop(true));
$("baseRoute").addEventListener("click",promptBase);$("goBaseBtn").addEventListener("click",()=>{$("baseConfirmDialog").close();navigateToBase()});let dragRow=null,dragTimer=0,dragActive=false;$("routeList").addEventListener("pointerdown",e=>{const row=e.target.closest(".stop");if(!row||e.target.closest(".stopnum,.reorder button:not(.drag-handle)"))return;dragRow=row;dragActive=false;dragTimer=setTimeout(()=>{dragActive=true;row.classList.add("dragging");if(row.setPointerCapture)row.setPointerCapture(e.pointerId)},380)});$("routeList").addEventListener("pointermove",e=>{if(!dragRow)return;if(!dragActive)return;const under=document.elementFromPoint(e.clientX,e.clientY)?.closest(".stop");if(under&&under!==dragRow){const rect=under.getBoundingClientRect();$("routeList").insertBefore(dragRow,e.clientY<rect.top+rect.height/2?under:under.nextSibling)}});const finishDrag=()=>{clearTimeout(dragTimer);if(dragRow&&dragActive){const order=[...$("routeList").querySelectorAll("[data-stop-index]")].map(x=>Number(x.dataset.stopIndex)),source=plan(),ordered=order.map(i=>source[i]).filter(Boolean),used=new Set(order);state.plans[pkey()]=ordered.concat(source.filter((_,i)=>!used.has(i)));save();renderPlan()}if(dragRow)dragRow.classList.remove("dragging");dragRow=null;dragActive=false};$("routeList").addEventListener("pointerup",finishDrag);$("routeList").addEventListener("pointercancel",finishDrag);$("clearBtn").addEventListener("click",()=>{if(!plan().length){toast("Очередь уже пуста.");return}$("clearQueueDialog").showModal()});$("confirmClearQueue").addEventListener("click",()=>{state.plans[pkey()]=[];delete state.activeStops[pkey()];$("clearQueueDialog").close();render()});
function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),800)}function csvCell(v){return'"'+String(v==null?"":v).replace(/"/g,'""')+'"'}function csvDownload(name,rows){download(name,"\uFEFF"+rows.map(r=>r.map(csvCell).join(";")).join("\r\n"),"text/csv;charset=utf-8")}
function base64FromBytes(value){const bytes=value instanceof Uint8Array?value:new Uint8Array(value);let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+8192,bytes.length)));return btoa(binary)}async function shareXlsx(name,data){const bytes=data instanceof Uint8Array?data:new Uint8Array(data);if(window.AndroidBridge&&AndroidBridge.shareXlsx){try{AndroidBridge.shareXlsx(name,base64FromBytes(bytes));return}catch(error){console.warn("Android share failed",error)}}const file=new File([bytes],name,{type:XLSX_MIME});if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return}catch(error){if(error&&error.name==="AbortError")return}}download(name,bytes,XLSX_MIME)}
const XLSX_MIME="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";const clientHeaders=["ID клиента","Район","Имя","Телефон","Комментарий","Название адреса","Адрес","Координаты","Работает в выходной","Звонить перед выездом","Статус","Архивный район"];function clientSheetRows(){const rows=[clientHeaders];state.clients.forEach(c=>c.addresses.forEach(a=>rows.push([c.id,state.districts[c.district]||"",c.name,c.phone,c.note,a.label,a.address,a.lat&&a.lon?a.lat+", "+a.lon:"",c.worksSaturday?"Да":"Нет",c.callBefore?"Да":"Нет",clientStatus(c),c.archivedFrom||""])));return rows}function routeSheetRows(){const rows=[["Дата","Район","ID клиента","Клиент","ID адреса","Адрес","Код смены","Выполнено","Пропущено","Порядок"]];Object.entries(state.plans).forEach(([key,items])=>{const[date,didx]=key.split("|");(items||[]).forEach((item,index)=>{const c=client(item.id);if(!c)return;const a=addressFor(c,item.addressId);rows.push([date,state.districts[Number(didx)]||"",c.id,c.name,a.id,a.label+" — "+a.address,state.shifts[date]||"",item.done?"Да":"Нет",item.skipped?"Да":"Нет",index+1])})});return rows}function xmlEscape(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;")}function excelCol(n){let out="";for(n++;n;n=Math.floor((n-1)/26))out=String.fromCharCode(65+(n-1)%26)+out;return out}function xlsxSheetXml(rows){return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((row,ri)=>'<row r="'+(ri+1)+'">'+row.map((v,ci)=>v==null||v===""?"":'<c r="'+excelCol(ci)+(ri+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEscape(v)+'</t></is></c>').join("")+'</row>').join("")+'</sheetData></worksheet>'}function crc32(bytes){let c=-1;for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0}function zipStored(files){const enc=new TextEncoder(),locals=[],centrals=[];let offset=0;for(const[name,text]of files){const nb=enc.encode(name),data=enc.encode(text),crc=crc32(data),local=new Uint8Array(30+nb.length+data.length),lv=new DataView(local.buffer);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint16(8,0,true);lv.setUint16(12,0x21,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,nb.length,true);local.set(nb,30);local.set(data,30+nb.length);locals.push(local);const cen=new Uint8Array(46+nb.length),cv=new DataView(cen.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(10,0,true);cv.setUint16(14,0x21,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,nb.length,true);cv.setUint32(42,offset,true);cen.set(nb,46);centrals.push(cen);offset+=local.length}const centralSize=centrals.reduce((a,x)=>a+x.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);const all=[...locals,...centrals,end],result=new Uint8Array(all.reduce((a,x)=>a+x.length,0));let pos=0;for(const part of all){result.set(part,pos);pos+=part.length}return result}function downloadXlsx(sheets,name){const enc=new TextEncoder(),entries=[];const ct=['<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',...sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'),'</Types>'].join("");entries.push(["[Content_Types].xml",ct],["_rels/.rels",'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);entries.push(["xl/workbook.xml",'<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((x,i)=>'<sheet name="'+xmlEscape(x.name).slice(0,31)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join("")+'</sheets></workbook>']);entries.push(["xl/_rels/workbook.xml.rels",'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join("")+'</Relationships>']);sheets.forEach((x,i)=>entries.push(["xl/worksheets/sheet"+(i+1)+".xml",xlsxSheetXml(x.rows)]));shareXlsx(name,zipStored(entries))}function makeBackupSheets(){const json=JSON.stringify(state),chunks=[];for(let i=0;i<json.length;i+=30000)chunks.push([json.slice(i,i+30000)]);const shifts=[["Дата","Код смены","Смена"],...Object.entries(state.shifts).map(([d,v])=>[d,v,shiftName(v)])],barcodes=[["Код","Название","Избранное"],...state.barcodes.map(b=>[b.value,b.name,b.favorite?"Да":"Нет"])],districts=[["Район","Сокращение"],...state.districts.map((d,i)=>[d,state.districtCodes[i]||""])];return[{name:"Копия",rows:[["JSON часть"],...chunks]},{name:"Обзор",rows:[["Резервная копия приложения"],["Для восстановления импортируйте этот XLSX в приложение."]]},{name:"Клиенты",rows:clientSheetRows()},{name:"Маршруты",rows:routeSheetRows()},{name:"Смены",rows:shifts},{name:"Штрихкоды",rows:barcodes},{name:"Районы",rows:districts},{name:"Рабочие контакты",rows:[["Имя","Должность","Телефон"],...state.contacts.map(c=>[c.name,c.role,c.phone])]}]}$("backupBtn").addEventListener("click",()=>downloadXlsx(makeBackupSheets(),"маршрут-копия.xlsx"));$("templateBtn").addEventListener("click", () => {
    if (window.AndroidBridge?.saveImportTemplate) { AndroidBridge.saveImportTemplate(); return; }
    const link=document.createElement("a");
    link.href="./client-import-template.xlsx";
    link.download="client-import-template.xlsx";
    document.body.append(link);
    link.click();
    link.remove();
});
$("exportClientsBtn").addEventListener("click",()=>downloadXlsx([{name:"Клиенты",rows:clientSheetRows()}],"клиенты.xlsx"));$("exportRoutesBtn").addEventListener("click",()=>downloadXlsx([{name:"Маршруты",rows:routeSheetRows()}],"маршруты.xlsx"));function parseCSV(text){const first=text.split(/\r?\n/)[0]||"",sep=first.includes(";")?";":first.includes("\t")?"\t":",";let rows=[],r=[],cell="",q=false;for(let i=0;i<text.length;i++){const ch=text[i],n=text[i+1];if(ch==='"'&&q&&n==='"'){cell+='"';i++}else if(ch==='"')q=!q;else if(ch===sep&&!q){r.push(cell);cell=""}else if((ch==="\n"||ch==="\r")&&!q){if(ch==="\r"&&n==="\n")i++;r.push(cell);if(r.some(x=>x.trim()))rows.push(r);r=[];cell=""}else cell+=ch}r.push(cell);if(r.some(x=>x.trim()))rows.push(r);return rows}function norm(s){return String(s||"").toLowerCase().replace(/ё/g,"е").replace(/[^a-zа-я0-9]/g,"")}function csvFlag(v){return/^(1|true|да|yes|y|✓|x)$/i.test(String(v||"").trim())}function csvClosed(v){return/^(закрыт|закрыта|неактивен|inactive|closed)$/i.test(String(v||"").trim())}
function getDistrict(name,create){let d=state.districts.findIndex(x=>x.toLowerCase()===String(name||"").toLowerCase());if(d<0&&name)d=state.districts.findIndex(x=>districtAbbr(x)===norm(name).toUpperCase());const n=Number(name);if(d<0&&Number.isInteger(n)&&n>=1&&n<=state.districts.length)d=n-1;if(d<0&&create&&name){state.districts.push(String(name));state.districtCodes.push("");d=state.districts.length-1}return d<0?0:d}
function importCSV(text){const rows=parseCSV(text);if(rows.length<2){toast("В таблице нет строк с данными.");return}const nameHeaders=["имя","клиент","фио","название","name","customer"],routeClients=["клиент","имяклиента","customer"];let headerAt=-1;for(let i=0;i<Math.min(rows.length,20);i++){const candidate=rows[i].map(norm),hasRouteDate=candidate.some(x=>["дата","date"].includes(x)),hasRouteClient=candidate.some(x=>routeClients.includes(x));if(hasRouteDate&&hasRouteClient){headerAt=i;break}const hasName=candidate.some(x=>nameHeaders.includes(x)),hasClientField=candidate.some(x=>["район","district","area","idклиента","clientid","id","адрес","address","телефон","phone","названиеадреса","addresslabel"].includes(x));if(hasName&&hasClientField){headerAt=i;break}}if(headerAt<0)headerAt=0;const h=rows[headerAt].map(norm);rows.splice(0,headerAt+1);const col=names=>h.findIndex(x=>names.includes(x));if(col(["дата","date"])>=0&&col(["клиент","имяклиента","customer"])>=0){importRoutesCSV(h,rows,col);return}const ix={archived:col(["архивныйрайон"]),area:col(["район","district","area"]),id:col(["idклиента","clientid","id"]),name:col(["имя","клиент","фио","название","name","customer"]),address:col(["адрес","address"]),label:col(["названиеадреса","адресназвание","addresslabel"]),phone:col(["телефон","phone","mobile","контакт"]),note:col(["комментарий","примечание","подъезд","note","comment"]),lat:col(["широта","lat","latitude"]),lon:col(["долгота","lon","lng","longitude"]),coord:col(["координаты","coords","coordinates"]),sat:col(["работаетввыходной","работаетвсубботу","worksaturday","worksweekend"]),call:col(["звонитьпередвыездом","callbefore"]),status:col(["статус","состояние","status"])};if(ix.name<0){toast("В таблице нужен столбец «Имя».");return}let add=0,update=0;rows.forEach(r=>{const v=i=>i<0?"":String(r[i]||"").trim(),name=v(ix.name),addr=v(ix.address);if(!name)return;const archived=v(ix.archived)||(norm(v(ix.status))==="архив"?(v(ix.area)||"Без района"):""),d=archived?-1:getDistrict(v(ix.area),true),cid=v(ix.id);let c=cid?state.clients.find(x=>x.id===cid):state.clients.find(x=>x.district===d&&x.name.toLowerCase()===name.toLowerCase()&&(ix.phone<0||x.phone===v(ix.phone))&&(!archived||x.archivedFrom===archived));if(!c){c={id:cid||uid("c"),name,phone:v(ix.phone),note:v(ix.note),district:d,addresses:[],worksSaturday:ix.sat>=0?csvFlag(v(ix.sat)):false,callBefore:ix.call>=0?csvFlag(v(ix.call)):false,inactive:ix.status>=0?csvClosed(v(ix.status)):false};state.clients.push(c);add++}else{c.name=name;c.phone=v(ix.phone)||c.phone;c.note=v(ix.note)||c.note;c.district=d;if(ix.sat>=0)c.worksSaturday=csvFlag(v(ix.sat));if(ix.call>=0)c.callBefore=csvFlag(v(ix.call));if(ix.status>=0)c.inactive=csvClosed(v(ix.status));update++}if(archived){c.archivedFrom=archived;c.inactive=false;}else if(c.archivedFrom && ix.archived<0 && ix.status<0)c.district=-1;else delete c.archivedFrom;if(!Array.isArray(c.addresses))c.addresses=[];if(addr){let a=c.addresses.find(x=>x.address.toLowerCase()===addr.toLowerCase()&&x.label.toLowerCase()===(v(ix.label)||"основной").toLowerCase()),lat=v(ix.lat),lon=v(ix.lon);if((!lat||!lon)&&ix.coord>=0){const p=parseCoords(v(ix.coord));if(p){lat=p.lat;lon=p.lon}}if(!a)c.addresses.push({id:uid("a"),label:v(ix.label)||"Основной",address:addr,lat,lon});else{a.lat=lat||a.lat;a.lon=lon||a.lon}}if(!c.addresses.length)c.addresses=[{id:uid("a"),label:"Основной",address:"",lat:"",lon:""}];c.defaultAddressId=c.defaultAddressId||c.addresses[0].id;const a=addressFor(c,c.defaultAddressId);c.address=a.address;c.lat=a.lat;c.lon=a.lon});render();if($("districtEditor"))renderDistrictEditor();toast(document.documentElement.lang==="ru"?"Клиенты импортированы: "+add+" новых, "+update+" обновлено.":tr("Клиенты")+" +"+add+" · ↻ "+update)}
function importRoutesCSV(h,rows,col){const ix={date:col(["дата","date"]),district:col(["район","district"]),id:col(["idклиента","clientid"]),name:col(["клиент","имяклиента","customer"]),addressId:col(["idадреса","идреса","адресid","addressid"]),address:col(["адрес","адресдоставки","address"]),shift:col(["кодсмены","смена","shift"]),done:col(["выполнено","done"]),skipped:col(["пропущено","skipped"])};let count=0;rows.forEach(r=>{const v=i=>i<0?"":String(r[i]||"").trim(),date=v(ix.date),name=v(ix.name);if(!date||!name)return;const d=getDistrict(v(ix.district),true),c=v(ix.id)?client(v(ix.id)):state.clients.find(x=>x.district===d&&x.name.toLowerCase()===name.toLowerCase());if(!c)return;const raw=v(ix.address).replace(/^[^—]+ — /,""),a=c.addresses.find(x=>x.id===v(ix.addressId))||c.addresses.find(x=>x.address.toLowerCase()===raw.toLowerCase())||c.addresses[0];if(!a)return;const k=pkey(date,d);if(!Array.isArray(state.plans[k]))state.plans[k]=[];if(!state.plans[k].some(x=>x.id===c.id&&x.addressId===a.id))state.plans[k].push({id:c.id,addressId:a.id,done:csvFlag(v(ix.done)),skipped:csvFlag(v(ix.skipped))});if(v(ix.shift))state.shifts[date]=v(ix.shift);count++});render();toast("Маршруты импортированы: "+count+" точек.")}

async function parseXlsxRows(buffer){const bytes=new Uint8Array(buffer),view=new DataView(buffer),min=Math.max(0,bytes.length-65558);let eocd=-1;for(let i=bytes.length-22;i>=min;i--){if(view.getUint32(i,true)===0x06054b50){eocd=i;break}}if(eocd<0)throw new Error("Не найден ZIP-контейнер книги.");const count=view.getUint16(eocd+10,true);let offset=view.getUint32(eocd+16,true);const files=new Map(),decoder=new TextDecoder("utf-8");for(let n=0;n<count;n++){if(view.getUint32(offset,true)!==0x02014b50)throw new Error("Повреждён список файлов книги.");const method=view.getUint16(offset+10,true),size=view.getUint32(offset+20,true),nameLen=view.getUint16(offset+28,true),extraLen=view.getUint16(offset+30,true),commentLen=view.getUint16(offset+32,true),localOffset=view.getUint32(offset+42,true),name=decoder.decode(bytes.subarray(offset+46,offset+46+nameLen));files.set(name,{method,size,localOffset});offset+=46+nameLen+extraLen+commentLen}const file=async name=>{const entry=files.get(name);if(!entry)return null;const p=entry.localOffset;if(view.getUint32(p,true)!==0x04034b50)throw new Error("Повреждён файл "+name);const start=p+30+view.getUint16(p+26,true)+view.getUint16(p+28,true),raw=bytes.slice(start,start+entry.size);if(entry.method===0)return raw;if(entry.method!==8)throw new Error("Не поддерживается сжатие XLSX.");if(typeof DecompressionStream==="undefined")throw new Error("В этой версии Android WebView нет распаковщика XLSX. Обновите Android System WebView.");const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));return new Uint8Array(await new Response(stream).arrayBuffer())};const readText=async name=>{const data=await file(name);return data?decoder.decode(data):null};const workbookText=await readText("xl/workbook.xml"),relsText=await readText("xl/_rels/workbook.xml.rels");if(!workbookText||!relsText)throw new Error("В книге не найдена структура листов.");const parser=new DOMParser(),wb=parser.parseFromString(workbookText,"application/xml"),rels=parser.parseFromString(relsText,"application/xml");
const stringsText=await readText("xl/sharedStrings.xml"),shared=[];if(stringsText){const ss=parser.parseFromString(stringsText,"application/xml");for(const item of Array.from(ss.getElementsByTagNameNS("*","si")))shared.push(item.textContent||"")}
const columnIndex=ref=>{const letters=(String(ref||"").match(/^[A-Z]+/i)||[""])[0].toUpperCase();let n=0;for(const ch of letters)n=n*26+ch.charCodeAt(0)-64;return n-1};async function sheetRows(sheet) {
    const relId=sheet.getAttribute("r:id")||sheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id");
    const relation=Array.from(rels.getElementsByTagNameNS("*","Relationship")).find(x=>x.getAttribute("Id")===relId);
    if(!relation)throw new Error("Не удалось открыть лист книги.");
    const target=relation.getAttribute("Target").replace(/^\/+/, "");
    const sheetText=await readText(target.startsWith("xl/")?target:"xl/"+target.replace(/^\.\//,""));
    if(!sheetText)throw new Error("Нет данных листа книги.");
    const sheetDoc=parser.parseFromString(sheetText,"application/xml");
    const rows=[];for(const row of Array.from(sheetDoc.getElementsByTagNameNS("*","row"))){const values=[];for(const cell of Array.from(row.getElementsByTagNameNS("*","c"))){const index=columnIndex(cell.getAttribute("r")),type=cell.getAttribute("t"),v=cell.getElementsByTagNameNS("*","v")[0],inline=cell.getElementsByTagNameNS("*","is")[0];let value="";if(type==="s")value=shared[Number(v&&v.textContent)]||"";else if(type==="inlineStr")value=inline?inline.textContent||"":"";else value=v?v.textContent||"":"";if(index>=0)values[index]=value}rows.push(values)}return rows.filter(row=>row.some(value=>String(value||"").trim()))}
    const sheets=Array.from(wb.getElementsByTagNameNS("*","sheet"));
    if(!sheets.length)throw new Error("В книге нет листов.");
    const backupSheet=sheets.find(sheet=>["копия","backup"].includes(norm(sheet.getAttribute("name"))));
    if (backupSheet) {
        const rows=await sheetRows(backupSheet);
        if (norm(rows[0]?.[0])==="jsonчасть") return rows;
        if (sheets.some(s=>norm(s.getAttribute("name"))==="обзор")) throw Error("Повреждена полная копия");
    }
    const first=await sheetRows(sheets[0]);
    const districtHeader=rows=>{
        const h=(rows[0]||[]).map(norm);
        return ["клиент","телефон","адрес","координаты","статус"].every(key=>h.includes(key)) && !h.includes("район");
    };
    if(!districtHeader(first))return first;
    const merged=[["Район",...first[0],"Название адреса"]];
    for (const [i,sheet] of sheets.entries()) {
        const rows=i===0?first:await sheetRows(sheet);
        if(!districtHeader(rows))continue;
        const header=rows[0].map(norm), indices=first[0].map(label=>header.map(key=>key.replace("работаетвсубботу","работаетввыходной")).indexOf(norm(label).replace("работаетвсубботу","работаетввыходной")));
        const body=rows.slice(1).map(row=>indices.map(index=>row[index]||""));
        const keys=first[0].map(norm), person=row=>JSON.stringify([row[keys.indexOf("клиент")],row[keys.indexOf("телефон")]]);
        const counts=new Map();
        for(const row of body)counts.set(person(row),(counts.get(person(row))||0)+1);
        for(const row of body){
            const label=counts.get(person(row))>1 ? row[keys.indexOf("комментарий")] : "";
            merged.push([sheet.getAttribute("name"),...row,label||"Основной"]);
        }
    }
    return merged;
}
function rowsToCsv(rows){return rows.map(row=>row.map(value=>'"'+String(value==null?"":value).replace(/"/g,'""')+'"').join(";")).join("\r\n")}
function importWorkbook(rows, linked=false) {
    const marker=rows.findIndex(row=>norm(row[0])==="jsonчасть");
    if (marker>=0) {
        const raw=JSON.parse(rows.slice(marker+1).map(row=>row[0]||"").join(""));
        if (!raw || !Array.isArray(raw.clients) || !Array.isArray(raw.districts) ||
            !raw.districts.every(d=>typeof d==="string" && d.trim()) ||
            !raw.clients.every(c=>c && typeof c.name==="string" && typeof c.id==="string") ||
            !raw.plans || typeof raw.plans!=="object" || Array.isArray(raw.plans) ||
            !Object.values(raw.plans).every(rows=>Array.isArray(rows) && rows.every(item=>item && typeof item.id==="string")) ||
            new Set(raw.clients.map(c=>c.id)).size!==raw.clients.length ||
            (raw.contacts && (!Array.isArray(raw.contacts) || !raw.contacts.every(c=>c && ["name","role","phone"].every(key=>typeof c[key]==="string")))) ||
            (raw.barcodes && (!Array.isArray(raw.barcodes) || !raw.barcodes.every(b=>b && typeof b.value==="string")))) {
            throw Error(tr("Повреждена полная копия"));
        }
        const next=normalizeState(raw,true);
        for (const setting of ["uiScale","navigationApp","themeMode","reminderTime"]) {
            if (!["string","number"].includes(typeof next.settings[setting])) throw Error(tr("Повреждена полная копия"));
        }
        if (!confirm(tr("Заменить текущие данные полной копией?")+"\n"+tr("Клиенты")+" "+next.clients.length)) {
            toast(tr("Отмена"));
            return;
        }
        next.settings.language=state.settings.language;
        localStorage.setItem(KEY,JSON.stringify(next));
        state=next;
        applyTheme();
        document.body.style.setProperty("--ui-scale",String(state.settings.uiScale||1));
        applyOrientationLock(false);
        render();
        openSettings();
        toast(tr("Полная копия XLSX восстановлена."));
        return;
    }
    if (linked && !rows.slice(0,20).some(row=>row.map(norm).some(k=>["имя","клиент","фио","название","name","customer"].includes(k))
        && row.map(norm).some(k=>["район","district","адрес","address","телефон","phone","idклиента","clientid"].includes(k))
        && !row.map(norm).some(k=>["дата","date"].includes(k)))) throw Error(tr("Нужна таблица клиентов или полная копия XLSX"));
    importCSV(rowsToCsv(rows));
}
$("importBtn").addEventListener("click",()=>$("fileInput").click());
$("fileInput").addEventListener("change",async e=>{
    const file=e.target.files[0];
    if(!file)return;
    try { importWorkbook(await parseXlsxRows(await file.arrayBuffer())); }
    catch(error) { toast(tr("Не удалось прочитать файл.")+" "+error.message); }
    finally { e.target.value=""; }
});
function renderDistrictEditor(){$("districtEditor").innerHTML=state.districts.map((d,i)=>'<div class="district-row district-edit-row"><label class="field"><span>Название района</span><input data-district-name="'+i+'" maxlength="50" value="'+esc(d)+'"></label><label class="field"><span>Сокращение</span><input data-district-code="'+i+'" maxlength="8" value="'+esc(state.districtCodes[i]||"")+'"></label><button class="mini-btn district-remove" type="button" data-remove-district="'+i+'">Удалить</button></div>').join("")}
function commitDistrictNames(){document.querySelectorAll("[data-district-name]").forEach(x=>{if(x.value.trim())state.districts[Number(x.dataset.districtName)]=x.value.trim()});document.querySelectorAll("[data-district-code]").forEach(x=>{state.districtCodes[Number(x.dataset.districtCode)]=x.value.trim().toUpperCase().slice(0,8)})}
function renderShifts(){const date=$("shiftDate").value||today;if(!$("shiftDate").value)$("shiftDate").value=today;$("shiftValue").innerHTML='<option value="R">Рабочий</option><option value="V">Выходной</option>'+state.districts.map((d,i)=>'<option value="D:'+i+'">'+esc(d)+'</option>').join("");$("shiftValue").value=state.shifts[date]||"R";const entries=Object.entries(state.shifts).sort(([a],[b])=>a.localeCompare(b));$("shiftList").innerHTML=entries.length?entries.map(([d,v])=>'<div class="shift-row"><span><b>'+new Date(d+"T12:00:00").toLocaleDateString(document.documentElement.lang,{weekday:"short",day:"numeric",month:"short"})+'</b> · '+esc(shiftName(v))+'</span><button data-delete-shift="'+esc(d)+'">×</button></div>').join(""):'<div class="help">Смен пока нет.</div>'}
function shiftName(code){if(code==="V")return"В — выходной";if(code==="R")return"Р — рабочий";const m=String(code||"").match(/^D:(\d+)$/);if(!m)return"Р — рабочий";const i=Number(m[1]),name=state.districts[i]||"Район";return state.districtCodes[i]?state.districtCodes[i]+" — "+name:name}
function shiftCalendarLabel(code){if(code==="R")return tr("Рабочий")[0];if(code==="V")return tr("Выходной")[0];const m=String(code||"").match(/^D:(\d+)$/);if(!m)return"";const i=Number(m[1]),name=state.districts[i]||"Район";return state.districtCodes[i]||name}
/* Code 128 symbol patterns from JsBarcode (MIT license). */
const CODE128_BARS=["11011001100","11001101100","11001100110","10010011000","10010001100","10001001100","10011001000","10011000100","10001100100","11001001000","11001000100","11000100100","10110011100","10011011100","10011001110","10111001100","10011101100","10011100110","11001110010","11001011100","11001001110","11011100100","11001110100","11101101110","11101001100","11100101100","11100100110","11101100100","11100110100","11100110010","11011011000","11011000110","11000110110","10100011000","10001011000","10001000110","10110001000","10001101000","10001100010","11010001000","11000101000","11000100010","10110111000","10110001110","10001101110","10111011000","10111000110","10001110110","11101110110","11010001110","11000101110","11011101000","11011100010","11011101110","11101011000","11101000110","11100010110","11101101000","11101100010","11100011010","11101111010","11001000010","11110001010","10100110000","10100001100","10010110000","10010000110","10000101100","10000100110","10110010000","10110000100","10011010000","10011000010","10000110100","10000110010","11000010010","11001010000","11110111010","11000010100","10001111010","10100111100","10010111100","10010011110","10111100100","10011110100","10011110010","11110100100","11110010100","11110010010","11011011110","11011110110","11110110110","10101111000","10100011110","10001011110","10111101000","10111100010","11110101000","11110100010","10111011110","10111101110","11101011110","11110101110","11010000100","11010010000","11010011100","1100011101011"];function code128Svg(value){const text=String(value||"");if(!text||Array.from(text).some(ch=>{const n=ch.charCodeAt(0);return n<32||n>127}))return"";const codes=[104,...Array.from(text,ch=>ch.charCodeAt(0)-32)];let check=104;for(let i=1;i<codes.length;i++)check+=codes[i]*i;codes.push(check%103,106);const bits="0".repeat(12)+codes.map(i=>CODE128_BARS[i]).join("")+"0".repeat(12),bars=[];let x=0;while(x<bits.length){if(bits[x]==="1"){let end=x+1;while(end<bits.length&&bits[end]==="1")end++;bars.push('<rect x="'+x+'" y="0" width="'+(end-x)+'" height="70"/>');x=end}else x++}return'<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Штрихкод '+esc(text)+'" viewBox="0 0 '+bits.length+' 82" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><g fill="#111">'+bars.join("")+'</g><text x="50%" y="80" text-anchor="middle" font-family="Arial,sans-serif" font-size="7" fill="#222">'+esc(text)+'</text></svg>'}function openBarcodeView(b){$("barcodeViewName").textContent=b.name||"Штрихкод";$("barcodeViewValue").textContent=b.value;const svg=code128Svg(b.value);$("barcodeViewSvg").innerHTML=svg||'<div class="help">Этот код содержит символы, которые нельзя показать как Code 128. Значение можно отсканировать по тексту или изменить.</div>';$("barcodeViewDialog").showModal()}
function renderBarcodes(){const items=state.barcodes;$("barcodeList").innerHTML=items.length?items.map(b=>'<article class="barcode-row" data-barcode-id="'+esc(b.id)+'"><div class="barcode-title-line"><strong>'+(b.favorite?'<span class="favorite-mark">★ </span>':"")+esc(b.name)+'</strong><button class="barcode-drag-handle" type="button" aria-label="Перетащить штрихкод" title="Удерживайте и перетащите">⠿</button></div><button type="button" class="barcode-value barcode-open barcode-code" data-show-barcode="'+esc(b.id)+'">'+esc(b.value)+'</button><div class="barcode-actions"><button type="button" data-copy-barcode="'+esc(b.id)+'">Копировать</button><button type="button" data-edit-barcode="'+esc(b.id)+'">Изменить</button></div></article>').join(""):'<div class="help">Сохранённых штрихкодов пока нет.</div>'}
const PRODUCTION_WORK_DAYS={2026:[15,19,21,22,19,21,23,21,22,22,20,22],2027:[15,19,22,22,19,21,22,22,22,21,20,22]};let calendarMonth=new Date(),calendarSelected=today;function setPage(id){document.querySelectorAll(".page").forEach(p=>p.hidden=p.id!==id);document.querySelectorAll(".footer-link").forEach(b=>{const current=b.dataset.page===id;b.classList.toggle("active",current);if(current)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});if(id==="settingsPage")openSettings();if(id==="shiftPage")renderCalendar();if(id==="barcodePage")renderBarcodes();window.scrollTo(0,0)}document.querySelector(".app-footer").addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)location.hash=b.dataset.page});function updateClock(){const d=new Date();$("clockDate").textContent=d.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})+" "+d.toLocaleDateString("ru-RU")}updateClock();setInterval(updateClock,15000);function renderCalendar(){const y=calendarMonth.getFullYear(),m=calendarMonth.getMonth();$("calendarMonth").textContent=new Date(y,m,1).toLocaleDateString(document.documentElement.lang,{month:"long",year:"numeric"});const first=new Date(y,m,1),offset=(first.getDay()+6)%7,start=new Date(y,m,1-offset),days=Array.from({length:7},(_,i)=>new Date(2024,0,i+1).toLocaleDateString(document.documentElement.lang,{weekday:"short"}));let cells=days.map(x=>'<div class="calendar-weekday">'+x+'</div>').join("");for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const iso=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10),shift=state.shifts[iso];cells+='<button type="button" class="calendar-day '+(d.getMonth()!==m?"outside ":"")+(iso===calendarSelected?"selected":"")+'" data-calendar-date="'+iso+'">'+d.getDate()+'<small>'+esc(shift?shiftCalendarLabel(shift):"")+'</small></button>'}$("calendarGrid").innerHTML=cells;const opts='<option value="R">Рабочий</option><option value="V">Выходной</option>'+state.districts.map((d,i)=>'<option value="D:'+i+'">'+esc(d)+'</option>').join("");$("calendarShiftValue").innerHTML=opts;if(!state.shifts[calendarSelected])state.shifts[calendarSelected]="R";$("calendarSelected").textContent=new Date(calendarSelected+"T12:00:00").toLocaleDateString(document.documentElement.lang,{weekday:"long",day:"numeric",month:"long",year:"numeric"});$("calendarShiftValue").value=state.shifts[calendarSelected];const monthKey=y+"-"+String(m+1).padStart(2,"0"),planned=Object.entries(state.shifts).filter(([date,code])=>date.startsWith(monthKey)&&code!=="V").length,standard=PRODUCTION_WORK_DAYS[y]?.[m];
    const plannedStat = '<div>Выбрано рабочих смен<br><b>'+planned+'</b></div>';
    const calendarStat = '<div>Рабочих дней по производственному календарю<br><b>'+(standard==null?"нет данных":standard)+'</b></div>';
    $("calendarStats").innerHTML = window.AndroidBridge ? plannedStat+calendarStat : calendarStat+plannedStat;
    save();
}
$("calendarGrid").addEventListener("click",e=>{const b=e.target.closest("[data-calendar-date]");if(!b)return;calendarSelected=b.dataset.calendarDate;const d=new Date(calendarSelected+"T12:00:00");calendarMonth=new Date(d.getFullYear(),d.getMonth(),1);if(!state.shifts[calendarSelected])state.shifts[calendarSelected]="R";renderCalendar()});$("calendarShiftValue").addEventListener("change",()=>{state.shifts[calendarSelected]=$("calendarShiftValue").value;renderCalendar();renderShifts();save()});$("calendarPrev").addEventListener("click",()=>{calendarMonth.setMonth(calendarMonth.getMonth()-1);renderCalendar()});$("calendarNext").addEventListener("click",()=>{calendarMonth.setMonth(calendarMonth.getMonth()+1);renderCalendar()});
const tutorialSections = [
    {name: "Маршрут", topics: [
        {title: "Выберите район", target: "tabs", tips: [
            "Нажмите название района на вкладке «Маршрут». Число рядом показывает, сколько в нём активных клиентов.",
            "Если справочник пуст, нажмите «＋ Район», а затем «＋ Клиент». Готовую таблицу можно загрузить в настройках через «Импорт и экспорт»."
        ]},
        {title: "Найдите клиента и свяжитесь с ним", target: "search", tips: [
            "Ищите по имени, адресу, телефону или комментарию. Кнопка с микрофоном позволяет продиктовать запрос, если устройство поддерживает распознавание речи.",
            "«Работает в выходной» оставляет в списке клиентов с этой отметкой. В карточке нажмите «Показать на карте» или номер телефона, чтобы позвонить."
        ]},
        {title: "Добавьте адреса клиента", target: "clients", tips: [
            "Нажмите карандаш на карточке. Здесь можно изменить район, телефон и комментарий, отметить работу в выходной и необходимость звонка перед выездом.",
            "Если документы нужны в офисе, а товар на складе, нажмите «＋ Добавить адрес» и подпишите обе точки. Для навигации укажите широту и долготу каждого адреса."
        ]},
        {title: "Сканируйте маршрутный лист", target: "sheetScan", tips: [
            "Нажмите «Сканировать лист» и выберите одно или несколько фото. Сверьте предложенные карточки и адреса с печатным листом. Если клиент пропущен, добавьте его вручную.",
            "Нажмите «Добавить в маршрут». Новые точки распределятся по районам. Сортировка по координатам учитывает расстояние по прямой. Точки без координат можно переставить стрелками."
        ]},
        {title: "Откройте рабочие контакты", target: "workOpen", tips: [
            "Выберите «Рабочие контакты» и нажмите «Добавить контакт». Укажите имя, должность и телефон сотрудника.",
            "Ищите по имени, должности или телефону. Нажмите номер для звонка. Контакты сохраняются в полной копии XLSX."
        ]},
        {title: "Соберите очередь доставок", target: "routeList", tips: [
            "Отметьте флажком каждый адрес, куда нужно заехать. У одного клиента можно выбрать сразу несколько точек. Повторное нажатие снимает адрес с маршрута.",
            "В очереди меняйте порядок стрелками или удерживайте ⠿ и перетаскивайте точку. «Очистить очередь» убирает остановки выбранного района на этот день."
        ]},
        {title: "Запустите навигацию", target: "openRoute", tips: [
            "Нажмите «Начать маршрут» и выберите Яндекс Карты или Яндекс Навигатор. Приложение запомнит выбор. Его можно изменить в настройках интерфейса.",
            "Один участок вмещает до 19 адресов. Если у всех есть координаты, они откроются вместе. Если координат не хватает, откроется первая точка. Ссылка «Открыть Яндекс Карты в браузере» тоже требует координат у всех точек участка."
        ]},
        {title: "Отмечайте доставки и пропуски", target: "nextStop", tips: [
            "Нажмите «Доставлено — к следующей», чтобы отметить адрес галочкой и вернуться к навигации, если впереди есть остановки. Если вручить заказ не удалось, нажмите «Пропустить точку» — адрес получит красный крестик.",
            "Чтобы вернуть пропущенную точку в работу, нажмите крестик в очереди. Перед возвратом на базу приложение предложит проверить незавершённые доставки. Затем можно построить путь на базу или завершить маршрут."
        ]}
    ]},
    {name: "Смены", topics: [
        {title: "Заполните календарь смен", target: "calendarGrid", tips: [
            "Стрелками выберите месяц, нажмите дату и задайте смену. Доступны «Рабочий», «Выходной» и настроенные районы.",
            "В календаре видно сокращение района, а если оно не задано — полное название. Сокращения задаются в «Настройки → Районы и база». Под календарём сравните число выбранных смен с нормой рабочих дней."
        ]}
    ]},
    {name: "Штрихкоды", topics: [
        {title: "Сохраните штрихкод", target: "scanBarcodeBtn", tips: [
            "Нажмите «Сканировать камерой» и разрешите доступ к камере или выберите «С фото». Распознавание зависит от устройства и браузера.",
            "Добавить код можно и вручную. Введите цифры или текст, дайте коду понятное название и при необходимости отметьте «В избранное»."
        ]},
        {title: "Покажите код сканеру", target: "barcodeList", tips: [
            "Нажмите на значение сохранённого кода, чтобы развернуть штрихкод для сканирования. «Копировать» копирует само значение.",
            "Избранные коды отмечены звездой. Удерживайте ⠿, чтобы переставить плитки. Через «Изменить» можно исправить код, снять звезду или удалить запись."
        ]}
    ]},
    {name: "Настройки", topics: [
        {title: "Настройте экран и навигацию", target: "themeMode", tips: [
            "В разделе «Интерфейс» выберите язык, светлую, тёмную или системную тему и удобный масштаб. Книжную ориентацию можно зафиксировать, если устройство это поддерживает.",
            "В поле «Навигация по умолчанию» выберите приложение Яндекса или верните вариант «Спрашивать при запуске»."
        ]},
        {title: "Найдите клиента в архиве", target: "archiveList", tips: [
            "Если клиент временно не принимает доставки, откройте его карточку и нажмите «В архив». Карточка получит статус «Архив» и исчезнет из списка для маршрута.",
            "В «Архиве клиентов» видны также карточки со статусом «Закрыт». Выберите район и нажмите «Восстановить», чтобы клиент снова появился на главной."
        ]},
        {title: "Настройте районы и базу", target: "baseAddress", tips: [
            "В разделе «Районы и база» можно добавить и переименовать район, изменить его сокращение, адрес и координаты точки возврата. Нажмите «Сохранить районы и базу».",
            "При удалении района его клиенты переходят в архив. В окне подтверждения выберите, куда перенести назначенные этому району смены."
        ]},
        {title: "Включите напоминание о смене", target: "reminderEnabled", tips: [
            "Откройте «Напоминание о завтрашнем маршруте», включите ежедневное уведомление и задайте время. Расписание берётся из календаря смен.",
            window.AndroidBridge ? "Разрешите уведомления приложения. Android планирует напоминание на устройстве." : "Разрешите уведомления в браузере. В веб-версии напоминание срабатывает, пока приложение открыто."
        ]},
        {title: "Импортируйте клиентов", target: "importUrl", tips: [
            "В разделе «Импорт и экспорт» скачайте «Шаблон для импорта XLSX». Для двух адресов одного клиента отведите по строке на адрес и повторите ID клиента.",
            "Нажмите «Импорт XLSX» для файла или вставьте общедоступную ссылку Яндекс Диска либо прямую HTTPS-ссылку на XLSX и нажмите «Импортировать по ссылке». Приложение узнает полную копию по содержимому и попросит подтвердить замену данных."
        ]},
        {title: "Экспортируйте и восстановите данные", target: "backupBtn", tips: [
            "Экспорт клиентов и экспорт маршрутов создают отдельные XLSX. Сохраните файл или отправьте его через доступное на устройстве меню. Для импорта маршрута в справочнике должны быть его клиенты.",
            "Для переноса на другое устройство выберите «Полная копия XLSX». Она включает клиентов, районы, базу, очереди, смены, штрихкоды и настройки. На другом устройстве восстановите её через «Импорт XLSX»."
        ]},
        {title: "Обновления, поддержка и сброс", target: "changelog", tips: [
            window.AndroidBridge ? "В «Истории изменений» указаны версия и нововведения. «Открыть в web-версии» ведёт на сайт. Чтобы перенести туда свои данные, используйте полную копию XLSX." : "В «Истории изменений» указаны версия и нововведения. Для быстрого запуска с телефона добавьте сайт на главный экран через меню браузера.",
            "Внизу настроек есть «Поддержать разработчика». Сброс до заводских настроек удаляет пользовательские записи и настройки, поэтому сначала сохраните полную копию. Вернитесь в «Обучение», чтобы открыть любую подсказку."
        ]}
    ]}
];

const tutorialTopics = [];
const topicPicker = $("tutorialTopic");
for (const section of tutorialSections) {
    const group = document.createElement("optgroup");
    group.label = tr(section.name);
    for (const original of section.topics) {
        const topic = localTopic(original);
        group.append(new Option(topic.title, String(tutorialTopics.length)));
        tutorialTopics.push({...topic, section: section.name});
    }
    topicPicker.append(group);
}
let tutorialIndex = 0;
function renderTutorial(index) {
    tutorialIndex = index;
    const topic = tutorialTopics[index];
    topicPicker.value = String(index);
    $("tutorialProgress").textContent = tr(topic.section) + " · " + (index + 1) + (document.documentElement.lang==="ru" ? " из " : " / ") + tutorialTopics.length;
    $("tutorialTitle").textContent = topic.title;
    $("tutorialText").replaceChildren(...topic.tips.map(text => {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        return paragraph;
    }));
    $("tutorialPrev").disabled = index === 0;
    $("tutorialNext").textContent = index === tutorialTopics.length - 1 ? "Завершить" : "Далее";
}
function showTutorial() {
    renderTutorial(0);
    $("tutorialDialog").showModal();
}
topicPicker.addEventListener("change", () => renderTutorial(Number(topicPicker.value)));
$("tutorialPrev").addEventListener("click", () => renderTutorial(tutorialIndex - 1));
$("tutorialNext").addEventListener("click", () => {
    if (tutorialIndex + 1 < tutorialTopics.length) renderTutorial(tutorialIndex + 1);
    else $("tutorialDialog").close();
});
$("tutorialOpen").addEventListener("click", () => {
    const target = $(tutorialTopics[tutorialIndex].target);
    const pageHash = "#" + target.closest(".page").id;
    const reveal = () => {
        const details = target.closest("details");
        if (details) details.open = true;
        const anchor = target.firstElementChild && target.clientHeight > window.innerHeight / 2 ? target.firstElementChild : target;
        anchor.scrollIntoView({block: "center"});
    };
    $("tutorialDialog").close();
    if (location.hash === pageHash) reveal();
    else {
        window.addEventListener("hashchange", reveal, {once: true});
        location.hash = pageHash;
    }
});
$("startTutorialBtn").addEventListener("click", showTutorial);
function renderChangelog(){const html=CHANGELOG.map(x=>'<div class="change-entry"><b>Версия '+esc(x.v)+'</b>'+x.items.map(t=>'<div>• '+esc(t)+'</div>').join("")+'</div>').join("");$("changelog").innerHTML=html;$("fullChangelog").innerHTML=html}
function openSettings(){renderDistrictEditor();$("baseAddress").value=state.base.address||DEFAULT_BASE.address;$("baseLat").value=state.base.lat&&state.base.lon?state.base.lat+", "+state.base.lon:state.base.lat||"";$("uiScale").value=String(state.settings.uiScale||1);$("navigationApp").value=state.settings.navigationApp||"ask";$("portraitLock").checked=!!state.settings.portraitLock;$("reminderEnabled").checked=!!state.settings.reminderEnabled;$("reminderTime").value=state.settings.reminderTime||"19:00";$("appVersion").textContent=APP_VERSION;renderShifts();renderBarcodes();renderChangelog();renderArchive();save()}
function showSelectedPage(){
    const id=location.hash.slice(1);
    setPage(document.getElementById(id)?.classList.contains("page") ? id : "homePage");
}
window.addEventListener("hashchange",showSelectedPage);
$("addDistrictHomeBtn").addEventListener("click",()=>{$("quickDistrictName").value="";$("quickDistrictCode").value="";$("quickDistrictDialog").showModal()});$("quickDistrictForm").addEventListener("submit",e=>{e.preventDefault();const name=$("quickDistrictName").value.trim(),code=$("quickDistrictCode").value.trim().toUpperCase();if(!name){toast("Введите название района.");return}if(state.districts.some(d=>d.toLowerCase()===name.toLowerCase())){toast("Такой район уже есть.");return}state.districts.push(name);state.districtCodes.push(code.slice(0,8));state.activeDistrict=state.districts.length-1;$("quickDistrictDialog").close();renderDistrictEditor();render();renderShifts();toast("Район добавлен.")});$("addDistrictBtn").addEventListener("click",()=>{commitDistrictNames();const name=$("newDistrict").value.trim();if(!name){toast("Введите название района.");return}if(state.districts.some(x=>x.toLowerCase()===name.toLowerCase())){toast("Такой район уже есть.");return}state.districts.push(name);state.districtCodes.push("");$("newDistrict").value="";renderDistrictEditor();render();renderShifts()});
$("archiveClientBtn").addEventListener("click",()=>{
    const c=client($("id").value);
    if(!c)return;
    c.archivedFrom=state.districts[c.district];
    c.district=-1;
    for(const [key,items] of Object.entries(state.plans)){
        const removed=items.filter(item=>item.id===c.id && !resolvedStop(item));
        if(removed.length){
            state.plans[key]=items.filter(item=>!removed.includes(item));
            if(removed.some(item=>stopKey(item)===state.activeStops[key]))delete state.activeStops[key];
        }
    }
    $("clientDialog").close();
    render();
    toast("Клиент перенесён в архив.");
});
function renderArchive(){
    const cards=state.clients.filter(c=>c.archivedFrom||c.inactive);
    const list=$("archiveList");
    list.replaceChildren();
    if (!cards.length) { list.textContent="В архиве пока нет клиентов."; return; }
    for (const c of cards){
        const origin=c.archivedFrom||state.districts[c.district]||"Без района";
        const options=state.districts.map((name,i)=>'<option value="'+i+'"'+(name===origin?' selected':'')+'>'+esc(name)+'</option>').join("");
        const row=document.createElement("article");
        row.className="archive-card";
        row.innerHTML='<strong>'+esc(c.name)+'</strong><div>Статус · '+clientStatus(c)+'</div><div>Район · '+esc(origin)+'</div>'+
            (c.phone?'<div>'+esc(c.phone)+'</div>':'')+
            c.addresses.map(a=>'<div>'+esc(a.label)+' · '+esc(a.address)+'</div>').join("")+
            (options?'<select aria-label="Район для восстановления">'+options+'</select><button type="button" class="mini-btn" data-restore="'+esc(c.id)+'">Восстановить</button>':'<div>Добавьте район, чтобы восстановить клиента.</div>');
        list.append(row);
    }
}
$("archiveList").addEventListener("click",e=>{
    const button=e.target.closest("[data-restore]");
    if (!button) return;
    const c=state.clients.find(c=>(c.archivedFrom||c.inactive) && c.id===button.dataset.restore);
    const target=Number(button.closest("article").querySelector("select").value);
    if (!c || !state.districts[target]) return;
    delete c.archivedFrom;
    c.inactive=false;
    c.district=target;
    render();
    toast("Клиент восстановлен.");
});
let districtToDelete=-1;
$("districtEditor").addEventListener("click",e=>{
    const button=e.target.closest("[data-remove-district]");
    if (!button) return;
    commitDistrictNames();
    districtToDelete=Number(button.dataset.removeDistrict);
    const name=state.districts[districtToDelete];
    const count=state.clients.filter(c=>c.district===districtToDelete).length;
    $("districtDeleteMessage").textContent="Клиентов в районе «"+name+"»: "+count+". Их карточки будут перенесены в архив. Очереди района будут сняты с маршрута.";
    $("districtDeleteTarget").innerHTML='<option value="-1">Рабочий</option>'+state.districts.map((d,i)=>i===districtToDelete?"":'<option value="'+i+'">'+esc(d)+'</option>').join("");
    $("districtDeleteDialog").showModal();
});
function deleteDistrict(index,shiftTarget){
    const name=state.districts[index];
    if (!name) return;
    const remap=i=>i>index?i-1:i;
    for(const c of state.clients){
        if(c.district===index){ c.archivedFrom=name; c.district=-1; }
        else c.district=remap(c.district);
    }
    const retainedPlans={};
    for(const [key,rows] of Object.entries(state.plans)){
        const [date,d]=key.split("|");
        if(Number(d)===index){
            if(rows.length)(state.archivedRouteHistory ||= []).push({date,district:name,stops:rows});
        } else retainedPlans[pkey(date,remap(Number(d)))]=rows;
    }
    state.plans=retainedPlans;
    for(const field of ["routeApps","activeStops"]){
        const retained={};
        for(const [key,value] of Object.entries(state[field]||{})){
            const [date,d]=key.split("|");
            if(Number(d)!==index) retained[pkey(date,remap(Number(d)))]=value;
        }
        state[field]=retained;
    }
    for(const [date,code] of Object.entries(state.shifts)){
        if(!/^D:\d+$/.test(code))continue;
        const old=Number(code.slice(2));
        state.shifts[date]=old===index?(shiftTarget<0?"R":"D:"+remap(shiftTarget)):"D:"+remap(old);
    }
    state.districts.splice(index,1);
    state.districtCodes.splice(index,1);
    state.activeDistrict=Math.max(0,Math.min(remap(state.activeDistrict),state.districts.length-1));
    renderDistrictEditor(); render(); renderShifts();
    toast("Район удалён. Карточки клиентов сохранены в архиве.");
}
$("districtDeleteForm").addEventListener("submit",e=>{e.preventDefault();$("districtDeleteDialog").close();deleteDistrict(districtToDelete,Number($("districtDeleteTarget").value))});
$("saveAreasBtn").addEventListener("click",()=>{commitDistrictNames();const old=state.base,address=$("baseAddress").value.trim();let lat=$("baseLat").value.trim(),lon="";const coordPair=parseCoords(lat);if(coordPair){lat=coordPair.lat;lon=coordPair.lon}if(address!==old.address&&lat===String(old.lat||"")&&lon===String(old.lon||"")){const p=addressCoords(address);lat=p?p.lat:"";lon=p?p.lon:""}state.base={address,lat,lon};render();renderShifts();toast("Районы и адрес базы сохранены.")});
$("shiftDate").addEventListener("change",()=>{const d=$("shiftDate").value;if(d&&!state.shifts[d])state.shifts[d]="R";renderShifts();save()});$("shiftValue").addEventListener("change",()=>{state.shifts[$("shiftDate").value||today]=$("shiftValue").value;renderShifts();save()});$("shiftList").addEventListener("click",e=>{const b=e.target.closest("[data-delete-shift]");if(!b)return;delete state.shifts[b.dataset.deleteShift];renderShifts();save()});
function tomorrowLabel(){const t=new Date(Date.now()+86400000),d=new Date(t-t.getTimezoneOffset()*60000).toISOString().slice(0,10),s=state.shifts[d]||"R";return s==="V"?"Завтра выходной":s.startsWith("D:")?"Завтра маршрут: "+shiftName(s):"Завтра рабочий день — проверьте район"}
let webReminderTimer=null,webReminderKey="";
function syncNativeReminder(){const enabled=!!state.settings.reminderEnabled,time=state.settings.reminderTime||"19:00";if(window.AndroidBridge&&AndroidBridge.setReminder){AndroidBridge.setReminder(String(enabled),time,JSON.stringify(state.shifts),JSON.stringify(state.districts));if($("reminderStatus"))$("reminderStatus").textContent="Напоминание Android: "+(enabled?time+" · "+tomorrowLabel():"выключено");return}if($("reminderStatus"))$("reminderStatus").textContent="В веб-версии напоминание сработает, пока приложение открыто; для фонового уведомления установите APK.";if(!enabled||!("Notification"in window)||Notification.permission!=="granted"){if(webReminderTimer)clearTimeout(webReminderTimer);webReminderTimer=null;webReminderKey="";return}const key=time+"|"+JSON.stringify(state.shifts);if(key===webReminderKey&&webReminderTimer)return;if(webReminderTimer)clearTimeout(webReminderTimer);const [h,m]=time.split(":").map(Number),next=new Date();next.setHours(h||19,m||0,0,0);if(next.getTime()<=Date.now())next.setDate(next.getDate()+1);webReminderKey=key;webReminderTimer=setTimeout(()=>{new Notification("Маршрут на завтра",{body:tomorrowLabel()});webReminderTimer=null;webReminderKey="";syncNativeReminder()},next.getTime()-Date.now())}
$("reminderEnabled").addEventListener("change",async()=>{state.settings.reminderEnabled=$("reminderEnabled").checked;if(state.settings.reminderEnabled&&window.AndroidBridge&&AndroidBridge.requestNotificationPermission)AndroidBridge.requestNotificationPermission();else if(state.settings.reminderEnabled&&"Notification"in window&&Notification.permission==="default")await Notification.requestPermission();save()});$("reminderTime").addEventListener("change",()=>{state.settings.reminderTime=$("reminderTime").value||"19:00";save()});
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
    const mode = ["light", "dark"].includes(state.settings.themeMode) ? state.settings.themeMode : "system";
    const bridge = window.AndroidBridge;
    const dark = mode === "dark" || (mode === "system" &&
        (bridge?.isSystemDark ? bridge.isSystemDark() : systemTheme.matches));
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content = dark ? "#101820" : "#f2f6fa";
    $("themeMode").value = mode;
    if (bridge?.setDarkAppearance) bridge.setDarkAppearance(dark);
}
if (systemTheme.addEventListener) systemTheme.addEventListener("change", applyTheme);
else systemTheme.addListener(applyTheme);
window.onSystemThemeChanged = applyTheme;
$("themeMode").addEventListener("change", () => {
    state.settings.themeMode = $("themeMode").value;
    applyTheme();
    save();
});
applyTheme();

$("uiScale").addEventListener("change",()=>{state.settings.uiScale=Number($("uiScale").value)||1;document.body.style.setProperty("--ui-scale",String(state.settings.uiScale));save()});$("navigationApp").addEventListener("change",()=>{state.settings.navigationApp=$("navigationApp").value||"ask";save();toast("Приложение навигации сохранено.")});document.body.style.setProperty("--ui-scale",String(state.settings.uiScale||1));
function applyOrientationLock(show){const lock=!!state.settings.portraitLock;if(window.AndroidBridge&&AndroidBridge.setPortraitLock)AndroidBridge.setPortraitLock(lock);else if(screen.orientation){let p=Promise.resolve();if(lock&&screen.orientation.lock)p=screen.orientation.lock("portrait");else if(!lock&&screen.orientation.unlock)screen.orientation.unlock();if(show)p.catch(()=>toast("Браузер не разрешил изменить ориентацию."))}save()}
$("portraitLock").addEventListener("change",()=>{state.settings.portraitLock=$("portraitLock").checked;applyOrientationLock(true)});
function openBarcodeForm(b,value=""){$("barcodeForm").reset();$("barcodeId").value=b?b.id:"";$("barcodeDialogTitle").textContent=b?"Изменить штрихкод":"Новый штрихкод";$("barcodeValue").value=b?b.value:value;$("barcodeName").value=b?b.name:"";$("barcodeFavorite").checked=!!(b&&b.favorite);$("deleteBarcodeBtn").hidden=!b;$("barcodeDialog").showModal()}
let barcodeDragRow=null,barcodeDragTimer=0,barcodeDragActive=false;$("barcodeList").addEventListener("pointerdown",e=>{const handle=e.target.closest(".barcode-drag-handle"),row=e.target.closest(".barcode-row");if(!handle||!row)return;e.preventDefault();barcodeDragRow=row;barcodeDragActive=false;barcodeDragTimer=setTimeout(()=>{barcodeDragActive=true;row.classList.add("dragging");if(row.setPointerCapture)row.setPointerCapture(e.pointerId)},360)});$("barcodeList").addEventListener("pointermove",e=>{if(!barcodeDragRow||!barcodeDragActive)return;const under=document.elementFromPoint(e.clientX,e.clientY)?.closest(".barcode-row");if(under&&under!==barcodeDragRow){const rect=under.getBoundingClientRect(),columns=getComputedStyle($("barcodeList")).gridTemplateColumns.split(/\s+/).length,after=columns>1&&Math.abs(e.clientX-(rect.left+rect.width/2))>Math.abs(e.clientY-(rect.top+rect.height/2))?e.clientX>rect.left+rect.width/2:e.clientY>rect.top+rect.height/2;$("barcodeList").insertBefore(barcodeDragRow,after?under.nextSibling:under)}});const finishBarcodeDrag=()=>{clearTimeout(barcodeDragTimer);if(barcodeDragRow&&barcodeDragActive){state.barcodes=[...$("barcodeList").querySelectorAll(".barcode-row")].map(row=>state.barcodes.find(b=>b.id===row.dataset.barcodeId)).filter(Boolean);save();renderBarcodes()}if(barcodeDragRow)barcodeDragRow.classList.remove("dragging");barcodeDragRow=null;barcodeDragActive=false};$("barcodeList").addEventListener("pointerup",finishBarcodeDrag);$("barcodeList").addEventListener("pointercancel",finishBarcodeDrag);$("addBarcodeBtn").addEventListener("click",()=>openBarcodeForm());$("barcodeForm").addEventListener("submit",e=>{e.preventDefault();const old=state.barcodes.find(x=>x.id===$("barcodeId").value),item={id:old?old.id:uid("b"),value:$("barcodeValue").value.trim(),name:$("barcodeName").value.trim(),favorite:$("barcodeFavorite").checked};if(old)Object.assign(old,item);else state.barcodes.push(item);$("barcodeDialog").close();renderBarcodes();save();toast("Штрихкод сохранён.")});$("deleteBarcodeBtn").addEventListener("click",()=>{state.barcodes=state.barcodes.filter(x=>x.id!==$("barcodeId").value);$("barcodeDialog").close();renderBarcodes();save()});$("barcodeList").addEventListener("click",async e=>{const view=e.target.closest("[data-show-barcode]");if(view){const item=state.barcodes.find(x=>x.id===view.dataset.showBarcode);if(item)openBarcodeView(item);return}const b=e.target.closest("[data-edit-barcode]");if(b){openBarcodeForm(state.barcodes.find(x=>x.id===b.dataset.editBarcode));return}const c=e.target.closest("[data-copy-barcode]");if(c){const item=state.barcodes.find(x=>x.id===c.dataset.copyBarcode);if(item)try{await navigator.clipboard.writeText(item.value);toast("Код скопирован.")}catch(_){toast("Код: "+item.value)}}});
function stopScanner(){if(scanFrame)cancelAnimationFrame(scanFrame);scanFrame=0;if(scanStream){scanStream.getTracks().forEach(x=>x.stop());scanStream=null}$("scanVideo").srcObject=null;$("scanVideo").style.display="none";if($("scanDialog").open)$("scanDialog").close()}
async function beginScanner(){if(!("BarcodeDetector"in window)){$("scanStatus").textContent="В этой версии WebView нет сканера. Введите код вручную ниже.";return}try{const detector=new BarcodeDetector({formats:await BarcodeDetector.getSupportedFormats()});scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});const video=$("scanVideo");video.srcObject=scanStream;video.style.display="block";await video.play();$("scanStatus").textContent="Наведите камеру на штрихкод.";const frame=async()=>{if(!scanStream)return;try{const found=await detector.detect(video);if(found.length){const value=found[0].rawValue;stopScanner();openBarcodeForm(null,value);return}}catch(_){}scanFrame=requestAnimationFrame(frame)};frame()}catch(_){$("scanStatus").textContent="Нет доступа к камере. Введите код вручную."}}
$("barcodePhotoBtn").addEventListener("click",()=>$("barcodePhotoInput").click());$("barcodePhotoInput").addEventListener("change",async e=>{const file=e.target.files&&e.target.files[0];if(!file)return;try{if(!("BarcodeDetector"in window))throw new Error("Распознавание кода с фото недоступно в этом WebView.");let image,release=()=>{};if(typeof createImageBitmap==="function"){image=await createImageBitmap(file);release=()=>image.close&&image.close()}else{const imageUrl=URL.createObjectURL(file);image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("Не удалось открыть фотографию."));img.src=imageUrl});release=()=>URL.revokeObjectURL(imageUrl)}const detector=new BarcodeDetector();let codes;try{codes=await detector.detect(image)}finally{release()}if(!codes.length)throw new Error("Штрихкод на фотографии не найден.");openBarcodeForm(null,codes[0].rawValue);toast("Штрихкод считан с фото.")}catch(error){toast(error.message||"Не удалось распознать штрихкод.")}finally{$("barcodePhotoInput").value=""}});$("scanBarcodeBtn").addEventListener("click",()=>{$("manualBarcode").value="";$("scanStatus").textContent="Запрашиваю доступ к камере…";$("scanDialog").showModal();if(window.AndroidBridge&&AndroidBridge.requestCameraPermission)AndroidBridge.requestCameraPermission();else beginScanner()});window.onCameraPermissionResult=ok=>{if(ok)beginScanner();else $("scanStatus").textContent="Разрешите камеру Android или введите код вручную."};$("stopScanBtn").addEventListener("click",stopScanner);$("scanDialog").addEventListener("close",()=>{if(scanStream){scanStream.getTracks().forEach(x=>x.stop());scanStream=null}});$("useManualBarcode").addEventListener("click",()=>{const v=$("manualBarcode").value.trim();if(!v){toast("Введите код штрихкода.");return}stopScanner();openBarcodeForm(null,v)});
function renderChangelog(){const html=CHANGELOG.map(x=>'<div class="change-entry"><b>Версия '+esc(x.v)+'</b>'+x.items.map(t=>'<div>• '+esc(t)+'</div>').join("")+'</div>').join("");$("changelog").innerHTML=html;$("fullChangelog").innerHTML=html}
$("factoryResetBtn").addEventListener("click",()=>$("factoryResetDialog").showModal());$("confirmFactoryReset").addEventListener("click",()=>{state=empty();state.settings.language=document.documentElement.lang;applyTheme();localStorage.removeItem(KEY);$("factoryResetDialog").close();location.hash="homePage";document.body.style.setProperty("--ui-scale","1");if(window.AndroidBridge&&AndroidBridge.setPortraitLock)AndroidBridge.setPortraitLock(false);render();toast("Данные и настройки сброшены.")});
document.addEventListener("click",e=>{const b=e.target.closest("[data-close]");if(b){const d=$(b.dataset.close);if(d&&d.open)d.close()}});render();showSelectedPage();applyOrientationLock(false);syncNativeReminder();initLanguages();if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(()=>{});
