/* Pure solver, also used inside a blob worker so the app works from file://. */
(function(root){
'use strict';
function feedback(secret,guess){const out=[0,0,0,0],counts=Array(10).fill(0);for(let i=0;i<4;i++){if(secret[i]===guess[i])out[i]=2;else counts[+secret[i]]++;}for(let i=0;i<4;i++)if(out[i]!==2&&counts[+guess[i]]>0){out[i]=1;counts[+guess[i]]--;}return out;}
function codes(){const result=[];for(let a=0;a<10;a++)for(let b=0;b<10;b++)for(let c=0;c<10;c++)for(let d=0;d<10;d++)if(a!==b&&a!==c&&a!==d&&b!==c&&b!==d&&c!==d)result.push(''+a+b+c+d);return result;}
// The search space consists of consistent guesses. At small sizes, dynamic programming
// minimizes the exact expected number of guesses, counting the final winning guess.
function solve(list,progress){
 const n=list.length;if(!n)return null;if(n===1)return {guess:list[0],entropy:0,expected:1,method:'exact'};
 const digits=list.map(s=>[+s[0],+s[1],+s[2],+s[3]]), masks=digits.map(d=>(1<<d[0])|(1<<d[1])|(1<<d[2])|(1<<d[3]));
 function pattern(a,b){let p=0;for(let i=0;i<4;i++){const v=digits[a][i];p=p*3+(v===digits[b][i]?2:(masks[b]&(1<<v)?1:0));}return p;}
 function partition(guess,ids){const bins=new Map();for(const s of ids){let p=pattern(guess,s);if(!bins.has(p))bins.set(p,[]);bins.get(p).push(s);}return bins;}
 function stats(bins,size){let entropy=0,squares=0;for(const bin of bins.values()){const p=bin.length/size;entropy-=p*Math.log2(p);squares+=bin.length*bin.length;}return {entropy,squares};}
 const ids=Array.from({length:n},(_,i)=>i);let best=-1,bestH=-1,bestSq=Infinity,bestCost=Infinity;
 if(n<=10){
   const memo=new Map();
   function cost(group){if(group.length===1)return 1;const key=group.join(',');if(memo.has(key))return memo.get(key);let min=Infinity;for(const g of group){let total=group.length;for(const [p,bin] of partition(g,group)){if(p!==80)total+=bin.length*cost(bin);}min=Math.min(min,total/group.length);}memo.set(key,min);return min;}
   for(const g of ids){const bins=partition(g,ids);let total=n;for(const [p,bin] of bins)if(p!==80)total+=bin.length*cost(bin);const c=total/n,st=stats(bins,n);if(c<bestCost-1e-12||(Math.abs(c-bestCost)<1e-12&&(st.entropy>bestH+1e-12||(Math.abs(st.entropy-bestH)<1e-12&&st.squares<bestSq)))){best=g;bestCost=c;bestH=st.entropy;bestSq=st.squares;}}
   return {guess:list[best],entropy:bestH,expected:bestCost,method:'exact'};
 }
 // Dense bins avoid allocating maps and arrays in the quadratic hot loop.
 for(let g=0;g<n;g++){const bins=new Uint32Array(81);for(let s=0;s<n;s++)bins[pattern(g,s)]++;let h=0,sq=0;for(const count of bins)if(count){const p=count/n;h-=p*Math.log2(p);sq+=count*count;}if(h>bestH+1e-12||(Math.abs(h-bestH)<1e-12&&sq<bestSq)){best=g;bestH=h;bestSq=sq;}if(progress&&g%100===0)progress(g,n);}
 return {guess:list[best],entropy:bestH,method:'entropy'};
}
const api={feedback,codes,solve};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Solver=api;
})(typeof globalThis!=='undefined'?globalThis:this);
