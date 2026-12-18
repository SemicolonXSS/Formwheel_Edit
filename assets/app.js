const state={clips:[],selected:-1,playing:false,raf:null,canvasW:720,canvasH:1280,rotation:0,objects:[],audios:[],projectName:"FormWheel_Edit",selectedObject:null};
const canvas=document.getElementById('canvas'),ctx=canvas.getContext('2d');
const mediaInput=document.getElementById('mediaInput');

function toast(s){const e=document.getElementById('toast');e.textContent=s;e.style.display='block';clearTimeout(window.tt);window.tt=setTimeout(()=>e.style.display='none',1800)}
function uid(){return Math.random().toString(36).slice(2,10)}
function fmt(s){s=Math.max(0,s||0);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0')}
function selected(){return state.clips[state.selected]}
function renderTrack(){const t=document.getElementById('track');t.innerHTML='';state.clips.forEach((c,i)=>{const d=document.createElement('div');d.className='clip '+(i===state.selected?'active':'');d.tabIndex=0;d.setAttribute('role','button');d.setAttribute('aria-pressed',String(i===state.selected));d.onclick=()=>selectClip(i);d.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectClip(i);document.getElementById('track').children[i]?.focus()}};if(c.type==='video'){const v=document.createElement('video');v.src=c.url;v.muted=true;v.currentTime=0.1;d.appendChild(v)}else{const im=document.createElement('img');im.src=c.url;d.appendChild(im)}const l=document.createElement('div');l.className='label';l.textContent=(i+1)+'. '+c.name+' · '+fmt(clipDuration(c));d.appendChild(l);t.appendChild(d)});const summary=document.getElementById('fr-timeline-summary');if(summary)summary.textContent='클립 '+state.clips.length+'개 · 전체 '+fmt(totalDuration())}
function selectClip(i){if(!state.clips[i])return;state.selected=i;renderTrack();draw();showInspector('media')}
mediaInput.onchange=e=>[...e.target.files].forEach(file=>{const url=URL.createObjectURL(file);if(file.type.startsWith('video/')){const v=document.createElement('video');v.src=url;v.preload='metadata';v.onloadedmetadata=()=>{state.clips.push({id:uid(),type:'video',name:file.name,url,blob:file,duration:v.duration,start:0,end:v.duration,speed:1,volume:1,filter:'none',brightness:0,contrast:0,saturation:100,rotation:0,scale:1,x:.5,y:.5,muted:false});if(state.selected<0)state.selected=0;renderTrack();draw();showInspector('media')}}else{state.clips.push({id:uid(),type:'image',name:file.name,url,blob:file,duration:5,start:0,end:5,speed:1,volume:1,filter:'none',brightness:0,contrast:0,saturation:100,rotation:0,scale:1,x:.5,y:.5});if(state.selected<0)state.selected=0;renderTrack();draw();showInspector('media')}});toast('미디어를 추가했습니다.')

function getFilter(c){let f=`brightness(${100+c.brightness}%) contrast(${c.contrast+100}%) saturate(${c.saturation}%)`;if(c.filter==='mono')f+=' grayscale(1)';if(c.filter==='sepia')f+=' sepia(.8)';if(c.filter==='vintage')f+=' saturate(1.3) contrast(1.1) sepia(.25)';if(c.filter==='cool')f+=' hue-rotate(20deg)';if(c.filter==='warm')f+=' sepia(.2) saturate(1.4)';return f}
let previewGeneration=0;
function draw(){const generation=++previewGeneration;ctx.clearRect(0,0,canvas.width,canvas.height);document.getElementById('empty').style.display=state.clips.length?'none':'block';const c=selected();if(!c)return;const render=img=>{if(generation!==previewGeneration||selected()!==c||state.playing||exporting)return;ctx.clearRect(0,0,canvas.width,canvas.height);drawImage(img,c)};if(c.type==='image'){const img=new Image();img.onload=()=>render(img);img.onerror=()=>{if(generation===previewGeneration)toast('이미지를 읽을 수 없습니다.')};img.src=c.url}else{const v=document.createElement('video');v.muted=true;v.preload='auto';v.onloadeddata=()=>{if(Math.abs(v.currentTime-c.start)>.02)v.currentTime=c.start;else render(v)};v.onseeked=()=>render(v);v.onerror=()=>{if(generation===previewGeneration)toast('영상을 읽을 수 없습니다.')};v.src=c.url}}
function drawImage(img,c){ctx.save();ctx.filter=getFilter(c);ctx.translate(canvas.width*c.x,canvas.height*c.y);ctx.rotate((c.rotation||0)*Math.PI/180);let w=canvas.width*c.scale,h=w*(img.videoHeight||img.naturalHeight||canvas.height)/(img.videoWidth||img.naturalWidth||canvas.width);if(h>canvas.height*c.scale*1.4){h=canvas.height*c.scale;w=h*(img.videoWidth||img.naturalWidth||canvas.width)/(img.videoHeight||img.naturalHeight||canvas.height)}ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();drawObjects()}
function drawObjects(){state.objects.forEach(o=>{ctx.save();ctx.globalAlpha=o.opacity??1;ctx.translate(o.x*canvas.width,o.y*canvas.height);ctx.rotate((o.rotate||0)*Math.PI/180);ctx.font=`${o.size||60}px ${o.font||'sans-serif'}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=o.color||'#fff';if(o.shadow){ctx.shadowColor='#000';ctx.shadowBlur=8}if(o.type==='text')ctx.fillText(o.text,0,0);else ctx.fillText(o.char,0,0);ctx.restore()});if(state.selectedObject&&!state.playing&&!exporting){const o=state.objects.find(x=>x.id===state.selectedObject);if(o){const m=objectMetrics(o);ctx.save();ctx.translate(o.x*canvas.width,o.y*canvas.height);ctx.rotate((o.rotate||0)*Math.PI/180);ctx.strokeStyle='#8b5cf6';ctx.lineWidth=Math.max(3,canvas.width/250);ctx.setLineDash([12,7]);ctx.strokeRect(-m.w/2-12,-m.h/2-12,m.w+24,m.h+24);ctx.restore()}}}
function setCanvas(r){if(r==='9:16'){canvas.width=720;canvas.height=1280}else if(r==='16:9'){canvas.width=1280;canvas.height=720}else{canvas.width=900;canvas.height=900}state.canvasW=canvas.width;state.canvasH=canvas.height;draw()}
function rotateCanvas(){const w=canvas.width;canvas.width=canvas.height;canvas.height=w;state.canvasW=canvas.width;state.canvasH=canvas.height;draw()}
function togglePlay(){if(exporting)return toast('내보내기 중입니다.');if(state.playing){stopTimeline();return;}playTimeline().catch(error=>{stopTimeline();toast(error.message);});}

function drawVideoFrame(v,c){ctx.clearRect(0,0,canvas.width,canvas.height);drawImage(v,c)}
function splitClip(){const c=selected();if(!c)return;const mid=(c.start+c.end)/2;if(mid<=c.start+.05||mid>=c.end-.05)return;const a={...c,id:uid(),end:mid,name:c.name+' (A)'},b={...c,id:uid(),start:mid,name:c.name+' (B)'};state.clips.splice(state.selected,1,a,b);renderTrack();selectClip(state.selected);toast('클립을 두 개로 나눴습니다.')}
function deleteClip(){if(state.selected<0)return;stopTimeline();const [removed]=state.clips.splice(state.selected,1);releaseClip(removed);state.selected=Math.min(state.selected,state.clips.length-1);renderTrack();draw();showInspector('media')}
function duplicateClip(){const c=selected();if(!c)return;state.clips.splice(state.selected+1,0,{...c,id:uid(),name:c.name+' 복사'});renderTrack()}
function moveClip(dir){let i=state.selected,j=i+dir;if(i<0||j<0||j>=state.clips.length)return;[state.clips[i],state.clips[j]]=[state.clips[j],state.clips[i]];state.selected=j;renderTrack()}
function setVal(prop,val){const c=selected();if(!c)return;c[prop]=val;draw()}
function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
function objectMetrics(o){ctx.save();ctx.font=`${o.size||60}px ${o.font||'sans-serif'}`;const m=ctx.measureText(o.type==='text'?o.text:o.char);ctx.restore();return {w:Math.max(40,m.width),h:(o.size||60)*1.25}}
function objectHit(o,x,y){const dx=(x-o.x)*canvas.width,dy=(y-o.y)*canvas.height,angle=-(o.rotate||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),localX=dx*c-dy*s,localY=dx*s+dy*c,m=objectMetrics(o);return Math.abs(localX)<=m.w/2+18&&Math.abs(localY)<=m.h/2+18}
function pickObject(x,y){for(let i=state.objects.length-1;i>=0;i--)if(objectHit(state.objects[i],x,y))return state.objects[i];return null}
function selectObject(id){state.selectedObject=id;draw();showInspector(id?'object':'media')}
function deleteSelectedObject(){if(!state.selectedObject)return;state.objects=state.objects.filter(o=>o.id!==state.selectedObject);state.selectedObject=null;draw();showInspector('media');toast('선택한 요소를 삭제했습니다.')}
function changeObject(prop,value){const o=state.objects.find(x=>x.id===state.selectedObject);if(!o)return;o[prop]=value;draw()}
let pointerDrag=null;
canvas.addEventListener('pointerdown',e=>{if(state.playing||exporting)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,o=pickObject(x,y);selectObject(o?.id||null);if(o){pointerDrag={id:o.id,dx:x-o.x,dy:y-o.y};canvas.setPointerCapture(e.pointerId);e.preventDefault()}});
canvas.addEventListener('pointermove',e=>{if(!pointerDrag)return;const o=state.objects.find(x=>x.id===pointerDrag.id);if(!o)return;const r=canvas.getBoundingClientRect();o.x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width-pointerDrag.dx));o.y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height-pointerDrag.dy));draw();e.preventDefault()});
function endObjectDrag(){pointerDrag=null}
canvas.addEventListener('pointerup',endObjectDrag);canvas.addEventListener('pointercancel',endObjectDrag);canvas.addEventListener('lostpointercapture',endObjectDrag);
document.addEventListener('keydown',e=>{if(!state.selectedObject||!['Delete','Backspace'].includes(e.key)||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)||document.activeElement?.isContentEditable)return;deleteSelectedObject()});
function showInspector(tool){const p=document.getElementById('inspector');const c=selected();let h='';
if(tool==='object'){const o=state.objects.find(x=>x.id===state.selectedObject);if(!o){showInspector('media');return;}h=`<div class="panel"><h3>🎯 선택한 ${o.type==='text'?'텍스트':'스티커'}</h3><p class="small">화면에서 드래그해 이동 · Delete 키로 삭제</p>${o.type==='text'?`<div class="row"><label>내용</label><input id="objectText" value="${escapeHTML(o.text)}"></div>`:''}<div class="row"><label>크기</label><input type="range" min="20" max="240" value="${o.size||60}" oninput="changeObject('size',+this.value)"></div><div class="row"><label>회전</label><input type="range" min="-180" max="180" value="${o.rotate||0}" oninput="changeObject('rotate',+this.value)"></div><div class="row"><label>투명도</label><input type="range" min="0" max="1" step=".05" value="${o.opacity??1}" oninput="changeObject('opacity',+this.value)"></div>${o.type==='text'?`<div class="row"><label>색상</label><input type="color" value="${o.color||'#ffffff'}" oninput="changeObject('color',this.value)"></div>`:''}<button class="danger" onclick="deleteSelectedObject()">🗑️ 선택 요소 삭제</button></div>`;p.innerHTML=h;const textInput=document.getElementById('objectText');if(textInput)textInput.addEventListener('input',()=>changeObject('text',textInput.value));return;}
if(tool==='media'||!tool){h=`<div class="panel"><h3>🎬 클립 편집</h3>${c?`
<div class="row"><label>시작</label><input id="start" type="number" min="0" step=".1" value="${c.start}" oninput="setVal('start',+this.value)"></div>
<div class="row"><label>끝</label><input type="number" min="0" step=".1" value="${c.end}" oninput="setVal('end',+this.value)"></div>
<div class="row"><label>배속</label><select onchange="setVal('speed',+this.value)">${[.1,.25,.5,1,1.5,2,3,5,10].map(x=>`<option ${c.speed==x?'selected':''} value="${x}">${x}x</option>`).join('')}</select></div>
<div class="row"><label>음량</label><input type="range" min="0" max="1" step=".01" value="${c.volume}" oninput="setVal('volume',+this.value)"></div>
<div class="row"><label>확대</label><input type="range" min=".2" max="2" step=".01" value="${c.scale}" oninput="setVal('scale',+this.value)"></div>
<div class="row"><label>회전</label><input type="range" min="-180" max="180" value="${c.rotation}" oninput="setVal('rotation',+this.value)"></div>
<div class="row"><label>배경색</label><input type="color" value="#222222" onchange="document.querySelector('.stageWrap').style.background=this.value"></div>
`:'<div class="small">타임라인에서 클립을 선택하세요.</div>'}</div>`}
else if(tool==='filter'){h=`<div class="panel"><h3>🎨 필터 / 색감</h3><div class="presetGrid">${[['none','원본'],['mono','흑백'],['sepia','세피아'],['vintage','빈티지'],['cool','쿨'],['warm','웜']].map(x=>`<button class="preset" onclick="setVal('filter','${x[0]}');showInspector('filter')">${x[1]}</button>`).join('')}</div>${c?`<div class="row"><label>밝기</label><input type="range" min="-100" max="100" value="${c.brightness}" oninput="setVal('brightness',+this.value)"></div><div class="row"><label>대비</label><input type="range" min="-100" max="100" value="${c.contrast}" oninput="setVal('contrast',+this.value)"></div><div class="row"><label>채도</label><input type="range" min="0" max="250" value="${c.saturation}" oninput="setVal('saturation',+this.value)"></div>`:''}</div>`}
else if(tool==='text'){h=`<div class="panel"><h3>🔤 텍스트 템플릿</h3><input id="txt" placeholder="텍스트 입력" style="width:100%;padding:9px"><div class="presetGrid" style="margin-top:8px">${['심플','예능','브이로그','타이틀','강조','자막','날짜','레트로'].map((x,i)=>`<button class="preset" onclick="addText('${x}',document.getElementById('txt').value||'텍스트')">${x}</button>`).join('')}</div><div class="row"><label>크기</label><input id="txtSize" type="range" min="20" max="160" value="60"></div><div class="row"><label>색상</label><input id="txtColor" type="color" value="#ffffff"></div></div>`}
else if(tool==='sticker'){h=`<div class="panel"><h3>😊 스티커</h3><div class="assetList">${['😂','❤️','🔥','✨','👍','😎','💥','🎉','⭐','😱','🤣','🎵'].map(x=>`<button class="asset" onclick="addSticker('${x}')">${x}</button>`).join('')}</div><p class="small">사용자 이미지는 미디어 추가로 올린 뒤 오버레이 기능으로 확장할 수 있습니다.</p></div>`}
else if(tool==='effect'){h=`<div class="panel"><h3>✨ 효과</h3><div class="presetGrid">${['글리치','빈티지','노이즈','줌','플래시','흔들림'].map(x=>`<button class="preset" onclick="toast('${x} 효과를 적용할 준비가 되었습니다.')">${x}</button>`).join('')}</div><p class="small">브라우저 기본 Canvas 기반 효과를 사용합니다.</p></div>`}
else if(tool==='transition'){h=`<div class="panel"><h3>↔️ 전환</h3><div class="presetGrid">${['디졸브','페이드','왼쪽 와이프','오른쪽 와이프','줌','플래시'].map(x=>`<button class="preset" onclick="toast('${x} 전환 선택')">${x}</button>`).join('')}</div><div class="row"><label>속도</label><input type="range" min=".1" max="2" step=".1" value=".5"></div></div>`}
else if(tool==='music'){h=`<div class="panel"><h3>🎵 음악 / 오디오</h3><label class="fileBtn" style="display:block;text-align:center">오디오 파일 추가<input type="file" accept="audio/*" multiple onchange="addAudio(this.files)"></label><p class="small">내 기기의 음악을 추가하고 볼륨을 조절할 수 있습니다. 저작권이 있는 음원은 사용 권한을 확인하세요.</p><div id="audioList"></div></div>`}
else if(tool==='voice'){h=`<div class="panel"><h3>🎙️ 내레이션</h3><button class="primary" onclick="recordVoice()">● 녹음 시작</button> <button onclick="stopVoice()">■ 정지</button><p id="recState" class="small">마이크 권한이 필요합니다.</p></div>`}
p.innerHTML=h}
document.querySelectorAll('.tool[data-tool]').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tool[data-tool]').forEach(x=>x.classList.remove('active'));b.classList.add('active');showInspector(b.dataset.tool)})
function addText(style,text){const colors={심플:'#fff',예능:'#ffea00',브이로그:'#fff',타이틀:'#fff',강조:'#ff4d4d',자막:'#fff',날짜:'#fff',레트로:'#ffb000'};const id=uid();state.objects.push({id,type:'text',text,x:.5,y:.8,size:+document.getElementById('txtSize').value||60,color:document.getElementById('txtColor').value||colors[style],font:style==='예능'?'Arial Black':'sans-serif',shadow:true});selectObject(id);toast(style+' 텍스트 추가')}
function addSticker(char){const id=uid();state.objects.push({id,type:'sticker',char,x:.5,y:.5,size:90});selectObject(id)}
function addAudio(files){[...files].forEach(f=>state.audios.push({id:uid(),name:f.name,url:URL.createObjectURL(f),blob:f,volume:1}));showInspector('music');toast('오디오를 추가했습니다.')}
let recorder,chunks=[];
async function recordVoice(){try{const s=await navigator.mediaDevices.getUserMedia({audio:true});recorder=new MediaRecorder(s);chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);recorder.onstop=()=>{const blob=new Blob(chunks,{type:'audio/webm'});state.audios.push({id:uid(),name:'내레이션',url:URL.createObjectURL(blob),blob,volume:1});showInspector('voice');toast('내레이션이 추가되었습니다.');s.getTracks().forEach(t=>t.stop())};recorder.start();document.getElementById('recState').textContent='녹음 중...';}catch(e){toast('마이크 권한을 확인하세요.')}}
function stopVoice(){if(recorder&&recorder.state!=='inactive')recorder.stop()}
const mediaCache=new Map(),audioNodes=new WeakMap();let editAudio=null,timelineToken=0,exporting=false;
function clipDuration(c){return Math.max(0,(Number(c.end)-Number(c.start))/Math.max(.1,Number(c.speed)||1));}
function timelinePosition(clips,seconds){let offset=0;for(let i=0;i<clips.length;i++){const duration=clipDuration(clips[i]);if(seconds<offset+duration)return {index:i,sourceTime:Number(clips[i].start)+(seconds-offset)*Math.max(.1,Number(clips[i].speed)||1)};offset+=duration;}return null;}
function totalDuration(){return state.clips.reduce((sum,c)=>sum+clipDuration(c),0);}
function ensureEditAudio(){editAudio=editAudio||new AudioContext();editAudio.resume();return editAudio;}
async function mediaFor(c,audio=false){
 const key=(audio?'audio:':'clip:')+(c.id||c.url);if(mediaCache.has(key))return mediaCache.get(key);
 const el=document.createElement(audio?'audio':c.type==='video'?'video':'img');el.src=c.url;
 if(el.tagName!=='IMG'){el.preload='auto';el.playsInline=true;await new Promise((resolve,reject)=>{if(el.readyState>=2)return resolve();el.onloadeddata=resolve;el.onerror=()=>reject(Error('미디어를 읽을 수 없습니다: '+c.name));});}
 else await new Promise((resolve,reject)=>{if(el.complete&&el.naturalWidth)return resolve();el.onload=resolve;el.onerror=()=>reject(Error('이미지를 읽을 수 없습니다: '+c.name));});
 mediaCache.set(key,el);return el;
}
function routeAudio(el,volume,destination){
 const context=ensureEditAudio();let nodes=audioNodes.get(el);
 if(!nodes){const source=context.createMediaElementSource(el),gain=context.createGain();source.connect(gain);nodes={source,gain};audioNodes.set(el,nodes);}
 nodes.gain.disconnect();nodes.gain.gain.value=Math.max(0,Math.min(1,Number(volume)||0));nodes.gain.connect(destination||context.destination);
}
function stopTimeline(){state.playing=false;timelineToken++;if(state.raf)cancelAnimationFrame(state.raf);state.raf=null;for(const el of mediaCache.values())if(el.pause)el.pause();}
async function seekMedia(el,time){if(Math.abs(el.currentTime-time)<.02)return;await new Promise(resolve=>{el.addEventListener('seeked',resolve,{once:true});el.currentTime=Math.max(0,Math.min(time,Number.isFinite(el.duration)?Math.max(0,el.duration-.001):time));});}
async function playTimeline(destination=null){
 stopTimeline();if(!state.clips.length)throw Error('먼저 미디어를 추가해주세요.');
 const token=timelineToken,context=ensureEditAudio(),total=totalDuration();
 const clips=state.clips.slice(),elements=await Promise.all(clips.map(c=>mediaFor(c))),audios=await Promise.all(state.audios.map(a=>mediaFor(a,true)));
 if(token!==timelineToken)return;
 for(let i=0;i<audios.length;i++){audios[i].currentTime=0;routeAudio(audios[i],state.audios[i].volume,destination);}
 for(let i=0;i<elements.length;i++)if(clips[i].type==='video'){await seekMedia(elements[i],clips[i].start);elements[i].playbackRate=Math.max(.1,Number(clips[i].speed)||1);routeAudio(elements[i],clips[i].muted?0:clips[i].volume,destination);}
 state.playing=true;drawObjects();const started=context.currentTime;audios.forEach(el=>el.play().catch(()=>{}));let current=-1;
 return new Promise((resolve,reject)=>{
  function frame(){
   if(token!==timelineToken||!state.playing){resolve();return;}
   const elapsed=context.currentTime-started,position=timelinePosition(clips,elapsed);if(exporting){const p=document.getElementById('fr-export-progress');if(p)p.value=Math.min(99,Math.floor(elapsed/Math.max(.01,total)*100));}
   if(!position){stopTimeline();resolve();return;}
   const i=position.index,el=elements[i],c=clips[i];
   if(i!==current){if(current>=0&&elements[current].pause)elements[current].pause();current=i;if(c.type==='video'){el.currentTime=position.sourceTime;el.play().catch(error=>{stopTimeline();reject(error);});}}
   ctx.clearRect(0,0,canvas.width,canvas.height);drawImage(el,c);document.getElementById('timeLabel').textContent=fmt(elapsed)+' / '+fmt(total);
   state.raf=requestAnimationFrame(frame);
  }frame();
 });
}
function releaseClip(c){const key='clip:'+c.id,el=mediaCache.get(key);if(el){el.pause?.();const nodes=audioNodes.get(el);nodes?.source.disconnect();nodes?.gain.disconnect();el.removeAttribute('src');el.load?.();mediaCache.delete(key);}if(!state.clips.some(x=>x.url===c.url))URL.revokeObjectURL(c.url);}
async function projectDB(){return new Promise((resolve,reject)=>{const request=indexedDB.open('FormWheel_Edit',1);request.onupgradeneeded=()=>request.result.createObjectStore('projects');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function saveProject(){
 try{const db=await projectDB(),data={clips:state.clips.map(c=>({...c,url:undefined})),objects:state.objects,audios:state.audios.map(a=>({...a,url:undefined})),canvasW:canvas.width,canvasH:canvas.height};
 if([...data.clips,...data.audios].some(c=>!c.blob))throw Error('원본 파일을 다시 추가한 뒤 저장해주세요.');
 await new Promise((resolve,reject)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(data,'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});db.close();toast('원본 미디어와 프로젝트를 이 기기에 저장했습니다.');}catch(error){toast('저장 실패: '+error.message);}
}
async function loadProject(){
 try{const db=await projectDB(),data=await new Promise((resolve,reject)=>{const request=db.transaction('projects').objectStore('projects').get('current');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});db.close();if(!data)throw Error('저장된 프로젝트가 없습니다.');
 stopTimeline();const old=state.clips;state.clips=[];old.forEach(releaseClip);state.audios.forEach(a=>URL.revokeObjectURL(a.url));for(const el of mediaCache.values()){el.pause?.();audioNodes.get(el)?.source.disconnect();audioNodes.get(el)?.gain.disconnect();el.removeAttribute('src');el.load?.();}mediaCache.clear();
 state.clips=data.clips.map(c=>({...c,url:URL.createObjectURL(c.blob)}));state.audios=data.audios.map(a=>({...a,url:URL.createObjectURL(a.blob)}));state.objects=(data.objects||[]).map(o=>({...o,id:o.id||uid()}));state.selectedObject=null;state.selected=state.clips.length?0:-1;canvas.width=data.canvasW;canvas.height=data.canvasH;renderTrack();draw();showInspector('media');toast('저장 프로젝트와 원본 미디어를 복구했습니다.');
 }catch(error){toast('복구 실패: '+error.message);}
}
async function exportVideo(){
 if(exporting)return;if(!state.clips.length)return toast('먼저 영상을 추가하세요.');
 if(!canvas.captureStream||!window.MediaRecorder)return toast('이 브라우저는 영상 내보내기를 지원하지 않습니다.');
 exporting=true;state.selectedObject=null;let stream,rec,destination;const wrap=document.getElementById('fr-export-wrap'),progress=document.getElementById('fr-export-progress'),status=document.getElementById('fr-export-status');if(wrap)wrap.hidden=false;if(progress)progress.value=0;if(status)status.textContent='미디어 준비 중…';
 const locks=[...document.querySelectorAll('button,input,select')].map(el=>({el,disabled:el.disabled}));locks.forEach(({el})=>el.disabled=true);
 try{
  const context=ensureEditAudio();destination=context.createMediaStreamDestination();stream=canvas.captureStream(30);destination.stream.getAudioTracks().forEach(track=>stream.addTrack(track));
  const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(type=>MediaRecorder.isTypeSupported(type));if(!mime)throw Error('WebM 녹화를 지원하지 않습니다.');
  // Preload before starting the recorder so loading time is excluded from output.
  await Promise.all([...state.clips.map(c=>mediaFor(c)),...state.audios.map(a=>mediaFor(a,true))]);
  rec=new MediaRecorder(stream,{mimeType:mime});const parts=[];rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  const finished=new Promise((resolve,reject)=>{rec.onstop=resolve;rec.onerror=e=>reject(e.error||Error('녹화 실패'));});
  toast('전체 타임라인 '+fmt(totalDuration())+' 내보내기 중 · 이 탭을 열어두세요.');if(status)status.textContent='영상 녹화 중…';rec.start(1000);await playTimeline(destination);rec.stop();await finished;if(progress)progress.value=100;if(status)status.textContent='완료 · 다운로드를 시작합니다.';
  const url=URL.createObjectURL(new Blob(parts,{type:mime})),link=document.createElement('a');link.href=url;link.download='FormWheel_Edit.webm';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('전체 영상과 오디오 내보내기가 완료되었습니다.');
 }catch(error){if(status)status.textContent='내보내기 실패: '+error.message;toast('내보내기 실패: '+error.message);}finally{if(rec&&rec.state!=='inactive')rec.stop();stopTimeline();stream?.getTracks().forEach(t=>t.stop());destination?.disconnect();for(const el of mediaCache.values())audioNodes.get(el)?.gain.disconnect();locks.forEach(({el,disabled})=>el.disabled=disabled);exporting=false;draw();}
}
addEventListener('beforeunload',()=>{stopTimeline();for(const c of [...state.clips,...state.audios])URL.revokeObjectURL(c.url);editAudio?.close();});
showInspector('media');draw();
