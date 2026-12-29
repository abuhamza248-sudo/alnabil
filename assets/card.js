/* ===== بطاقة التقرير اليومي =====
 * تُرسم على جهاز المعلم من أرقام الخادم، فلا تُرفع أي صورة. نصوصها من cardView في gender.js */
let cardFonts;
const loadCardFonts = () => cardFonts ||= Promise.all([['Ruqaa', 700, 'ruqaa-700'], ...[500, 700, 900].map(w => ['Alex', w, 'alex-' + w])]
  .map(([n, w, f]) => new FontFace(n, `url(assets/fonts/${f}.woff2)`, { weight: String(w) }).load().then(x => document.fonts.add(x))));
async function drawCard(c){
  await loadCardFonts().catch(()=>{ cardFonts=null; });
  const logo=new Image(); logo.src=c.logo||'assets/logo-256.webp'; await logo.decode().catch(()=>{});
  const S=2,cv=document.createElement('canvas'); cv.width=1080*S; cv.height=1350*S; const x=cv.getContext('2d'); x.scale(S,S); x.direction='rtl';
  const M='#6B0F14',D='#4A0F12',G='#B9862F',O='#E89A2E',CR='#FFFDF7';
  const num=v=>String(v).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
  const T=(t,px,py,size,col,w=700,fam='Alex',max=940,al='center')=>{do{x.font=`${w} ${size}px ${fam}`;}while(x.measureText(t).width>max&&--size>16);x.fillStyle=col;x.textAlign=al;x.fillText(t,px,py)};
  const C=(t,px,py,size,col,max)=>T(t,px,py,size,col,700,'Ruqaa',max);
  const circle=(px,py,r,f,s,lw)=>{x.beginPath();x.arc(px,py,r,0,7);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw;x.stroke()}};
  const box=(px,py,w,h,r,f,s,lw=2)=>{x.beginPath();x.roundRect(px,py,w,h,r);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw;x.stroke()}};
  const shadow=on=>{x.shadowColor=on?'rgba(90,40,10,.18)':'transparent';x.shadowBlur=on?36:0;x.shadowOffsetY=on?18:0};
  const line=(pts,col,lw)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.strokeStyle=col;x.lineWidth=lw;x.lineCap=x.lineJoin='round';x.stroke()};
  const oval=(px,py,rx,ry,f,rot=0)=>{x.beginPath();x.ellipse(px,py,rx,ry,rot,0,7);x.fillStyle=f;x.fill()};
  const R=1020,L=60,GOLD='#F5C242';
  const star=(px,py,r,col)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.28:r;x.lineTo(px+Math.cos(a)*q,py+Math.sin(a)*q)}x.fill()};
  const poly=(pts,col)=>{x.fillStyle=col;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fill()};
  // سماء من الليل إلى الفجر
  let g=x.createLinearGradient(0,0,0,880);g.addColorStop(0,'#070D2B');g.addColorStop(.45,'#14265C');g.addColorStop(.72,'#3B3F7A');g.addColorStop(.9,'#B5607A');g.addColorStop(1,'#F4A65A');x.fillStyle=g;x.fillRect(0,0,1080,900);
  let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  for(let i=0;i<170;i++){x.globalAlpha=.25+rnd()*.7;circle(rnd()*1080,rnd()*540,rnd()*1.8+.4,i%5?'#fff':'#FFE3A8')}x.globalAlpha=1;
  for(const[px,py,q]of[[330,96,12],[760,60,9],[1010,330,14],[60,300,10]])star(px,py,q,'#FFE3A8');
  g=x.createRadialGradient(540,230,10,540,230,420);g.addColorStop(0,'rgba(255,205,110,.22)');g.addColorStop(1,'rgba(255,205,110,0)');x.fillStyle=g;x.fillRect(0,0,1080,640);
  // الترويسة
  circle(944,114,70,'#fff');circle(944,114,78,null,GOLD,4);if(logo.naturalWidth){x.save();x.beginPath();x.arc(944,114,64,0,7);x.clip();x.drawImage(logo,880,50,128,128);x.restore()}
  box(56,84,320,62,31,'rgba(255,255,255,.1)',GOLD,2);T('تقرير يوم '+num(c.day),216,125,26,'#FFE9BD',700,'Alex',296);
  g=x.createLinearGradient(0,150,0,290);g.addColorStop(0,'#FFEDB8');g.addColorStop(1,'#E5A833');x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=24;x.shadowOffsetY=8;C(c.name,540,266,124,g,640);x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetY=0;
  line([[330,318],[505,318]],GOLD,2);line([[575,318],[750,318]],GOLD,2);star(540,318,16,GOLD);
  if(c.q){
    circle(868,458,112,'#FFFDF7');circle(868,458,94,null,'#F1E3C4',17);x.beginPath();x.arc(868,458,94,-Math.PI/2,-Math.PI/2+Math.PI*2*c.pct/100);x.strokeStyle='#8E2A18';x.lineWidth=17;x.lineCap='round';x.stroke();
    T(num(c.pct)+'٪',868,478,58,'#6B0F14',900,'Alex',160);T('نسبة اليوم',868,512,19,'#8A5A16',700);
    C(c.wake,385,422,58,'#FFE3A8',640);T(c.msg,385,480,28,'#fff',700,'Alex',650);T(c.msg2,385,526,25,'#D5E0F8',500,'Alex',650);
  }else{
    C(c.wake,540,420,70,'#FFE3A8',900);T(c.msg,540,484,31,'#fff',700,'Alex',940);T(c.msg2,540,532,26,'#D5E0F8',500,'Alex',940);
  }
  // طريق الأسبوع فوق الجبال
  const X=i=>938-i*(796/6),Y=v=>676-Math.max(0,v-40)/60*112;
  poly([[0,760],[130,660],[260,742],[420,628],[580,735],[760,640],[920,722],[1080,650],[1080,900],[0,900]],'rgba(32,44,100,.55)');
  const pts=c.week.map((d,i)=>({...d,x:X(i),y:d.pct==null?null:Y(d.pct)})),on=pts.filter(p=>p.y!=null);
  if(on.length){const a=on[0],z=on[on.length-1];g=x.createLinearGradient(0,600,0,880);g.addColorStop(0,'#31538F');g.addColorStop(1,'#101D45');
    poly([[1080,Math.min(850,a.y+40)],...on.map(p=>[p.x,p.y]),[0,Math.min(850,z.y+60)],[0,900],[1080,900]],g);
    x.shadowColor='rgba(255,200,80,.8)';x.shadowBlur=22;line(on.map(p=>[p.x,p.y]),GOLD,7);x.shadowColor='transparent';x.shadowBlur=0}
  const face=(fx,fy,rr,st,big)=>{ // ok: أنجز، mid: بدأ ولم يكمل، no: نام
    x.shadowColor=big?'rgba(255,205,90,.9)':'rgba(0,0,0,.35)';x.shadowBlur=big?30:10;
    const q=x.createRadialGradient(fx-rr*.35,fy-rr*.4,4,fx,fy,rr);q.addColorStop(0,'#FFE680');q.addColorStop(1,'#F7B52C');circle(fx,fy,rr,q);x.shadowColor='transparent';x.shadowBlur=0;
    const u=rr/50,ink='#5A3A10';x.lineCap='round';x.strokeStyle=ink;x.lineWidth=5*u;
    for(const k of[-1,1]){const ex=fx+k*18*u,ey=fy-10*u;
      if(st==='ok'){x.beginPath();x.arc(ex,ey+5*u,10*u,Math.PI+.3,-.3);x.stroke()}
      else if(st==='no'){x.beginPath();x.arc(ex,ey-4*u,11*u,.25,Math.PI-.25);x.stroke()}
      else circle(ex,ey,6*u,ink)}
    if(st==='ok'){x.beginPath();x.arc(fx,fy+7*u,21*u,.15,Math.PI-.15);x.stroke()}
    else if(st==='mid'){x.beginPath();x.arc(fx,fy+8*u,16*u,.4,Math.PI-.4);x.stroke()}
    else{oval(fx-2*u,fy+19*u,8*u,10*u,ink);circle(fx+20*u,fy+11*u,13*u,'rgba(175,222,248,.92)')}
    if(st==='ok'){const bx=fx+rr*.72,by=fy+rr*.62,br=rr*.42;circle(bx,by,br,'#1FA45B','#fff',3*u);line([[bx-br*.5,by],[bx-br*.1,by+br*.4],[bx+br*.55,by-br*.35]],'#fff',5*u)}
  };
  pts.forEach((p,i)=>{const last=i===6,st=p.st||(p.pct==null?'no':'ok');
    if(p.y!=null){circle(p.x,p.y,last?15:11,last?GOLD:'#14265C',last?'#fff':GOLD,5);T(num(p.pct),p.x,p.y-24,last?29:25,last?'#FFE3A8':'#fff',700,'Alex',90)}
    face(p.x,748,last?50:40,st,last);
    if(last&&st==='no'){x.direction='ltr';[[p.x+44,704,22],[p.x+58,678,30],[p.x+76,646,40]].forEach(([px,py,q])=>T('Z',px,py,q,'#FFE3A8',900));x.direction='rtl';C('خـخـخ',p.x-46,688,32,'#fff',90)}
    box(p.x-58,810,116,46,23,last?GOLD:'rgba(255,255,255,.13)');T(p.name,p.x,841,21,last?'#14265C':'#fff',700,'Alex',104)});
  // لوحة الإنجاز
  g=x.createLinearGradient(0,880,0,1350);g.addColorStop(0,'#FFFDF7');g.addColorStop(1,'#F0E2C2');x.fillStyle=g;x.beginPath();x.moveTo(0,900);x.quadraticCurveTo(540,852,1080,900);x.lineTo(1080,1350);x.lineTo(0,1350);x.fill();
  x.beginPath();x.moveTo(0,900);x.quadraticCurveTo(540,852,1080,900);x.strokeStyle=GOLD;x.lineWidth=7;x.stroke();
  const cells=c.cells;
  shadow(1);box(L,912,960,200,30,'#fff');shadow(0);box(L,912,960,200,30,null,G,2);
  cells.forEach(([v,l],i)=>{const px=860-i*320;T(v,px,972,46,'#14265C',900,'Alex',280);T(l,px,1010,21,'#8A5A16',700,'Alex',280)});
  [[c.all,'النسبة الكلية','#14265C'],[c.streakText,'التزام متتالٍ','#14265C'],[c.focus,'التركيز على','#B5272C']].forEach(([v,l,col],i)=>{const px=860-i*320;T(l,px,1060,19,'#8A8070',500,'Alex',280);T(v,px,1096,27,col,700,'Alex',290)});
  line([[90,1032],[990,1032]],'#EADFC4',2);for(const px of[380,700])line([[px,938],[px,1090]],'#EADFC4',2);
  C(c.dua,540,1174,48,'#8E2A18',960);
  box(90,1204,900,62,31,'#14265C');T(c.parent,540,1244,23,'#FFE9BD',700,'Alex',850);
  for(let i=0;i<13;i++){const px=i*84-6;poly([[px,1350],[px+42,1296],[px+84,1350]],'#6B0F14');poly([[px+22,1350],[px+42,1324],[px+62,1350]],'#F6B64A')}
  return new Promise(r=>cv.toBlob(r,'image/jpeg',.9));
}
