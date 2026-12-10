// Deterministic stratified simulation. Run: node tests/simulate.js [sample-count]
// Includes opening 0123 and the final winning guess; no UI or Worker overhead.
const {codes,feedback,solve}=require('../js/engine');
const sample=Number(process.argv[2]||250);
if(!Number.isInteger(sample)||sample<1||sample>10000)throw Error('sample count must be 1–10000');
for(const repeat of [false,true]){
 const all=codes(repeat),n=Math.min(sample,all.length),caches=[new Map(),new Map()],counts=[[],[]],timings=[0,0],solves=[0,0];let better=0,worse=0;
 for(let i=0;i<n;i++){
  const secret=all[Math.floor((i+.5)*all.length/n)],results=[];
  for(let strategy=0;strategy<2;strategy++){
   let candidates=all,guess='0123',turn=1;
   while(guess!==secret&&turn<=20){const target=feedback(secret,guess).join('');candidates=candidates.filter(c=>feedback(c,guess).join('')===target);if(!candidates.length)throw Error('Secret eliminated');const key=candidates.join(',');let result=caches[strategy].get(key);if(!result){const t=performance.now();result=solve(candidates,null,{lookahead:strategy===1});timings[strategy]+=performance.now()-t;solves[strategy]++;caches[strategy].set(key,result);}guess=result.guess;turn++;}
   if(guess!==secret)throw Error('Did not solve within 20 guesses');counts[strategy].push(turn);results.push(turn);
  }
  if(results[1]<results[0])better++;if(results[1]>results[0])worse++;
 }
 const metrics=arr=>{const sorted=[...arr].sort((a,b)=>a-b);return {mean:+(arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(3),p90:sorted[Math.ceil(.9*n)-1],worst:sorted[n-1]}};
 console.log(JSON.stringify({mode:repeat?'repeats':'unique',sample:n,entropyBaseline:metrics(counts[0]),lookahead:metrics(counts[1]),better,worse,solverMs:timings.map(x=>+x.toFixed(1)),uniqueStatesSolved:solves}));
}
