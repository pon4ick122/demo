/* 3D: бревенчатый сруб-баня в снегу, тёплое окно, печь, пар из трубы. Процедурно, без GLB.
   Спецификация: zakazy/plan-100k-astra-1912.md («Тепло внутри»).
   <canvas id="srub" data-photo="URL фото парной, необязательно"> внутри .hero. Без WebGL остаётся фон страницы. */
(function(){
var c=document.getElementById('srub');if(!c||!window.THREE)return;
var r;try{r=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true})}catch(e){return}
var mob=matchMedia('(max-width: 820px)').matches||navigator.hardwareConcurrency<=4;
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
r.setPixelRatio(Math.min(devicePixelRatio,mob?1.25:1.5));
r.outputEncoding=THREE.sRGBEncoding;
if(!mob){r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap}
var L=function(h){return new THREE.Color(h).convertSRGBToLinear()};
var BG='#F3F0E7';
var sc=new THREE.Scene();sc.fog=new THREE.Fog(L(BG),22,48);
var cam=new THREE.PerspectiveCamera(35,1.6,.1,100);
var CAM=new THREE.Vector3(9,5,10.5),LOOK=new THREE.Vector3(1,2.1,0);

/* ---------- свет: холодный день снаружи, 2700K внутри ---------- */
sc.add(new THREE.HemisphereLight(L('#eef3fa'),L('#cfd3ce'),.55));      /* небо + отражение снега ~7500K */
var key=new THREE.DirectionalLight(L('#f4f7ff'),.8);key.position.set(-7,11,8); /* 6500K сверху-слева */
if(!mob){key.castShadow=true;key.shadow.mapSize.set(1024,1024);var s=key.shadow.camera;s.left=-7;s.right=7;s.top=7;s.bottom=-5;s.near=2;s.far=30;key.shadow.bias=-.0015;key.shadow.radius=4}
sc.add(key);
var rim=new THREE.DirectionalLight(L('#dfe8f5'),.35);rim.position.set(8,4,-6);sc.add(rim);
var warm=new THREE.PointLight(L('#ffb36b'),1.6,6,2);warm.position.set(1.4,1.5,1.2);sc.add(warm);

/* ---------- шум ---------- */
function hash(x,y){var h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)}
function vnoise(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 var a=hash(xi,yi),b=hash(xi+1,yi),c2=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*u+(c2-a)*v+(a-b-c2+d)*u*v}
function fbm(x,y){var s=0,a=.5,f=1;for(var i=0;i<4;i++){s+=vnoise(x*f,y*f)*a;f*=2;a*=.5}return s} /* 0..~.94 */

/* ---------- процедурные текстуры дерева ---------- */
function woodTex(w,h,base,fiber,knots){
 var cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d'),im=x.createImageData(w,h),d=im.data;
 var b=new THREE.Color(base);
 for(var j=0;j<h;j++)for(var i=0;i<w;i++){
  var u=i/w,v=j/h;
  var large=fbm(u*2,v*2)-.47;                         /* широкая неоднородность */
  var fib=fbm(u*3,v*fiber)-.47;                        /* волокна вдоль длины (u) */
  var fine=hash(i,j)-.5;
  var k=(large*.28+fib*.34+fine*.05);
  var o=(j*w+i)*4;d[o]=Math.max(0,Math.min(255,(b.r+k)*255));d[o+1]=Math.max(0,Math.min(255,(b.g+k*.92)*255));d[o+2]=Math.max(0,Math.min(255,(b.b+k*.8)*255));d[o+3]=255}
 x.putImageData(im,0,0);
 x.fillStyle='rgba(60,38,22,.55)';
 for(var n=0;n<knots;n++){var kx=hash(n,7)*w,ky=hash(n,13)*h,kr=2+hash(n,3)*5;x.beginPath();x.ellipse(kx,ky,kr*2.2,kr,0,0,7);x.fill()}
 var t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
function ringTex(){
 var cv=document.createElement('canvas');cv.width=cv.height=128;var x=cv.getContext('2d');
 x.fillStyle='#b48e66';x.fillRect(0,0,128,128);
 for(var i=0;i<14;i++){x.strokeStyle='rgba(110,74,44,'+(.25+hash(i,1)*.25)+')';x.lineWidth=1+hash(i,2)*1.5;x.beginPath();x.arc(64+hash(i,5)*3,64+hash(i,6)*3,4+i*4.3,0,7);x.stroke()}
 x.strokeStyle='#6b4a30';x.lineWidth=5;x.beginPath();x.arc(64,64,62,0,7);x.stroke();
 var t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;return t}
var TW=mob?512:1024;
var logTex=woodTex(TW,TW/4,'#92704F',40,mob?6:14);
var plankTex=woodTex(TW/2,TW/2,'#7d5f43',60,4);
var mLog=new THREE.MeshStandardMaterial({color:0xffffff,map:logTex,roughness:.78,metalness:0});
var mEnd=new THREE.MeshStandardMaterial({map:ringTex(),roughness:.82});
var mPlank=new THREE.MeshStandardMaterial({map:plankTex,roughness:.8});
var mDark=new THREE.MeshStandardMaterial({color:L('#2a2724'),roughness:.85});
var mRoof=new THREE.MeshStandardMaterial({color:L('#3b3e40'),roughness:.7,metalness:.25});
var mSnow=new THREE.MeshStandardMaterial({color:L('#e4e7e3'),roughness:.96});
var mStone=new THREE.MeshStandardMaterial({color:L('#3c3b39'),roughness:.88});

var house=new THREE.Group();sc.add(house);
function add(m,p){m.castShadow=m.receiveShadow=!mob;(p||house).add(m);return m}

/* ---------- сруб ---------- */
var LEN=6.4,DEP=5.2,D=.24,PITCH=.205,N=11,EXT=.38,BASE=.375;
var TOP=BASE+N*PITCH;
var DOOR={x:-2.15,w:.9,y0:BASE+.05,y1:BASE+2.05};
var WIN={x:1.2,w:2.2,y0:BASE+.75,y1:BASE+2.1};
var seg=mob?12:16;
function logGeo(len,seed){
 var g=new THREE.CylinderGeometry(.115,.125,len,seg,mob?4:8,false),p=g.attributes.position,v=new THREE.Vector3();
 for(var i=0;i<p.count;i++){v.fromBufferAttribute(p,i);var rad=Math.hypot(v.x,v.z);if(rad<.01)continue;
  var a=Math.atan2(v.z,v.x),t=v.y/len;
  var n=1+(vnoise(a*1.6+seed,t*3+seed)-.5)*.022+Math.sin(t*6.3+seed)*.004-(Math.abs(t)>.46?.02:0);
  p.setX(i,v.x*n);p.setZ(i,v.z*n)}
 g.computeVertexNormals();
 var uv=g.attributes.uv;for(var k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*1+hash(seed,k%3)*.0,uv.getY(k)*len/3+seed); /* повтор по длине */
 return g}
function log(x0,x1,y,z,alongX,seed){
 var len=x1-x0;if(len<.15)return;
 var m=new THREE.Mesh(logGeo(len,seed),[mLog,mEnd,mEnd]);
 if(alongX){m.rotation.z=-Math.PI/2;m.position.set((x0+x1)/2,y,z)}else{m.rotation.x=Math.PI/2;m.position.set(x,y,(x0+x1)/2)}
 add(m)}
var hx=LEN/2,hz=DEP/2;
for(var i=0;i<N;i++){
 var yA=BASE+D/2+i*PITCH, yB=yA+PITCH/2, s=i*1.37;
 /* фасад +Z с проёмами двери и окна */
 var cuts=[];
 [DOOR,WIN].forEach(function(o){if(yA+D/2>o.y0&&yA-D/2<o.y1)cuts.push([o.x-o.w/2-.09,o.x+o.w/2+.09])});
 cuts.sort(function(a,b){return a[0]-b[0]});
 var from=-hx-EXT;cuts.forEach(function(cu){log(from,cu[0],yA,hz,true,s+cu[0]);from=cu[1]});log(from,hx+EXT,yA,hz,true,s+9);
 log(-hx-EXT,hx+EXT,yA,-hz,true,s+3);                       /* задняя стена */
 if(i<N-1||true){log(-hz-EXT,hz+EXT,yB,0,false,s+5);         /* боковые, со сдвигом на полвенца — «в чашу» */
  var l2=house.children[house.children.length-1];l2.position.x=-hx;
  log(-hz-EXT,hz+EXT,yB,0,false,s+7);house.children[house.children.length-1].position.x=hx}
}
/* фундамент — тёмный камень */
add(new THREE.Mesh(new THREE.BoxGeometry(LEN+.3,BASE,DEP+.3),mStone)).position.set(0,BASE/2,0);

/* наличники, дверь */
function frame(o,depth){var g=new THREE.Group(),t=.09,w=o.w,h=o.y1-o.y0;
 [[w+2*t,t,0,h/2+t/2],[w+2*t,t,0,-h/2-t/2],[t,h,-w/2-t/2,0],[t,h,w/2+t/2,0]].forEach(function(b){
  var m=new THREE.Mesh(new THREE.BoxGeometry(b[0],b[1],.07),mPlank);m.position.set(b[2],b[3],0);add(m,g)});
 g.position.set(o.x,(o.y0+o.y1)/2,hz+.13);house.add(g)}
frame(DOOR);frame(WIN);
var door=add(new THREE.Mesh(new THREE.BoxGeometry(DOOR.w,DOOR.y1-DOOR.y0,.06),mPlank));door.position.set(DOOR.x,(DOOR.y0+DOOR.y1)/2,hz+.02);
var handle=add(new THREE.Mesh(new THREE.BoxGeometry(.04,.24,.05),mDark));handle.position.set(DOOR.x+.3,(DOOR.y0+DOOR.y1)/2,hz+.08);
/* ступень */
add(new THREE.Mesh(new THREE.BoxGeometry(1.3,.12,.55),mPlank)).position.set(DOOR.x,BASE-.06,hz+.35);

/* ---------- интерьер за окном: тёплая комната, печь, фото парной ---------- */
var room=new THREE.Group();house.add(room);
var mIn=new THREE.MeshStandardMaterial({color:L('#c99a6b'),map:plankTex,roughness:.85,side:THREE.BackSide});
var box=new THREE.Mesh(new THREE.BoxGeometry(LEN-.5,TOP-BASE-.1,DEP-.5),mIn);box.position.set(0,(TOP+BASE)/2,0);room.add(box);
var photo=c.getAttribute('data-photo');
if(photo){var tl=new THREE.TextureLoader();tl.setCrossOrigin('anonymous');
 tl.load(photo,function(t){t.encoding=THREE.sRGBEncoding;var ar=t.image.width/t.image.height,h=1.9,w=Math.max(2.6,h*ar);
  var pm=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));
  pm.position.set(WIN.x,(WIN.y0+WIN.y1)/2,hz-1.3);pm.material.color=new THREE.Color(1,.93,.85);room.add(pm)})}
/* печь-каменка */
var stove=new THREE.Group();stove.position.set(1.75,BASE,.9);room.add(stove);
var body=new THREE.Mesh(new THREE.BoxGeometry(.75,1,.65),new THREE.MeshStandardMaterial({color:L('#232220'),roughness:.55,metalness:.5}));body.position.y=.5;stove.add(body);
var fire=new THREE.Mesh(new THREE.PlaneGeometry(.34,.22),new THREE.MeshBasicMaterial({color:L('#ff9a4a')}));fire.position.set(0,.34,.33);stove.add(fire);
for(var k=0;k<14;k++){var st=new THREE.Mesh(new THREE.DodecahedronGeometry(.07+hash(k,4)*.05,0),mStone);
 st.position.set((hash(k,1)-.5)*.55,1.05+hash(k,2)*.12,(hash(k,3)-.5)*.45);st.rotation.set(k,k*2,k*3);stove.add(st)}
/* стекло */
var glass=new THREE.Mesh(new THREE.PlaneGeometry(WIN.w,WIN.y1-WIN.y0),new THREE.MeshStandardMaterial({color:L('#cfd9de'),roughness:.08,metalness:.1,transparent:true,opacity:.16}));
glass.position.set(WIN.x,(WIN.y0+WIN.y1)/2,hz+.05);house.add(glass);
var mull=add(new THREE.Mesh(new THREE.BoxGeometry(.05,WIN.y1-WIN.y0,.05),mPlank));mull.position.set(WIN.x,(WIN.y0+WIN.y1)/2,hz+.08);

/* ---------- фронтоны и крыша (конёк вдоль X, 35°) ---------- */
var A=35*Math.PI/180,OV=.5,OVX=.55,TH=.14;
var eaveZ=hz+OV,eaveY=TOP+.12,ridgeY=eaveY+eaveZ*Math.tan(A);   /* крыша лежит на верхнем венце, углы не протыкают снег */
var gH=eaveY+OV*Math.tan(A)-TOP,gable=new THREE.Shape();           /* фронтон: пятиугольник до ската */
gable.moveTo(-hz-.05,0);gable.lineTo(hz+.05,0);gable.lineTo(hz+.05,gH);gable.lineTo(0,ridgeY-TOP-.05);gable.lineTo(-hz-.05,gH);gable.closePath();
[-1,1].forEach(function(sg){var g=new THREE.Mesh(new THREE.ExtrudeGeometry(gable,{depth:.12,bevelEnabled:false}),mPlank);
 g.rotation.y=Math.PI/2;g.position.set(sg*(hx-.04)-.06,TOP-.02,0);add(g)});
var slopeL=eaveZ/Math.cos(A),roofW=LEN+2*OVX;
var snowGeo=function(){var g=new THREE.PlaneGeometry(roofW,slopeL,mob?20:32,mob?10:18),p=g.attributes.position;
 for(var i=0;i<p.count;i++){var x=p.getX(i),y=p.getY(i),edge=Math.max(0,(-y/slopeL)+.15); /* y<0 — к свесу */
  var h=.045+(fbm(x*1.7+5,y*1.7)-.47)*.036+edge*.05;
  if(Math.abs(x)>roofW/2-.08)h*=.4;p.setZ(i,h)}
 g.computeVertexNormals();return g};
[-1,1].forEach(function(sg){
 var slab=new THREE.Group();
 var rf=add(new THREE.Mesh(new THREE.BoxGeometry(roofW,slopeL,TH),mRoof),slab);
 var sn=add(new THREE.Mesh(snowGeo(),mSnow),slab);sn.position.z=TH/2;if(sg<0)sn.rotation.z=Math.PI; /* -y снега всегда к свесу */
 slab.rotation.x=sg>0?-(Math.PI/2-A):-(Math.PI/2+A);              /* нормаль (0,cosA,±sinA) */
 slab.position.set(0,(eaveY+ridgeY)/2+TH/2*Math.cos(A),sg*(eaveZ/2+TH/2*Math.sin(A)));
 house.add(slab)});
/* труба */
var CH={x:1.75,z:.9};var chimH=ridgeY+.6;
var pipe=add(new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,chimH-TOP+.2,12),new THREE.MeshStandardMaterial({color:L('#2b2b2b'),roughness:.4,metalness:.7})));
pipe.position.set(CH.x,(TOP+chimH)/2,CH.z);
var cap=add(new THREE.Mesh(new THREE.ConeGeometry(.2,.14,12),mDark));cap.position.set(CH.x,chimH+.12,CH.z);

/* ---------- земля, сугробы, ели ---------- */
var gg=new THREE.PlaneGeometry(60,40,mob?32:64,mob?24:48),gp=gg.attributes.position;
for(var i=0;i<gp.count;i++){var x=gp.getX(i),y=gp.getY(i),dx=Math.max(0,Math.abs(x)-hx-.2),dz=Math.max(0,Math.abs(y)-hz-.2),dist=Math.hypot(dx,dz);
 var mound=dist<1.4?(1-dist/1.4)*.22:0;gp.setZ(i,(fbm(x*.25,y*.25)-.47)*.18+mound+.02)}
gg.computeVertexNormals();
var ground=add(new THREE.Mesh(gg,mSnow),sc);ground.rotation.x=-Math.PI/2;ground.receiveShadow=!mob;ground.castShadow=false;
var mFir=new THREE.MeshStandardMaterial({color:L('#30372F'),roughness:.9,flatShading:true});
function fir(x,z,h){var t=new THREE.Group();
 add(new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,h*.25,6),mPlank),t).position.y=h*.12;
 for(var k=0;k<4;k++){var r0=h*(.36-k*.07),cn=add(new THREE.Mesh(new THREE.ConeGeometry(r0,h*.36,8),mFir),t);cn.position.y=h*(.32+k*.17);
  var sc2=add(new THREE.Mesh(new THREE.ConeGeometry(r0*.72,h*.12,8),mSnow),t);sc2.position.y=h*(.4+k*.17)}
 t.position.set(x,0,z);t.rotation.y=x*3;sc.add(t)}
[[-10.5,-9,5.4],[-13,-6,6],[-5.6,-9.5,5.2],[6.8,-5.5,5.4],[9.6,-2,4.2],[-11,1,4.8],[12,-8,6.5],[2,-9,6]].forEach(function(f){fir(f[0],f[1],f[2])});
if(mob)ground.material=mSnow;

/* ---------- пар над трубой: 4–5 спрайтов, без свечения ---------- */
var sv=document.createElement('canvas');sv.width=sv.height=64;var sx=sv.getContext('2d'),sgr=sx.createRadialGradient(32,32,2,32,32,32);
sgr.addColorStop(0,'rgba(213,216,213,1)');sgr.addColorStop(.6,'rgba(213,216,213,.35)');sgr.addColorStop(1,'rgba(213,216,213,0)');sx.fillStyle=sgr;sx.fillRect(0,0,64,64);
var steamTex=new THREE.CanvasTexture(sv),steam=[],NS=mob?3:5;
for(var k=0;k<NS;k++){var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:steamTex,transparent:true,depthWrite:false,opacity:0,blending:THREE.NormalBlending}));
 sp.userData={t:k/NS};house.add(sp);steam.push(sp)}

/* ---------- размер, камера ---------- */
function size(){var w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;
 var small=innerWidth<820;cam.fov=small?40:35;
 /* широкий экран: дом справа (58–62% ширины), слева место под текст; телефон: дом по центру отдельным блоком */
 if(small)cam.clearViewOffset();else cam.setViewOffset(w,h,-w*(w/h>1.3?.2:.1),0,w,h);
 house.userData.k=small?(w/h<1?2.1:1.4):1.22;cam.updateProjectionMatrix()}
size();addEventListener('resize',size);

/* ---------- анимация ---------- */
function p3(t){t=Math.min(1,Math.max(0,t));return 1-Math.pow(1-t,3)}
var mx=0,my=0,qx=0,qy=0;
if(!mob)addEventListener('pointermove',function(e){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
var vis=true;new IntersectionObserver(function(e){vis=e[0].isIntersecting}).observe(c);
var hero=c.closest('.hero')||document.body,t0=performance.now(),sp2=0,last=t0;
window.__srub={r:r,sc:sc,cam:cam,house:house};
(function loop(now){requestAnimationFrame(loop);now=now||performance.now();if(!vis||document.hidden)return;
 var dt=Math.min(.05,(now-last)/1000);last=now;
 var t=(now-t0)/1000;
 var intro=reduce?1:p3((t-.15)/.75);                               /* 0.15–0.9 c, power3.out */
 var p=(reduce||mob)?0:Math.min(1,Math.max(0,-hero.getBoundingClientRect().top/650));sp2+=(p-sp2)*.1;
 qx+=(mx-qx)*.06;qy+=(my-qy)*.06;                                  /* аналог gsap.quickTo */
 var s=(.96+.04*intro)*(1-.08*sp2);
 house.scale.setScalar(s);ground.scale.setScalar(1);
 house.position.set(.4*sp2,-.24*(1-intro),0);
 house.rotation.y=(qx*2+sp2*2)*Math.PI/180;house.rotation.x=(qy*1)*Math.PI/180;
 var K=house.userData.k||1.2;cam.position.set(LOOK.x+(CAM.x-LOOK.x)*K+qx*.25,LOOK.y+(CAM.y-LOOK.y)*K-qy*.15,LOOK.z+(CAM.z-LOOK.z)*K);
 cam.lookAt(LOOK);
 warm.intensity=1.6+(reduce?0:Math.sin(t*7.3)*.06+Math.sin(t*12.1)*.04);         /* огонь — едва заметно */
 fire.material.color.setRGB(1,.55+Math.sin(t*9)*.03,.25);
 var steamIn=reduce?0:p3((t-1.1)/1.4)*(1-sp2);
 steam.forEach(function(o,k){var u=o.userData;u.t=(u.t+dt/3.2)%1;
  var y=chimH+.25+u.t*1.6,sz=.7+u.t*.5;o.position.set(CH.x+Math.sin(u.t*3+k)*.12+u.t*.35,y,CH.z);
  o.scale.set(sz,sz*1.4,1);o.material.opacity=Math.sin(u.t*Math.PI)*.11*steamIn});
 r.render(sc,cam)})();
})();
