'use strict';
(() => {
  const slides = [
    {tag:'01 / THE IDEA',title:'More than a workout.',accent:'A method for your life.',body:'Treksor brings training, wellbeing, habits and direction together. One place to build a stronger everyday routine.',chips:['BODY','MIND','BALANCE','PURPOSE']},
    {tag:'02 / YOUR DAILY PRACTICE',title:'Small actions.',accent:'Real momentum.',body:'Plan a workout, take a moment to reflect and record the steps that matter. Progress starts with showing up.',chips:['TRAIN','REFLECT','TRACK']},
    {tag:'03 / YOUR JOURNEY',title:'Your progress.',accent:'Your direction.',body:'Review your activity over time, explore your community and make your next step count. Your pace. Your method.',chips:['PROGRESS','COMMUNITY','GROWTH']}
  ];
  const $ = id => document.getElementById(id);
  const intro = $('treksor-intro');
  let current = 0;
  let previousFocus = null;
  const key = 'treksor-intro-v1';
  function paint() {
    const item = slides[current];
    $('treksor-intro-content').innerHTML = '<div class="treksor-intro-tag">'+item.tag+'</div><h2>'+item.title+'<br><em>'+item.accent+'</em></h2><p>'+item.body+'</p><div class="treksor-intro-chips">'+item.chips.map(c=>'<span>'+c+'</span>').join('')+'</div>';
    $('treksor-intro-count').textContent = String(current+1).padStart(2,'0')+' / 03';
    $('treksor-intro-dots').innerHTML = slides.map((_,i)=>'<span class="'+(i===current?'active':'')+'"></span>').join('');
    $('treksor-intro-next').textContent = current===2?'Explore Treksor →':'Continue →';
  }
  function close() {
    intro.hidden=true;intro.setAttribute('aria-hidden','true');document.body.classList.remove('treksor-intro-open');
    try {localStorage.setItem(key,'1')}catch(_){}
    if(previousFocus && previousFocus.isConnected)previousFocus.focus();
  }
  function open() {
    if(location.hash && location.hash!=='#/' && location.hash!=='#')return;
    try {if(localStorage.getItem(key)==='1')return}catch(_){}
    previousFocus=document.activeElement;
    paint();intro.hidden=false;intro.setAttribute('aria-hidden','false');document.body.classList.add('treksor-intro-open');$('treksor-intro-next').focus();
  }
  $('treksor-intro-skip').addEventListener('click',close);
  $('treksor-intro-next').addEventListener('click',()=>{if(current===slides.length-1)close();else {current++;paint()}});
  intro.addEventListener('keydown',event=>{
    if(event.key==='Escape'){close();return}
    if(event.key==='ArrowRight'&&current<2){current++;paint()}
    if(event.key==='ArrowLeft'&&current>0){current--;paint()}
    if(event.key==='Tab'){
      const controls=[$('treksor-intro-skip'),$('treksor-intro-next')];
      if(event.shiftKey&&document.activeElement===controls[0]){event.preventDefault();controls[1].focus()}
      else if(!event.shiftKey&&document.activeElement===controls[1]){event.preventDefault();controls[0].focus()}
    }
  });
  // Only render a scannable App Store QR once a verified official listing URL is configured.
  function renderStoreLink(){
    const link=window.TREKSOR_APP_STORE_URL;
    if(typeof link!=='string'||!/^https:\/\/apps\.apple\.com\/[a-z]{2}\//i.test(link))return;
    const card=$('treksor-ios-qr'),cta=$('treksor-ios-link'),status=$('treksor-ios-status');
    if(!card||!cta||!status||card.querySelector('img'))return;
    const img=document.createElement('img');
    img.src='https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data='+encodeURIComponent(link);
    img.alt='Scan to open Treksor on the App Store';img.loading='lazy';img.width=160;img.height=160;
    card.replaceChildren(img);cta.href=link;cta.textContent='View on the App Store ↗';cta.target='_blank';cta.rel='noopener noreferrer';status.textContent='Scan with your iPhone camera or open the official listing.';
  }
  document.addEventListener('click',event=>{const target=event.target.closest('[data-treksor-download]');if(target){event.preventDefault();document.getElementById('download')?.scrollIntoView({behavior:'smooth'})}});
  document.addEventListener('DOMContentLoaded',()=>{open();renderStoreLink();new MutationObserver(renderStoreLink).observe($('main'),{childList:true})});
})();