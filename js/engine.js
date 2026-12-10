/* Pure solver. Kept self-contained so solve can run in a file:// compatible worker. */
(function(root){
'use strict';
function feedback(secret,guess){const out=[0,0,0,0],counts=Array(10).fill(0);for(let i=0;i<4;i++){if(secret[i]===guess[i])out[i]=2;else counts[+secret[i]]++;}for(let i=0;i<4;i++)if(out[i]!==2&&counts[+guess[i]]>0){out[i]=1;counts[+guess[i]]--;}return out;}
function codes(repeats=false){const result=[];for(let a=0;a<10;a++)for(let b=0;b<10;b++)for(let c=0;c<10;c++)for(let d=0;d<10;d++)if(repeats||(a!==b&&a!==c&&a!==d&&b!==c&&b!==d&&c!==d))result.push(''+a+b+c+d);return result;}
// Only consistent guesses are considered. Small endgames are solved exactly for
// minimum expected total guesses; larger states use maximum feedback entropy.
function solve(list,progress,options){
 const n=list.length;if(!n)return null;if(n===1)return {guess:list[0],entropy:0,expected:1,method:'exact'};
 const digits=list.map(s=>[+s[0],+s[1],+s[2],+s[3]]);
 const unique=list.every(s=>new Set(s).size===4);
 const masks=unique?digits.map(d=>(1<<d[0])|(1<<d[1])|(1<<d[2])|(1<<d[3])):null;
 // Per-secret digit-to-position bitsets permit allocation-free min-count matching.
 const positions=unique?null:new Uint8Array(n*10);
 if(positions)for(let s=0;s<n;s++)for(let i=0;i<4;i++)positions[s*10+digits[s][i]]|=1<<i;
 function pattern(g,s){
   const a=digits[g],b=digits[s];
   if(unique){const mask=masks[s];return (a[0]===b[0]?2:(mask>>a[0])&1)*27+(a[1]===b[1]?2:(mask>>a[1])&1)*9+(a[2]===b[2]?2:(mask>>a[2])&1)*3+(a[3]===b[3]?2:(mask>>a[3])&1);}
   const offset=s*10;
   const green=(a[0]===b[0]?1:0)|(a[1]===b[1]?2:0)|(a[2]===b[2]?4:0)|(a[3]===b[3]?8:0);
   let used=green,available,v0,v1,v2,v3;
   if(green&1)v0=2;else{available=positions[offset+a[0]]&~used;v0=available?1:0;used|=available&-available;}
   if(green&2)v1=2;else{available=positions[offset+a[1]]&~used;v1=available?1:0;used|=available&-available;}
   if(green&4)v2=2;else{available=positions[offset+a[2]]&~used;v2=available?1:0;used|=available&-available;}
   if(green&8)v3=2;else{available=positions[offset+a[3]]&~used;v3=available?1:0;}
   return v0*27+v1*9+v2*3+v3;
 }
 // Deliver an early, explicitly provisional suggestion while the complete
 // search runs. Every scored guess is still compared against all secrets.
 let previewGuess='',previewEntropy=-Infinity;
 if(progress){let provisional='',bestPreview=-Infinity;const trials=Math.min(n,8);for(let t=0;t<trials;t++){const g=t===0?0:((Math.imul(t,2654435761)>>>0)%n),bins=new Uint32Array(81);for(let s=0;s<n;s++)bins[pattern(g,s)]++;let h=0;for(const count of bins)if(count){const p=count/n;h-=p*Math.log2(p);}if(h>bestPreview+1e-12){bestPreview=h;provisional=list[g];}}previewGuess=provisional;previewEntropy=bestPreview;progress(0,n,{guess:previewGuess,entropy:previewEntropy});}
 let best=-1,bestH=-1,bestSq=Infinity,bestCost=Infinity;
 if(n<=18){
   const matrix=Array.from({length:n},(_,g)=>Uint8Array.from({length:n},(_,s)=>pattern(g,s)));
   const memo=new Map();
   function groups(g,mask){const bins=new Map();for(let s=0;s<n;s++)if(mask&(1<<s)){const p=matrix[g][s];bins.set(p,(bins.get(p)||0)|(1<<s));}return bins;}
   function size(mask){let c=0;while(mask){mask&=mask-1;c++;}return c;}
   function cost(mask){if(!(mask&(mask-1)))return 1;if(memo.has(mask))return memo.get(mask);const count=size(mask);let min=Infinity;for(let g=0;g<n;g++)if(mask&(1<<g)){let total=count;for(const [p,bin] of groups(g,mask))if(p!==80)total+=size(bin)*cost(bin);min=Math.min(min,total/count);}memo.set(mask,min);return min;}
   const full=(1<<n)-1;
   for(let g=0;g<n;g++){let total=n,h=0,sq=0;for(const [p,bin] of groups(g,full)){const count=size(bin),prob=count/n;h-=prob*Math.log2(prob);sq+=count*count;if(p!==80)total+=count*cost(bin);}const c=total/n;if(c<bestCost-1e-12||(Math.abs(c-bestCost)<1e-12&&(h>bestH+1e-12||(Math.abs(h-bestH)<1e-12&&sq<bestSq)))){best=g;bestCost=c;bestH=h;bestSq=sq;}}
   return {guess:list[best],entropy:bestH,expected:bestCost,method:'exact'};
 }
 // Budgeted branch-and-bound extends exact expected-guess optimization to
 // harder 19–40 candidate states. An incomplete search NEVER claims optimality:
 // it falls back to a complete maximum-entropy scan instead.
 if(n<=40){
   const matrix=Array.from({length:n},(_,g)=>Uint8Array.from({length:n},(_,s)=>pattern(g,s)));
   const memo=new Map(),LIMIT=300000,ABORT={};let work=0;
   function partitions(guess,ids){const bins=new Map();for(const id of ids){if(++work>LIMIT)throw ABORT;const p=matrix[guess][id];if(p!==80){if(!bins.has(p))bins.set(p,[]);bins.get(p).push(id);}}return [...bins.values()].sort((a,b)=>b.length-a.length);}
   // Any k-code group needs at least 2k-1 total future guesses: one
   // secret may win immediately; all others need at least two guesses.
   function lower(groups){let v=0;for(const group of groups)v+=2*group.length-1;return v;}
   function cost(ids){if(ids.length===1)return 1;const key=ids.join(',');if(memo.has(key))return memo.get(key);let bestTotal=Infinity;const options=[];
     for(const g of ids){const groups=partitions(g,ids);options.push({groups,bound:ids.length+lower(groups)});}
     options.sort((a,b)=>a.bound-b.bound);
     for(const opt of options){if(opt.bound>=bestTotal-1e-10)continue;let total=ids.length,remaining=lower(opt.groups);for(const group of opt.groups){remaining-=2*group.length-1;total+=group.length*cost(group);if(total+remaining>=bestTotal-1e-10)break;}if(total+remaining<bestTotal)bestTotal=total;}
     const result=bestTotal/ids.length;memo.set(key,result);return result;}
   try{const ids=Array.from({length:n},(_,i)=>i),options=[];for(const g of ids){const groups=partitions(g,ids);options.push({g,groups,bound:n+lower(groups)});}options.sort((a,b)=>a.bound-b.bound||a.g-b.g);
     let bestTotal=Infinity,chosen=-1,chosenEntropy=-1;
     for(const opt of options){if(opt.bound>bestTotal+1e-10)continue;let total=n,remaining=lower(opt.groups);for(const group of opt.groups){remaining-=2*group.length-1;total+=group.length*cost(group);if(total+remaining>bestTotal+1e-10)break;}if(total+remaining>bestTotal+1e-10)continue;
       let h=0;for(const group of opt.groups){const p=group.length/n;h-=p*Math.log2(p);}h+=Math.log2(n)/n;
       if(total<bestTotal-1e-10||(Math.abs(total-bestTotal)<1e-10&&(h>chosenEntropy+1e-12||(Math.abs(h-chosenEntropy)<1e-12&&opt.g<chosen)))){bestTotal=total;chosen=opt.g;chosenEntropy=h;}}
     if(chosen>=0)return {guess:list[chosen],entropy:chosenEntropy,expected:bestTotal/n,method:'exact'};
   }catch(err){if(err!==ABORT)throw err;}
 }
 // Cache log terms; entropy is log2(n) - sum(count*log2(count))/n.
 const shortlist=[];
 const terms=new Float64Array(n+1);for(let i=1;i<=n;i++)terms[i]=i*Math.log2(i);
 for(let g=0;g<n;g++){const bins=new Uint32Array(81);for(let s=0;s<n;s++)bins[pattern(g,s)]++;let weighted=0,sq=0;for(let p=0;p<81;p++){const count=bins[p];weighted+=terms[count];sq+=count*count;}const h=Math.log2(n)-weighted/n;if(n<=120)shortlist.push({g,h,sq});if(h>bestH+1e-12||(Math.abs(h-bestH)<1e-12&&sq<bestSq)){best=g;bestH=h;bestSq=sq;}if(progress&&g>0&&g%Math.max(1,Math.min(128,Math.floor(n/40)))===0){if(bestH>previewEntropy+1e-12){previewGuess=list[best];previewEntropy=bestH;}progress(g,n,{guess:previewGuess,entropy:previewEntropy});}}
 // For medium states, compare the expected total guesses of the eight most
 // informative candidates. Only use lookahead when *every* child of all
 // eight can be solved exactly; otherwise keep the full entropy result.
 // This is exact within the shortlist, not a claim of global optimality.
 if(n>40&&n<=120&&!(options&&options.lookahead===false)){
   shortlist.sort((a,b)=>Math.abs(a.h-b.h)>1e-12?b.h-a.h:a.sq-b.sq||a.g-b.g);
   const top=shortlist.slice(0,8),partitions=[];let eligible=true;
   for(const item of top){const bins=new Map();for(let s=0;s<n;s++){const p=pattern(item.g,s);if(p===80)continue;if(!bins.has(p))bins.set(p,[]);bins.get(p).push(s);}for(const group of bins.values())if(group.length>18)eligible=false;partitions.push(bins);}
   if(eligible){const memo=new Map();let winner=null,bestExpected=Infinity;
     for(let i=0;i<top.length;i++){let expected=1;for(const group of partitions[i].values()){const key=group.join(',');let cost=memo.get(key);if(cost===undefined){cost=group.length===1?1:solve(group.map(index=>list[index])).expected;memo.set(key,cost);}expected+=group.length/n*cost;}
       if(expected<bestExpected-1e-12){bestExpected=expected;winner=top[i];}}
     return {guess:list[winner.g],entropy:winner.h,expected:bestExpected,method:'lookahead',considered:top.length};
   }
 }
 return {guess:list[best],entropy:bestH,method:'entropy'};
}
const api={feedback,codes,solve};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Solver=api;
})(typeof globalThis!=='undefined'?globalThis:this);
