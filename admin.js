const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const COLS={date:'التاريخ',engineer:'المهندس',unit:'الشعبة',farmer:'المزارع',phone:'الهاتف',province:'المحافظة',area:'المنطقة',lat:'خط العرض',lng:'خط الطول',siteType:'نوع الموقع',crop:'المحصول',size:'المساحة',stage:'طور النمو',category:'التصنيف',pest:'الآفة',severity:'الشدة',percent:'النسبة',symptoms:'الأعراض',treatment:'المعالجة',prevention:'الوقاية',sample:'العينة',sampleType:'نوع العينة',sampleCode:'رمز العينة',files:'المرفقات'};
let all=[],shown=[],map,layer;
$('#login').onsubmit=async e=>{e.preventDefault();$('#msg').textContent='جاري التحميل...';
 try{const r=await (await fetch(CONFIG.API_URL,{method:'POST',body:JSON.stringify({action:'list',key:$('#key').value})})).json();
  if(!r.ok)throw Error(r.error);all=r.rows.reverse();$('#msg').textContent='';$('#dash').hidden=false;
  $('#cat').innerHTML='<option value="">كل التصنيفات</option>'+[...new Set(all.map(x=>x.category))].map(c=>`<option>${esc(c)}</option>`).join('');
  if(!map&&window.L){map=L.map('map').setView([33.2,43.7],6);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);layer=L.layerGroup().addTo(map)}
  render()}catch(err){$('#msg').textContent='تعذر التحميل. تحقق من الرمز ورابط API_URL'}};
const day=d=>new Date(d).toLocaleDateString('en-CA');
function render(){const q=$('#q').value.trim(),c=$('#cat').value,a=$('#from').value,b=$('#to').value;
 shown=all.filter(x=>(!c||x.category===c)&&(!a||day(x.date)>=a)&&(!b||day(x.date)<=b)&&(!q||Object.values(x).join(' ').includes(q)));
 $('#sum').textContent=`الكشوفات: ${shown.length} | الإصابات الشديدة: ${shown.filter(x=>x.severity==='شديدة').length} | عينات المختبر: ${shown.filter(x=>x.sample!=='لا حاجة لعينة').length} | المساحة المكشوفة: ${shown.reduce((s,x)=>s+(+x.size||0),0).toFixed(1)} دونم`;
 $('#stats').innerHTML=['category','pest','severity','province','crop','engineer'].map(k=>{const n={};shown.forEach(x=>n[x[k]]=(n[x[k]]||0)+1);
  return `<section><h2>حسب ${COLS[k]}</h2>`+Object.entries(n).sort((x,y)=>y[1]-x[1]).slice(0,10).map(([name,v])=>`<div class="row"><span>${esc(name)}</span><b>${v} (${Math.round(v*100/shown.length)}%)</b><i style="width:${v*100/shown.length}%"></i></div>`).join('')+'</section>'}).join('');
 $('#list').innerHTML=shown.map(x=>`<details><summary>${esc(x.pest)}، ${esc(x.crop)}، ${esc(x.area)} (${esc(day(x.date))})</summary>`+Object.entries(COLS).filter(([k])=>x[k]!==''&&k!=='files').map(([k,l])=>`<p><b>${l}:</b> ${esc(k==='date'?day(x[k]):x[k])}</p>`).join('')+String(x.files||'').split(' ').filter(u=>u.startsWith('https://')).map((u,i)=>`<a href="${esc(u)}" target="_blank" rel="noopener">مرفق ${i+1}</a> `).join('')+'</details>').join('')||'<p>لا توجد كشوفات مطابقة</p>';
 if(!map)return;layer.clearLayers();const pts=[];
 shown.filter(x=>x.lat&&x.lng).forEach(x=>{const p=[+x.lat,+x.lng];pts.push(p);L.circleMarker(p,{radius:9,color:{'شديدة':'#c0262c','متوسطة':'#e07b00','خفيفة':'#c9a800'}[x.severity]||'#1f5c3a',fillOpacity:.7}).bindPopup(`<b>${esc(x.pest)}</b><br>${esc(x.crop)}<br>${esc(x.farmer)}<br><a href="https://www.google.com/maps?q=${+x.lat},${+x.lng}" target="_blank">الاتجاهات</a>`).addTo(layer)});
 map.invalidateSize();if(pts.length)map.fitBounds(pts,{maxZoom:13})}
['q','cat','from','to'].forEach(i=>$('#'+i).oninput=render);
$('#csv').onclick=()=>{const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v)&&isNaN(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`};
 const t=[Object.values(COLS),...shown.map(x=>Object.keys(COLS).map(k=>x[k]))].map(r=>r.map(cell).join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+t],{type:'text/csv'}));a.download='surveys.csv';a.click()};
