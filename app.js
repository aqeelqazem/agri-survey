const $=s=>document.querySelector(s), f=$('#f'), say=t=>$('#msg').textContent=t;
const dbp=new Promise((ok,no)=>{const r=indexedDB.open('agri',1);r.onupgradeneeded=()=>r.result.createObjectStore('q',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function db(mode,fn){const d=await dbp;return new Promise((ok,no)=>{const t=d.transaction('q',mode),r=fn(t.objectStore('q'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}
const count=async()=>{const n=await db('readonly',s=>s.count());$('#queue').textContent=n?`كشوفات بانتظار الإرسال: ${n}`:'لا توجد كشوفات معلقة'};
for(const k of ['engineer','unit'])f[k].value=localStorage.getItem(k)||'';
$('#gps').onclick=()=>{$('#gpsOut').textContent='جاري تحديد الموقع...';navigator.geolocation.getCurrentPosition(p=>{f.lat.value=p.coords.latitude.toFixed(6);f.lng.value=p.coords.longitude.toFixed(6);$('#gpsOut').textContent=`${f.lat.value}, ${f.lng.value} (الدقة ${Math.round(p.coords.accuracy)} م)`},()=>$('#gpsOut').textContent='تعذر تحديد الموقع. فعّل GPS واسمح للمتصفح.',{enableHighAccuracy:true,timeout:20000})};
const read=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
async function shrink(file){const img=await createImageBitmap(file),k=Math.min(1,1280/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.75)}
let busy=false;
async function flush(){
 if(busy)return; if(!CONFIG.API_URL)return say('محفوظ في الجهاز. أضف رابط API_URL في config.js');
 busy=true;
 try{for(const item of await db('readonly',s=>s.getAll())){say('جاري الإرسال...');
  const r=await (await fetch(CONFIG.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'add',record:item})})).json();
  if(!r.ok)throw Error(r.error);await db('readwrite',s=>s.delete(item.id));say('تم الإرسال إلى رئيس القسم')}}
 catch(e){say('لم يتم الإرسال، الكشف محفوظ في الجهاز وسيعاد إرساله')}
 busy=false;count();
}
f.onsubmit=async e=>{e.preventDefault();const photos=[...$('#photos').files],v=$('#video').files[0];
 if(photos.length>CONFIG.MAX_PHOTOS)return say('الحد الأقصى 4 صور');
 if(v&&v.size>CONFIG.MAX_VIDEO_MB*1048576)return say('الفيديو كبير، صوّر مقطعاً أقصر');
 $('#save').disabled=true;say('جاري الحفظ...');
 try{const rec=Object.fromEntries(new FormData(f));rec.id=Date.now()+'-'+Math.random().toString(36).slice(2,7);rec.date=new Date().toISOString();rec.files=[];
  for(const p of photos)rec.files.push(await shrink(p));
  if(v)rec.files.push(await read(v));
  await db('readwrite',s=>s.put(rec));
  localStorage.setItem('engineer',rec.engineer);localStorage.setItem('unit',rec.unit);
  f.reset();f.engineer.value=rec.engineer;f.unit.value=rec.unit;f.lat.value=f.lng.value='';$('#gpsOut').textContent='لم يحدد الموقع بعد';
  await count();await flush();
 }catch(err){say('تعذر الحفظ، حاول بملفات أصغر')}
 $('#save').disabled=false};
$('#retry').onclick=flush;addEventListener('online',flush);count().then(flush);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
