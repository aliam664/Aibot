// Optional local benchmark; timing varies by device and browser.
const {codes,feedback,solve}=require('../js/engine');
for(const [name,repeats,guess] of [['unique',false,'0123'],['repeat',true,'0123'],['repeat worst-shaped',true,'1111']]){
 const candidates=codes(repeats).filter(s=>feedback(s,guess).every(x=>x===0));
 const start=performance.now();const result=solve(candidates);const elapsed=performance.now()-start;
 console.log(`${name}: ${candidates.length} candidates, ${elapsed.toFixed(1)} ms, ${result.guess}, ${result.entropy.toFixed(4)} bits`);
}
