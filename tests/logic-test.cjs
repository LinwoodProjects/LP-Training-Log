const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes=new Map();function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',classList:{add(){},remove(){},toggle(){}},style:{},setAttribute(){},removeAttribute(){},showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)}
const handlers={}; const storage={};const ctx=vm.createContext({console,document:{querySelector:node,querySelectorAll:()=>[],addEventListener:(type,fn)=>handlers[type]=fn},localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},window:{scrollTo(){}},navigator:{},location:{protocol:'file:'},setInterval:()=>0,clearInterval(){},setTimeout:()=>0,clearTimeout(){},crypto:require('node:crypto').webcrypto});
const source=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8').replace(/boot\(\);\s*$/,'');
vm.runInContext(source,ctx);
const js=s=>vm.runInContext(s,ctx);
(async()=>{
 await js('boot()');
 assert.match(node('#app').innerHTML,/Ready to train/);
 assert.match(node('#app').innerHTML,/Example data/);
 assert(js('validBackup(state)'));
 assert(js('state.history.every(w=>w.example)'));
 js('startRoutine("upper-a")');assert.match(node('#modal-content').innerHTML,/Remove examples & start/);
 function click(action,opts={}){return handlers.click({target:{closest:()=>({dataset:{action,...opts},classList:{toggle(){}},setAttribute(){}})}})}
 await click('real-start',{id:'upper-a'});assert.equal(js('state.history.length'),0);
 assert.equal(js('state.active.exercises.length'),6);
 js('editSet(0,0,"weight",42.5);editSet(0,0,"reps",9)');
 await click('toggle-set',{e:'0',s:'0'});assert.equal(js('count(state.active)'),1);assert.equal(js('vol(state.active)'),382.5);assert(js('state.active.restUntil>Date.now()'));
 await js('writeQueue');assert.equal(JSON.parse(storage['training-log-v01']).active.exercises[0].sets[0].weight,42.5);
 js('state=null');await js('boot()');assert.equal(js('state.active.exercises[0].sets[0].weight'),42.5);
 await click('add-set',{e:'0'});assert.equal(js('state.active.exercises[0].sets.length'),4);
 await click('finish');assert.match(node('#modal-content').innerHTML,/Incomplete sets will not be saved/);
 await click('finish-confirm');assert.equal(js('state.active'),null);assert.equal(js('state.history.length'),1);assert.equal(js('state.history[0].exercises.length'),1);assert.equal(js('state.history[0].exercises[0].sets.length'),1);assert.match(node('#app').innerHTML,/382.5 kg/);
 js('go("progress")');assert.match(node('#app').innerHTML,/42.5 kg/);assert(js('validBackup(state)'));
 assert.equal(js('validBackup({...state,restSeconds:-1})'),false);
 js('createWorkout(state.routines[0],false)');assert.equal(js('state.active.exercises[0].sets[0].weight'),42.5);
 await click('discard-confirm');assert.equal(js('state.history.length'),1);assert.equal(js('state.active'),null);
 assert.equal(js('esc("<script>")'),'&lt;script&gt;');
 console.log('PASS: demo isolation, localStorage fallback, saved state reload, set completion, volume, timer, set addition, history, progress, previous weights, backup validation, discard, HTML escaping.');
})().catch(e=>{console.error(e);process.exit(1)});
