const assert=require('node:assert/strict');
const {codes,feedback,solve}=require('../js/engine.js');
const all=codes(), repeated=codes(true);
assert.equal(all.length,5040);assert.equal(new Set(all).size,5040);assert.equal(all[0],'0123');assert.equal(all.at(-1),'9876');
assert.equal(repeated.length,10000);assert.equal(repeated[0],'0000');assert.equal(repeated.at(-1),'9999');
assert.deepEqual(feedback('0123','0123'),[2,2,2,2]);
assert.deepEqual(feedback('0123','1034'),[1,1,1,0]);
assert.deepEqual(feedback('0123','1111'),[0,2,0,0]);
assert.deepEqual(feedback('1123','2111'),[1,2,1,0]);
assert.deepEqual(feedback('1122','2222'),[0,0,2,2]);
assert.equal(solve(['0123']).guess,'0123');
let result=solve(['0123','0124']);assert.equal(result.method,'exact');assert.equal(result.expected,1.5);
assert.equal(solve(all.slice(0,18)).method,'exact');
// Independent brute-force scoring checks the fast feedback implementation for
// both unique and repeated digits, including positional (not just total) colors.
function naiveEntropy(list,guess){const bins=new Map();for(const secret of list){const key=feedback(secret,guess).join('');bins.set(key,(bins.get(key)||0)+1);}let h=0;for(const count of bins.values()){const p=count/list.length;h-=p*Math.log2(p);}return h;}
for(const list of [all.filter((_,i)=>i%83===0).slice(0,42), repeated.filter((_,i)=>i%71===0).slice(0,55), ['0000','0001','0010','0100','1000','1111','1122','1212','1221','2112','2121','2211','2222','2223','3333','3334','4444','4445','5555']]){
 const r=solve(list), max=Math.max(...list.map(g=>naiveEntropy(list,g)));if(r.method==='entropy'){assert.ok(Math.abs(r.entropy-max)<1e-10);assert.ok(Math.abs(naiveEntropy(list,r.guess)-max)<1e-10);}else assert.ok(Number.isFinite(r.expected));
}
// Seeded mixed samples exercise duplicates, all positional colors, and the fast path.
let seed=71237;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;}
for(let run=0;run<24;run++){
 const source=run%2?all:repeated, set=new Set();while(set.size<20)set.add(source[rand()%source.length]);const list=[...set].sort(),r=solve(list);const max=Math.max(...list.map(g=>naiveEntropy(list,g)));if(r.method==='entropy'){assert.ok(Math.abs(r.entropy-max)<1e-10);assert.ok(Math.abs(naiveEntropy(list,r.guess)-max)<1e-10);}else assert.ok(Number.isFinite(r.expected));
}
// Compare the new multi-step choice against the former entropy-only choice
// using independently built feedback groups and exact child values.
let lookSeed=100;function nextLook(){lookSeed=(Math.imul(lookSeed,1664525)+1013904223)>>>0;return lookSeed;}const lookSet=new Set();while(lookSet.size<50)lookSet.add(repeated[nextLook()%repeated.length]);const medium=[...lookSet].sort();
const look=solve(medium),entropyOnly=solve(medium,null,{lookahead:false});assert.equal(look.method,'lookahead');assert.notEqual(look.guess,entropyOnly.guess);
function expectedFor(guess,list){const bins=new Map();for(const secret of list){const p=feedback(secret,guess).join('');if(p==='2222')continue;if(!bins.has(p))bins.set(p,[]);bins.get(p).push(secret);}let expected=1;for(const group of bins.values()){assert.ok(group.length<=18);expected+=group.length/list.length*solve(group).expected;}return expected;}
assert.ok(Math.abs(look.expected-expectedFor(look.guess,medium))<1e-10);assert.ok(look.expected<expectedFor(entropyOnly.guess,medium));
// Preliminary suggestions are compatible, scored correctly, and never degrade;
// asking for progress must not change the final result.
const progressList=all.filter((_,i)=>i%7===0).slice(0,200), updates=[];
const withProgress=solve(progressList,(done,total,preview)=>{assert.equal(total,progressList.length);assert.ok(progressList.includes(preview.guess));assert.ok(Math.abs(preview.entropy-naiveEntropy(progressList,preview.guess))<1e-10);updates.push(preview.entropy);});
assert.ok(updates.length>=2);assert.ok(updates.every((h,i)=>i===0||h>=updates[i-1]-1e-12));assert.equal(withProgress.guess,solve(progressList).guess);
// Independently enumerate the exact expected guesses for a small repeated-digit state.
function brute(list){if(list.length===1)return 1;let min=Infinity;for(const guess of list){const bins=new Map();for(const secret of list){const p=feedback(secret,guess).join('');if(p==='2222')continue;if(!bins.has(p))bins.set(p,[]);bins.get(p).push(secret);}let cost=1;for(const group of bins.values())cost+=group.length/list.length*brute(group);min=Math.min(min,cost);}return min;}
for(const list of [['0000','0001','0010','0100','1000'],['0123','3210','3012','2301','1023','0321']])assert.ok(Math.abs(solve(list).expected-brute(list))<1e-10);
// If the extended endgame is marked exact, verify all first moves independently.
const extended=all.filter((_,i)=>i%103===0).slice(0,22), extendedResult=solve(extended);
assert.equal(extendedResult.method,'exact');
let bestExpected=Infinity;for(const guess of extended){const groups=new Map();for(const secret of extended){const key=feedback(secret,guess).join('');if(key==='2222')continue;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(secret);}let expected=1;for(const group of groups.values()){assert.ok(group.length<=18);expected+=group.length/extended.length*solve(group).expected;}bestExpected=Math.min(bestExpected,expected);}assert.ok(Math.abs(extendedResult.expected-bestExpected)<1e-10);
// This 35-code endgame has a feedback bucket larger than 18, so the older
// conservative endgame rejected it. Compare the new result with independent DP.
const hardEndgame=repeated.slice(0,35), hardResult=solve(hardEndgame), referenceMemo=new Map();
function referenceCost(group){if(group.length===1)return 1;const key=group.join(',');if(referenceMemo.has(key))return referenceMemo.get(key);let best=Infinity;for(const guess of group){const bins=new Map();for(const secret of group){const p=feedback(secret,guess).join('');if(p==='2222')continue;if(!bins.has(p))bins.set(p,[]);bins.get(p).push(secret);}let cost=1;for(const child of bins.values())cost+=child.length/group.length*referenceCost(child);best=Math.min(best,cost);}referenceMemo.set(key,best);return best;}
assert.equal(hardResult.method,'exact');assert.ok(Math.abs(hardResult.expected-referenceCost(hardEndgame))<1e-10);
const {evaluate}=require('../js/analysis');const explanation=evaluate(['0123','0124'],'0123',feedback);assert.equal(explanation.winProbability,0.5);assert.equal(explanation.averageRemaining,1);assert.equal(explanation.worst,1);assert.equal(explanation.outcomes,2);
const format=require('../js/format.js');assert.equal(format.normalize('۰١۲3'), '0123');
// End-to-end solver simulations must never eliminate the actual secret.
for(const [space,secret] of [[all,'0123'],[all,'9876'],[repeated,'1111'],[repeated,'9080']]){
 let remaining=space, guess='0123', rounds=0;
 while(guess!==secret && rounds++<12){const result=feedback(secret,guess).join('');remaining=remaining.filter(s=>feedback(s,guess).join('')===result);assert.ok(remaining.includes(secret));guess=solve(remaining).guess;}
 assert.equal(guess,secret);
}
const vm=require('node:vm');const solveCopy=vm.runInNewContext('('+solve.toString()+')');assert.equal(solveCopy(['0123','0124']).expected,1.5);assert.ok(Math.abs(solveCopy(extended).expected-extendedResult.expected)<1e-10);
console.log('All solver tests passed.');
