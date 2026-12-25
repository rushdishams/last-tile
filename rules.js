// The rules, shared by every way of playing. Side 0 is Across (tiles lie sideways), side 1 is Down (tiles stand upright).
// A game is {size, first, moves}. Each move is the number of the left or top square the tile covers.
const Rules=(()=>{
const SIZES=[5,6,8];
const turn=g=>(g.first+g.moves.length)%2;
const pair=(g,side,c)=>[c,side?c+g.size:c+1];
const taken=g=>{const t=new Array(g.size*g.size).fill(false);g.moves.forEach((c,i)=>pair(g,(g.first+i)%2,c).forEach(x=>t[x]=true));return t};
const fits=(g,side,c,t=taken(g))=>{const n=g.size;return Number.isInteger(c)&&c>=0&&c<n*n&&(side?c+n<n*n:c%n<n-1)&&pair(g,side,c).every(x=>!t[x])};
const places=(g,side)=>{const t=taken(g),r=[];for(let c=0;c<g.size*g.size;c++)if(fits(g,side,c,t))r.push(c);return r};
const over=g=>!places(g,turn(g)).length;
// rebuild a game that came from another device or from storage, refusing anything illegal
const check=x=>{if(!x||!SIZES.includes(x.size)||![0,1].includes(x.first)||!Array.isArray(x.moves)||x.moves.length>32)return null;
  const g={size:x.size,first:x.first,moves:[]};for(const c of x.moves){if(!fits(g,turn(g),c))return null;g.moves.push(c)}return g};

// ---------- the computer player ----------
// Free squares are kept as one bit mask per row, seen from the mover's direction (A) and the rival's (B), so the mover always places along a row.
const PACK=new Uint8Array(256);for(let m=0;m<256;m++){let run=0,s=0;for(let i=0;i<=8;i++){if(m>>i&1)run++;else{s+=run>>1;run=0}}PACK[m]=s}
const most=A=>{let s=0;for(const m of A)s+=PACK[m];return s};                       // most tiles that could ever fit
const safe=A=>{let s=0;for(let r=0;r<A.length;r++)s+=PACK[A[r]&~(A[r-1]|0)&~(A[r+1]|0)];return s}; // tiles the rival can never block
const put=(A,B,r,c)=>{const a=A.slice(),b=B.slice();a[r]&=~(3<<c);b[c]&=~(1<<r);b[c+1]&=~(1<<r);return [a,b]};
const list=A=>{const l=[];for(let r=0;r<A.length;r++){const m=A[r]&A[r]>>1;for(let c=0;c<A.length-1;c++)if(m>>c&1)l.push([r,c])}return l};
const score=(A,B)=>{const a=most(A),b=most(B),sa=safe(A),sb=safe(B);if(sa>b)return 1000;if(sb>=a)return -1000;return a+sa*1.5-b-sb*1.5+.5};
const kids=(A,B)=>list(A).map(([r,c])=>{const [a,b]=put(A,B,r,c);return {r,c,a,b,v:-score(b,a)}}).sort((x,y)=>y.v-x.v);
let stop=0,late=false;
const search=(A,B,d,lo,hi)=>{const s=score(A,B);if(d===0||s===1000||s===-1000)return s;if(performance.now()>stop){late=true;return s}
  let best=-1001;for(const k of kids(A,B)){const v=-search(k.b,k.a,d-1,-hi,-lo);if(late)return best;if(v>best)best=v;if(v>lo)lo=v;if(lo>=hi)break}return best};
const think=(g,level,ms=500)=>{const side=turn(g),n=g.size,t=taken(g),all=places(g,side);if(!all.length)return -1;const any=l=>l[Math.floor(Math.random()*l.length)];
  if(level==='easy')return any(all);
  const A=[],B=[];for(let i=0;i<n;i++){let a=0,b=0;for(let j=0;j<n;j++){if(!t[i*n+j])a|=1<<j;if(!t[j*n+i])b|=1<<j}A.push(a);B.push(b)}
  const [X,Y]=side?[B,A]:[A,B],num=k=>side?k.c*n+k.r:k.r*n+k.c,ks=kids(X,Y);
  if(level==='medium'){const top=ks.filter(k=>k.v>=ks[0].v-1.5);return num(any(top))}
  stop=performance.now()+ms;late=false;let order=ks,pick=any(ks.filter(k=>k.v===ks[0].v));
  for(let d=1;d<=32;d++){let lo=-1001,best=null;const done=[];for(const k of order){const v=-search(k.b,k.a,d-1,-1001,-lo);if(late)break;done.push({...k,v});if(v>lo){lo=v;best=k}}
    if(late)break;pick=best;if(lo>=1000||lo<=-1000)break;order=done.sort((x,y)=>y.v-x.v)}
  return num(pick)};
return {SIZES,turn,pair,taken,fits,places,over,check,think}})();
if(typeof module!=='undefined')module.exports=Rules;
