export {createTutorialContext} from './tutorial-state.mjs';
export function mountTutorial(context,{title,begin,steps}){
 const replay=document.querySelector('#tutorial-replay');replay?.addEventListener('click',()=>location.assign(context.replay()));if(!context.practice)return;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const root=document.createElement('div');root.id='tutorial-root';root.innerHTML='<div class="tour-shade" data-side="top"></div><div class="tour-shade" data-side="left"></div><div class="tour-shade" data-side="right"></div><div class="tour-shade" data-side="bottom"></div><div id="tour-ring" aria-hidden="true"></div><section id="tour-card" role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-describedby="tour-copy"><div class="tour-top"><span id="tour-progress"></span><button id="tour-skip">건너뛰기</button></div><h2 id="tour-title" tabindex="-1"></h2><p id="tour-copy"></p><p id="tour-status" aria-live="polite"></p><div class="tour-actions"><button id="tour-reset">연습 다시</button><button id="tour-next">같이 해보기 →</button></div><small>연습은 점수·학습 기록에 저장되지 않아요.</small></section>';document.body.append(root);document.body.classList.add('tutorial-active');
 const q=s=>root.querySelector(s),card=q('#tour-card'),next=q('#tour-next');let index=-1,timer,finished=false,lastReady=null,lastTarget=null;
 const step=()=>steps[index];const nodes=s=>s?(Array.isArray(s)?s:[s]).flatMap(selector=>[...document.querySelectorAll(selector)]):[];
 const allowed=target=>root.contains(target)||nodes(step()?.allow).some(el=>el===target||el.contains(target));
 function leave(status){if(finished)return;finished=true;clearInterval(timer);document.removeEventListener('click',guard,true);document.removeEventListener('submit',guardSubmit,true);document.removeEventListener('keydown',keys,true);const next=context.finish(status);if(next===location.href)location.reload();else location.replace(next);}
 function guard(e){let done=false;try{done=Boolean(step()?.ready?.());}catch{}if(!root.contains(e.target)&&done&&e.target.closest('button')){e.preventDefault();e.stopImmediatePropagation();return;}if(!allowed(e.target)){e.preventDefault();e.stopImmediatePropagation();}}
 function guardSubmit(e){if(!allowed(e.submitter||e.target)){e.preventDefault();e.stopImmediatePropagation();}}
 const focusables=()=>[...new Set([...nodes(step()?.allow).flatMap(n=>[n,...n.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')]),...card.querySelectorAll('button')])].filter(n=>n.matches('button,input,select,textarea,a[href],[tabindex]')&&!n.disabled&&n.getClientRects().length);
 function keys(e){if(e.key==='Escape'){e.preventDefault();leave('skipped');return;}if(e.key==='Tab'){const f=focusables();if(!f.length)return;let i=f.indexOf(document.activeElement);i=(i+(e.shiftKey?-1:1)+f.length)%f.length;e.preventDefault();f[i].focus();return;}if(!allowed(e.target)){e.preventDefault();e.stopImmediatePropagation();}}
 function box(){const selectors=[...new Set([].concat(step()?.target||[],step()?.allow||[]))];const rects=nodes(selectors).map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height);if(!rects.length)return null;return {left:Math.min(...rects.map(r=>r.left)),top:Math.min(...rects.map(r=>r.top)),right:Math.max(...rects.map(r=>r.right)),bottom:Math.max(...rects.map(r=>r.bottom))};}
 function position(scroll=false){if(finished)return;const vv=window.visualViewport,w=document.documentElement.clientWidth,h=vv?.height||innerHeight,offset=vv?.offsetTop||0,cardH=card.getBoundingClientRect().height;card.style.top=Math.max(offset+8,offset+h-cardH-12)+'px';card.style.left=Math.max(8,w-Math.min(360,w-24)-16)+'px';let r=box();if(scroll&&r){const available=Math.max(90,h-cardH-40),center=(r.top+r.bottom)/2;window.scrollBy({top:center-(offset+available/2+12),behavior:'instant'});r=box();}const bottomLimit=offset+h-cardH-24;let b=r?{x:Math.max(6,r.left-7),y:Math.max(offset+6,r.top-7),right:Math.min(w-6,r.right+7),bottom:Math.min(bottomLimit,r.bottom+7)}:null;if(b&&(b.bottom<=b.y||b.right<=b.x))b=null;
 const set=(el,x,y,width,height)=>Object.assign(el.style,{left:x+'px',top:y+'px',width:Math.max(0,width)+'px',height:Math.max(0,height)+'px'});const ring=q('#tour-ring');ring.hidden=!b;if(b){set(ring,b.x,b.y,b.right-b.x,b.bottom-b.y);set(q('[data-side=top]'),0,0,w,b.y);set(q('[data-side=left]'),0,b.y,b.x,b.bottom-b.y);set(q('[data-side=right]'),b.right,b.y,w-b.right,b.bottom-b.y);set(q('[data-side=bottom]'),0,b.bottom,w,innerHeight-b.bottom);}else{set(q('[data-side=top]'),0,0,w,innerHeight);for(const s of ['left','right','bottom'])set(q('[data-side='+s+']'),0,0,0,0);} }

 const playable=steps.map((s,i)=>i).filter(i=>typeof steps[i].ready==='function'&&[].concat(steps[i].allow||[]).some(Boolean));
 const notes=document.createElement('details');
 const caption=document.createElement('summary');caption.textContent='목표·규칙 보기';
 const noteBody=document.createElement('p');notes.append(caption,noteBody);
 q('#tour-copy').after(notes);
 for(const shade of root.querySelectorAll('.tour-shade'))shade.style.pointerEvents='none';
 const guardPointer=e=>{if(!allowed(e.target))e.stopImmediatePropagation()};
 document.addEventListener('pointerdown',guardPointer,true);
 next.hidden=true;next.style.display='none';
 let resultTimer=null, advancing=false;
 const paintCopy=(el,value)=>{el.textContent=value};
 function refresh(){
   if(finished||advancing||index<0||!playable.includes(index))return;
   let ready=false;try{ready=Boolean(step().ready())}catch{}
   root.dataset.ready=String(ready);
   if(ready){advance();return}
   const target=nodes(step().target)[0];
   if(target!==lastTarget){lastTarget=target;position()}
 }
 function advance(){
   advancing=true;
   const i=playable.indexOf(index),nextIndex=playable[i+1];
   if(nextIndex!==undefined){index=nextIndex;show();return}
   const ending=steps.slice(index+1).at(-1);
   q('#tour-title').textContent=ending?.title||'첫 연습 성공!';
   paintCopy(q('#tour-copy'),'잠시 후 본 게임이 열려요.');
   q('#tour-status').textContent='연습을 마쳤어요.';
   notes.hidden=true;
   root.dataset.ready='true';
   root.dataset.step='complete';
   position();
   resultTimer=setTimeout(()=>leave('completed'),1500);
 }
 function show(){
   const s=step(),seq=playable.indexOf(index),prev=playable[seq-1]??-1;
   const context=steps.slice(prev+1,index).map(x=>x.body).filter(Boolean);
   const goals=steps.slice(0,playable[0]).map(x=>x.body).filter(Boolean);
   const extra=[...new Set([...goals,...context])].join(' ');
   root.dataset.step=String(index);
   q('#tour-progress').textContent='연습 · '+(seq+1)+' / '+playable.length;
   q('#tour-title').textContent=s.title;
   paintCopy(q('#tour-copy'),s.body);
   notes.open=false;notes.hidden=!extra;
   if(extra)paintCopy(noteBody,extra);
   q('#tour-status').textContent='';
   lastTarget=nodes(s.target)[0];
   root.dataset.ready='false';
   q('#tour-title').focus({preventScroll:true});
   position(true);
   const pr=card.getBoundingClientRect();
   const hit=nodes(s.allow).some(el=>{const r=el.getBoundingClientRect();return r.width&&r.height&&r.left<pr.right&&r.right>pr.left&&r.top<pr.bottom&&r.bottom>pr.top});
   if(hit){const top=(window.visualViewport?.offsetTop||0)+8;if(!nodes(s.allow).some(el=>{const r=el.getBoundingClientRect();return r.width&&r.height&&r.left<pr.right&&r.right>pr.left&&r.top<top+pr.height&&r.bottom>top}))card.style.top=top+'px';}
   advancing=false;
 }
 function start(){
   clearTimeout(resultTimer);
   if(!playable.length){leave('skipped');return}
   begin();
   document.querySelectorAll('dialog[open]').forEach(d=>d.close());
   index=playable[0];show();
 }
 q('#tour-skip').onclick=()=>leave('skipped');
 q('#tour-reset').onclick=start;
 notes.addEventListener('toggle',()=>position());
  document.addEventListener('click',guard,true);document.addEventListener('submit',guardSubmit,true);document.addEventListener('keydown',keys,true);window.addEventListener('resize',()=>position());window.addEventListener('scroll',()=>position(),{passive:true});window.visualViewport?.addEventListener('resize',()=>position());window.visualViewport?.addEventListener('scroll',()=>position());timer=setInterval(refresh,100);queueMicrotask(start);
}
