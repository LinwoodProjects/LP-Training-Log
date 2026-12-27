'use strict';
const $=s=>document.querySelector(s);
const app=$('#app'), modal=$('#modal'), modalContent=$('#modal-content');
const KEY='training-log-v01', DB='training-log-db';
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
const fmt=n=>Number(n).toLocaleString('en-GB',{maximumFractionDigits:1});
const dateLabel=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const shortDate=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const dayKey=d=>{const x=new Date(d);return [x.getFullYear(),x.getMonth()+1,x.getDate()].join('-');};
const monday=d=>{let x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x;};
const shift=(d,n)=>{let x=new Date(d);x.setDate(x.getDate()+n);return x;};
const vol=w=>w.exercises.reduce((a,e)=>a+e.sets.filter(s=>s.done).reduce((b,s)=>b+Number(s.weight)*Number(s.reps),0),0);
const count=w=>w.exercises.reduce((a,e)=>a+e.sets.filter(s=>s.done).length,0);
const exercises=[
 ['bench','Barbell bench press','Chest'],['row','Barbell row','Back'],['ohp','Dumbbell shoulder press','Shoulders'],['pulldown','Lat pulldown','Back'],['curl','Dumbbell biceps curl','Arms'],['triceps','Cable triceps pushdown','Arms'],['incline','Incline dumbbell press','Chest'],['pullup','Pull-up','Back'],['cable-row','Seated cable row','Back'],['lateral','Dumbbell lateral raise','Shoulders'],['hammer','Hammer curl','Arms'],['squat','Barbell squat','Legs'],['rdl','Romanian deadlift','Legs'],['lunge','Reverse lunge','Legs'],['calf','Standing calf raise','Legs'],['stepup','Weighted step-up','Legs'],['legcurl','Leg curl','Legs']
].map(([id,name,group])=>({id,name,group}));
const initialRoutines=[
 {id:'upper-a',name:'Upper Body A',description:'Push / pull',exercises:['bench','row','ohp','pulldown','curl','triceps']},
 {id:'upper-b',name:'Upper Body B',description:'Push / pull',exercises:['incline','pullup','cable-row','lateral','hammer','triceps']},
 {id:'lower',name:'Lower Body',description:'Strength & endurance',exercises:['squat','rdl','lunge','calf','stepup','legcurl']}
].map(r=>({...r,exercises:r.exercises.map(id=>({id,sets:3,reps:8}))}));
const exampleWeights={bench:65,row:55,ohp:20,pulldown:50,curl:12,triceps:25,incline:22,pullup:0,'cable-row':45,lateral:8,hammer:12,squat:75,rdl:65,lunge:16,calf:35,stepup:14,legcurl:35};
function initial(){
 const history=[];const start=monday(new Date());
 for(let i=5;i>=0;i--)for(let j=0;j<3;j++){
   const date=shift(start,-7*i+j*2);date.setHours(10,0,0,0);
   if(date>Date.now()|| (i===0&&j===2))continue;
   const r=initialRoutines[j];
   history.push({id:uid(),routineId:r.id,name:r.name,date:date.toISOString(),duration:46*60,example:true,exercises:r.exercises.map(e=>({id:e.id,name:exercises.find(x=>x.id===e.id).name,sets:Array.from({length:e.sets},(_,k)=>({weight:Math.max(0,exampleWeights[e.id]+(exampleWeights[e.id]?Math.floor((5-i)/2)*2.5:0)),reps:e.reps,done:true}))}))});
 }
 return {schema:1,library:clone(exercises),routines:clone(initialRoutines),history,active:null,restSeconds:90};
}
let state, db=null, persistence='IndexedDB', writeQueue=Promise.resolve(), saveFailed=false, tab='home', selectedExercise='bench', toastTimer, timerTick;
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('data');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Database blocked'));});}
function dbGet(){return new Promise((res,rej)=>{const q=db.transaction('data').objectStore('data').get(KEY);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});}
function dbPut(snapshot){return new Promise((res,rej)=>{const t=db.transaction('data','readwrite');t.objectStore('data').put(snapshot,KEY);t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);});}
function persist(){
 const snapshot=clone(state);
 writeQueue=writeQueue.catch(()=>{}).then(async()=>{
  try{if(db)await dbPut(snapshot);else localStorage.setItem(KEY,JSON.stringify(snapshot));saveFailed=false;}
  catch(err){saveFailed=true;toast('Could not save locally. Export a backup before closing.');console.error(err);}
 });
 return writeQueue;
}
async function boot(){
 try{db=await openDB();state=await dbGet();}catch(err){db=null;persistence='localStorage';try{state=JSON.parse(localStorage.getItem(KEY));}catch{}}
 if(!state){state=initial();await persist();}
 render();if('serviceWorker'in navigator && location.protocol!=='file:') navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline unavailable',e));
}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3600);}
function go(t){tab=t;render();window.scrollTo(0,0);}
function getExercise(id){return state.library.find(e=>e.id===id);}
function sortedHistory(){return [...state.history].sort((a,b)=>new Date(b.date)-new Date(a.date));}
function previous(id){for(const w of sortedHistory()){const e=w.exercises.find(x=>x.id===id&&x.sets.some(s=>s.done));if(e)return {...e,example:w.example};}return null;}
function demoBanner(){return state.history.some(w=>w.example)?'<div class="demo"><span>Example data · not your actual training</span><button class="text-btn" data-action="clear-demo">Remove</button></div>':'';}
function routineTile(r){return `<button class="routine" data-action="view-routine" data-id="${esc(r.id)}"><span class="routine-icon">${r.id==='lower'?'↧':'▰'}</span><span class="routine-body"><strong>${esc(r.name)}</strong><span class="sub">${esc(r.description)} · ${r.exercises.length} exercises</span></span><span class="arrow">›</span></button>`;}
function weekStats(){
 const m=monday(new Date());const next=shift(m,7);const week=state.history.filter(w=>new Date(w.date)>=m&&new Date(w.date)<next);
 const days=Array.from({length:7},(_,i)=>{const d=shift(m,i);const done=week.some(w=>dayKey(w.date)===dayKey(d));return `<div class="day ${done?'done':''} ${dayKey(d)===dayKey(new Date())?'today':''}"><span>${['M','T','W','T','F','S','S'][i]}</span><b>${done?'✓':d.getDate()}</b></div>`;}).join('');
 return `<div class="card"><div class="row"><p class="eyebrow">This week</p><span class="sub">${shortDate(m)} – ${shortDate(shift(m,6))}</span></div><div class="week">${days}</div><div class="stats"><div class="stat"><b>${week.length}/3</b><span>Sessions</span></div><div class="stat"><b>${fmt(week.reduce((a,w)=>a+vol(w),0)/1000)}t</b><span>Volume</span></div><div class="stat"><b>${week.reduce((a,w)=>a+count(w),0)}</b><span>Sets logged</span></div></div></div>`;
}
function chart(points,format=fmt){const max=Math.max(1,...points.map(p=>p.value));return `<div class="chart" role="img" aria-label="${esc(points.map(p=>p.label+': '+format(p.value)).join(', '))}">${points.map(p=>`<div class="chart-item"><span class="chart-value">${format(p.value)}</span><div class="chart-bar" style="height:${Math.max(2,p.value/max*77)}%"></div></div>`).join('')}</div><div class="chart-labels">${points.map(p=>`<span>${esc(p.label)}</span>`).join('')}</div>`;}
function weeklyChart(){let m=monday(new Date());return chart(Array.from({length:6},(_,i)=>{const d=shift(m,(i-5)*7),end=shift(d,7);return {label:shortDate(d),value:state.history.filter(w=>new Date(w.date)>=d&&new Date(w.date)<end).reduce((a,w)=>a+vol(w),0)/1000};}),n=>fmt(n)+'t');}
function home(){
 const last=sortedHistory()[0], next=state.routines[(state.routines.findIndex(r=>r.id===last?.routineId)+1)%state.routines.length];
 return `<p class="eyebrow">${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p><h1>Ready to train?</h1><p class="sub">Your strength training, in one place.</p>${demoBanner()}${weekStats()}
 ${state.active?`<div class="card hero"><p class="eyebrow">Workout in progress</p><h2>${esc(state.active.name)}</h2><p class="sub">${count(state.active)} sets completed</p><button class="primary" data-tab="train">Resume workout</button></div>`:next?`<div class="card hero"><p class="eyebrow">Suggested next session</p><div class="hero-row"><div><h2>${esc(next.name)}</h2><p class="sub">${next.exercises.length} exercises · ${next.exercises.reduce((a,e)=>a+e.sets,0)} sets</p></div><div class="hero-mark" aria-hidden="true">↗</div></div><button class="primary" data-action="start" data-id="${esc(next.id)}">▶ &nbsp; Start workout</button></div>`:''}
 <div class="section-head"><h2>My routines</h2><button class="text-btn" data-action="new-routine">+ New</button></div>${state.routines.map(routineTile).join('')}
 <div class="section-head"><h2>Strength progression</h2><span class="sub">6 weeks</span></div><div class="card"><p class="sub">Weekly logged external load</p>${weeklyChart()}</div><p class="footer-note">Training Log · v0.1 · Stored on this device</p>`;
}
function startRoutine(id){
 if(state.active){modal.close();go('train');toast('Resume or finish your current workout first.');return;}
 const r=state.routines.find(x=>x.id===id);
 if(!r)return;
 const hasExamples=state.history.some(w=>w.example);if(hasExamples){showModal(`<h2>Start real training?</h2><p class="settings-note">The example history is fictional. Remove it before logging a real session, so your previous weights and progress are accurate.</p><div class="stack"><button class="primary" data-action="real-start" data-id="${esc(id)}">Remove examples & start</button><button class="secondary" data-action="demo-start" data-id="${esc(id)}">Try a demo workout</button><button class="secondary" data-action="close">Cancel</button></div>`);return;}
 createWorkout(r,false);
}
function createWorkout(r,example){
 state.active={id:uid(),routineId:r.id,name:r.name,date:new Date().toISOString(),example,restUntil:0,exercises:r.exercises.map(e=>{const found=getExercise(e.id);const p=previous(e.id);return {id:e.id,name:found?.name||'Exercise',sets:Array.from({length:e.sets},(_,i)=>({weight:p?.sets[i]?.weight??0,reps:p?.sets[i]?.reps??e.reps,done:false}))};})};
 persist();modal.close();go('train');
}
function editSet(ei,si,field,value){const s=state.active.exercises[ei].sets[si];s[field]=value;persist();}
function timerMarkup(){return `<div class="timer" id="rest-timer"><div><p class="eyebrow">Rest timer</p><b id="timer-value">--:--</b></div><div class="row"><button data-action="timer-add">+15s</button><button data-action="timer-skip">Skip</button></div></div>`;}
function train(){
 if(!state.active)return `<p class="eyebrow">Training</p><h1>Start a workout</h1><p class="sub">Choose a routine to begin logging sets.</p>${demoBanner()}<div class="section-head"><h2>My routines</h2><button class="text-btn" data-action="new-routine">+ New</button></div>${state.routines.map(routineTile).join('')}`;
 const w=state.active,total=w.exercises.reduce((a,e)=>a+e.sets.length,0),done=count(w);
 return `<p class="eyebrow">${w.example?'Example workout':'Workout in progress'}</p><h1>${esc(w.name)}</h1><div class="row"><p class="sub" id="set-count">${done} of ${total} sets completed</p><p class="sub" id="volume-live">${fmt(vol(w))} kg</p></div><div class="bar"><span id="workout-bar" style="width:${total?done/total*100:0}%"></span></div><div class="row"><button class="text-btn" data-action="timer-start">Start rest timer</button><button class="text-btn" data-action="add-exercise">+ Exercise</button></div><div id="timer-slot">${w.restUntil>Date.now()?timerMarkup():''}</div>
 ${w.exercises.map((e,ei)=>{const p=previous(e.id);return `<section class="card exercise"><div class="row"><div><h3>${esc(e.name)}</h3><p class="sub">${p?'Previous session'+(p.example?' (example)':''):'No previous sets'}</p></div><button class="text-btn" data-action="remove-exercise" data-e="${ei}" aria-label="Remove ${esc(e.name)}">Remove</button></div><div class="set-table"><span class="th">Set</span><span class="th">Previous</span><span class="th">kg</span><span class="th">Reps</span><span class="th">Done</span>
 ${e.sets.map((s,si)=>`<span class="set-number ${s.done?'done':''}">${si+1}</span><span class="prev">${p?.sets[si]?.done?fmt(p.sets[si].weight)+' × '+p.sets[si].reps:'—'}</span><input type="number" inputmode="decimal" min="0" max="2000" step="0.25" value="${esc(s.weight)}" data-field="weight" data-e="${ei}" data-s="${si}" aria-label="${esc(e.name)} set ${si+1} weight in kg"><input type="number" inputmode="numeric" min="1" max="999" step="1" value="${esc(s.reps)}" data-field="reps" data-e="${ei}" data-s="${si}" aria-label="${esc(e.name)} set ${si+1} reps"><button class="check ${s.done?'checked':''}" data-action="toggle-set" data-e="${ei}" data-s="${si}" aria-pressed="${s.done}" aria-label="Complete ${esc(e.name)} set ${si+1}">✓</button>`).join('')}</div><div class="row"><button class="text-btn" data-action="add-set" data-e="${ei}">+ Add set</button><button class="text-btn" data-action="remove-set" data-e="${ei}" ${e.sets.length<=1?'disabled':''}>− Last set</button></div></section>`;}).join('')}
 <div class="stack"><button class="primary" data-action="finish">Finish workout</button><button class="danger" data-action="discard">Discard workout</button></div>`;
}
function history(){
 const h=sortedHistory();
 return `<p class="eyebrow">Your training record</p><h1>History</h1><p class="sub">${h.length} recorded sessions</p>${demoBanner()}<div class="section-head"><h2>Completed workouts</h2><button class="text-btn" data-action="csv">Export CSV</button></div>${h.length?h.map(w=>`<details class="card history-card"><summary><div><h3>${esc(w.name)} ${w.example?'<span class="tag">Example</span>':''}</h3><p class="sub">${dateLabel(w.date)} · ${count(w)} sets · ${fmt(vol(w))} kg</p></div><span class="arrow">›</span></summary><div class="history-detail">${w.exercises.map(e=>`<p><strong>${esc(e.name)}</strong><br><span class="muted">${e.sets.filter(s=>s.done).map(s=>fmt(s.weight)+' kg × '+s.reps).join(' · ')}</span></p>`).join('')}<button class="text-btn" data-action="delete-history" data-id="${esc(w.id)}">Delete session</button></div></details>`).join(''):'<div class="empty">No completed workouts yet. Start a routine to build your history.</div>'}`;
}
function progress(){
 const known=state.library; if(!known.some(e=>e.id===selectedExercise))selectedExercise=known[0]?.id;
 const points=sortedHistory().reverse().flatMap(w=>{const sets=w.exercises.filter(e=>e.id===selectedExercise).flatMap(e=>e.sets.filter(s=>s.done));return sets.length?[{date:w.date,sets,example:w.example,label:shortDate(w.date),value:Math.max(...sets.map(s=>Number(s.weight)))}]:[];});
 const all=points.flatMap(p=>p.sets);const max=all.length?Math.max(...all.map(s=>Number(s.weight))):0;
 const best=all.reduce((a,s)=>Number(s.weight)>a.weight||(Number(s.weight)===a.weight&&Number(s.reps)>a.reps)?{weight:Number(s.weight),reps:Number(s.reps)}:a,{weight:0,reps:0});
 const volume=all.reduce((a,s)=>a+Number(s.weight)*Number(s.reps),0);
 return `<p class="eyebrow">Performance</p><h1>Progress</h1><p class="sub">Track external load and completed sets over time.</p>${demoBanner()}<label class="sub" for="exercise-select">Exercise</label><select id="exercise-select" class="progress-select">${known.map(e=>`<option value="${esc(e.id)}" ${e.id===selectedExercise?'selected':''}>${esc(e.name)}</option>`).join('')}</select>
 ${points.length?`<div class="card"><p class="eyebrow">Heaviest logged set</p><div class="row"><h1 style="margin:6px 0 0">${fmt(max)} kg</h1><span class="tag">${points.some(p=>p.example)?'Includes examples':'Personal record'}</span></div><p class="sub">${best.reps} reps at this weight</p></div><div class="card"><h3>Maximum weight per session</h3><p class="sub">Last ${Math.min(8,points.length)} sessions · kg</p>${chart(points.slice(-8))}</div><div class="card"><div class="stats" style="border:none;padding:0"><div class="stat"><b>${points.length}</b><span>Sessions</span></div><div class="stat"><b>${all.length}</b><span>Sets</span></div><div class="stat"><b>${fmt(volume/1000)}t</b><span>Volume</span></div></div></div>`:'<div class="empty">No completed sets for this exercise yet.</div>'}
 <div class="section-head"><h2>Weekly volume</h2><span class="sub">6 weeks</span></div><div class="card">${weeklyChart()}<p class="sub">External load only. For bodyweight exercises, enter added weight or 0 kg.</p></div>`;
}
function render(){
 clearInterval(timerTick);app.innerHTML=({home,train,history,progress}[tab]||home)();
 document.querySelectorAll('.tabs button').forEach(b=>{const active=b.dataset.tab===tab;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 if(tab==='train'&&state.active){updateTimer();timerTick=setInterval(updateTimer,250);}
}
function updateSummary(){const w=state.active,done=count(w),total=w.exercises.reduce((a,e)=>a+e.sets.length,0);const sc=$('#set-count');if(sc){sc.textContent=done+' of '+total+' sets completed';$('#volume-live').textContent=fmt(vol(w))+' kg';$('#workout-bar').style.width=(total?done/total*100:0)+'%';}}
function updateTimer(){
 const w=state.active;if(!w)return;const slot=$('#timer-slot');if(!slot)return;
 const rest=Math.max(0,Math.ceil((w.restUntil-Date.now())/1000));
 if(rest){if(!$('#rest-timer'))slot.innerHTML=timerMarkup();$('#timer-value').textContent=String(Math.floor(rest/60)).padStart(2,'0')+':'+String(rest%60).padStart(2,'0');}
 else if(w.restUntil){w.restUntil=0;slot.innerHTML='';persist();toast('Rest complete');}
}
function showModal(html){modalContent.innerHTML=html;if(!modal.open)modal.showModal();}
function confirmModal(title,desc,action,id='',e=''){showModal(`<h2>${esc(title)}</h2><p class="settings-note">${esc(desc)}</p><div class="stack"><button class="danger" data-action="${action}" data-id="${esc(id)}" data-e="${esc(e)}">Confirm</button><button class="secondary" data-action="close">Cancel</button></div>`);}
function routineDetail(id){const r=state.routines.find(x=>x.id===id);if(!r)return;showModal(`<p class="eyebrow">Routine</p><h2>${esc(r.name)}</h2><p class="sub">${esc(r.description)}</p><div class="history-detail">${r.exercises.map(e=>`<p class="row"><strong>${esc(getExercise(e.id)?.name||'Exercise')}</strong><span class="sub">${e.sets} × ${e.reps}</span></p>`).join('')}</div><div class="stack"><button class="primary" data-action="start" data-id="${esc(r.id)}">Start workout</button><button class="secondary" data-action="edit-routine" data-id="${esc(r.id)}">Edit routine</button><button class="secondary" data-action="close">Close</button></div>`);}
function routineEditor(id){const r=state.routines.find(x=>x.id===id);showModal(`<h2>${r?'Edit':'New'} routine</h2><form id="routine-form"><label for="routine-name">Name</label><input id="routine-name" name="name" required maxlength="65" value="${esc(r?.name||'')}" placeholder="Routine name"><label for="routine-desc">Description</label><input id="routine-desc" name="description" maxlength="80" value="${esc(r?.description||'')}"><p class="settings-note">Select exercises, then set target sets and reps. Exercise order follows the library in this prototype.</p>${state.library.map(e=>{const entry=r?.exercises.find(x=>x.id===e.id);return `<div class="row" style="padding:5px 0"><label style="display:flex;align-items:center;gap:7px;flex:1;margin:0;color:var(--text)"><input type="checkbox" name="chosen" value="${esc(e.id)}" ${entry?'checked':''} style="width:22px;min-height:22px;accent-color:var(--accent)">${esc(e.name)}</label><input type="number" name="sets-${esc(e.id)}" aria-label="${esc(e.name)} sets" min="1" max="20" value="${entry?.sets||3}" style="width:55px"><input type="number" name="reps-${esc(e.id)}" aria-label="${esc(e.name)} reps" min="1" max="999" value="${entry?.reps||8}" style="width:55px"></div>`;}).join('')}<div class="stack"><button class="primary" type="submit">Save routine</button><button type="button" class="secondary" data-action="close">Cancel</button></div></form>`);$('#routine-form').onsubmit=ev=>{ev.preventDefault();const f=new FormData(ev.currentTarget),name=String(f.get('name')).trim(),chosen=f.getAll('chosen');if(!name||!chosen.length){toast('Enter a name and choose at least one exercise.');return;}const newR={id:r?.id||uid(),name,description:String(f.get('description')).trim(),exercises:chosen.map(id=>({id,sets:Number(f.get('sets-'+id)),reps:Number(f.get('reps-'+id))}))};if(r)state.routines=state.routines.map(x=>x.id===r.id?newR:x);else state.routines.push(newR);persist();modal.close();render();toast('Routine saved');};}
function settings(){showModal(`<h2>Settings</h2><p class="settings-note">v0.1 · ${esc(persistence)} storage. Your workout records remain in this browser. No account or cloud sync.</p><label for="rest-seconds">Default rest (seconds)</label><input id="rest-seconds" type="number" min="15" max="600" step="15" value="${state.restSeconds}"><div class="stack"><button class="primary" data-action="save-settings">Save settings</button><button class="secondary" data-action="library">Exercise library</button><button class="secondary" data-action="backup">Export JSON backup</button><button class="secondary" data-action="restore">Restore JSON backup</button><button class="secondary" data-action="csv">Export CSV</button>${state.history.some(w=>w.example)?'<button class="secondary" data-action="clear-demo">Remove example history</button>':''}<button class="secondary" data-action="close">Close</button></div><p class="small-link">Back up regularly. Clearing browser data or changing devices can remove your records.</p>`);}
function libraryEditor(){showModal(`<h2>Exercise library</h2><div class="history-detail">${state.library.map(e=>`<p class="row"><strong>${esc(e.name)}</strong><span class="sub">${esc(e.group)}</span></p>`).join('')}</div><form id="exercise-form"><label for="new-ex-name">New exercise</label><input id="new-ex-name" required maxlength="80" placeholder="Exercise name"><label for="new-ex-group">Muscle group / category</label><input id="new-ex-group" maxlength="50" placeholder="e.g. Core"><div class="stack"><button class="primary" type="submit">Add exercise</button><button class="secondary" type="button" data-action="settings">Back</button></div></form>`);$('#exercise-form').onsubmit=ev=>{ev.preventDefault();const name=$('#new-ex-name').value.trim(),group=$('#new-ex-group').value.trim()||'Other';if(!name)return;if(state.library.some(e=>e.name.toLowerCase()===name.toLowerCase())){toast('That exercise already exists.');return;}state.library.push({id:uid(),name,group});persist();libraryEditor();toast('Exercise added');};}
function download(name,contents,mime){const url=URL.createObjectURL(new Blob([contents],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function csv(){const rows=[['date','routine','example','exercise','set','weight_kg','reps']];sortedHistory().reverse().forEach(w=>w.exercises.forEach(e=>e.sets.forEach((s,i)=>{if(s.done)rows.push([w.date,w.name,w.example?'yes':'no',e.name,i+1,s.weight,s.reps]);})));download('training-log.csv',rows.map(r=>r.map(x=>'"'+String(x).replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8');}
function validBackup(x){const str=v=>typeof v==='string';const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;const validSet=s=>s&&num(s.weight,0,2000)&&num(s.reps,1,999)&&Number.isInteger(s.reps)&&typeof s.done==='boolean';const work=w=>w&&str(w.id)&&str(w.name)&&str(w.routineId)&&Number.isFinite(Date.parse(w.date))&&typeof w.example==='boolean'&&Array.isArray(w.exercises)&&w.exercises.every(e=>e&&str(e.id)&&str(e.name)&&Array.isArray(e.sets)&&e.sets.length>0&&e.sets.every(validSet));return x&&x.schema===1&&num(x.restSeconds,15,600)&&Array.isArray(x.library)&&x.library.length>0&&x.library.every(e=>e&&str(e.id)&&str(e.name)&&str(e.group))&&Array.isArray(x.routines)&&x.routines.length>0&&x.routines.every(r=>r&&str(r.id)&&str(r.name)&&str(r.description)&&Array.isArray(r.exercises)&&r.exercises.length>0&&r.exercises.every(e=>e&&x.library.some(l=>l.id===e.id)&&Number.isInteger(e.sets)&&num(e.sets,1,20)&&Number.isInteger(e.reps)&&num(e.reps,1,999)))&&Array.isArray(x.history)&&x.history.every(work)&&(x.active===null||(work(x.active)&&num(x.active.restUntil,0,Number.MAX_SAFE_INTEGER)));}
function restore(){showModal('<h2>Restore backup</h2><p class="settings-note">Restoring replaces all local routines, records and the current workout. Export a backup first if you need to keep them.</p><input type="file" id="restore-file" accept=".json,application/json"><div class="stack"><button class="danger" data-action="restore-confirm">Replace local data</button><button class="secondary" data-action="settings">Cancel</button></div>');}
function clearExamples(){state.history=state.history.filter(w=>!w.example);if(state.active?.example)state.active=null;persist();}
document.addEventListener('change',ev=>{const el=ev.target;if(el.id==='exercise-select'){selectedExercise=el.value;render();}if(el.matches('input[data-field]')){const max=el.dataset.field==='weight'?2000:999;const min=el.dataset.field==='weight'?0:1;let n=el.value===''?NaN:Number(el.value);if(!Number.isFinite(n)||n<min||n>max||(el.dataset.field==='reps'&&!Number.isInteger(n))){el.value=state.active.exercises[el.dataset.e].sets[el.dataset.s][el.dataset.field];toast('Enter a valid '+el.dataset.field);return;}editSet(+el.dataset.e,+el.dataset.s,el.dataset.field,n);updateSummary();}});
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button');if(!b||b.disabled||!state)return;
 if(b.dataset.tab){go(b.dataset.tab);return;}
 const a=b.dataset.action,id=b.dataset.id,ei=Number(b.dataset.e),si=Number(b.dataset.s); if(!a)return;
 const w=state.active,e=w?.exercises[ei];
 switch(a){
 case 'close':modal.close();break;
 case 'settings':settings();break;
 case 'save-settings':{const el=$('#rest-seconds'),n=Number(el.value);if(!Number.isInteger(n)||n<15||n>600){toast('Choose 15–600 seconds.');break;}state.restSeconds=n;persist();modal.close();toast('Settings saved');break;}
 case 'library':libraryEditor();break;
 case 'view-routine':routineDetail(id);break;
 case 'new-routine':routineEditor();break;
 case 'edit-routine':routineEditor(id);break;
 case 'start':startRoutine(id);break;
 case 'real-start':clearExamples();createWorkout(state.routines.find(r=>r.id===id),false);break;
 case 'demo-start':createWorkout(state.routines.find(r=>r.id===id),true);break;
 case 'clear-demo':confirmModal('Remove example history?','This removes fictional workouts and any active demo workout, without deleting your real sessions.','clear-demo-confirm');break;
 case 'clear-demo-confirm':clearExamples();modal.close();render();toast('Example history removed');break;
 case 'toggle-set':{if(!e)break;const s=e.sets[si];s.done=!s.done;b.classList.toggle('checked',s.done);b.setAttribute('aria-pressed',s.done);if(s.done)w.restUntil=Date.now()+state.restSeconds*1000;persist();updateSummary();updateTimer();break;}
 case 'add-set':{if(!e)break;if(e.sets.length>=50){toast('Maximum 50 sets per exercise');break;}const last=e.sets.at(-1);e.sets.push({weight:last?.weight??0,reps:last?.reps??8,done:false});persist();render();break;}
 case 'remove-set':if(e?.sets.length>1){if(e.sets.at(-1).done){confirmModal('Remove completed set?','The last set will be removed from this workout.','remove-set-confirm','',ei);}else{e.sets.pop();persist();render();}}break;
 case 'remove-set-confirm':if(e?.sets.length>1){e.sets.pop();persist();modal.close();render();}break;
 case 'remove-exercise':confirmModal('Remove exercise?','This removes all sets for the exercise in this workout.','remove-exercise-confirm','',ei);break;
 case 'remove-exercise-confirm':w.exercises.splice(ei,1);persist();modal.close();render();break;
 case 'add-exercise':showModal(`<h2>Add exercise</h2><div class="stack">${state.library.filter(x=>!w.exercises.some(e=>e.id===x.id)).map(x=>`<button class="routine" data-action="add-exercise-confirm" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')||'<p>All library exercises are already in this workout.</p>'}<button class="secondary" data-action="close">Close</button></div>`);break;
 case 'add-exercise-confirm':{const ex=getExercise(id),p=previous(id);if(!ex)break;w.exercises.push({id,name:ex.name,sets:Array.from({length:3},(_,i)=>({weight:p?.sets[i]?.weight??0,reps:p?.sets[i]?.reps??8,done:false}))});persist();modal.close();render();break;}
 case 'timer-start':w.restUntil=Date.now()+state.restSeconds*1000;persist();updateTimer();break;
 case 'timer-add':w.restUntil=Math.max(w.restUntil,Date.now())+15000;persist();updateTimer();break;
 case 'timer-skip':w.restUntil=0;persist();$('#timer-slot').innerHTML='';break;
 case 'finish':if(!count(w)){toast('Complete at least one set first.');break;}showModal(`<h2>Finish workout?</h2><p class="settings-note">${count(w)} completed sets · ${fmt(vol(w))} kg. Incomplete sets will not be saved.</p><div class="stack"><button class="primary" data-action="finish-confirm">Save workout</button><button class="secondary" data-action="close">Keep training</button></div>`);break;
 case 'finish-confirm':{const recorded={...w,duration:Math.max(0,Math.round((Date.now()-Date.parse(w.date))/1000)),exercises:w.exercises.map(e=>({...e,sets:e.sets.filter(s=>s.done)})).filter(e=>e.sets.length)};delete recorded.restUntil;state.history.push(recorded);state.active=null;await persist();modal.close();go('history');toast(saveFailed?'Workout held in memory; export a backup':'Workout saved');break;}
 case 'discard':confirmModal('Discard workout?','All sets in this active workout will be lost.','discard-confirm');break;
 case 'discard-confirm':state.active=null;persist();modal.close();go('train');toast('Workout discarded');break;
 case 'delete-history':confirmModal('Delete session?','This permanently removes the session from local history.','delete-history-confirm',id);break;
 case 'delete-history-confirm':state.history=state.history.filter(w=>w.id!==id);persist();modal.close();render();toast('Session deleted');break;
 case 'backup':download('training-log-backup.json',JSON.stringify(state,null,2),'application/json');break;
 case 'restore':restore();break;
 case 'restore-confirm':{const file=$('#restore-file').files[0];if(!file){toast('Select a backup file first.');break;}try{const data=JSON.parse(await file.text());if(!validBackup(data))throw Error('Invalid structure');state=data;await persist();modal.close();go('home');toast(saveFailed?'Restore held in memory; local save failed':'Backup restored');}catch{toast('This is not a valid Training Log backup.');}break;}
 case 'csv':csv();break;
 }
});
boot();
