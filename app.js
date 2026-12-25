const $=s=>document.querySelector(s), f=$('#f'), say=t=>$('#msg').textContent=t;
const dbp=new Promise((ok,no)=>{const r=indexedDB.open('agri',1);r.onupgradeneeded=()=>r.result.createObjectStore('q',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function db(mode,fn){const d=await dbp;return new Promise((ok,no)=>{const t=d.transaction('q',mode),r=fn(t.objectStore('q'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}
const count=async()=>{const all=await db('readonly',s=>s.getAll()),n=all.filter(x=>!x.sent).length;log(all);$('#queue').textContent=n?`كشوفات بانتظار الإرسال: ${n}`:'لا توجد كشوفات معلقة'};
for(const k of ['engineer','unit'])f[k].value=localStorage.getItem(k)||'';
$('#gps').onclick=()=>{$('#gpsOut').textContent='جاري تحديد الموقع...';navigator.geolocation.getCurrentPosition(p=>{f.lat.value=p.coords.latitude.toFixed(6);f.lng.value=p.coords.longitude.toFixed(6);$('#gpsOut').textContent=`${f.lat.value}, ${f.lng.value} (الدقة ${Math.round(p.coords.accuracy)} م)`},()=>$('#gpsOut').textContent='تعذر تحديد الموقع. فعّل GPS واسمح للمتصفح.',{enableHighAccuracy:true,timeout:20000})};
const read=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
async function shrink(file){const img=await createImageBitmap(file),k=Math.min(1,1280/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.75)}
let busy=false;
async function flush(){
 if(busy)return; if(!CONFIG.API_URL)return say('محفوظ في الجهاز. أضف رابط API_URL في config.js');
 busy=true;
 try{for(const item of await db('readonly',s=>s.getAll())){if(item.sent)continue;say('جاري الإرسال...');
  const r=await (await fetch(CONFIG.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'add',record:item})})).json();
  if(!r.ok)throw Error(r.error);await db('readwrite',s=>s.put({...item,sent:true,files:[]}));say('تم الإرسال إلى رئيس القسم');await count()}}
 catch(e){say('لم يتم الإرسال، الكشف محفوظ في الجهاز وسيعاد إرساله')}
 busy=false;count();
}
f.onsubmit=async e=>{e.preventDefault();const photos=[...$('#photos').files],v=$('#video').files[0];
 if(photos.length>CONFIG.MAX_PHOTOS)return say('الحد الأقصى 4 صور');
 if(v&&v.size>CONFIG.MAX_VIDEO_MB*1048576)return say('الفيديو كبير، صوّر مقطعاً أقصر');
 $('#save').disabled=true;say('جاري الحفظ...');
 try{const rec=Object.fromEntries(new FormData(f));rec.id=Date.now()+'-'+Math.random().toString(36).slice(2,7);rec.date=new Date().toISOString();rec.files=[];
  const crops=[...new FormData(f).getAll('crops'),rec.otherCrop.trim()].filter(Boolean);
  if(!crops.length)throw Error('crop');
  const pests=[...document.querySelectorAll('.pest')].map(d=>Object.fromEntries([...d.querySelectorAll('[name]')].map(i=>[i.name,i.value])));
  for(const k of ['category','pest','severity','percent','symptoms','treatment','prevention'])rec[k]=pests.map(p=>p[k]).filter(Boolean).join('، ');
  rec.crop=crops.join('، ');rec.pests=JSON.stringify(pests);delete rec.crops;delete rec.otherCrop;delete rec.pcrop;
  for(const p of photos)rec.files.push(await shrink(p));
  if(v)rec.files.push(await read(v));
  await db('readwrite',s=>s.put(rec));
  localStorage.setItem('engineer',rec.engineer);localStorage.setItem('unit',rec.unit);
  f.reset();$('#pests').innerHTML='';addPest();crops();f.engineer.value=rec.engineer;f.unit.value=rec.unit;f.lat.value=f.lng.value='';$('#gpsOut').textContent='لم يحدد الموقع بعد';
  await count();await flush();
 }catch(err){say(err.message==='crop'?'اختر محصولاً واحداً على الأقل':'تعذر الحفظ، حاول بملفات أصغر')}
 $('#save').disabled=false};
$('#retry').onclick=flush;addEventListener('online',flush);count().then(flush);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
function crops(){const c=[...new FormData(f).getAll('crops'),f.otherCrop.value.trim()].filter(Boolean);
 $('#cropSum').textContent='المحاصيل: '+(c.join('، ')||'اختر محصولاً أو أكثر');
 document.querySelectorAll('[name=pcrop]').forEach(s=>{const v=s.value;s.innerHTML=['كل المحاصيل',...c].map(x=>`<option>${esc(x)}</option>`).join('');if(c.includes(v))s.value=v})}
function addPest(){$('#pests').append($('#pestT').content.cloneNode(true));crops()}
$('#addPest').onclick=addPest;
$('#pests').onclick=e=>{if(e.target.matches('.del')&&document.querySelectorAll('.pest').length>1)e.target.closest('.pest').remove()};
f.addEventListener('change',e=>{if(e.target.name==='crops'||e.target.name==='otherCrop')crops()});
function log(all){$('#log').innerHTML=all.reverse().map(x=>`<details><summary>${x.sent?'✅ مرسلة':'⏳ لم ترسل'}: ${esc(x.farmer)}، ${esc(x.crop)} (${new Date(x.date).toLocaleDateString('en-GB')})</summary><p>${esc(x.province)}، ${esc(x.area)}</p><p>الآفات: ${esc(x.pest)}</p><p>المعالجة: ${esc(x.treatment)}</p></details>`).join('')||'<p>لا توجد استمارات محفوظة بعد</p>'}
const tab=l=>{$('#log').hidden=!l;f.hidden=l};$('#tabNew').onclick=()=>tab(false);$('#tabLog').onclick=()=>tab(true);
addPest();
if(location.pathname.endsWith('/'))history.replaceState(null,'','index.html');
