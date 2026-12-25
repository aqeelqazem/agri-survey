const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const COLS={date:'التاريخ',engineer:'المهندس',unit:'الشعبة',farmer:'المزارع',phone:'الهاتف',province:'المحافظة',area:'المنطقة',lat:'خط العرض',lng:'خط الطول',siteType:'نوع الموقع',crop:'المحصول',size:'المساحة',stage:'طور النمو',category:'التصنيف',pest:'الآفة',severity:'الشدة',percent:'النسبة',symptoms:'الأعراض',treatment:'المعالجة',prevention:'الوقاية',sample:'العينة',sampleType:'نوع العينة',sampleCode:'رمز العينة',labStatus:'حالة المختبر',labResult:'نتيجة المختبر',files:'المرفقات'};
let all=[],shown=[],map,layer;
$('#login').onsubmit=async e=>{e.preventDefault();$('#msg').textContent='جاري التحميل...';
 try{const r=await (await fetch(CONFIG.API_URL,{method:'POST',body:JSON.stringify({action:'list',key:$('#key').value})})).json();
  if(!r.ok)throw Error(r.error);all=r.rows.reverse();all.forEach(x=>{try{x.list=JSON.parse(x.pests)}catch{x.list=[{...x}]}});$('#msg').textContent='';$('#dash').hidden=false;
  $('#cat').innerHTML='<option value="">كل التصنيفات</option>'+[...new Set(all.flatMap(x=>x.list.map(p=>p.category)))].map(c=>`<option>${esc(c)}</option>`).join('');
  if(!map&&window.L){map=L.map('map').setView([33.2,43.7],6);const E='https://server.arcgisonline.com/ArcGIS/rest/services/',tile=(n,a)=>L.tileLayer(E+n+'/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:a});
   const sat=L.layerGroup([tile('World_Imagery','Imagery © Esri, Maxar, Earthstar Geographics'),tile('Reference/World_Boundaries_and_Places','')]).addTo(map);
   L.control.layers({'قمر صناعي':sat,'طرق':L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'})}).addTo(map);layer=L.layerGroup().addTo(map)}
  render()}catch(err){$('#msg').textContent='تعذر التحميل. تحقق من الرمز ورابط API_URL'}};
const day=d=>new Date(d).toLocaleDateString('en-CA');
function render(){const q=$('#q').value.trim(),c=$('#cat').value,a=$('#from').value,b=$('#to').value;
 shown=all.filter(x=>(!c||x.list.some(p=>p.category===c))&&(!a||day(x.date)>=a)&&(!b||day(x.date)<=b)&&(!q||Object.values(x).join(' ').includes(q)));
 $('#sum').textContent=`الكشوفات: ${shown.length} | الإصابات الشديدة: ${shown.filter(x=>x.list.some(p=>p.severity==='شديدة')).length} | عينات المختبر: ${shown.filter(x=>x.sample!=='لا حاجة لعينة').length} | المساحة المكشوفة: ${shown.reduce((s,x)=>s+(+x.size||0),0).toFixed(1)} دونم`;
 $('#stats').innerHTML=['category','pest','severity','province','crop','engineer'].map(k=>{const n={},vals=shown.flatMap(x=>['category','pest','severity'].includes(k)?x.list.filter(p=>!c||p.category===c).map(p=>p[k]):k==='crop'?String(x.crop).split('، '):[x[k]]);vals.forEach(v=>n[v]=(n[v]||0)+1);
  return `<section><h2>حسب ${COLS[k]}</h2>`+Object.entries(n).sort((x,y)=>y[1]-x[1]).slice(0,10).map(([name,v])=>`<div class="row"><span>${esc(name)}</span><b>${v} (${Math.round(v*100/vals.length)}%)</b><i style="width:${v*100/vals.length}%"></i></div>`).join('')+'</section>'}).join('');
 $('#list').innerHTML=shown.map(x=>`<details><summary>${esc(x.pest)} - ${esc(x.province)}، ${esc(x.crop)}، ${esc(x.area)} (${esc(day(x.date))})</summary>`+Object.entries(COLS).filter(([k])=>x[k]!==''&&k!=='files'&&!['category','pest','severity','percent','symptoms','treatment','prevention'].includes(k)).map(([k,l])=>`<p><b>${l}:</b> ${esc(k==='date'?day(x[k]):x[k])}</p>`).join('')+x.list.map(p=>'<p class="pest">'+['pcrop','category','pest','severity','percent','symptoms','treatment','prevention'].filter(k=>p[k]).map(k=>`<b>${COLS[k]||'المحصول المصاب'}:</b> ${esc(p[k])}`).join('<br>')+'</p>').join('')+(x.sample!=='لا حاجة لعينة'?`<div data-id="${esc(x.id)}"><select>${['قيد الفحص','ظهرت النتيجة','العينة غير صالحة'].map(o=>`<option ${o===x.labStatus?'selected':''}>${o}</option>`).join('')}</select><textarea placeholder="نتيجة المختبر">${esc(x.labResult)}</textarea><button type="button">حفظ النتيجة</button></div>`:'')+String(x.files||'').split(' ').filter(u=>u.startsWith('https://')).map((u,i)=>`<a href="${esc(u)}" target="_blank" rel="noopener">مرفق ${i+1}</a> `).join('')+'</details>').join('')||'<p>لا توجد كشوفات مطابقة</p>';
 if(!map)return;layer.clearLayers();const pts=[];
 shown.filter(x=>x.lat&&x.lng).forEach(x=>{const p=[+x.lat,+x.lng];pts.push(p);L.circleMarker(p,{radius:9,color:[['شديدة','#ff2d2d'],['متوسطة','#ff9500'],['خفيفة','#ffe600']].find(([s])=>x.list.some(p=>p.severity===s))?.[1]||'#3ee06a',fillOpacity:.7}).bindPopup(`<b>${esc(x.pest)}</b><br>${esc(x.crop)}<br>${esc(x.farmer)}<br><a href="https://www.google.com/maps?q=${+x.lat},${+x.lng}" target="_blank">الاتجاهات</a>`).addTo(layer)});
 map.invalidateSize();if(pts.length)map.fitBounds(pts,{maxZoom:13})}
['q','cat','from','to'].forEach(i=>$('#'+i).oninput=render);
$('#csv').onclick=()=>{const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v)&&isNaN(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`};
 const t=[Object.values(COLS),...shown.flatMap(x=>x.list.map((p,i)=>Object.keys(COLS).map(k=>k==='size'&&i?'':k==='crop'&&p.pcrop&&p.pcrop!=='كل المحاصيل'?p.pcrop:p[k]??x[k])))].map(r=>r.map(cell).join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+t],{type:'text/csv'}));a.download='surveys.csv';a.click()};
$('#list').onclick=async e=>{const box=e.target.closest('[data-id]');if(!box||e.target.tagName!=='BUTTON')return;
 const d={action:'lab',key:$('#key').value,id:box.dataset.id,labStatus:box.querySelector('select').value,labResult:box.querySelector('textarea').value};
 e.target.textContent='جاري الحفظ...';
 try{const r=await (await fetch(CONFIG.API_URL,{method:'POST',body:JSON.stringify(d)})).json();if(!r.ok)throw 0;
  Object.assign(all.find(x=>x.id===d.id),{labStatus:d.labStatus,labResult:d.labResult});e.target.textContent='تم الحفظ ✓'}
 catch{e.target.textContent='تعذر الحفظ، اضغط للمحاولة'}};
