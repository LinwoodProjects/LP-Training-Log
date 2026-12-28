const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes=new Map();function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',dataset:{},classList:{add(){},remove(){},toggle(){}},style:{},setAttribute(){},removeAttribute(){},showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)}
let checked=[];const handlers={}; const storage={};const ctx=vm.createContext({console,document:{querySelector:node,querySelectorAll:s=>s.includes('superset-member')?checked:[],addEventListener:(type,fn)=>handlers[type]=fn},localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},window:{scrollTo(){}},navigator:{},location:{protocol:'file:'},setInterval:()=>0,clearInterval(){},setTimeout:()=>0,clearTimeout(){},crypto:require('node:crypto').webcrypto});
const source=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8').replace(/boot\(\);\s*$/,'');
vm.runInContext(source,ctx);
const js=s=>vm.runInContext(s,ctx);
(async()=>{
 await js('boot()');
 assert.match(node('#app').innerHTML,/<h1 class="home-tagline">Embrace the Pain<\/h1>/);assert.doesNotMatch(node('#app').innerHTML,/<h1[^>]*>(Base|Home)<\/h1>/);assert.doesNotMatch(node('#app').innerHTML,/volume|weekly logged external load/i);
 assert.match(node('#app').innerHTML,/Example data/);
 assert(js('validBackup(state)'));
 assert(js('state.history.every(w=>w.example)'));
 js('startRoutine("upper-a")');assert.match(node('#modal-content').innerHTML,/Remove examples & start/);
 function click(action,opts={}){return handlers.click({target:{closest:()=>({dataset:{action,...opts},classList:{toggle(){}},setAttribute(){}})}})}
 await click('real-start',{id:'upper-a'});assert.equal(js('state.history.length'),0);
 assert.equal(js('state.active.exercises.length'),6);assert.doesNotMatch(node('#app').innerHTML,/volume|volume-live/i);
 js('editSet(0,0,"weight",42.5);editSet(0,0,"reps",9)');
 await click('toggle-set',{e:'0',s:'0'});assert.equal(js('count(state.active)'),1);assert.equal(js('state.active.exercises[0].sets[0].weight'),42.5);assert.equal(js('state.active.exercises[0].sets[0].reps'),9);assert(js('state.active.restUntil>Date.now()'));
 await js('writeQueue');assert.equal(JSON.parse(storage['training-log-v01']).active.exercises[0].sets[0].weight,42.5);
 js('state=null');await js('boot()');assert.equal(js('state.active.exercises[0].sets[0].weight'),42.5);
 await click('add-set',{e:'0'});assert.equal(js('state.active.exercises[0].sets.length'),4);
 await click('finish');assert.match(node('#modal-content').innerHTML,/Incomplete sets will not be saved/);assert.doesNotMatch(node('#modal-content').innerHTML,/382\.5 kg|volume/i);
 await click('finish-confirm');assert.equal(js('state.active'),null);assert.equal(js('state.history.length'),1);assert.equal(js('state.history[0].exercises.length'),1);assert.equal(js('state.history[0].exercises[0].sets.length'),1);assert.match(node('#app').innerHTML,/42.5 kg × 9/);assert.doesNotMatch(node('#app').innerHTML,/382\.5 kg|volume/i);
 js('go("progress")');assert.match(node('#app').innerHTML,/42.5 kg/);assert.doesNotMatch(node('#app').innerHTML,/volume|weekly logged external load/i);assert(js('validBackup(state)'));
 assert.equal(js('validBackup({...state,restSeconds:-1})'),false);
 js('createWorkout(state.routines[0],false)');assert.equal(js('state.active.exercises[0].sets[0].weight'),42.5);
 await click('discard-confirm');assert.equal(js('state.history.length'),1);assert.equal(js('state.active'),null);
 assert.equal(js('esc("<script>")'),'&lt;script&gt;');
 // Stage 06.2: date selection, grouped rest, warm-up labels, edit/duplicate routines.
 const savedDate=js('dayKey(state.history[0].date)');
 await click('calendar-date',{id:savedDate});
 assert.match(node('#app').innerHTML,/calendar-day done/);
 assert.match(node('#app').innerHTML,/42.5 kg × 9/);assert.doesNotMatch(node('#app').innerHTML,/382\.5 kg|volume/i);
 await click('calendar-next'); assert.equal(js('selectedDate'),null);
 await click('calendar-clear'); assert.equal(js('selectedDate'),null);
 js('state.routines[0].exercises[0].group="A";state.routines[0].exercises[1].group="A";state.routines[0].exercises[0].rest=45;state.routines[0].exercises[1].rest=45;createWorkout(state.routines[0],false)');
 assert.match(node('#app').innerHTML,/Superset · 1 of 2/);
 assert.match(node('#app').innerHTML,/Superset · 2 of 2/);
 await click('toggle-set',{e:'0',s:'0'});assert.equal(js('state.active.restUntil'),0);
 await click('toggle-set',{e:'1',s:'0'});assert(js('state.active.restUntil-Date.now()>44000'));
 js('state.active.restUntil=Date.now()-100;updateTimer()');assert.match(node('#timer-slot').innerHTML,/Rest Complete/);await click('timer-skip');assert.equal(node('#timer-slot').innerHTML,'');
 await click('set-type',{e:'0',s:'0'});assert.equal(js('state.active.exercises[0].sets[0].type'),'warmup');
 await click('discard-confirm');
 const num=js('state.routines.length');
 await click('duplicate-routine',{id:'upper-a'});assert.equal(js('state.routines.length'),num+1);
 const rid=js('state.routines.at(-1).id');
 await click('delete-routine-confirm',{id:rid});assert.equal(js('state.routines.length'),num);
 await click('unplanned');assert.equal(js('state.active.exercises.length'),0);
 await click('add-exercise-confirm',{id:'bench'});assert.equal(js('state.active.exercises.length'),1);
 assert(js('validBackup(state)'));
 await click('discard-confirm');
 // Exercise the new explicit selector and retain existing groups in persisted routines.
 js('routineEditor("upper-b")');
 function populateDraft(){node('#routine-name').value=js('routineDraft.name');node('#routine-desc').value=js('routineDraft.description');for(let i=0;i<js('routineDraft.exercises.length');i++){node('#sets-'+i).value=js('routineDraft.exercises['+i+'].sets');node('#reps-'+i).value=js('routineDraft.exercises['+i+'].reps');node('#rest-'+i).value=js('routineDraft.exercises['+i+'].rest||0');}}
 populateDraft();await click('superset-select');assert.match(node('#modal-content').innerHTML,/Select exercises to link/);
 populateDraft();checked=[{value:'incline'},{value:'cable-row'}];await click('superset-create');assert(js('routineDraft.exercises[0].group && routineDraft.exercises[0].group===routineDraft.exercises[1].group'));assert.equal(js('routineDraft.exercises[1].id'),'cable-row');
 populateDraft();node('#routine-form').onsubmit({preventDefault(){}});assert(js('state.routines.find(r=>r.id==="upper-b").exercises[1].group'));
 js('routineEditor("upper-b")');populateDraft();await click('superset-unlink',{e:'0'});assert(js('routineDraft.exercises.every(e=>!e.group)'));
 const existing=js('JSON.stringify(state.history)');
 await click('delete-library-exercise',{id:'bench'});assert.match(node('#modal-content').innerHTML,/Recorded history/);
 await click('delete-library-exercise-confirm',{id:'bench'});assert.equal(js('getExercise("bench")'),undefined);assert.equal(js('JSON.stringify(state.history)'),existing);
 assert(js('state.routines.every(r=>r.exercises.every(e=>e.id!=="bench"))'));assert(js('validBackup(state)'));
 js('go("progress");selectedExercise="bench";render()');assert.match(node('#app').innerHTML,/Barbell bench press \(removed\)/);assert.match(node('#app').innerHTML,/42.5 kg/);
 assert(js('validBackup({...state,library:[],routines:[]})'));
 console.log('PASS: exercise deletion preserves history and progress; active timer completion and dismissal.');
 console.log('PASS: calendar selection, superset labels and round rest, warm-up type, routine duplication/deletion, unplanned workout, backup compatibility.');
 console.log('PASS: demo isolation, localStorage fallback, saved state reload, set completion, timer, set addition, history, progress, previous weights, backup validation, discard, HTML escaping.');
})().catch(e=>{console.error(e);process.exit(1)});
