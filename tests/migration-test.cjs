const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8').replace(/boot\(\);\s*$/,'');
const clone=x=>JSON.parse(JSON.stringify(x));
const key='training-log-v01',dbName='training-log-db';
const exercise={id:'custom-1',name:'Custom exercise',group:'Other'};
const routine={id:'custom-routine',name:'My routine',description:'Preserve it',exercises:[{id:exercise.id,sets:3,reps:8,rest:75}]};
const record={id:'record-1',routineId:routine.id,name:routine.name,date:'2026-12-28T10:00:00.000Z',duration:1200,example:false,notes:'Existing notes',exercises:[{id:exercise.id,name:exercise.name,sets:[{weight:35,reps:8,done:true,type:'working'}]}]};
const active={...clone(record),id:'active-1',restUntil:0,exercises:[{id:exercise.id,name:exercise.name,sets:[{weight:40,reps:5,done:true},{weight:40,reps:8,done:false}]}]};
const legacy={schema:1,library:[exercise],routines:[routine],history:[record],active,restSeconds:105};
function runtime({stored,local,dbAvailable=true}){
 const nodes=new Map(),operations=[],fallback={...(local?{[key]:JSON.stringify(local)}:{}),'training-log-habits-dev-v01':'DEVELOPMENT ONLY'};
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',dataset:{},classList:{add(){},remove(){},toggle(){}},style:{},setAttribute(){},removeAttribute(){},showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)};
 let saved=stored?clone(stored):undefined;
 const db={transaction(name,mode){assert.equal(name,'data');const tx={objectStore(n){assert.equal(n,'data');return {get(k){operations.push(['get',k]);assert.equal(k,key);const req={};queueMicrotask(()=>{req.result=saved&&clone(saved);req.onsuccess()});return req},put(v,k){operations.push(['put',k]);assert.equal(k,key);saved=clone(v);queueMicrotask(()=>tx.oncomplete());return {}}}}};return tx}};
 const sandbox={console,document:{querySelector:node,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:k=>fallback[k]??null,setItem:(k,v)=>{operations.push(['localPut',k]);assert.equal(k,key);fallback[k]=v}},window:{scrollTo(){}},navigator:{},location:{protocol:'file:'},setInterval:()=>0,clearInterval(){},setTimeout:()=>0,clearTimeout(){},crypto:require('node:crypto').webcrypto};
 if(dbAvailable)sandbox.indexedDB={open(name,version){operations.push(['open',name]);assert.equal(name,dbName);assert.equal(version,1);const req={};queueMicrotask(()=>{req.result=db;req.onsuccess()});return req}};
 const ctx=vm.createContext(sandbox);vm.runInContext(source,ctx);
 return {js:s=>vm.runInContext(s,ctx),saved:()=>saved,fallback,operations};
}
(async()=>{
 for(const [name,args] of [['existing IndexedDB',{stored:legacy}],['localStorage only',{local:legacy,dbAvailable:false}],['fallback to empty IndexedDB',{local:legacy}]]){
  const {js,saved,fallback,operations}=runtime(args);
  await js('boot()');
  assert.equal(js('validBackup(state)'),true);
  const result=JSON.parse(js('JSON.stringify(state)'));
  assert.deepEqual(result,{...legacy,habits:[]});
  assert.deepEqual(args.dbAvailable===false?JSON.parse(fallback[key]):saved(),{...legacy,habits:[]});
  assert.equal(fallback['training-log-habits-dev-v01'],'DEVELOPMENT ONLY');
  js('state.habits.push({id:"new-habit",name:"Reading",frequency:"scheduled",weekdays:[0,1,2,3,4,5,6],target:7,start:todayKey(),archived:false,days:[todayKey()]})');
  await js('persist()');js('state=null');await js('boot()');
  assert.equal(js('state.habits[0].name'),'Reading');
  assert.deepEqual(JSON.parse(js('JSON.stringify({...state,habits:undefined})')),legacy);
  console.log('PASS: '+name+' — custom library/routines, completed workout, active workout, notes and rest setting preserved; new habits persist on reload.');
 }
 const r=runtime({stored:{...legacy,habits:[]}});await r.js('boot()');
 assert(!r.operations.some(x=>x[0]==='put'));console.log('PASS: repeat boot does not rewrite already migrated state.');
})().catch(e=>{console.error(e);process.exit(1)});
