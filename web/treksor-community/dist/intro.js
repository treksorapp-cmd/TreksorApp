'use strict';
(() => {
  const slides = [
    {eyebrow:'01 / THE IDEA',title:'One app. A stronger direction.',copy:'Treksor connects your training, daily habits, mindset and personal goals. Less jumping between apps. More clarity about what to do next.',tags:['TRAIN','REFLECT','PROGRESS']},
    {eyebrow:'02 / THE METHOD',title:'Four pillars. One connected journey.',copy:'Body for workouts and movement. Mind for reflection. Balance for mindful routines. Purpose for goals that matter to you.',tags:['BODY','MIND','BALANCE','PURPOSE']},
    {eyebrow:'03 / EVERY DAY',title:'Build your rhythm. See your progress.',copy:'Plan your next action, record what you complete and review your activity over time. Connect with people who share your direction.',tags:['DAILY ACTIONS','APPLE HEALTH IMPORT','COMMUNITY']}
  ];
  const seenKey='treksor-intro-v1';
  let index=0, previousFocus=null;
  const host=document.createElement('div');
  host.id='treksor-intro';
  host.className='treksor-intro';
  host.hidden=true;
  host.innerHTML='<div class="intro-backdrop"></div><section class="intro-panel" role="dialog" aria-modal="true" aria-labelledby="intro-title"><div class="intro-top"><span class="intro-brand">TREKSOR <i>· THE METHOD</i></span><button type="button" class="intro-skip" data-intro="close" aria-label="Skip introduction">Skip <span aria-hidden="true">×</span></button></div><div class="intro-content" aria-live="polite"><div class="intro-art"><div class="intro-ring"><span>TR</span></div><span class="intro-art-caption">BUILT WITH PURPOSE</span></div><div class="intro-copy"><span class="intro-eyebrow" id="intro-eyebrow"></span><h2 id="intro-title"></h2><p id="intro-description"></p><div class="intro-tags" id="intro-tags"></div></div></div><div class="intro-bottom"><div class="intro-dots" aria-label="Introduction progress"></div><div class="intro-controls"><button type="button" class="intro-back" data-intro="back">Back</button><button type="button" class="intro-next" data-intro="next">Continue <span aria-hidden="true">→</span></button></div></div></section>';
  function draw(){
    const item=slides[index];
    host.querySelector('#intro-eyebrow').textContent=item.eyebrow;
    host.querySelector('#intro-title').textContent=item.title;
    host.querySelector('#intro-description').textContent=item.copy;
    host.querySelector('#intro-tags').replaceChildren(...item.tags.map(t=>{const el=document.createElement('span');el.textContent=t;return el}));
    host.querySelector('.intro-dots').innerHTML=slides.map((_,i)=>'<button type="button" data-intro-step="'+i+'" aria-label="Go to introduction slide '+(i+1)+'" aria-current="'+(i===index?'step':'false')+'" class="'+(i===index?'active':'')+'"></button>').join('');
    host.querySelector('.intro-back').disabled=index===0;
    host.querySelector('.intro-next').innerHTML=index===slides.length-1?'Explore Treksor <span aria-hidden="true">→</span>':'Continue <span aria-hidden="true">→</span>';
  }
  function close(){host.hidden=true;document.body.classList.remove('intro-open');try{sessionStorage.setItem(seenKey,'1')}catch(_){};previousFocus?.focus?.()}
  function open(){previousFocus=document.activeElement;index=0;draw();host.hidden=false;document.body.classList.add('intro-open');host.querySelector('.intro-next').focus()}
  host.addEventListener('click',e=>{
    const button=e.target.closest('[data-intro],[data-intro-step]');if(!button)return;
    if(button.hasAttribute('data-intro-step')){index=Number(button.dataset.introStep);draw();return}
    const action=button.dataset.intro;
    if(action==='close')close();
    else if(action==='back'){index=Math.max(0,index-1);draw()}
    else if(action==='next'){if(index===slides.length-1)close();else{index++;draw()}}
  });
  document.addEventListener('keydown',e=>{
    if(host.hidden)return;
    if(e.key==='Escape'){e.preventDefault();close()}
    if(e.key==='ArrowRight'){index=Math.min(slides.length-1,index+1);draw()}
    if(e.key==='ArrowLeft'){index=Math.max(0,index-1);draw()}
    if(e.key==='Tab'){const controls=[...host.querySelectorAll('button:not(:disabled)')];const first=controls[0],last=controls[controls.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
  });
  document.addEventListener('DOMContentLoaded',()=>{
    document.body.append(host);
    const replay=document.createElement('button');replay.type='button';replay.className='intro-replay';replay.textContent='What is Treksor?';replay.addEventListener('click',open);
    document.querySelector('footer')?.prepend(replay);
    let seen=false;try{seen=sessionStorage.getItem(seenKey)==='1'}catch(_){}
    if(!seen && (!location.hash || location.hash==='#/'))open();
  });
})();