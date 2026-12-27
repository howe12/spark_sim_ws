(()=>{
'use strict';
const byId=id=>document.getElementById(id);
const green='#007565',orange='#c04e22',blue='#2c5eac',ink='#213d49',gray='#879ca6';
function canvas(host,label,height=216){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [k,v] of Object.entries({viewBox:'0 0 420 '+height,role:'img','aria-label':label}))svg.setAttribute(k,v);
 host.append(svg);return svg
}
const line=(x,y,u,v,c=gray,w=1.5,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>',
circ=(x,y,r,f=green,c='none',w=1.5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"/>',
rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+c+'"/>',
label=(x,y,txt,c=ink,sz=14)=>'<text x="'+x+'" y="'+y+'" font-size="'+sz+'" text-anchor="middle" fill="'+c+'">'+txt+'</text>',
path=(d,c,w=2)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>',
arrow=(x,y,u,v,c=green)=>{let a=Math.atan2(v-y,u-x);return line(x,y,u,v,c,2.4)+[-.52,.52].map(q=>line(u,v,u-10*Math.cos(a+q),v-10*Math.sin(a+q),c,2.4)).join('')};
function choices(host,rows,fn){
 const row=document.createElement('div');row.className='choices';
 for(const [title,...args] of rows){
  const btn=document.createElement('button');btn.textContent=title;btn.onclick=()=>fn(...args);row.append(btn)
 }
 host.append(row);
}
function notes(host){let p=document.createElement('p');p.className='why';host.append(p);return p}
const fmt=x=>(Math.abs(x)<.00001?0:x).toFixed(2);
if(byId('scene')){
 const host=document.createElement('div');host.className='sectionView';byId('snippet').before(host);
 const svg=canvas(host,'轮胎侧面截面，虚线是外观，实线是碰撞体',246),readout=notes(host);
 const z=byId('wheelZ'),r=byId('tire');
 function render(){
  const h=Number(z.value),radius=Number(r.value),gap=h-radius,cy=190-1.6*h,col=gap===0?green:orange;
  svg.innerHTML=rect(21,190,377,41,'#eaf1f3')+line(21,190,398,190,ink,2)+
  '<circle cx="142" cy="'+cy+'" r="64" stroke="'+blue+'" stroke-width="2" stroke-dasharray="6 4" fill="none"/>'+
  circ(142,cy,radius*1.6,'#11947a12',col,2.6)+circ(142,cy,3.8,ink)+line(142,cy,258,cy,gray,1.3,'4 4')+
  line(251,cy,251,190,blue,1.5)+line(245,190,257,190,blue)+
  label(313,(cy+190)/2+4,'轮心高 '+h+' mm',blue)+
  line(142,cy,142,cy+radius*1.6,col,2)+circ(142,cy+radius*1.6,4,col)+
  label(314,42,'外观半径 40 mm',blue)+label(314,68,'碰撞半径 '+radius+' mm',col)+
  label(310,215,'地面高度 0',ink)+label(135,226,'最低点 '+gap+' mm',col);
  readout.textContent='关节 z = '+h+' − 60 = '+(h-60)+' mm。碰撞体最低点 = '+h+' − '+radius+' = '+gap+' mm。'+(gap>0?'两者之间还差 '+gap+' mm。':gap<0?'初始位置与地面重叠了 '+(-gap)+' mm。':'此时碰撞圆与地面相切。');
 }
 choices(host,[['恰好接地',40,40],['外观贴地，碰撞体悬空',40,34],['穿入地面',40,46],['抬高轮轴',50,40]],(h,a)=>{z.value=h;r.value=a;byId('hit').checked=true;r.dispatchEvent(new Event('input'))});
 z.addEventListener('input',render);r.addEventListener('input',render);byId('reset').addEventListener('click',render);render();
}
if(byId('wheels')){
 const section=byId('wheels').querySelector('.wheel'),svg=section.querySelector('svg');
 svg.setAttribute('viewBox','0 0 420 300');svg.setAttribute('role','img');svg.setAttribute('aria-label','差速小车左右轮与车轴中点四秒内的轨迹');
 const a=byId('w0'),b=byId('w1'),why=notes(section);
 function draw(){
  const l=+a.value/100,r=+b.value/100,w=(r-l)/.266,v=(l+r)/2;
  byId('sp0').textContent=fmt(l)+' m/s';byId('sp1').textContent=fmt(r)+' m/s';
  byId('speeds').textContent='v = '+v.toFixed(3)+' m/s　ω = '+w.toFixed(3)+' rad/s';
  const point=(t,k=0)=>{const u=w*t;return [210+87*((w?v*(Math.cos(u)-1)/w:0)+k*Math.cos(u)),147-87*((w?v*Math.sin(u)/w:v*t)+k*Math.sin(u))]};
  let s='';for(let i=-2;i<=2;i++){s+=line(40,147+i*43.5,380,147+i*43.5,'#e8efef')+line(210+i*43.5,26,210+i*43.5,270,'#e8efef')}
  for(const [k,c] of [[-.133,blue],[.133,orange],[0,green]]){let d='';for(let j=0;j<=120;j++)d+=(j?'L':'M')+point(j/30,k).join(' ');s+=path(d,c,k?1.9:3)}
  const [x,y]=point(4),p=point(4,-.133),q=point(4,.133);
  s+=circ(210,147,4,'white',gray)+line(...p,...q,ink,2)+circ(...p,4,blue)+circ(...q,4,orange)+circ(x,y,3,green)+arrow(x,y,x-17*Math.sin(4*w),y-17*Math.cos(4*w),ink);
  svg.innerHTML=s+label(77,292,'左轮',blue)+label(210,292,'车轴中点',green)+label(343,292,'右轮',orange);
  const motion=!w?(v?'两轮等速，车身保持原来的朝向。':'两轮都静止。'):!v?'两轮反向等速，车轴中点保持不动。':!l||!r?'转动中心落在'+(!l?'左':'右')+'轮处。':'车轴中点的转弯半径为 '+Math.abs(v/w).toFixed(3)+' m。';
  why.textContent=motion+'4 秒内，车头'+(w?(w>0?'向左':'向右')+'累计转过 '+(Math.abs(4*w)*180/Math.PI).toFixed(1)+'°。':'转角为 0°。')
 }
 a.oninput=b.oninput=draw;
 choices(section,[['直行',18,18],['左转',10,20],['右轮不动',15,0],['原地左转',-10,10],['后退',-18,-18]],(l,r)=>{a.value=l;b.value=r;draw()});a.value=10;b.value=20;draw()
}
const panels={
beam:[[['第 0 束',0],['第 359 束',359],['第 360 束',360],['第 719 束',719]],x=>{
 const a=(-180+360*x/719)*Math.PI/180,u=210-74*Math.sin(a),v=107-74*Math.cos(a);
 return [circ(210,107,74,'#eff7f4','#c4d6d0')+line(124,107,296,107)+line(210,26,210,188)+label(210,18,'前方 0°')+label(74,112,'左 +90°')+label(349,112,'右 −90°')+label(210,209,'后方 ±180°')+arrow(210,107,u,v,orange)+circ(210,107,4), 'θ = −180° + '+x+' × 360° / 719 = '+(a*180/Math.PI).toFixed(3)+'°。要使 θ 为零，下标应为 359.5。数组里没有这一项。']
}],
rot:[[['朝右',0],['朝上',90],['朝左',180],['朝下',-90]],x=>{
 const u=x*Math.PI/180,a=198+75*Math.cos(u),b=109-75*Math.sin(u);
 return [circ(198,109,75,'#f3f8f6','#b6cfc9')+arrow(46,109,349,109,gray)+arrow(198,198,198,15,gray)+label(379,114,'+X')+label(224,20,'+Y')+line(a,b,a,109,orange,2,'4 3')+line(a,b,198,b,blue,2,'4 3')+arrow(198,109,a,b)+circ(a,b,5,orange)+circ(198,109,4,ink), '绿箭头长 1 m。横向分量 cos ψ = '+fmt(Math.cos(u))+' m，纵向分量 sin ψ = '+fmt(Math.sin(u))+' m。加上车位 (0, −4.2) m，就得到橙点的地图坐标。']
}],
ghost:[[['无偏差',0],['偏 3°',3],['偏 8°',8]],x=>{
 const a=x*Math.PI/180,y=160-330*Math.sin(a),u=42+330*Math.cos(a);
 return [line(42,160,372,160,green,3)+line(42,160,u,y,orange,2.5)+line(u,y,u,160,blue,2,'4 2')+circ(42,160,4,ink)+circ(u,y,4,orange)+label(202,186,'真实方向 · 4 m',green)+label(202,51,'偏转 '+x+'° 后的横向误差',orange)+label(202,79,(400*Math.sin(a)).toFixed(1)+' cm',blue), '横向误差等于距离乘以角度的正弦。若观察距离从 4 m 减到 2 m，误差也减半，变成 '+(200*Math.sin(a)).toFixed(1)+' cm。']
}],
amcl:[[['起初占 10%',10],['起初占 20%',20],['各占一半',50]],x=>{
 const y=400*x/(100+3*x);let s='';
 for(const [a,t,z] of [[x,'观测前',60],[y,'观测后',144]])s+=label(59,z+5,t)+rect(105,z-14,280,28,'#dbe6ef')+rect(105,z-14,2.8*a,28,green)+label(245,z+37,'A '+a.toFixed(1)+'%　　B '+(100-a).toFixed(1)+'%',ink);
 return [s,'A 的新权重为 4 × '+x+' ÷ (4 × '+x+' + '+(100-x)+')。当 A 起初占 20% 时，一次观测恰好使两个位置同样可能。']
}],
door:[[['过窄',30],['刚好相切',36],['两侧各留 12 cm',60]],x=>{
 const w=x*2.7,c=x<36?orange:green;
 return [rect(0,87,210-w/2,36,ink)+rect(210+w/2,87,210-w/2,36,ink)+circ(210,105,48.6,'#00a89526',c,3)+line(210,39,210,173,gray,1,'4 4')+label(210,27,'净宽 '+x+' cm')+label(210,196,'车体直径 36 cm',c),x<36?'门比车窄 '+(36-x)+' cm。圆心即使位于正中，也无法通过。':'每侧余量 = ('+x+' − 36) ÷ 2 = '+((x-36)/2).toFixed(1)+' cm。车身向任一侧偏移，都会减小该侧的余量。']
}],
smooth:[[['不允许移动',0],['限制在 20 mm',20],['允许移动 60 mm',60]],x=>{
 const y=100-Math.min(50,x);let s='';
 for(const [h,c] of [[100,gray],[50,blue],[y,green]])s+=path('M42 171 L210 '+(171-1.35*h)+' L378 171',c,2.4)+circ(210,171-1.35*h,4,c);
 return [s+label(210,19,'原纵坐标 100 mm')+label(106,202,'候选点 50 mm',blue)+label(310,202,'结果 '+y+' mm',green),'计划向下移动 50 mm，实际移动 '+Math.min(50,x)+' mm。'+(x>=50?'上限再提高，路径也不会继续变化。':'绿色折线还没有到达蓝色候选位置。')]
}],
pixel:[[['左侧',220],['主点',320],['右侧',420]],x=>{
 const dx=(x-320)/400*180;
 return [line(210,18,210,198,gray,1.5,'4 4')+line(41,25,379,25,gray)+line(121,118,299,118,blue,3)+line(210,205,210+dx,25,green,2)+circ(210+dx,25,5,orange)+circ(210+dx*87/180,118,5,blue)+circ(210,205,4,ink)+label(69,145,'像平面',blue)+label(322,193,'光心')+label(210,66,'X = '+((x-320)/200).toFixed(3)+' m',orange),'俯视光路，光轴朝上。像素相对主点偏移 '+(x-320)+' px。代入 X = 2 × ('+x+' − 320) ÷ 400，得到 '+((x-320)/200).toFixed(3)+' m。']
}]
};
for(const f of document.querySelectorAll('figure[data-lab]')){
 const panel=panels[f.dataset.lab];if(!panel)continue;
 const control=f.querySelector('input'),holder=document.createElement('div');
 f.querySelector('figcaption').before(holder);
 const svg=canvas(holder,f.querySelector('label').textContent),why=notes(holder);
 f.querySelector('meter').hidden=true;
 const show=()=>{const [shape,text]=panel[1](+control.value);svg.innerHTML=shape;why.textContent=text};
 choices(holder,panel[0],x=>{control.value=x;control.dispatchEvent(new Event('input'))});control.addEventListener('input',show);show()
}
})();