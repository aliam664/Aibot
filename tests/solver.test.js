const assert=require('node:assert/strict');
const {codes,feedback,solve}=require('../js/engine.js');
const all=codes();
assert.equal(all.length,5040);assert.equal(new Set(all).size,5040);assert.equal(all[0],'0123');assert.equal(all.at(-1),'9876');
assert.deepEqual(feedback('0123','0123'),[2,2,2,2]);
assert.deepEqual(feedback('0123','1034'),[1,1,1,0]);
assert.deepEqual(feedback('0123','1111'),[0,2,0,0]);
assert.deepEqual(feedback('1123','2111'),[1,2,1,0]);
assert.deepEqual(feedback('1122','2222'),[0,0,2,2]);
assert.equal(solve(['0123']).guess,'0123');
let result=solve(['0123','0124']);assert.equal(result.method,'exact');assert.equal(result.expected,1.5);assert.ok(['0123','0124'].includes(result.guess));
result=solve(all.slice(0,11));assert.equal(result.method,'entropy');assert.ok(all.slice(0,11).includes(result.guess));
// Worker source must remain self-contained when serialized.
const vm=require('node:vm');const solveCopy=vm.runInNewContext('('+solve.toString()+')');assert.equal(solveCopy(['0123','0124']).expected,1.5);
console.log('All solver tests passed.');
