// Headless UI smoke test: make sure a submitted clue actually reaches the worker
// and that the provisional and final states update the interface.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const Solver=require('../js/engine'),Format=require('../js/format'),Analysis=require('../js/analysis');
const nodes=new Map();
function element(id){if(!nodes.has(id)){const handlers={};nodes.set(id,{id,handlers,value:'',textContent:'',innerHTML:'',hidden:false,disabled:false,classList:{add(){},remove(){}},addEventListener(name,fn){handlers[name]=fn},querySelector(){return null},removeAttribute(name){delete this[name]},focus(){},scrollIntoView(){}})}return nodes.get(id)}
let instance;
class WorkerMock{constructor(){instance=this}postMessage(data){this.sent=data}terminate(){this.terminated=true}}
const context={document:{getElementById:element},Solver,Format,Analysis,Worker:WorkerMock,Blob:class{},URL:{createObjectURL(){return 'blob:test'},revokeObjectURL(){}},localStorage:{getItem(){return null},setItem(){},removeItem(){}},performance:{now:()=>1000},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},confirm:()=>true,matchMedia:()=>({matches:false}),console};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../js/app.js'),'utf8'),context);
element('guess').value='0123';element('guess').handlers.input({target:element('guess')});
for(let i=0;i<4;i++){const button={dataset:{index:String(i),value:'0'}};element('positions').handlers.click({target:{closest:()=>button}})}
element('submit').handlers.click();assert.ok(instance);assert.equal(instance.sent.length,360);assert.equal(element('calculation').hidden,false);
instance.onmessage({data:{progress:.25,preview:{guess:'4567',entropy:3}}});assert.equal(element('resultCode').textContent,'4567');assert.equal(element('calculationBar').value,25);
instance.onmessage({data:{result:{guess:'4567',entropy:3,expected:2.5,considered:8,method:'lookahead'}}});assert.equal(element('calculation').hidden,true);assert.equal(element('resultCode').textContent,'4567');assert.ok(element('solveHint').textContent.includes('چندمرحله'));assert.equal(instance.terminated,true);
console.log('App worker smoke test passed.');
