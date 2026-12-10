/* Explain a suggestion using the same positional feedback as the solver. */
(function(root){
'use strict';
function evaluate(candidates,guess,feedback){if(!candidates.length)return null;const bins=new Map();for(const secret of candidates){const key=feedback(secret,guess).join('');bins.set(key,(bins.get(key)||0)+1);}let squares=0,worst=0,entropy=0;for(const count of bins.values()){const p=count/candidates.length;squares+=count*count;worst=Math.max(worst,count);entropy-=p*Math.log2(p);}return {outcomes:bins.size,worst,averageRemaining:squares/candidates.length,winProbability:candidates.includes(guess)?1/candidates.length:0,entropy};}
const api={evaluate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Analysis=api;
})(typeof globalThis!=='undefined'?globalThis:this);
