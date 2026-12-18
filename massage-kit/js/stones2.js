/* 3D v2 (19.12, правки ChatGPT): базальтовые камни лежат на матовой известняковой плите, рядом край льняного полотенца
   и веточка эвкалипта. Без бесконечного вращения: появление 0–0.8 с, поворот группы на 6° за 0.5–1.8 с, стоп.
   Мышь — камера до 1.5°. Тени — только на компьютере. <canvas id="stones"> */
(function(){
var c=document.getElementById('stones');if(!c||!window.THREE)return;
var r;try{r=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true})}catch(e){return}
var mob=matchMedia('(max-width: 820px)').matches;
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
r.setPixelRatio(Math.min(devicePixelRatio,mob?1.25:1.5));
r.outputEncoding=THREE.sRGBEncoding;
if(!mob){r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap}
var L=function(h){return new THREE.Color(h).convertSRGBToLinear()};
var sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,100);
var CAM=new THREE.Vector3(0,5.4,11.6),LOOK=new THREE.Vector3(.2,.55,0);

sc.add(new THREE.HemisphereLight(L('#fbf5ea'),L("#bdb3a3"),.5));
var key=new THREE.DirectionalLight(L('#fff3e2'),1.05);key.position.set(-5,8,4);
if(!mob){key.castShadow=true;key.shadow.mapSize.set(1024,1024);var s=key.shadow.camera;s.left=-5;s.right=5;s.top=4;s.bottom=-4;s.near=1;s.far=25;key.shadow.radius=6;key.shadow.bias=-.001}
sc.add(key);
var rim=new THREE.DirectionalLight(L('#e9dcc4'),.45);rim.position.set(6,3,-5);sc.add(rim);

function hash(x,y){var h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)}
function vn(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),a=hash(xi,yi),b=hash(xi+1,yi),c2=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*u+(c2-a)*v+(a-b-c2+d)*u*v}
function fbm(x,y){var s=0,a=.5,f=1;for(var i=0;i<4;i++){s+=vn(x*f,y*f)*a;f*=2;a*=.5}return s}
function tex(w,h,fn){var cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d'),im=x.createImageData(w,h),d=im.data;
 for(var j=0;j<h;j++)for(var i=0;i<w;i++){var col=fn(i/w,j/h,i,j),o=(j*w+i)*4;d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=255}
 x.putImageData(im,0,0);var t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
var T=mob?256:512;
/* известняк: тёплый светлый, мягкие пятна и редкие поры */
var limeTex=tex(T,T,function(u,v,i,j){var n=fbm(u*5,v*5)*.5+fbm(u*22,v*22)*.25,p=hash(i,j)>.996?-28:0,b=186+n*30+p;return[b+6,b+2,b-8]});
/* лён: переплетение нитей */
var linenTex=tex(T,T,function(u,v,i,j){var w=Math.sin(i*1.6)*.5+Math.sin(j*1.6)*.5,n=fbm(u*40,v*3)*18+fbm(u*3,v*40)*12,b=222+w*7+n-14;return[b+4,b,b-12]});
linenTex.repeat.set(2,2);

/* плита */
var slab=new THREE.Mesh(new THREE.BoxGeometry(5.6,.3,3,1,1,1),new THREE.MeshStandardMaterial({map:limeTex,roughness:.95}));
slab.position.y=-.15;slab.receiveShadow=!mob;slab.castShadow=!mob;sc.add(slab);

function noise(x,y,z,s){return Math.sin(x*1.7+s)*Math.cos(z*1.3+s*1.7)*.5+Math.sin(y*2.1+x*.7+s*2.3)*.5}
var stoneTex=tex(T,T/2,function(u,v,i,j){var n=fbm(u*14,v*7),g=40+n*26+(hash(i,j)-.5)*10;return[g+2,g,g-2]});
function stone(rx,ry,rz,seed,col){
 var g=new THREE.SphereGeometry(1,mob?40:64,mob?24:36),p=g.attributes.position,v=new THREE.Vector3();
 for(var i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
  var n=1+noise(v.x,v.y,v.z,seed)*.05+(fbm(v.x*3+seed,v.z*3+v.y*2)-.47)*.035;
  var flat=v.y<0?.78:.94;                                   /* плоское основание — камень лежит, а не висит */
  p.setXYZ(i,v.x*rx*n,v.y*ry*n*flat,v.z*rz*n)}
 g.computeVertexNormals();
 var m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:L(col),map:stoneTex,roughness:.62,metalness:.02}));
 m.castShadow=m.receiveShadow=!mob;return m}
var grp=new THREE.Group();sc.add(grp);
/* крупный внизу, второй смещён на нём, третий лежит рядом под углом, два маленьких впереди */
var S=[
 {g:[1.45,.46,1.15,.4,'#e6e1da'],p:[.35,.36,0],r:[0,.35,0]},
 {g:[1.02,.38,.84,2.1,'#dedad3'],p:[.55,.98,.06],r:[.04,-.5,.03]},
 {g:[1.05,.4,.82,3.7,'#e4dfd8'],p:[-1.75,.38,.35],r:[0,.9,.16]},
 {g:[.48,.24,.42,5.3,'#d9d4cc'],p:[1.95,.22,.95],r:[0,.4,0]},
 {g:[.38,.2,.34,6.6,'#e0dbd4'],p:[1.3,.19,1.35],r:[0,-.8,0]}];
var stones=S.map(function(o){var m=stone.apply(null,o.g);m.position.fromArray(o.p);m.rotation.set(o.r[0],o.r[1],o.r[2]);grp.add(m);return m});
/* капля масла на верхнем камне — едва заметный блик */
var drop=new THREE.Mesh(new THREE.SphereGeometry(.06,16,10),new THREE.MeshStandardMaterial({color:L('#c9a35a'),roughness:.08,metalness:.1,transparent:true,opacity:.75}));
drop.scale.set(1,.45,1);drop.position.set(.62,1.32,.18);grp.add(drop);
/* сложенное льняное полотенце: три слоя со скруглением — край в кадре слева сзади */
var lin=new THREE.MeshStandardMaterial({map:linenTex,roughness:.98,color:L('#f2ece0')});
function layer(w,h,d,y,dx){var shp=new THREE.Shape(),rr=.08;shp.moveTo(-w/2+rr,-d/2);shp.lineTo(w/2-rr,-d/2);shp.quadraticCurveTo(w/2,-d/2,w/2,-d/2+rr);shp.lineTo(w/2,d/2-rr);shp.quadraticCurveTo(w/2,d/2,w/2-rr,d/2);shp.lineTo(-w/2+rr,d/2);shp.quadraticCurveTo(-w/2,d/2,-w/2,d/2-rr);shp.lineTo(-w/2,-d/2+rr);shp.quadraticCurveTo(-w/2,-d/2,-w/2+rr,-d/2);
 var g=new THREE.ExtrudeGeometry(shp,{depth:h,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:3,curveSegments:6});
 g.rotateX(-Math.PI/2);var m=new THREE.Mesh(g,lin);m.position.set(dx,y,0);m.castShadow=m.receiveShadow=!mob;return m}
var towel=new THREE.Group();[0,1,2].forEach(function(k){towel.add(layer(2.4-k*.04,.07,1.5,.04+k*.115,k*.02))});
towel.position.set(-2.05,0,-.75);towel.rotation.y=.22;grp.add(towel);
/* веточка эвкалипта лежит на плите */
var spr=new THREE.Group(),stem=new THREE.Mesh(new THREE.CylinderGeometry(.013,.018,1.8,6),new THREE.MeshStandardMaterial({color:L('#6b7a5c'),roughness:.8}));
stem.rotation.z=Math.PI/2;spr.add(stem);
var lm=new THREE.MeshStandardMaterial({color:L('#86a08d'),roughness:.7,side:THREE.DoubleSide});
for(var i=0;i<9;i++){var lf=new THREE.Mesh(new THREE.CircleGeometry(.17,18),lm);lf.scale.set(1,1.25,1);
 lf.position.set(-.8+i*.2,.02,(i%2?.12:-.12));lf.rotation.set(-Math.PI/2+(i%2?.18:-.18),0,(i%2?.5:-.5));lf.castShadow=!mob;spr.add(lf)}
spr.position.set(-.4,.04,1.25);spr.rotation.y=-.35;grp.add(spr);
if(mob){ /* без теней — мягкое пятно под камнями */
 var sh=document.createElement('canvas');sh.width=sh.height=128;var x=sh.getContext('2d'),gr=x.createRadialGradient(64,64,4,64,64,64);
 gr.addColorStop(0,'rgba(60,50,40,.35)');gr.addColorStop(1,'rgba(60,50,40,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
 var blob=new THREE.Mesh(new THREE.PlaneGeometry(4.4,2.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sh),transparent:true,depthWrite:false}));
 blob.rotation.x=-Math.PI/2;blob.position.set(-.2,.005,.2);grp.add(blob)}

function size(){var w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;
 cam.userData.k=w/h<1.05?1.45:1;cam.updateProjectionMatrix()}
size();addEventListener('resize',size);
var mx=0,my=0,qx=0,qy=0;
if(!mob)addEventListener('pointermove',function(e){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
var vis=true;new IntersectionObserver(function(e){vis=e[0].isIntersecting}).observe(c);
function p3(t){t=Math.min(1,Math.max(0,t));return 1-Math.pow(1-t,3)}
var t0=performance.now(),idle=0;
(function loop(now){requestAnimationFrame(loop);now=now||performance.now();if(!vis||document.hidden)return;
 var t=(now-t0)/1000;
 qx+=(mx-qx)*.06;qy+=(my-qy)*.06;
 var a=reduce?1:p3(t/.8),turn=reduce?1:p3((t-.5)/1.3);
 grp.scale.setScalar(.95+.05*a);grp.rotation.y=-.06+turn*.105;           /* ~6° и стоп */
 var K=cam.userData.k||1,yaw=qx*1.5*Math.PI/180,pitch=qy*1*Math.PI/180;
 var off=CAM.clone().sub(LOOK).multiplyScalar(K);off.applyAxisAngle(new THREE.Vector3(0,1,0),yaw);off.y+=pitch*6;
 cam.position.copy(LOOK).add(off);cam.lookAt(LOOK);
 if(t>2&&Math.abs(mx-qx)<1e-4&&Math.abs(my-qy)<1e-4){if(idle++>2)return}else idle=0;   /* сцена стоит — не рендерим */
 r.render(sc,cam)})();
})();
