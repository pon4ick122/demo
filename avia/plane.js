// Самолёт сверху. Все размеры в метрах, нос в точке y=0, хвост y=37.6, размах 35.8 м.
(function(){
const mir=p=>p.map(([x,y])=>[-x,y]);
const P=(pts,a='')=>`<path d="M${pts.map(p=>p.map(v=>+v.toFixed(3)).join(' ')).join('L')}Z" ${a}/>`;
const both=(pts,a='')=>P(pts,a)+P(mir(pts),a);
const L=(x1,y1,x2,y2,a='')=>`<path d="M${x1} ${y1}L${x2} ${y2}M${-x1} ${y1}L${-x2} ${y2}" ${a}/>`;

const BODY='M0 0C.45 .02 .85 .35 1.15 .95C1.5 1.7 1.78 2.9 1.92 4.4C1.97 5.1 1.975 5.8 1.975 6.6L1.975 24.2C1.975 26.6 1.75 29.2 1.3 31.8C.95 33.9 .55 35.9 .24 37.3C.18 37.55 .1 37.6 0 37.6C-.1 37.6 -.18 37.55 -.24 37.3C-.55 35.9 -.95 33.9 -1.3 31.8C-1.75 29.2 -1.975 26.6 -1.975 24.2L-1.975 6.6C-1.975 5.8 -1.97 5.1 -1.92 4.4C-1.78 2.9 -1.5 1.7 -1.15 .95C-.85 .35 -.45 .02 0 0Z';
const WING=[[1.2,11.5],[1.975,12.05],[2.9,12.95],[17.05,20.25],[17.05,21.8],[6.45,19.75],[1.2,19.55]];
const LET=[[17.05,20.25],[17.5,20.68],[17.85,21.4],[18.06,22.5],[17.92,22.62],[17.5,22.05],[17.05,21.8]];
const STAB=[[.4,31.3],[.95,31.6],[6.12,34.92],[6.24,36.02],[.45,35.25]];
const NAC='M4.74 11.05C4.72 10.78 6.78 10.78 6.76 11.05C6.95 11.7 7.05 12.4 7.03 13.4L6.95 16.4L4.55 16.4L4.47 13.4C4.45 12.4 4.55 11.7 4.74 11.05Z';
const nac=(x,fill)=>`<g transform="${x<0?'scale(-1 1)':''}"><path d="${NAC}" fill="${fill}"/></g>`;
const FAIR='M1.9 10.4C2.2 11.4 2.36 12.6 2.36 14L2.36 18.6C2.36 20.2 2.2 21.4 1.9 22.4L-1.9 22.4C-2.2 21.4 -2.36 20.2 -2.36 18.6L-2.36 14C-2.36 12.6 -2.2 11.4 -1.9 10.4Z';
const pod=(x,te)=>[-1,1].map(s=>`<path d="M${s*x-.21} ${te-.6}L${s*x+.21} ${te-.6}L${s*x+.17} ${te+.35}Q${s*x} ${te+1.05} ${s*x-.17} ${te+.35}Z" fill="#b9c1c6"/>`).join('');

const G='#2a3035', Y='#f5b700';
const wingSide=(s,lit)=>{ // s=1 правое крыло, -1 левое; lit: какая сторона на солнце
  const m=p=>s<0?mir(p):p, base=s===lit?'#e2e6e8':'#d3d9dc', flap=s===lit?'#d6dbde':'#c6cdd1', ln='stroke="#9ea8ae" stroke-width=".055" fill="none"';
  const l=(x1,y1,x2,y2,a=ln)=>`<path d="M${s*x1} ${y1}L${s*x2} ${y2}" ${a}/>`;
  return P(m(WING),`fill="${base}"`)
   +P(m([[2.9,12.95],[17.05,20.25],[17.05,20.62],[2.95,13.72]]),`fill="${s===lit?'#f3f5f6':'#e4e8ea'}"`) // предкрылок
   +l(2.95,13.72,17.05,20.62)+[[5.05,14.06,4.86,14.65],[6.5,14.8,6.3,15.36],[9.1,16.15,8.92,16.64],[11.8,17.54,11.64,17.97],[14.5,18.93,14.36,19.3]].map(a=>l(...a)).join('')
   +P(m([[2.05,18.12],[6.32,18.25],[6.36,19.73],[2.05,19.57]]),`fill="${flap}"`)
   +P(m([[6.62,18.35],[13.4,20.25],[13.4,21.09],[6.62,19.78]]),`fill="${flap}"`)
   +P(m([[13.62,20.39],[16.72,21.27],[16.72,21.73],[13.62,21.13]]),`fill="${s===lit?'#dfe3e5':'#cfd5d9'}"`)
   +l(2.05,18.12,6.32,18.25)+l(6.62,18.35,13.4,20.25)+l(13.62,20.39,16.72,21.27)+l(6.36,18.25,6.4,19.73)+l(6.62,18.35,6.62,19.78)+l(13.4,20.25,13.4,21.09)+l(13.62,20.39,13.62,21.13)+l(16.72,21.27,16.72,21.73)
   +P(m([[3.1,17.02],[6.2,17.3],[6.2,18.1],[3.1,18]]),ln)+P(m([[6.9,17.86],[12.95,19.85],[12.95,20.12],[6.9,18.38]]),ln)
   +l(8.4,18.35,8.4,18.81)+l(9.9,18.85,9.9,19.24)+l(11.4,19.34,11.4,19.68)
   +(s<0?l(3.2,15.1,15.9,20.42,'stroke="#b9c2c7" stroke-width=".04" fill="none"'):l(3.2,15.1,5.9,16.23,'stroke="#b9c2c7" stroke-width=".04" fill="none"')+l(13.7,19.5,15.9,20.42,'stroke="#b9c2c7" stroke-width=".04" fill="none"'))
   +[[4.2,15.9],[5.4,16.35],[7.9,17.05],[9.6,17.7],[11.3,18.35],[13,19]].map(([x,y])=>`<ellipse cx="${s*x}" cy="${y}" rx=".17" ry=".1" fill="none" stroke="#aab4ba" stroke-width=".035"/>`).join('')
   +P(m(LET),`fill="${G}"`)+P(m([[17.05,20.25],[17.5,20.68],[17.5,22.05],[17.05,21.8]]),`fill="${s===lit?'#cdd4d8':'#bfc7cc'}"`);
};
const SKIN=lit=>`
 <g>${nac(1,lit>0?'#f1f4f5':'#dfe4e6')}${nac(-1,lit<0?'#f1f4f5':'#dfe4e6')}
  <path d="M4.71 11.32C5.4 11.08 6.1 11.08 6.79 11.32L6.76 11.02C6.6 10.8 4.9 10.8 4.74 11.02Z" fill="#8f9aa1"/><path d="M-4.71 11.32C-5.4 11.08 -6.1 11.08 -6.79 11.32L-6.76 11.02C-6.6 10.8 -4.9 10.8 -4.74 11.02Z" fill="#a3adb3"/>
  <path d="M4.56 12.55H6.98M-4.56 12.55H-6.98" stroke="#b3bcc2" stroke-width=".05"/>
  <path d="M5.58 12.5L5.92 12.5L5.96 15L5.54 15Z M-5.58 12.5L-5.92 12.5L-5.96 15L-5.54 15Z" fill="#aab4ba"/>
  <path d="M4.86 12.2L4.8 13.3M-4.86 12.2L-4.8 13.3" stroke="#8f9aa1" stroke-width=".09"/></g>
 ${pod(4.15,19.66)}${pod(8.15,20.08)}${pod(11.6,20.74)}
 ${wingSide(-1,lit)}${wingSide(1,lit)}
 <text x="9.9" y="17.95" font-size="1.05" font-weight="600" text-anchor="middle" fill="#5f6a71" letter-spacing=".08" transform="rotate(16.5 9.9 17.95)" font-family="Plex,sans-serif">RA-00000</text>
 ${P(mir(STAB),`fill="${lit<0?'#e6eaec':'#d3d9dc'}"`)}${P(STAB,`fill="${lit>0?'#e6eaec':'#d3d9dc'}"`)}
 ${L(.6,34.32,6.2,35.6,'stroke="#9ea8ae" stroke-width=".055" fill="none"')}${both([[.95,31.6],[6.12,34.92],[6.16,35.12],[.95,32.02]],'fill="#eef1f2"')}
 <path d="${FAIR}" fill="#c9d1d5"/>
 <path d="${BODY}" fill="url(#skin${lit>0?'R':'L'})"/>
 <g clip-path="url(#bodyclip)">
  <path d="M-2 27.4L0 25.9L2 27.4V29.6L0 28.1L-2 29.6Z" fill="${Y}"/><path d="M-2 29.6L0 28.1L2 29.6V38H-2Z" fill="${G}"/>
  <g transform="scale(${-lit} 1)"><path d="M.75 26.5L2 27.4V38H.75Z" fill="#000" opacity=".14"/><path d="M-2 27.4L-1.35 26.9V38H-2Z" fill="#000" opacity=".06"/></g>
  <path d="M-2 4.62H-1.55M-2 5.5H-1.55M-1.55 4.62V5.5M2 4.62H1.55M2 5.5H1.55M1.55 4.62V5.5M-2 26.1H-1.5M-2 26.95H-1.5M-1.5 26.1V26.95M2 26.1H1.5M2 26.95H1.5M1.5 26.1V26.95M-2 14.4H-1.62M-2 15H-1.62M-1.62 14.4V15M2 14.4H1.62M2 15H1.62M1.62 14.4V15" stroke="#9ea8ae" stroke-width=".055" fill="none"/>
  <path d="M-2 7.2H2M-2 11.2H2M-2 20.6H2M-2 24.4H2" stroke="#c4ccd0" stroke-width=".045" fill="none"/>
 </g>
 <path d="M.055 1.6L.64 1.84L.93 2.46L.055 2.24ZM-.055 1.6L-.64 1.84L-.93 2.46L-.055 2.24Z" fill="#1d2327"/>
 <path d="M.74 1.93L1.1 2.36L1.27 3.02L1 2.54ZM-.74 1.93L-1.1 2.36L-1.27 3.02L-1 2.54ZM1.17 2.48L1.36 2.95L1.47 3.55L1.34 3.12ZM-1.17 2.48L-1.36 2.95L-1.47 3.55L-1.34 3.12Z" fill="#1d2327"/>
 <path d="M-.12 1.76L-.55 1.93L-.66 2.16L-.12 2.0Z" fill="#6d7a83"/>
 <g fill="#8f9aa1"><ellipse cx="0" cy="8.3" rx=".09" ry=".34"/><ellipse cx="0" cy="10.1" rx=".07" ry=".22"/><ellipse cx="0" cy="22.8" rx=".09" ry=".34"/></g>
 <ellipse cx="0" cy="17.4" rx=".34" ry=".95" fill="#dfe4e6" stroke="#b4bdc2" stroke-width=".05"/>
 <path d="M0 28.3C.08 30 .19 31.6 .19 32.6V35.1C.17 36.2 .08 36.95 0 37.05C-.08 36.95 -.17 36.2 -.19 35.1V32.6C-.19 31.6 -.08 30 0 28.3Z" fill="${Y}"/><path d="M0 31.4L.07 33V36.2L0 36.6L-.07 36.2V33Z" fill="#fff2c2"/>
 <circle class="beacon" cx="0" cy="15.6" r=".2" fill="#d3261b"/>
 <circle cx="-17.35" cy="20.75" r=".15" fill="#d3261b"/><circle cx="17.35" cy="20.75" r=".15" fill="#1f8a4c"/>`;
const SHADE=`<path d="${BODY}"/>${both(WING)}${both(LET)}${both(STAB)}<path d="${NAC}"/><path d="${NAC}" transform="scale(-1 1)"/>`;
const DEFS=`<defs><linearGradient id="skinL" x1="-2" x2="2" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c2cace"/><stop offset=".12" stop-color="#e3e8ea"/><stop offset=".34" stop-color="#ffffff"/><stop offset=".55" stop-color="#f7f9f9"/><stop offset=".8" stop-color="#dbe1e4"/><stop offset="1" stop-color="#aab4ba"/></linearGradient><linearGradient id="skinR" x1="2" x2="-2" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c2cace"/><stop offset=".12" stop-color="#e3e8ea"/><stop offset=".34" stop-color="#ffffff"/><stop offset=".55" stop-color="#f7f9f9"/><stop offset=".8" stop-color="#dbe1e4"/><stop offset="1" stop-color="#aab4ba"/></linearGradient><clipPath id="bodyclip"><path d="${BODY}"/></clipPath></defs>`;
window.PLANE={skin:SKIN(1),skinL:SKIN(-1),shade:SHADE,defs:DEFS,nose:5.07,main:17.7,len:37.6,span:36.1};
})();
