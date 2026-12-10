// Local solver-only timings (no browser, Worker startup, or rendering).
const {codes,feedback,solve}=require('../js/engine');
for(const [name,repeats,guess,secret] of [
 ['unique · 0123 → 4567',false,'0123','4567'],
 ['unique · 0123 → 1024',false,'0123','1024'],
 ['repeat · 0123 → 9999',true,'0123','9999'],
 ['repeat · 1111 → 9999',true,'1111','9999']
]){
 const target=feedback(secret,guess).join('');const candidates=codes(repeats).filter(s=>feedback(s,guess).join('')===target);
 const start=performance.now();let previewMs=null,previewGuess;const result=solve(candidates,(_done,_total,preview)=>{if(previewMs===null){previewMs=performance.now()-start;previewGuess=preview.guess;}});const elapsed=performance.now()-start;
 console.log(`${name}: ${candidates.length} candidates | preview ${previewGuess||result.guess} ${previewMs===null?'instant':previewMs.toFixed(1)+'ms'} | final ${result.guess} ${elapsed.toFixed(1)}ms | ${result.method}`);
}
