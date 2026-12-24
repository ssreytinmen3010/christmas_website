{
const D = window.CONTENT; // your words, photos and song, from content.js
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const views = ['home','shelf','tree','song','letter','wishes','date'];
const gifts = ['tree','song','letter','wishes'];
const seen = new Set(); // the gifts already opened, remembered after a refresh
try{ JSON.parse(localStorage.getItem('opened')||'[]').forEach(v=>gifts.includes(v)&&seen.add(v)) }catch(e){}

/* ---------- small drawings made by code ---------- */
$('flakes').innerHTML = Array.from({length:26},(_,i)=>`<circle class="fl" style="animation-delay:-${i*.7%5}s" cx="${50+i*97%300}" cy="${50+i*61%200}" r="${2+i%3}"/>`).join('');
const star = 'M0-24 7-8 24-7 11 5 15 22 0 13-15 22-11 5-24-7-7-8Z', hues = ['#ffe08f','#ff9a76','#fff4f1','#ec6a86','#8cc9b3','#ffc0b0'];
let bulbs='';
for(let i=0;i<44;i++){const t=Math.sqrt((i+1)/45), u=((i*.618)%1)*2-1, x=378+u*(25+275*t), y=150+t*690; // small lights that twinkle over the tree
  bulbs+=`<g class="bulb" style="animation-delay:-${i%7*.6}s"><circle cx="${x}" cy="${y}" r="13" fill="#ffbe5c" opacity=".4"/><circle cx="${x}" cy="${y}" r="4.5" fill="#fff3cf"/></g>`}
$('bulbs').innerHTML = bulbs;

/* painted sample pictures, shown until a real photo is added */
const samples = ["images/sample-1.webp", "images/sample-2.webp", "images/sample-3.webp", "images/sample-4.webp", "images/sample-5.webp", "images/sample-6.webp"], drawing = i => samples[i%samples.length];

/* ---------- moving between views ---------- */
function show(){
  let v = location.hash.slice(1); if(!views.includes(v)) v='home';
  views.forEach(n=>$(n).hidden = n!==v);
  document.body.classList.toggle('inside', v!=='home');
  document.body.classList.toggle('velvet', v==='tree'||v==='song'||v==='wishes'); // the photo tree, the song and the wishes share the first page's red velvet
  document.body.classList.toggle('silky', v==='letter'); // white and red, for the letter
  document.body.classList.toggle('shaking', v==='date'); // the village at night, behind the snow globe
  document.body.classList.toggle('wishing', v==='wishes');
  document.body.classList.toggle('singing', v==='song'); // the glass reindeer, beside the song
  document.body.classList.toggle('hanging', v==='tree'); // flipped behind the photo tree
  document.body.classList.toggle('picking', v==='shelf'); // this page has its own background
  $('back').hidden = v==='home'||v==='shelf';
  if(v!=='song'){ stop(); songScreen() }
  if(v!=='letter') sealLetter();
  if(v==='song') loadPlayer();
  if(v==='wishes') fitWishes();
  if(v==='tree') reelTo(false);
  if(v==='date') openGlobe();
  if(v==='home') $('parcel').classList.remove('open');
  if(gifts.includes(v)){ seen.add(v); try{ localStorage.setItem('opened',JSON.stringify([...seen])) }catch(e){} }
  document.querySelectorAll('.shelf button').forEach(b=>b.classList.toggle('seen',seen.has(b.dataset.go)));
  const left = 4-seen.size;
  $('last').disabled = left>0;
  $('last').lastElementChild.textContent = left ? `Open all the gifts first: ${seen.size} of 4` : 'One last question';
  slideTo(0); freshSnow(); scrollTo(0,0);
}
addEventListener('gesturestart',e=>e.preventDefault(),{passive:false}); // iPhones: no zoom with two fingers
const go = v => { location.hash = v };
addEventListener('hashchange', show);
addEventListener('keydown',e=>{ if($('tree').hidden)return; if(e.key==='ArrowRight')photo(at+1); if(e.key==='ArrowLeft')photo(at-1) });
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$('back').onclick = ()=>go('shelf');
/* the last button is a slider: drag its globe to the end. The whole page is watched, so a fast hand does not lose it */
const slider=$('last'), knob=slider.firstElementChild; let grab=null;
function slideTo(x){ const room=Math.max(1,slider.clientWidth-knob.offsetWidth-8); x=Math.max(0,Math.min(room,x)); slider.style.setProperty('--x',x+'px'); slider.style.setProperty('--done',(x/room).toFixed(3)); return x/room }
knob.addEventListener('pointerdown',e=>{ if(slider.disabled) return; grab={from:e.clientX,done:0}; slider.classList.add('sliding') });
addEventListener('pointermove',e=>{ if(grab) grab.done=slideTo(e.clientX-grab.from) });
for(const n of['pointerup','pointercancel']) addEventListener(n,()=>{ if(!grab) return; const end=n==='pointerup'&&grab.done>.9, moved=grab.done>.02; grab=null; slider.classList.remove('sliding');
  if(end){ slideTo(9999); const r=knob.getBoundingClientRect(); burst(r.x+r.width/2,r.y+r.height/2,30); setTimeout(()=>go('date'),calm?0:450) } else { slideTo(0); if(!moved) tug() } });
function tug(){ slider.classList.remove('hint'); slider.offsetWidth; slider.classList.add('hint') } // a small pull shows which way to slide
slider.onclick=e=>{ if(e.detail===0) go('date'); else if(e.target!==knob) tug() }; // the keyboard can still open it
$('parcel').onclick = e => { $('parcel').classList.add('open'); const r=$('parcel').getBoundingClientRect(); burst(r.x+r.width/2,r.y+r.height*.42,60); setTimeout(()=>go('shelf'), calm?0:1300) };

/* ---------- photos ---------- */
let at=0;
const spots=[[50,28],[36,46],[65,48],[25,69],[73,71],[49,65]];
const reel=$('reel');
function reelTo(smooth){ const im=reel.children[at]; if(im) reel.scrollTo({left:im.offsetLeft-reel.children[0].offsetLeft,behavior:smooth&&!calm?'smooth':'instant'}) }
const ratio=im=>im?.naturalWidth?im.naturalWidth/im.naturalHeight:1;
function shape(){ const n=reel.children.length; if(!n) return; reel.style.aspectRatio=ratio(reel.children[at]); $('after').firstElementChild.style.aspectRatio=ratio(reel.children[(at+1)%n]) } // the white frame takes the shape of the photo, so all of it shows
function photo(i,scroll=true){ // scroll is false when the strip was already moved by a finger
  const n=D.photos.length; at=(i+n)%n; const p=D.photos[at];
  $('cap').textContent=p.caption; $('sample').hidden=!!p.src;
  document.querySelectorAll('.orn').forEach((o,k)=>o.setAttribute('aria-pressed',k===at));
  const m=(at+1)%n; $('after').firstElementChild.style.backgroundImage=`url("${D.photos[m].src||drawing(m)}")`; // the polaroid behind shows the next photo
  shape(); if(scroll) reelTo(true);
}
function fromTree(i){ // a photo on the tree was clicked: scroll the strip to it, and the page too when the big photo is out of view
  photo(i); const f=document.querySelector('.frame'), r=f.getBoundingClientRect();
  if(r.top<0||r.bottom>innerHeight) f.scrollIntoView({behavior:calm?'instant':'smooth',block:'center'});
}
let settle=0; reel.addEventListener('scroll',()=>{ clearTimeout(settle); settle=setTimeout(()=>{ if(!reel.clientWidth) return; const k=Math.round(reel.scrollLeft/(reel.clientWidth+10)); if(k!==at) photo(k,false) },140) }); // swiped by hand
addEventListener('resize',()=>reelTo(false));
$('prev').onclick=()=>photo(at-1); $('next').onclick=$('after').onclick=()=>photo(at+1);

/* ---------- song: your own file, or a music box playing a carol from 1818 ---------- */
const hz={C:523.25,D:587.33,E:659.25,F:698.46,G:783.99,A:880,B:987.77,c:1046.5,d:1174.66,e:1318.51,f:1396.91};
const tune='G3 A1 G2 E6 G3 A1 G2 E6 d4 d2 B6 c4 c2 G6 A4 A2 c3 B1 A2 G3 A1 G2 E6 A4 A2 c3 B1 A2 G3 A1 G2 E6 d4 d2 f3 d1 B2 c6 e6 c2 G2 E2 G3 F1 D2 C12'.split(' ');
const chords={C:[261.63,329.63,392],G:[196,293.66,392],F:[174.61,261.63,349.23]}, bars='CCCCGGCCFFCCFFCCGGCCCGCC', U=.3, LEN=24*6*U;
let ac=null, audio=null, timer=0;
function ping(f,t,v){ [[1,v],[3,v*.18]].forEach(([m,g])=>{const o=ac.createOscillator(),a=ac.createGain();o.frequency.value=f*m;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.008);a.gain.exponentialRampToValueAtTime(.0004,t+1.7/m);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+1.8)}) }
function box(){
  ac=new (window.AudioContext||window.webkitAudioContext)(); let t=.15;
  tune.forEach(n=>{ping(hz[n[0]],t,.22);t+=+n.slice(1)*U});
  [...bars].forEach((b,i)=>chords[b].forEach((f,k)=>ping(f,.15+(i*6+k*2)*U,.07)));
}
function playing(on){ $('song').classList.toggle('playing',on); $('play').textContent=on?'Pause':'Play';
  document.querySelector('.vinyl').getAnimations().forEach(a=>{ if(a.animationName==='spin') a.updatePlaybackRate(on?2.5:1) }) } // the record turns faster with the music
function stop(){ clearInterval(timer); if(ac){ac.close();ac=null} if(audio){audio.pause();audio=null} playing(false); $('prog').style.width=0 }
function tick(){ clearInterval(timer); timer=setInterval(()=>{
  const p = audio ? audio.currentTime/(audio.duration||1) : ac ? ac.currentTime/(LEN+1.5) : 0;
  $('prog').style.width=Math.min(100,p*100)+'%'; if(p>=1) stop() },200) }
$('play').onclick=async()=>{
  if(videoId(D.songLink)) return $('watch').click(); // a YouTube song plays on the screen above
  const on=$('song').classList.contains('playing');
  if(on){ audio?audio.pause():ac.suspend(); clearInterval(timer); return playing(false) }
  try{ if(D.songFile){ audio=audio||new Audio(D.songFile); await audio.play() } else { if(ac) await ac.resume(); else box() } playing(true); tick() }
  catch(e){ stop(); $('play').textContent='Tap to try again' }
};

/* ---------- a song from YouTube, shown on the television ---------- */
const videoId = u => (String(u).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})(?![\w-])/)||[])[1]||'';
// YouTube only plays inside pages that are on the web. Opened as a plain file it cannot, so the screen says to use "Open my gift.bat".
const canEmbed = /^https?:$/.test(location.protocol);
// Opened as a plain file while "Open my gift.bat" is running: move to the address where the video can play.
const launcher='http://localhost:8421/';
function toLauncher(){ if(location.protocol!=='file:')return; const probe=new Image(); probe.onload=()=>location.replace(launcher+location.hash); probe.src=launcher+'images/gift.png?'+Date.now() }
addEventListener('focus',toLauncher); toLauncher();
// The YouTube player loads behind the cover as soon as the song page opens, so Play starts quickly.
let player=null, asker=0;
const tell=m=>player?.contentWindow?.postMessage(JSON.stringify(m),'*');
function loadPlayer(){
  const id=videoId(D.songLink); if(!id||!canEmbed||player) return;
  player=document.createElement('iframe'); player.title=D.songName; player.tabIndex=-1; player.className='waiting';
  player.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'; player.referrerPolicy='strict-origin-when-cross-origin';
  player.src=`https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
  player.onload=()=>tell({event:'listening',id:1}); $('screen').append(player);
}
addEventListener('message',e=>{ // the player reports whether it is really playing: 1 playing, 2 paused, 0 finished
  if(!player||e.source!==player.contentWindow) return;
  let m; try{ m=JSON.parse(e.data) }catch(_){ return }
  const now=m.event==='onStateChange'?m.info:m.info?.playerState;
  if(now===1){ clearInterval(asker); playing(true) } else if(now===2||now===0) playing(false);
});
/* ---------- background music: plays on every page except the song page ---------- */
let music=null, musicOn=true, musicPlaying=false, musicAsker=0;
const musicTell=(func,args=[])=>music?.contentWindow?.postMessage(JSON.stringify({event:'command',func,args}),'*');
const musicWanted=()=>musicOn&&location.hash!=='#song';
function musicCheck(){ // play or pause, to fit the page and the button
  if(!music) return;
  clearInterval(musicAsker); $('sound').hidden=location.hash==='#song';
  if(!musicWanted()) return musicTell('pauseVideo');
  let tries=0; const ask=()=>{ music.contentWindow?.postMessage('{"event":"listening","id":2}','*'); musicTell('setVolume',[45]); musicTell('playVideo'); if(++tries>40) clearInterval(musicAsker) };
  musicAsker=setInterval(ask,500); ask();
}
if(canEmbed&&videoId(D.musicLink||'')){
  const id=videoId(D.musicLink);
  music=document.createElement('iframe'); music.id='music'; music.title='Background music'; music.tabIndex=-1; music.setAttribute('aria-hidden','true');
  music.allow='autoplay; encrypted-media'; music.referrerPolicy='strict-origin-when-cross-origin';
  music.src=`https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&playsinline=1&controls=0&loop=1&playlist=${id}&origin=${encodeURIComponent(location.origin)}`;
  music.onload=musicCheck; document.body.append(music); $('sound').hidden=location.hash==='#song';
  addEventListener('message',e=>{
    if(e.source!==music.contentWindow) return;
    let m; try{ m=JSON.parse(e.data) }catch(_){ return }
    const now=m.event==='onStateChange'?m.info:m.info?.playerState; if(now===undefined||now===null) return;
    musicPlaying=now===1; if(now!==1) return;
    clearInterval(musicAsker); if(!musicWanted()) musicTell('pauseVideo');
  });
  addEventListener('hashchange',musicCheck);
  // browsers keep a page silent until the first click, tap or key, so the music starts there at the latest
  for(const n of ['click','keydown']) addEventListener(n,e=>{ if(!musicPlaying&&musicWanted()&&!e.target.closest?.('#sound')) musicCheck() });
  $('sound').onclick=()=>{ musicOn=!musicOn; $('sound').setAttribute('aria-pressed',musicOn); musicCheck() };
}
function songScreen(){
  const id=videoId(D.songLink), web=!id&&/^https?:\/\//.test(D.songLink); // a YouTube song never leaves this page
  clearInterval(asker); player?.remove(); player=null; $('watch').hidden=false; $('screen').querySelector('p')?.remove();
  $('screen').style.backgroundImage=(id?`url("https://i.ytimg.com/vi/${id}/hqdefault.jpg"),`:'')+`url("${drawing(2)}")`;
  if(id){ const big=new Image(); big.onload=()=>{ if(big.width>200&&videoId(D.songLink)===id) $('screen').style.backgroundImage=`url("${big.src}")` }; big.src=`https://i.ytimg.com/vi/${id}/maxresdefault.jpg` } // sharper cover when there is one
  $('screen').querySelector('svg').style.display=id?'none':'';
  $('label').style.backgroundImage=`url("${D.photos[0].src||drawing(0)}")`;
  $('play').hidden=false; $('bar').hidden=!!id;
  $('link').hidden=!web; if(web){ $('link').href=D.songLink }
  $('watch').setAttribute('aria-label',id?'Play the video':'Play or pause the song');
}
$('watch').onclick=e=>{
  const id=videoId(D.songLink);
  if(!id){ e.preventDefault(); return $('play').click() }
  e.preventDefault();
  if(!canEmbed){ const p=document.createElement('p'); p.setAttribute('role','status'); p.textContent='To play the video, double-click “Open my gift.bat” in the gift folder, then come back to this page.'; toLauncher(); $('watch').hidden=$('play').hidden=true; $('screen').append(p); return }
  loadPlayer(); player.className=''; player.removeAttribute('tabindex'); $('watch').hidden=$('play').hidden=true;
  let tries=0; const ask=()=>{ tell({event:'listening',id:1}); tell({event:'command',func:'playVideo',args:[]}); if(++tries>40) clearInterval(asker) }; // ask until it answers
  clearInterval(asker); asker=setInterval(ask,500); ask();
};

/* ---------- letter, wishes, question ---------- */
let opening=0;
function sealLetter(){ clearTimeout(opening); const e=$('env'); e.classList.remove('open','leave'); e.style.cssText=''; e.hidden=$('lt').hidden=false; $('paper').getAnimations().forEach(a=>a.cancel()); $('paper').hidden=true }
$('env').onclick=()=>{ // the seal is pressed and stays whole, the flap swings open, the letter slides out, then it grows into the page
  const e=$('env'); if(e.classList.contains('open')) return;
  e.classList.add('open');
  opening=setTimeout(readLetter, calm?0:2300);
};
function readLetter(){
  const e=$('env'), paper=$('paper'), note=e.querySelector('.note').getBoundingClientRect(), r=e.getBoundingClientRect(), v=$('letter').getBoundingClientRect();
  $('lt').hidden=true; paper.hidden=false;
  if(calm) e.hidden=true;
  else{
    e.style.cssText=`left:${r.x-v.x}px;top:${r.y-v.y}px;width:${r.width}px`; e.classList.add('leave'); opening=setTimeout(()=>e.hidden=true,900);
    scrollTo(0,0); const p=paper.getBoundingClientRect(), s=note.width/p.width;
    paper.animate([{transform:`translate(${note.x-p.x}px,${note.y-p.y}px) scale(${s})`,clipPath:`inset(0 0 ${Math.max(0,p.height-note.height/s)}px 0)`},{transform:'none',clipPath:'inset(-70px)'}],{duration:1300,easing:'cubic-bezier(.3,.7,.2,1)'});
  }
  scrollTo(0,0); paper.focus({preventScroll:true});
}
const lans=[...document.querySelectorAll('.lan')];
function fitWishes(){ // the largest lettering that keeps each wish inside its heart
  if($('wishes').hidden) return;
  lans.forEach(b=>{ if(b.hidden) return; const s=b.querySelector('span'), end=s.lastChild; let k=1.1;
    do{ b.style.setProperty('--k',k); k-=.02 }while(k>.3 && end.offsetTop+end.offsetHeight>s.clientHeight*.8) });
}
addEventListener('resize',fitWishes); document.fonts.ready.then(fitWishes); document.fonts.addEventListener('loadingdone',fitWishes);
function wishScreen(){
  lans.forEach((b,i)=>{ const w=D.wishes[i]||'', head=document.createElement('strong'); b.hidden=!w; head.textContent=w.title||''; // a wish is a title and a text, or only a text
    b.querySelector('span').replaceChildren(document.createElement('i'),document.createElement('i'),...(w.title?[head]:[]),w.text||w,document.createElement('b')); });
  fitWishes();
}
lans.forEach(b=>b.onclick=()=>{
  b.classList.toggle('lit'); const r=b.getBoundingClientRect(), up=lans.filter(x=>!x.hidden), n=up.filter(x=>x.classList.contains('lit')).length;
  if(b.classList.contains('lit')) burst(r.x+r.width/2,r.y+r.height/2,18);
  $('lit').textContent = n===up.length ? 'All lit. Every one of them is yours.' : n ? `${n} of ${up.length} lit` : 'Tap a heart to light it';
  if(n===up.length) for(let i=0;i<3;i++) setTimeout(()=>burst(innerWidth*(.25+.25*i),innerHeight*.3,36),i*200);
});
['hug','hug2'].forEach(h=>$(h).onclick=()=>{ const r=$(h).getBoundingClientRect(); burst(r.x+r.width/2,r.y+r.height/2,24) });
$('yes').onclick=()=>{ $('ans').hidden=true; $('plan').hidden=false; $('q').textContent=D.answer; for(let i=0;i<4;i++)setTimeout(()=>burst(innerWidth*(.2+.2*i),innerHeight*.35,40),i*220) };
// The No button runs away from the cursor or finger to a free place on the screen, so it can never be chosen.
const no=$('no'); let noX=0, noY=0;
function runAway(px,py){
  const r=no.getBoundingClientRect(), gap=14, keep=['yes','q','back'].map(i=>$(i).getBoundingClientRect());
  let best=null, far=-1;
  for(let i=0;i<60;i++){
    const x=gap+Math.random()*(innerWidth-r.width-gap*2), y=gap+Math.random()*(innerHeight-r.height-gap*2);
    if(keep.some(k=>x<k.right+gap&&x+r.width>k.left-gap&&y<k.bottom+gap&&y+r.height>k.top-gap)) continue;
    const d=Math.hypot(x+r.width/2-px,y+r.height/2-py), score=d>200?1e4-Math.hypot(x-r.left,y-r.top):d; // a short run, but well away from the cursor
    if(score>far){ far=score; best=[x,y] }
  }
  if(!best) return;
  const m=new DOMMatrix(getComputedStyle(no).transform); // where it is now, even in the middle of a run
  noX=m.e+best[0]-r.left; noY=m.f+best[1]-r.top; no.style.transform=`translate(${noX}px,${noY}px)`;
}
$('date').addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||$('ticket').hidden||$('ans').hidden) return;
  const r=no.getBoundingClientRect(), dx=Math.max(r.left-e.clientX,0,e.clientX-r.right), dy=Math.max(r.top-e.clientY,0,e.clientY-r.bottom);
  if(Math.hypot(dx,dy)<60) runAway(e.clientX,e.clientY);
});
no.onpointerdown=e=>{ e.preventDefault(); runAway(e.clientX,e.clientY) };
no.onclick=e=>{ if(!e.detail){ const r=no.getBoundingClientRect(); runAway(r.x,r.y) } }; // keyboard
addEventListener('resize',()=>no.style.transform='');

/* ---------- put the words on the page ---------- */
function fill(){
  document.querySelectorAll('[data-t]').forEach(e=>e.textContent=D[e.dataset.t]);
  $('orns').replaceChildren(...D.photos.slice(0,spots.length).map((p,i)=>{const b=document.createElement('button');b.className='orn';b.style.left=spots[i][0]+'%';b.style.top=spots[i][1]+'%';b.style.backgroundImage=`url("${p.src||drawing(i)}")`;b.setAttribute('aria-label',p.caption);b.onclick=()=>fromTree(i);return b}));
  document.querySelectorAll('.camshot').forEach(i=>i.setAttribute('href', D.photos[0].src||drawing(0))); // your first photo shows on the camera
  songScreen(); wishScreen();
  reel.replaceChildren(...D.photos.map((p,i)=>{ const im=new Image(); im.onload=shape; im.src=p.src||drawing(i); im.alt=p.caption; return im }));
  photo(0);
}

/* ---------- falling snow and sparks ---------- */
const cv=$('snow'), g=cv.getContext('2d'); let sparks=[], W,H, storm=0; // storm goes from 0 to 1 when the snow globe is shaken
const size=()=>{const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)};
size(); addEventListener('resize',size);
const flakes=Array.from({length:680},()=>({x:Math.random(),y:Math.random(),r:1+Math.random()*2.6,s:.0005+Math.random()*.0011,p:Math.random()*6}));
function burst(x,y,n){ if(calm)return; for(let i=0;i<n;i++){const a=Math.random()*6.28,v=2+Math.random()*7;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-4,l:1,c:hues[i%6],r:3+Math.random()*4})} }
const sp=new Path2D(star); let old=0;
/* ---------- catch the snow: move the mouse (or a finger) over the flakes, or scroll to catch many at once ---------- */
const hand={x:0,y:0,far:true,moved:-9999}; let shown=0; // shown is how many flakes fall on this page
const flakeAt=(f,now)=>[f.x*W+Math.sin(now/1400+f.p)*14, f.y*H];
function catchSnow(x,y,reach){
  const ax=hand.far?x:hand.x, ay=hand.far?y:hand.y, dx=x-ax, dy=y-ay, len=dx*dx+dy*dy; hand.x=x; hand.y=y; hand.far=false; hand.moved=performance.now();
  flakes.forEach((f,i)=>{ if(i>=shown||f.caught) return; const [fx,fy]=flakeAt(f,old), t=len?Math.max(0,Math.min(1,((fx-ax)*dx+(fy-ay)*dy)/len)):0; // nearest point on the path of the mouse
    if(Math.hypot(fx-ax-t*dx,fy-ay-t*dy)<reach){ f.caught=1; f.back=hand.moved+1500+Math.random()*5000 } });
  if(calm){ requestAnimationFrame(frame); clearTimeout(refill); refill=setTimeout(()=>{ freshSnow(); requestAnimationFrame(frame) },3000) }
}
let refill=0;
/* the snow on the television: brushed off by the mouse, it builds up again once left alone, and gets deeper with time */
const drift=document.querySelector('.drift'); let pile=1, brushed=0;
function snowOnTv(now,k){
  const r=drift.parentNode.getBoundingClientRect(); if(!r.width) return;
  const over=!hand.far&&hand.x>r.left-6&&hand.x<r.right+6&&hand.y>r.top-14-16*pile&&hand.y<r.top+24;
  if(over){ if(!brushed&&pile>.08) drift.classList.add('swept'); brushed=now; return }
  if(brushed){ if(now-brushed<1300) return; brushed=0; pile=0; drift.classList.remove('swept') } // fallen off, so it starts again from nothing
  pile=Math.min(2.1,pile+k*(pile<1?.0028:.0015)); drift.style.setProperty('--pile',pile.toFixed(3)); // about 6 seconds to cover the frame, then slowly deeper
}
function freshSnow(){ flakes.forEach(f=>{f.caught=0;f.grow=1}); drift.classList.remove('swept'); pile=1; brushed=0; drift.style.setProperty('--pile',1) } // each page starts with new snow
addEventListener('pointermove',e=>catchSnow(e.clientX,e.clientY,e.pointerType==='touch'?46:34),{passive:true});
addEventListener('pointerdown',e=>{ hand.far=true; catchSnow(e.clientX,e.clientY,46) },{passive:true});
document.documentElement.addEventListener('pointerleave',()=>hand.far=true);
for(const n of['pointerup','pointercancel']) addEventListener(n,e=>{ if(e.pointerType==='touch') hand.far=true });
addEventListener('wheel',e=>catchSnow(e.clientX,e.clientY,130),{passive:true});
function frame(now){
  const k=Math.min(3,(now-old)/16.7||1); if(!calm) snowOnTv(now,k); old=now; g.clearRect(0,0,W,H); g.fillStyle=$('letter').hidden?'#fff':'#e3a3aa'; g.globalAlpha=.8; // rose snow, to show on the white page
  const calmSnow=!$('home').hidden?260:!$('song').hidden?400:!$('wishes').hidden?680:!$('date').hidden?460:90; // heavier snow on most pages, heaviest behind the wishes
  shown=calmSnow+(flakes.length-calmSnow)*storm;
  flakes.forEach((f,i)=>{if(i>=shown)return;
    if(f.caught){ if(calm) f.caught=0.001; if(f.caught<.02){ if(!calm&&now>f.back&&now-hand.moved>1200){ f.caught=0; f.grow=0; f.x=Math.random(); f.y=Math.random()*.8-.02 } return } // left alone, it comes back
      // caught: it flies to the hand and melts
      const [x,y]=flakeAt(f,now), c=f.caught; f.caught=Math.max(.001,c-.06*k); g.beginPath(); g.arc(hand.x+(x-hand.x)*c,hand.y+(y-hand.y)*c,f.r*(.4+c),0,7); g.fill(); return }
    f.y+=f.s*k*(1+storm*5);f.x=(f.x+storm*.004*k)%1;if(f.y>1.02){f.y=-.02;f.x=Math.random()}g.beginPath();f.grow=Math.min(1,(f.grow??1)+.02*k);g.arc(f.x*W+Math.sin(now/1400+f.p)*14,f.y*H,f.r*f.grow,0,7);g.fill()});
  sparks=sparks.filter(s=>s.l>0); sparks.forEach(s=>{s.x+=s.vx*k;s.y+=s.vy*k;s.vy+=.16*k;s.l-=.014*k;g.save();g.globalAlpha=Math.max(0,s.l);g.fillStyle=s.c;g.translate(s.x,s.y);g.rotate(s.l*6);g.scale(s.r/14,s.r/14);g.fill(sp);g.restore()});
  if(!calm) requestAnimationFrame(frame);
}

/* ---------- the snow globe: drag it, tap it, or shake the phone ---------- */
// Everything here is measured in the pixels of snow-glob.jpg. The glass is an oval; the snow lies near its bottom.
const fc=$('flurry').getContext('2d'), glass={x:372,y:345,a:305,b:299}, grains=[];
const globePic=new Image(); globePic.src='images/snow-glob.jpg'; // fetched early, so the globe is ready when the page opens
let loop=0, last=0, lean=0, pull=null, wobble=0, wantPhone=true;
for(let i=0;i<1700;i++){ const q=Math.sqrt(Math.random())*(Math.random()<.5?-1:1), x=372+q*215; grains.push({x,y:0,vx:0,vy:0,r:1+Math.random()**2*4.6,o:.55+Math.random()*.45,p:Math.random()*6.3,rest:true,floor:530+(1-q*q)*42*Math.random(),wait:Math.random()*900}) }
grains.forEach(f=>f.y=f.floor);
function shake(power,push=0){ // power 0 to 1, push is the sideways speed of the hand
  if(calm) return ask();
  storm=Math.min(1,storm+power);
  grains.forEach(f=>{ if(f.rest&&Math.random()>power*1.6) return; f.rest=false; const a=Math.random()*6.28, v=Math.random()*15*(.35+power); f.vx+=Math.cos(a)*v-push*.25; f.vy+=Math.sin(a)*v*.7-Math.random()*17*(.3+power) });
  if(storm>.55) ask();
}
let asking=0;
function ask(){ if(asking||!$('ticket').hidden) return; asking=setTimeout(()=>{ asking=0; $('ticket').hidden=false; $('date').classList.add('asked'); $('hint').textContent='Shake it again' }, calm?0:2200) }
function openGlobe(){ cancelAnimationFrame(loop); last=0; loop=requestAnimationFrame(flurry) }
function flurry(now){
  if($('date').hidden){ storm=0; return }
  const k=last?Math.min(2.5,(now-last)/16.7):1; last=now;
  storm=Math.max(0,storm-.0026*k);
  fc.setTransform(1,0,0,1,0,0); fc.clearRect(0,0,640,690); if(!globePic.complete){ loop=requestAnimationFrame(flurry); return } fc.translate(-52,-30);
  fc.save(); fc.beginPath(); fc.ellipse(glass.x,glass.y,glass.a,glass.b,0,0,7); fc.clip();
  if(storm>.02){ fc.fillStyle='rgba(255,250,240,'+storm*.5+')'; fc.fillRect(50,30,645,545) }
  fc.fillStyle='#fff';
  grains.forEach((f,i)=>{
    if(f.rest){ // a few flakes always drift down, the others wait for a shake
      if(i<70&&!calm&&(f.wait-=k)<0){ f.wait=200+Math.random()*700; f.rest=false; f.x=180+Math.random()*390; f.y=85+Math.random()*40; f.vx=f.vy=0 }
    }else{
      const t=now/700+f.p;
      f.vx+=(Math.sin(t+f.y/60)*(.05+storm*.42)+lean*.02)*k; f.vy+=(.035+f.r*.012+Math.cos(t*1.3+f.x/70)*storm*.34)*k;
      const drag=Math.pow(.955,k); f.vx*=drag; f.vy*=drag; f.x+=f.vx*k; f.y+=f.vy*k;
      const dx=(f.x-glass.x)/glass.a, dy=(f.y-glass.y)/glass.b, d=Math.hypot(dx,dy);
      if(d>.985){ f.x=glass.x+dx/d*.98*glass.a; f.y=glass.y+dy/d*.98*glass.b; f.vx=-f.vx*.4-dx; f.vy=-f.vy*.4-dy }
      if(f.y>f.floor){ f.y=f.floor; if(storm>.3){ f.vy=-Math.random()*9*storm } else { f.rest=true; f.vx=f.vy=0; f.x=Math.max(165,Math.min(580,f.x)) } }
    }
    fc.globalAlpha=f.rest?f.o*.5:f.o; fc.beginPath(); fc.arc(f.x,f.y,f.r,0,7); fc.fill();
  });
  fc.restore();
  // the globe follows the hand, then swings back
  if(wobble>0) wobble=Math.max(0,wobble-.018*k);
  if(!pull) lean*=Math.pow(.82,k);
  const w=Math.sin(now/38)*wobble*15; $('globe').style.transform='translateX('+(lean+w)+'px) rotate('+(lean*.16+w*.45)+'deg)';
  if(!calm) loop=requestAnimationFrame(flurry);
}
$('globe').onpointerdown=e=>{ pull={x:e.clientX,at:e.clientX,far:0}; try{ $('globe').setPointerCapture(e.pointerId) }catch(_){} };
$('globe').onpointermove=e=>{ if(!pull)return; const step=e.clientX-pull.at; pull.at=e.clientX; pull.far+=Math.abs(step); lean=Math.max(-70,Math.min(70,e.clientX-pull.x)); if(Math.abs(step)>3) shake(Math.min(.12,Math.abs(step)/260),step) };
$('globe').onpointerup=$('globe').onpointercancel=()=>{ const far=pull?pull.far:0; pull=null; $('globe').dataset.dragged=far>12?'1':'' };
$('globe').onclick=()=>{
  if(wantPhone&&window.DeviceMotionEvent&&DeviceMotionEvent.requestPermission){ wantPhone=false; DeviceMotionEvent.requestPermission().catch(()=>{}) } // iPhones ask before a page may feel movement
  if($('globe').dataset.dragged){ $('globe').dataset.dragged=''; return }
  wobble=1; shake(.8);
};
let feel=null;
addEventListener('devicemotion',e=>{ const a=e.accelerationIncludingGravity; if($('date').hidden||!a||a.x===null) return; if(feel){ const j=Math.abs(a.x-feel.x)+Math.abs(a.y-feel.y)+Math.abs(a.z-feel.z); if(j>14){ wobble=Math.max(wobble,.5); shake(Math.min(.3,j/90),(a.x-feel.x)*2) } } feel={x:a.x,y:a.y,z:a.z} });

fill(); show(); requestAnimationFrame(frame);
}
