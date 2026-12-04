(function(){
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var fmt=function(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽'};

/* меню на телефоне */
var nav=$('nav');
$('.burger')&&$('.burger').addEventListener('click',function(){nav.classList.toggle('open')});
$$('.dd>button').forEach(function(b){b.addEventListener('click',function(){if(innerWidth<=1000)b.parentNode.classList.toggle('open')})});
$$('.menu a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('open')})});

/* телефон: разделы услуг закрыты, абонементы — первые 5 и кнопка «показать все» */
if(innerWidth<=700){
 $$('.cat.open').forEach(function(c){c.classList.remove('open');var b=$('button',c);b&&b.setAttribute('aria-expanded','false')});
 var ar=$$('.abon tbody tr');
 if(ar.length>5){ar.slice(5).forEach(function(r){r.classList.add('more-hide')});
  var mb=document.createElement('button');mb.type='button';mb.className='btn o sm abon-more';mb.textContent='Показать все абонементы ('+ar.length+')';
  $('.abon').insertAdjacentElement('afterend',mb);
  mb.addEventListener('click',function(){ar.forEach(function(r){r.classList.remove('more-hide')});mb.style.display='none';window.ScrollTrigger&&ScrollTrigger.refresh()})}
}
/* разделы услуг */
$$('.cat>button').forEach(function(b){b.addEventListener('click',function(){var c=b.parentNode;c.classList.toggle('open');b.setAttribute('aria-expanded',c.classList.contains('open'))})});

/* motion: строки заголовка, появления при прокрутке */
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(window.gsap&&window.ScrollTrigger&&!reduce){
 gsap.registerPlugin(ScrollTrigger);
 gsap.from('h1 .ln>span',{yPercent:115,duration:1.25,ease:'power4.out',stagger:.12,delay:.1});
 gsap.from('.hero .lead,.hero .btns,.hero .facts>div,.svc .txt,.svc .prices,.svc .btns',{opacity:0,y:18,duration:.9,stagger:.07,delay:.5,ease:'power2.out'});
 gsap.from('.hero .ph,.svc .ph',{clipPath:'inset(100% 0 0 0)',duration:1.4,ease:'power3.inOut'});
 gsap.to('.hero .ph img',{yPercent:8,scale:1.06,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
 var items=$$('section h2,section>.sub,section>.cap,.info>*,.cats>.cat,.why>div,.team>div,.revs>div,.abon tbody tr,.sgrid>*,.where>*,.rel .row,.strip img');
 gsap.set(items,{opacity:0,y:26});
 ScrollTrigger.batch(items,{start:'top 92%',once:true,onEnter:function(b){gsap.to(b,{opacity:1,y:0,duration:.85,ease:'power2.out',stagger:.08,overwrite:true})}});
 $$('.facts b').forEach(function(b){var m=b.textContent.match(/^(\D*)(\d+)(,\d)?(.*)$/);if(!m)return;var n=+m[2],o={v:0};if(n>999)return;
  gsap.to(o,{v:n,duration:1.4,ease:'power2.out',scrollTrigger:{trigger:b,start:'top 95%',once:true},onUpdate:function(){b.textContent=m[1]+Math.round(o.v)+(m[3]||'')+m[4]}})});
}
/* сертификат наклоняется за курсором */
var card=$('.card');
if(card&&!reduce&&matchMedia('(hover:hover)').matches){
 card.addEventListener('pointermove',function(e){var b=card.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;
  card.style.transform='perspective(900px) rotateY('+(x*10)+'deg) rotateX('+(-y*8)+'deg) translateZ(0)'});
 card.addEventListener('pointerleave',function(){card.style.transform=''});
}

/* сертификаты: витрина, покупка — в онлайн-продаже YCLIENTS студии */
var S=$('#sertForm');if(!S)return;
var progs=$$('#progs .chip'),sums=$$('#sums .chip'),pay=$('#pay');
var st={mode:'prog',cur:progs[0]};
/* пришли со страницы услуги: ?p=номер программы или ?s=номинал */
var q=new URLSearchParams(location.search),qp=q.get('p'),qs=q.get('s');
if(qp&&progs[+qp])st.cur=progs[+qp];
else if(qs){var f=sums.filter(function(c){return c.getAttribute('data-s')===qs})[0];if(f){st.mode='sum';st.cur=f}}
function draw(){
 $$('.tabs button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-m')===st.mode)});
 $('#fSum').hidden=st.mode!=='sum';$('#fProg').hidden=st.mode!=='prog';
 progs.concat(sums).forEach(function(c){c.classList.toggle('on',c===st.cur)});
 var c=st.cur;if(!c)return;
 var isS=c.hasAttribute('data-s');$('#pV').textContent=isS?fmt(+c.getAttribute('data-s')):c.getAttribute('data-n');$('#pV').classList.toggle('nm',!isS);$('#pP').textContent=isS?'':fmt(+c.getAttribute('data-p'));
 pay.href=c.getAttribute('data-u')||'https://o5604.yclients.com/certificates';
 pay.textContent='Купить за '+fmt(+(c.getAttribute('data-s')||c.getAttribute('data-p')));
}
$$('.tabs button').forEach(function(b){b.addEventListener('click',function(){st.mode=b.getAttribute('data-m');st.cur=st.mode==='sum'?sums[5]:progs[0];draw()})});
progs.concat(sums).forEach(function(c){c.addEventListener('click',function(){st.cur=c;draw()})});
draw();
/* открытка: оформление, имя, пожелание, номер из YCLIENTS — только в браузере */
var card=$('.card'),theme='les';
var TT={les:'Подарок',cl:'Подарок',ny:'С Новым годом',bd:'С днём рождения',w8:'С 8 Марта',d23:'С 23 Февраля'};
function deco(){
 card.className='card th-'+theme;
 var mo=$('.card img.mono');if(mo)mo.src='brand/mono-'+(theme==='ny'||theme==='d23'?'gold':'green')+'.png';
 $$('#themes .chip').forEach(function(c){c.classList.toggle('on',c.getAttribute('data-t')===theme)});
 $('#pT').textContent=TT[theme];
 var to=$('#cTo').value.trim(),fr=$('#cFrom').value.trim(),w=$('#cWish').value.trim(),n=$('#cNum').value.trim();
 $('#pTo').textContent=(to?'Для '+to:'')+(to&&fr?' · ':'')+(fr?'от '+fr:'');
 $('#pW').textContent=w?'«'+w+'»':'Ваш билет в мир релакса и восстановления';
 $('#pN').textContent=n?'№ '+n:'подарок';
}
$$('#themes .chip').forEach(function(c){c.addEventListener('click',function(){theme=c.getAttribute('data-t');deco()})});
['cTo','cFrom','cWish','cNum'].forEach(function(id){$('#'+id).addEventListener('input',deco)});
$('#dl').addEventListener('click',function(){card.style.transform='';window.print()});
deco();
})();
