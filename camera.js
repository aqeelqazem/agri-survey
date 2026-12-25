// الالتقاط من الكاميرا مباشرة فقط
let shots=[], clip='', stream=null, rec=null, timer;
const PHOTO_LIMIT=500*1024, el=s=>document.querySelector(s);
const bytes=d=>(d.length-d.indexOf(',')-1)*.75, kb=d=>Math.round(bytes(d)/1024)+' ك.ب';
const note=t=>el('#camMsg').textContent=t;
const heavy=()=>shots.some(s=>bytes(s)>PHOTO_LIMIT);
function draw(){
 el('#media').innerHTML=shots.map((s,i)=>`<figure><img src="${s}" alt="صورة ${i+1}"><figcaption>${kb(s)}</figcaption>${bytes(s)>PHOTO_LIMIT?`<button type="button" data-small="${i}">تقليل الدقة</button>`:''}<button type="button" data-del="${i}">حذف</button></figure>`).join('')+(clip?`<figure><video src="${clip}" controls playsinline></video><figcaption>${kb(clip)}</figcaption><button type="button" data-del="v">حذف</button></figure>`:'');
 note(heavy()?'توجد صورة كبيرة، اضغط "تقليل الدقة" قبل الإرسال':'');
}
function stop(){clearTimeout(timer);if(rec&&rec.state==='recording'){rec.onstop=null;rec.stop()}stream?.getTracks().forEach(t=>t.stop());stream=null;el('#cam').hidden=true}
async function open(video){
 stop();const w=+el('#res').value;
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:w}},audio:video})}
 catch{return note('تعذر فتح الكاميرا. اسمح للمتصفح باستخدامها')}
 el('#view').srcObject=stream;el('#cam').hidden=false;el('#shoot').textContent=video?'بدء التسجيل':'التقاط';el('#shoot').dataset.video=video?'1':'';
}
function jpeg(src,w,h,max){const k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=w*k;c.height=h*k;c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.75)}
el('#takePhoto').onclick=()=>shots.length<CONFIG.MAX_PHOTOS?open(false):note('الحد الأقصى للصور: '+CONFIG.MAX_PHOTOS);
el('#takeVideo').onclick=()=>open(true);
el('#closeCam').onclick=stop;
el('#shoot').onclick=()=>{const v=el('#view'),b=el('#shoot');
 if(!b.dataset.video){if(!v.videoWidth)return;shots.push(jpeg(v,v.videoWidth,v.videoHeight,4000));stop();return draw()}
 if(rec&&rec.state==='recording')return rec.stop();
 const parts=[],w=+el('#res').value;rec=new MediaRecorder(stream,{videoBitsPerSecond:w>1280?4e6:w>640?2e6:8e5});
 rec.ondataavailable=e=>parts.push(e.data);
 rec.onstop=()=>{const blob=new Blob(parts,{type:rec.mimeType.split(';')[0]});stop();
  if(blob.size>CONFIG.MAX_VIDEO_MB*1048576)return note('الفيديو كبير. اختر دقة أقل وصوّر من جديد');
  const r=new FileReader();r.onload=()=>{clip=r.result;draw()};r.readAsDataURL(blob)};
 rec.start();b.textContent='إيقاف التسجيل';timer=setTimeout(()=>rec.state==='recording'&&rec.stop(),30000);
};
el('#media').onclick=e=>{const {small,del}=e.target.dataset;
 if(small!==undefined){const img=new Image();img.onload=()=>{shots[small]=jpeg(img,img.width,img.height,Math.round(Math.max(img.width,img.height)*.7));draw()};img.src=shots[small]}
 else if(del!==undefined){del==='v'?clip='':shots.splice(del,1);draw()}};
