/* 3D: стопка базальтовых камней для стоун-массажа + веточка эвкалипта. Без WebGL просто остаётся фото. */
(function(){
var c=document.getElementById('stones');if(!c||!window.THREE)return;
var r;try{r=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true})}catch(e){return}
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
r.setPixelRatio(Math.min(devicePixelRatio,2));
r.outputEncoding=THREE.sRGBEncoding;
r.physicallyCorrectLights=false;
var L=function(h){return new THREE.Color(h).convertSRGBToLinear()};
var sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.1,100);
cam.position.set(0,2.2,11);cam.lookAt(0,1.5,0);
sc.add(new THREE.HemisphereLight(L('#fff3e0'),L('#1f3a30'),.75));
var key=new THREE.DirectionalLight(L('#fff1dc'),1.1);key.position.set(4,7,5);sc.add(key);
var rim=new THREE.DirectionalLight(L('#e3c68a'),.9);rim.position.set(-5,3,-4);sc.add(rim);
var fill=new THREE.PointLight(L('#ffffff'),.35,20);fill.position.set(-3,1,6);sc.add(fill);

/* шумная деформация — чтобы камни были не идеальными «таблетками» */
function noise(x,y,z,s){return Math.sin(x*1.7+s)*Math.cos(z*1.3+s*1.7)*.5+Math.sin(y*2.1+x*.7+s*2.3)*.5}
function stone(rx,ry,rz,seed,col){
 var g=new THREE.SphereGeometry(1,72,40),p=g.attributes.position,v=new THREE.Vector3();
 for(var i=0;i<p.count;i++){v.fromBufferAttribute(p,i);var n=1+noise(v.x,v.y,v.z,seed)*.06;
  var flat=v.y>0?.92:1; /* верх чуть площе — камни лежат друг на друге */
  p.setXYZ(i,v.x*rx*n,v.y*ry*n*flat,v.z*rz*n)}
 g.computeVertexNormals();
 return new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:L(col),roughness:.5,metalness:.04}));
}
var grp=new THREE.Group();sc.add(grp);
var spec=[[1.55,.5,1.25,'#2c2b29'],[1.3,.44,1.08,'#33312e'],[1.08,.4,.92,'#2a2826'],[.86,.35,.74,'#383532'],[.62,.29,.55,'#2f2d2a']];
var st=[],y=0;
spec.forEach(function(s,i){var m=stone(s[0],s[1],s[2],i*1.9+.4,s[3]);y+=(i?spec[i-1][1]*.82:0)+s[1]*.82;
 m.userData={y:y,rot:(i%2?-1:1)*(.25+i*.18),dx:(i%2?.12:-.1)*i};m.position.y=y;m.rotation.y=m.userData.rot;grp.add(m);st.push(m)});
/* веточка эвкалипта на верхнем камне */
var spr=new THREE.Group(),stem=new THREE.Mesh(new THREE.CylinderGeometry(.015,.02,1.9,6),new THREE.MeshStandardMaterial({color:L('#6b7a5c'),roughness:.8}));
stem.rotation.z=Math.PI/2;spr.add(stem);
var lm=new THREE.MeshStandardMaterial({color:L('#7d9a86'),roughness:.65,side:THREE.DoubleSide});
for(var i=0;i<9;i++){var lf=new THREE.Mesh(new THREE.CircleGeometry(.19,20),lm);lf.scale.set(1,1.25,1);
 lf.position.set(-.85+i*.21,.03,(i%2?.13:-.13));lf.rotation.set(-Math.PI/2+(i%2?.35:-.35),0,(i%2?.5:-.5));spr.add(lf)}
spr.position.set(.1,0,0);spr.rotation.y=.6;grp.add(spr);
/* мягкая тень */
var sh=document.createElement('canvas');sh.width=sh.height=128;var x=sh.getContext('2d'),gr=x.createRadialGradient(64,64,4,64,64,64);
gr.addColorStop(0,'rgba(21,42,34,.42)');gr.addColorStop(1,'rgba(21,42,34,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
var shadow=new THREE.Mesh(new THREE.PlaneGeometry(5.2,2.4),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sh),transparent:true,depthWrite:false}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=-.38;grp.add(shadow);

function size(){var w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;
 cam.position.z=w/h<.9?14:11;cam.updateProjectionMatrix()}
size();addEventListener('resize',size);
var mx=0,my=0;addEventListener('pointermove',function(e){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
var vis=true;new IntersectionObserver(function(e){vis=e[0].isIntersecting}).observe(c);
var hero=document.querySelector('.hero'),t0=performance.now(),sp=0,ry=0;
(function loop(){requestAnimationFrame(loop);if(!vis)return;
 var t=reduce?0:(performance.now()-t0)/1000;
 var p=reduce?0:Math.min(1,Math.max(0,-hero.getBoundingClientRect().top/(hero.offsetHeight*.8)));sp+=(p-sp)*.08;
 var top=0;
 st.forEach(function(m,i){var u=m.userData;m.position.y=u.y+sp*i*.55+Math.sin(t*.8+i)*.02*(1+sp*4);
  m.position.x=u.dx*sp*3;m.rotation.y=u.rot+t*.05*(i%2?-1:1)+sp*u.rot*1.5;m.rotation.z=Math.sin(t*.5+i)*.015+sp*.08*(i%2?1:-1);top=m.position.y});
 spr.position.y=top+spec[4][1]*.78+.02;spr.rotation.y=.6+t*.05+sp*.8;
 ry+=((mx*.5+t*.04)-ry)*.05;grp.rotation.y=ry;grp.rotation.x=my*.08;
 r.render(sc,cam)})();
})();
