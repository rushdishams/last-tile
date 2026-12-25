// Screens, drawing and touch. The rules live in rules.js and the device link in online.js.
const $=id=>document.getElementById(id),NAMES=['Across','Down'],VER=1;
const keep={get(n){try{return JSON.parse(localStorage.getItem(n))}catch(e){return null}},set(n,v){try{localStorage.setItem(n,JSON.stringify(v))}catch(e){}}};
let G=null;                 // the game on this device: {mode,level,side,size,first,moves,score}
let aim=null,drawn=[],ended='',botTimer=0,leaveAt=0;
const game=()=>Online.on?Online.game:G;

// ---------- drawing ----------
const tileArt=(side,x,y,cls='',extra='')=>{const [f,m,l,k]=side?['#3553e6','#2540bd','#7f97ff','#cfd8ff']:['#ffb81c','#e89a00','#ffd778','#7a4300'];
  // each tile is a strip of glazed pieces: two diamonds in a frame, turned upright for Down
  const one=i=>`<path fill="${m}" d="M${i+.12} .12H${i+.88}V.88H${i+.12}Z"/><path fill="${l}" d="M${i+.5} .16L${i+.84} .5L${i+.5} .84L${i+.16} .5Z"/><path fill="${k}" d="M${i+.5} .36L${i+.64} .5L${i+.5} .64L${i+.36} .5Z"/>`;
  return `<g transform="translate(${x} ${y})${side?' matrix(0 1 1 0 0 0)':''}"><g class="tile ${cls}" ${extra}><rect x=".04" y=".04" width="1.92" height=".92" rx=".14" fill="${f}"/>${one(0)}${one(1)}</g></g>`};
const STONE=['#dfe9e2','#d3e1da','#e7ece3','#d9e4e0'];
const floor=(w,h)=>{let s='';for(let y=0;y<h;y++)for(let x=0;x<w;x++)s+=`<rect x="${x+.04}" y="${y+.04}" width=".92" height=".92" rx=".1" fill="${STONE[(x*7+y*5+x*y)%4]}"/>`;return s};
$('art').innerHTML=floor(8,2)+tileArt(0,0,0)+tileArt(1,2,0)+tileArt(0,3,1)+tileArt(1,5,0)+tileArt(0,6,0);

const myTurn=()=>{const g=game();if(!g||Rules.over(g))return false;const t=Rules.turn(g);return Online.on?t===Online.side:g.mode!=='cpu'||t===g.side};
function draw(){const g=game(),b=$('board');if(!g)return;const n=g.size,t=Rules.turn(g),end=Rules.over(g),can=myTurn();
  const key=[Online.on?g.round:0,n,g.first].join(),grew=drawn.key===key&&g.moves.length>drawn.n?drawn.n:g.moves.length;
  let s=`<rect x="-.12" y="-.12" width="${n+.24}" height="${n+.24}" rx=".25" fill="#0b2c2a"/>`+floor(n,n);
  g.moves.forEach((c,i)=>{const side=(g.first+i)%2,x=c%n,y=c/n|0,win=end&&side!==t;s+=tileArt(side,x,y,i>=grew&&!win?'new':win?'win':'',win?`style="animation-delay:${.35+(x+y)*.06}s"`:'');
    if(i===g.moves.length-1&&!end)s+=`<rect x="${x+.03}" y="${y+.03}" width="${side?.94:1.94}" height="${side?1.94:.94}" rx=".15" fill="none" stroke="#fff" stroke-width=".07"/>`});
  s+='<g id="ghost"></g>';drawn={key,n:g.moves.length};
  b.setAttribute('viewBox',`-.12 -.12 ${n+.24} ${n+.24}`);b.innerHTML=s;b.classList.toggle('can',can);if(!can)aim=null;ghost();
  document.querySelectorAll('.side').forEach((e,i)=>{const left=Rules.places(g,i).length;e.classList.toggle('on',end?i!==t:i===t);const you=Online.on?i===Online.side:g.mode==='cpu'&&i===g.side;
    e.children[0].textContent=NAMES[i]+(you?' (you)':'');e.children[1].textContent=left+(left===1?' place left':' places left');e.children[2].textContent=g.score[i];e.children[2].setAttribute('aria-label',g.score[i]+' won')});
  const w=1-t,solo=!Online.on&&g.mode==='two',youWin=Online.on?w===Online.side:w===g.side;let head,sub='',warn=false;
  if(end){head=solo?`${NAMES[w]} wins!`:youWin?'You win!':Online.on?'Your friend wins!':'The computer wins!';sub=solo||youWin?`${NAMES[t]} has no place left for a tile.`:'You have no place left for a tile.'}
  else if(solo)head=`${NAMES[t]}'s turn`;else head=can?'Your turn':Online.on?"Your friend's turn":'Computer is thinking...';
  if(!end&&can&&g.moves.length<2)sub=t?'Tap between two squares, one above the other':'Tap between two squares, side by side';
  if(Online.on&&(Online.status||!Online.friend)){sub=Online.status||'Your friend is away. Waiting for them to come back...';warn=true}
  const html=head+(sub?`<small${warn?' class="warn"':''}>${sub}</small>`:'');if($('say').innerHTML!==html)$('say').innerHTML=html;
  $('bAgain').hidden=!end;$('bAgain').disabled=false;$('bUndo').hidden=Online.on||end;$('bUndo').disabled=!undoable()}
function ghost(){const g=game(),e=$('ghost');if(!e||!g)return;e.innerHTML=aim===null?'':(()=>{const x=aim%g.size,y=aim/g.size|0,ok=Rules.fits(g,Rules.turn(g),aim),side=Rules.turn(g);
  return ok?`<g opacity=".62">${tileArt(side,x,y)}</g>`:`<rect x="${x+.06}" y="${y+.06}" width="${side?.88:1.88}" height="${side?1.88:.88}" rx=".14" fill="none" stroke="#c22f2f" stroke-width=".09" stroke-dasharray=".18 .12"/>`})()}

// ---------- laying a tile ----------
// A tap picks the seam nearest the finger. If that is blocked, it tries the other seam of the same square.
function spot(e){const g=game(),r=$('board').getBoundingClientRect(),n=g.size,u=(n+.24)/r.width,x=(e.clientX-r.left)*u-.12,y=(e.clientY-r.top)*u-.12;
  if(x<0||y<0||x>=n||y>=n)return null;const side=Rules.turn(g),cx=x|0,cy=y|0,t=Rules.taken(g);if(t[cy*n+cx])return null;
  const at=k=>{const a=side?cy+k:cx+k;return a<0||a>n-2?-1:side?a*n+cx:cy*n+a},near=(side?y-cy:x-cx)<.5?-1:0;
  for(const k of [near,-1-near]){const c=at(k);if(c>=0&&Rules.fits(g,side,c,t))return c}return null}
const lay=c=>{const g=game();aim=null;if(!myTurn()||!Rules.fits(g,Rules.turn(g),c))return ghost();if(Online.on)return Online.move(c);g.moves.push(c);after()};
let down=false;const B=$('board'),point=e=>{const c=spot(e);if(c!==aim){aim=c;ghost()}};
B.onpointerdown=e=>{if(!myTurn()||e.button)return;down=true;try{B.setPointerCapture(e.pointerId)}catch(x){}point(e)};
B.onpointermove=e=>{if(myTurn()&&(down||e.pointerType==='mouse'))point(e)};
B.onpointerup=e=>{if(!down)return;down=false;if(!myTurn())return;point(e);if(aim!==null)lay(aim)};
B.onpointercancel=B.onpointerleave=()=>{down=false;aim=null;ghost()};
B.onkeydown=e=>{const g=game();if(!myTurn())return;const n=g.size,side=Rules.turn(g),d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(d){e.preventDefault();if(aim===null)aim=Rules.places(g,side)[0];else{const x=Math.max(0,Math.min(n-(side?1:2),aim%n+d[0])),y=Math.max(0,Math.min(n-(side?2:1),(aim/n|0)+d[1]));aim=y*n+x}ghost()}
  else if((e.key==='Enter'||e.key===' ')&&aim!==null){e.preventDefault();lay(aim)}};

// ---------- playing on this device ----------
function after(){if(Rules.over(G)&&!G.done){G.done=true;G.score[1-Rules.turn(G)]++}keep.set('last-tile-game',G);draw();bot()}
function bot(){clearTimeout(botTimer);const g=G;if(!g||g.mode!=='cpu'||Rules.over(g)||Rules.turn(g)===g.side)return;
  botTimer=setTimeout(()=>{if(g!==G||Online.on)return;g.moves.push(Rules.think(g,g.level));after()},650)}
const undoable=()=>{const g=G;if(!g||Online.on||!g.moves.length||Rules.over(g))return false;return g.mode==='two'||Rules.turn(g)===g.side&&g.moves.length>1};
$('bUndo').onclick=()=>{if(!undoable())return;G.moves.splice(G.mode==='two'?-1:-2);aim=null;after()};
$('bAgain').onclick=()=>{if(Online.on){$('bAgain').disabled=true;return Online.again()}G.first=1-G.first;G.moves=[];G.done=false;after()};
$('bHome').onclick=()=>{if(Online.on&&!Rules.over(Online.game)&&Date.now()-leaveAt>4000){leaveAt=Date.now();$('bHome').textContent='Tap again to leave';return setTimeout(()=>$('bHome').textContent='Menu',4000)}
  $('bHome').textContent='Menu';leaveAt=0;clearTimeout(botTimer);if(Online.on)Online.leave();home()};

// ---------- menu ----------
const pick=Object.assign({mode:'two',level:'medium',side:'0',size:'6'},keep.get('last-tile-pick'));
const radios=(id,name,list)=>{$(id).innerHTML=list.map(([v,t])=>`<label><input type="radio" name="${name}" value="${v}"${String(pick[name])===v?' checked':''}>${t}</label>`).join('');$(id).onchange=e=>{pick[name]=e.target.value;keep.set('last-tile-pick',pick);menu()}};
radios('oMode','mode',[['two','Same device'],['cpu','Computer'],['net','Two devices']]);
radios('oLevel','level',[['easy','Easy'],['medium','Medium'],['hard','Hard']]);
radios('oSide','side',[['0','<i class="chip"></i>Across'],['1','<i class="chip d"></i>Down']]);
radios('oSize','size',Rules.SIZES.map(n=>[String(n),`${n} × ${n}`]));
const note=t=>{$('note').textContent=t||'';$('note').hidden=!t};
function menu(){const m=pick.mode;$('fLevel').hidden=m!=='cpu';$('fSide').hidden=m==='two';$('join').hidden=m!=='net';$('bGo').textContent=m==='net'?'Create a game':'Play';
  $('bResume').hidden=m==='net'?!Online.saved():!(G&&G.mode===m&&G.moves.length&&!Rules.over(G))}
function home(){$('play').hidden=true;$('home').hidden=false;$('wait').hidden=true;$('setup').hidden=false;menu()}
const show=()=>{$('home').hidden=true;$('play').hidden=false;note();draw()};
let started='';
function net(){if(!Online.on)return;const g=Online.game,wait=!g||Online.host&&!Online.friend&&started!==Online.code&&!g.moves.length;
  if(!wait){started=Online.code;return show()}
  $('play').hidden=true;$('home').hidden=false;$('setup').hidden=true;$('wait').hidden=false;note();$('mine').hidden=$('bShare').hidden=!Online.host||!g;$('code').textContent=Online.code;
  $('wSay').textContent=Online.host?Online.status||(g?'Send it to your friend. The game starts when they join. Keep this page open.':'Making your game...'):Online.status}
Online.onChange=net;Online.onClosed=t=>{started='';pick.mode='net';document.querySelector('[name=mode][value=net]').checked=true;home();note(t)};
$('bGo').onclick=async()=>{note();if(pick.mode!=='net'){G={mode:pick.mode,level:pick.level,side:+pick.side,size:+pick.size,first:0,moves:[],score:[0,0],done:false};show();return after()}
  started='';const b=$('bGo');b.disabled=true;b.textContent='Making your game...';try{await Online.create(+pick.size,+pick.side)}catch(e){Online.onClosed(e.message)}b.disabled=false;menu()};
$('bResume').onclick=async()=>{if(pick.mode!=='net'){show();return bot()}started='';try{await Online.resume()}catch(e){Online.leave(true);Online.onClosed(e.message)}};
$('join').onsubmit=e=>{e.preventDefault();note();started='';Online.join($('jCode').value)};
$('bCancel').onclick=()=>{Online.leave();home()};
$('bShare').onclick=async()=>{const url=`${location.origin}${location.pathname}?v=${VER}#${Online.code}`,b=$('bShare');try{if(navigator.share)return await navigator.share({title:'Last Tile',text:`Play Last Tile with me! Code: ${Online.code}`,url});await navigator.clipboard.writeText(url);b.textContent='Link copied'}catch(e){if(e.name==='AbortError')return;b.textContent=`Tell them the code: ${Online.code}`}setTimeout(()=>b.textContent='Send invite link',3000)};

// ---------- opening the page ----------
{const s=keep.get('last-tile-game'),g=Rules.check(s);if(g&&['two','cpu'].includes(s.mode)&&Array.isArray(s.score))G=Object.assign(g,{mode:s.mode,level:s.level,side:s.side?1:0,score:s.score.map(x=>x|0),done:!!s.done})}
home();const invite=Online.tidy(location.hash);
if(invite){history.replaceState(null,'',location.pathname+location.search);Online.join(invite)}else if(Online.back())net();
addEventListener('hashchange',()=>{const c=Online.tidy(location.hash);if(c)location.reload()});
