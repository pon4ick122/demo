(function(){
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var fmt=function(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽'};

/* меню на телефоне */
var nav=$('nav');
$('.burger')&&$('.burger').addEventListener('click',function(){nav.classList.toggle('open')});
$$('.dd>button').forEach(function(b){b.addEventListener('click',function(){if(innerWidth<=1000)b.parentNode.classList.toggle('open')})});
$$('.menu a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('open')})});

/* разделы услуг */
$$('.cat>button').forEach(function(b){b.addEventListener('click',function(){var c=b.parentNode;c.classList.toggle('open');b.setAttribute('aria-expanded',c.classList.contains('open'))})});

/* окна */
function open(id,fill){var m=document.getElementById(id);if(fill)fill(m);m.classList.add('on');var x=$('.x',m);x&&x.focus()}
$$('.modal').forEach(function(m){m.addEventListener('click',function(e){if(e.target===m||e.target.closest('[data-close]'))m.classList.remove('on')})});
document.addEventListener('keydown',function(e){if(e.key==='Escape')$$('.modal.on').forEach(function(m){m.classList.remove('on')})});

/* онлайн-запись: в рабочей версии — окно системы записи студии */
document.addEventListener('click',function(e){
 var b=e.target.closest('[data-book]');if(!b)return;e.preventDefault();
 open('mBook',function(m){$('#bkS',m).textContent=b.getAttribute('data-book')||'любая услуга'});
});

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

/* сертификаты */
var S=$('#sertForm');if(!S)return;
var st={mode:'sum',sum:5000,prog:null};
var progs=$$('#progs .chip');
function due(){var d=new Date();d.setFullYear(d.getFullYear()+1);return d.toLocaleDateString('ru-RU')}
function val(){return st.mode==='sum'?st.sum:(st.prog?+st.prog.getAttribute('data-p'):0)}
function draw(){
 $$('.tabs button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-m')===st.mode)});
 $('#fSum').hidden=st.mode!=='sum';$('#fProg').hidden=st.mode!=='prog';
 $$('#sums .chip').forEach(function(c){c.classList.toggle('on',+c.getAttribute('data-s')===st.sum&&!$('#own').value)});
 progs.forEach(function(c){c.classList.toggle('on',c===st.prog)});
 var to=$('#cTo').value.trim(),fr=$('#cFrom').value.trim(),w=$('#cWish').value.trim();
 $('#pV').textContent=st.mode==='sum'?fmt(st.sum):(st.prog?st.prog.getAttribute('data-n'):'Выберите программу');
 $('#pTo').textContent=(to?'Для '+to:'')+(to&&fr?' · ':'')+(fr?'от '+fr:'');
 $('#pW').textContent=w?'«'+w+'»':'';
 $('#pDue').textContent='Действителен до '+due();
 var v=val(),em=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('#cMail').value.trim());
 $('#pay').textContent=v?'Оплатить '+fmt(v):'Выберите сертификат';
 $('#pay').disabled=!(v&&em&&$('#cOk').checked);
}
$$('.tabs button').forEach(function(b){b.addEventListener('click',function(){st.mode=b.getAttribute('data-m');if(st.mode==='prog'&&!st.prog)st.prog=progs[0];draw()})});
$$('#sums .chip').forEach(function(c){c.addEventListener('click',function(){st.sum=+c.getAttribute('data-s');$('#own').value='';draw()})});
$('#own').addEventListener('input',function(){var n=Math.round(+this.value||0);if(n>=1000&&n<=100000)st.sum=n;draw()});
progs.forEach(function(c){c.addEventListener('click',function(){st.prog=c;draw()})});
$$('#sertForm input,#sertForm textarea').forEach(function(i){i.addEventListener('input',draw);i.addEventListener('change',draw)});
/* «Подарить эту услугу» со страницы услуги: #sert?p=slug */
var m=location.hash.match(/p=([\w-]+)/);
if(m){var c=progs.filter(function(x){return x.getAttribute('data-k')===m[1]})[0];if(c){st.mode='prog';st.prog=c}}
S.addEventListener('submit',function(e){
 e.preventDefault();if($('#pay').disabled||$('#cHp').value)return;
 var v=val();
 open('mPay',function(md){$('#pyS',md).textContent=(st.mode==='sum'?'на '+fmt(v):st.prog.getAttribute('data-n')+' — '+fmt(v))});
});
$$('[data-abon]').forEach(function(b){b.addEventListener('click',function(){
 open('mPay',function(md){$('#pyS',md).textContent='абонемент «'+b.getAttribute('data-abon')+'»'})})});
draw();
})();
