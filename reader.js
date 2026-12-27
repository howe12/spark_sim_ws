const labs={
trip:x=>(0.2*x).toFixed(2)+" 米（理想匀速）",
cells:x=>(x*.05).toFixed(2)+" 米",
hz:x=>(x/5).toFixed(1)+" Hz（计数估计）",
gap:x=>(1000/x).toFixed(1)+" Hz",
offset:x=>Math.hypot(.3,x).toFixed(3)+" 米（横移固定 0.3 米）",
rtf:x=>"RTF ≈ "+(x/10000).toFixed(2)+"，匀速行程 "+(x*.0003).toFixed(2)+" m",
diff:x=>"v="+((x+.1)/2).toFixed(3)+" m/s，ω="+((x-.1)/.266).toFixed(3)+" rad/s",
lap:x=>(27.2/.3/x).toFixed(1)+" 墙钟秒，仅计理想直行",
remain:x=>x<.03?"本段结束":Math.max(.05,Math.min(.3,.7*x)).toFixed(3)+" m/s",
beam:x=>(-180+360*x/719).toFixed(2)+"°",
rot:x=>"地图坐标 ("+Math.cos(x*Math.PI/180).toFixed(2)+", "+(-4.2+Math.sin(x*Math.PI/180)).toFixed(2)+") m",
ghost:x=>(4*Math.sin(x*Math.PI/180)).toFixed(3)+" m，约 "+(80*Math.sin(x*Math.PI/180)).toFixed(1)+" 格",
span:x=>(x*.05).toFixed(2)+" m",
amcl:x=>(100*4*x/(4*x+100-x)).toFixed(1)+"% 后验概率",
door:x=>x<36?"理想圆也放不下":"居中每侧余量 "+((x-36)/2).toFixed(1)+" cm",
smooth:x=>"新 y = "+(100-Math.min(x,50))+" mm",
goals:x=>"任务覆盖率 "+(25*x)+"%",
pixel:x=>"X = "+((x-320)*2/400).toFixed(3)+" m",
vox:x=>"约 "+Math.round(10*8*3/Math.pow(x/100,3)).toLocaleString("zh-CN")+" 个等体积单元"
};
const $=id=>document.getElementById(id);

const chapter=+document.body.dataset.chapter,prefix=chapter===5?'rover5.':'spark.book.'+chapter+'.';
const parts=[...document.querySelectorAll('[data-mark]')],units=document.body.dataset.units.split(',').map(Number);
const mem={};
function get(k){try{return mem[k]??localStorage.getItem(k)}catch{return mem[k]}}
function set(k,v){mem[k]=v;try{localStorage.setItem(k,v);return true}catch{return false}}
function arr(k){try{return JSON.parse(get(k)||'[]')}catch{return []}}
function sync(){
let n=0;
for(let b of parts){let yes=get(prefix+b.dataset.mark)==='ok';n+=Number(yes);b.textContent=yes?'✓ 已读完这部分 · 撤销':'标记这部分已读完';b.setAttribute('aria-pressed',String(yes))}
$('progress').value=n;$('count').textContent=n+' / '+parts.length;
return n===parts.length
}
for(let b of parts)b.onclick=()=>{
let key=prefix+b.dataset.mark;set(key,get(key)==='ok'?'':'ok');
let done=new Set(arr('spark-done')),auto=prefix+'credited';
if(sync()){set(auto,JSON.stringify(units.filter(i=>!done.has(i))));units.forEach(i=>done.add(i))}
else{arr(auto).forEach(i=>done.delete(i));set(auto,'[]')}
set('spark-done',JSON.stringify([...done]))
}
sync();
const isSmall=matchMedia('(max-width:1150px)');
const links=[...document.querySelectorAll('nav a')],heads=links.map(a=>$(a.hash.slice(1)));
function closeMenu(){document.body.removeAttribute('data-panel');document.querySelectorAll('[data-open]').forEach(b=>b.setAttribute('aria-expanded','false'))}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{
let old=document.body.dataset.panel;closeMenu();if(old!==b.dataset.open){document.body.dataset.panel=b.dataset.open;b.setAttribute('aria-expanded','true')}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
document.addEventListener('click',e=>{if(!e.target.closest('[data-open]')&&!e.target.closest('nav,aside')||e.target.closest('a'))closeMenu()});
let current=-1,waiting=false;
function locate(){waiting=false;let i=0;while(i+1<heads.length&&heads[i+1].getBoundingClientRect().top<125)i++;
if(i===current)return;current=i;links.forEach((a,j)=>a.classList.toggle('active',i===j));let n=$('outline'),a=links[i];
if(a.offsetTop<n.scrollTop+25||a.offsetTop>n.scrollTop+n.clientHeight-55)n.scrollTop=a.offsetTop-n.clientHeight/3;
try{localStorage.setItem('spark.last',chapter+'#'+heads[i].id)}catch{}}
window.addEventListener('scroll',()=>{if(!waiting){requestAnimationFrame(locate);waiting=true}},{passive:true});
window.addEventListener('pageshow',locate);locate();

document.querySelectorAll('.copy').forEach(b=>b.onclick=async()=>{
 const code=b.closest('.sample').querySelector('pre');
 try{await navigator.clipboard.writeText(code.textContent);b.textContent='已复制'}
 catch{window.getSelection().selectAllChildren(code);b.textContent='已选中，请手动复制'}
 setTimeout(()=>b.textContent='复制',2000);
});
document.querySelectorAll('figure[data-lab]').forEach(f=>{
 const input=f.querySelector('input'), out=f.querySelector('output');
 input.oninput=()=>{
   const x=Number(input.value);
   out.textContent=input.value+' '+f.dataset.unit+'　→　'+labs[f.dataset.lab](x);
   f.querySelector('meter').value=x
 }; input.oninput();
});

const work=$('work'),key=prefix+(chapter===5?'report':'notes');
work.value=get(key)??work.value;
work.oninput=()=>{let ok=set(key,work.value);if($('saved'))$('saved').textContent=ok?'已保存在当前浏览器':'请导出保留记录'};
$('md').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([work.value],{type:'text/markdown'}));a.download='Spark-'+chapter+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
const el=$;
if(el('mount')){function update(){let m=+el('mount').value,d=+el('datum').value;el('result').textContent=m+' mm + 31.72 mm'+(d?' + 10 mm':'')+' = '+(m+31.72+d).toFixed(2)+' mm';el('ray').setAttribute('transform','translate(0 '+(80-m)*.82+')');el('base').setAttribute('y1',d?'182':'173.8');el('base').setAttribute('y2',d?'182':'173.8')};el('mount').oninput=el('datum').onchange=update;update()}
if(el('scene')){
const cvs=el('scene'),ctx=cvs.getContext('2d'),pi=Math.PI;
let az=-.88,alt=.52,drag=null;
function poly3d(){
let width=cvs.clientWidth,height=cvs.clientHeight;if(!width)return;let zoom=Math.min(2,window.devicePixelRatio||1);cvs.width=width*zoom;cvs.height=height*zoom;ctx.scale(zoom,zoom);
let z=+el('wheelZ').value,r=+el('tire').value,ex=+el('gap').value,hit=el('hit').checked;
let ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(alt),se=Math.sin(alt),scale=Math.min(width/485,height/440);
function project([x,y,h]){let d=x*ca+y*sa;return [width/2+(-x*sa+y*ca)*scale,height*.56+(se*d-ce*(h-55))*scale,d*ce+se*h]}
function shape(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
ctx.lineWidth=.7;for(let v=-350;v<=350;v+=25){for(let s of [0,1])shape([-350,350].map(t=>project(s?[t,v,0]:[v,t,0])),null,v===0?'#82a798':'#d5e4db')}
let faces=[];function face(pts,col,shade){let p=pts.map(project);faces.push([p.reduce((a,x)=>a+x[2],0)/p.length,p,'rgb('+col.map(x=>Math.min(255,Math.round(x*shade))).join(',')+')'])}
function box(x,y,z,a,b,c,col){let rect=h=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*a/2,y+j*b/2,z+h*c/2]);let lo=rect(-1),hi=rect(1);face(hi,col,1.15);face(lo,col,.6);for(let i=0;i<4;i++){let j=(i+1)%4;face([lo[i],lo[j],hi[j],hi[i]],col,[.85,.68,.75,.95][i])}}
function cyl(x,y,z,r,w,col,side=false){let n=48,ring=t=>Array.from({length:n},(_,i)=>{let a=i*2*pi/n;return side?[x+r*Math.cos(a),y+t*w/2,z+r*Math.sin(a)]:[x+r*Math.cos(a),y+r*Math.sin(a),z+t*w/2]});let a=ring(1),b=ring(-1);face(a,col,1.12);face(b,col,.85);for(let i=0;i<n;i++){let j=(i+1)%n;face([a[i],b[i],b[j],a[j]],col,.85+.23*Math.sin(i*2*pi/n))}}
let green=hit?[66,117,171]:[20,131,113];box(0,0,60,300,200,40,green);
for(let s of [-1,1]){cyl(0,s*(120+ex),z,hit?r:40,20,[47,61,76],true);let q=project([110*s,0,20-ex*.35]);faces.push([q[2],q,'#7d929d','sphere'])}
if(!hit){cyl(0,0,100+ex,35,40,[238,159,44]);box(120,0,92+ex*.7,20,80,24,[44,76,108])}
// Depth-test the actual triangle surfaces so wheels can pass behind the body.
let W=cvs.width,H=cvs.height,img=ctx.getImageData(0,0,W,H),depth=new Float32Array(W*H).fill(-Infinity);
function pixel(i,z,col){if(z<=depth[i])return;depth[i]=z;i*=4;img.data[i]=col[0];img.data[i+1]=col[1];img.data[i+2]=col[2];img.data[i+3]=255}
function tri(a,b,c,col){
let x0=a[0],y0=a[1],u=b[0]-x0,v=b[1]-y0,p=c[0]-x0,q=c[1]-y0,det=u*q-v*p;if(Math.abs(det)<1e-6)return;
let l=Math.max(0,Math.floor(Math.min(x0,b[0],c[0])*zoom)),r=Math.min(W,Math.ceil(Math.max(x0,b[0],c[0])*zoom)),t=Math.max(0,Math.floor(Math.min(y0,b[1],c[1])*zoom)),bot=Math.min(H,Math.ceil(Math.max(y0,b[1],c[1])*zoom));
for(let y=t;y<bot;y++)for(let x=l;x<r;x++){let dx=(x+.5)/zoom-x0,dy=(y+.5)/zoom-y0,s=(dx*q-dy*p)/det,f=(u*dy-v*dx)/det;if(s>=-1e-6&&f>=-1e-6&&s+f<=1.000001)pixel(y*W+x,a[2]+s*(b[2]-a[2])+f*(c[2]-a[2]),col)}
}
for(let [,p,col,kind] of faces){if(kind){let r=20*scale*zoom,xx=p[0]*zoom,yy=p[1]*zoom;for(let y=Math.max(0,Math.floor(yy-r));y<Math.min(H,yy+r);y++)for(let x=Math.max(0,Math.floor(xx-r));x<Math.min(W,xx+r);x++){let z=r*r-(x-xx)**2-(y-yy)**2;if(z>=0)pixel(y*W+x,p[2]+Math.sqrt(z)/scale/zoom,[115,144,156])}}else{let color=col.slice(4,-1).split(',').map(Number);for(let j=2;j<p.length;j++)tri(p[0],p[j-1],p[j],color)}}
ctx.putImageData(img,0,0);
ctx.lineWidth=1.6;ctx.font='bold 12px monospace';for(let [axis,col,x,y] of [['+x','#c1562c',ca,-sa],['+y','#18725c',sa,ca],['+z','#3769b8',0,0]]){let a=[48,height-47],b=[48+y*26,height-47+(axis==='+z'?-ce:se*x)*26];shape([a,b],null,col);ctx.fillStyle=col;ctx.fillText(axis,b[0]-6,b[1]-3)}
let d=z-r;el('clearance').textContent='碰撞体最低点 '+(d>0?'+':'')+d+' mm · '+(d>0?'轮胎悬空':d<0?'轮胎穿入地面':'轮胎与地面相切');el('visualGap').textContent='外观最低点 '+(z-40)+' mm';el('snippet').textContent='<origin xyz="0 0.12 '+((z-60)/1000).toFixed(3)+'"/>  轮轴相对底板\n<cylinder radius="'+(r/1000).toFixed(3)+'" length="0.02"/>  碰撞体';
for(let id of ['wheelZ','tire','gap'])el(id+'Out').textContent=el(id).value+' mm'
}
cvs.onpointerdown=e=>{drag=[e.clientX,e.clientY];cvs.setPointerCapture(e.pointerId)};cvs.onpointermove=e=>{if(!drag)return;az-=(e.clientX-drag[0])*.01;alt=Math.max(0,Math.min(pi/2,alt+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY];poly3d()};cvs.onpointerup=cvs.onpointercancel=()=>drag=null;
for(let id of ['wheelZ','tire','gap','hit'])el(id).oninput=poly3d;
el('front').onclick=()=>{az=0;alt=0;poly3d()};el('above').onclick=()=>{az=0;alt=pi/2;poly3d()};el('reset').onclick=()=>{az=-.88;alt=.52;el('tire').value=el('wheelZ').value=40;el('gap').value=0;el('hit').checked=false;poly3d()};window.addEventListener('resize',poly3d);poly3d();
}
function mapView(){return `<section class="panel map"><canvas id="map" width="426" height="606" aria-label="低位雷达教室地图，可点击查询位置"></canvas><div><small>CLASSROOM　/　0.05 m</small><h3>找一处转弯的余量</h3><p>点选地图或目标，查看与最近占用栅格中心的距离。深绿为占用，米白为空闲，灰色为未知。</p><div id="goals" class="row"></div><output id="coord" aria-live="polite"></output><label><input id="body" type="checkbox" checked> 车体半径 0.18 m</label><br><label><input id="infl" type="checkbox" checked> 距离参考圈 0.30 m</label><p class="quiet">虚线圈以所选点为圆心，便于比较膨胀半径。真实膨胀代价从障碍物向外计算。地图边缘按图幅裁剪。</p></div></section>`}
function initMap(){let c=$("map"),ctx=c.getContext("2d"),ob=[],pts=[[0,-4.2],[2.9,3],[0,3],[2.9,-4.2],[0,-4.2]],sel=1,p=pts[1],back=document.createElement("canvas");back.width=c.width;back.height=c.height;let b=back.getContext("2d");grid.forEach((v,i)=>{let x=i%142,y=Math.floor(i/142);b.fillStyle=v===0?"#173e36":v===205?"#bdcbc5":"#f6f3e8";b.fillRect(x*3,y*3,3,3);if(v===0)ob.push([(x+.5)*.05-3.56,(201.5-y)*.05-5.05])});
function draw(){let [x,y]=p,X=(x+3.56)*60,Y=606-(y+5.05)*60;ctx.drawImage(back,0,0);ctx.setLineDash([]);pts.slice(1).forEach(([a,d],i)=>{let u=(a+3.56)*60,v=606-(d+5.05)*60;ctx.fillStyle="#126754";ctx.beginPath();ctx.arc(u,v,10,0,7);ctx.fill();ctx.fillStyle="white";ctx.font="bold 14px sans-serif";ctx.fillText(i+1,u-4,v+5)});
function ring(r,style,dash){ctx.strokeStyle=style;ctx.lineWidth=2.6;ctx.setLineDash(dash);ctx.beginPath();ctx.arc(X,Y,r,0,7);ctx.stroke()}
if($('body').checked)ring(10.8,'#f16226',[]);if($('infl').checked)ring(18,'#2064c4',[5,3]);ring(2,'#ef5827',[]);
let v=grid[Math.floor(X/3)+142*(201-Math.floor((y+5.05)/.05))],dist=Math.min(...ob.map(([a,d])=>Math.hypot(x-a,y-d)));
$('coord').innerHTML=(sel===0?'起点 / 目标 4':sel<0?'选中点':'目标 '+sel)+' · '+(v===0?'占用':v===254?'空闲':'未知')+'<br>('+x.toFixed(2)+', '+y.toFixed(2)+') m<br>最近占用格　'+dist.toFixed(3)+' m';
[...$('goals').children].forEach((el,i)=>el.classList.toggle('on',i===sel))}
pts.forEach((pt,i)=>{let a=document.createElement('button');a.textContent=i||'起点';a.onclick=()=>{p=pt;sel=i;draw()};$('goals').append(a)});c.onclick=e=>{let r=c.getBoundingClientRect();p=[(e.clientX-r.left)/r.width*7.1-3.56,5.05-(e.clientY-r.top)/r.height*10.1];sel=-1;draw()};$('body').onchange=$('infl').onchange=draw;draw()}
function wheels(){return '<section class="panel wheel"><small>轮距 0.266 m　/　未来 4 秒的理想轨迹</small><svg viewBox="-130 -115 260 230"><path d="M-130 0H130M0 -115V115" stroke="#bed4ca"/><path id="trace" fill="none" stroke="#116551" stroke-width="4"/><circle r="5" fill="#e97134"/></svg>'+['左','右'].map((x,i)=>'<label>'+x+'轮 <span id="sp'+i+'"></span><input id="w'+i+'" type="range" min="-30" max="30" value="'+(i?24:12)+'"></label>').join('')+'<output id="speeds"></output></section>'}
function wheelUpdate(){let a=$('w0').value/100,b=$('w1').value/100,v=(a+b)/2,w=(b-a)/.266;$('sp0').textContent=a+' m/s';$('sp1').textContent=b+' m/s';$('speeds').textContent='v = '+v.toFixed(2)+' m/s　ω = '+w.toFixed(2)+' rad/s';let d='M0 0',x=0,y=0;for(let i=0;i<200;i++){x-=1.8*v*Math.sin(w*(i+.5)/50);y-=1.8*v*Math.cos(w*(i+.5)/50);d+='L'+x+' '+y}$('trace').setAttribute('d',d)}

if($('classroom')){$('classroom').innerHTML=mapView();initMap()}
if($('wheels')){$('wheels').innerHTML=wheels();$('w0').oninput=$('w1').oninput=wheelUpdate;wheelUpdate()}

for(const fig of document.querySelectorAll('figure.plate'))addZoom(fig,()=>fig);
function addZoom(container,active){
 const b=document.createElement('button');b.className='expand';b.textContent='放大图示';container.append(b);
 b.onclick=()=>{
  const fig=active();
  const d=document.createElement('dialog'),exit=document.createElement('button'),pan=document.createElement('div');
  exit.textContent='关闭';exit.onclick=()=>d.close();pan.className='pan';
  pan.append(fig.querySelector('svg').cloneNode(true));d.append(exit,pan,fig.querySelector('figcaption').cloneNode(true));document.body.append(d);d.onclose=()=>d.remove();d.showModal();
 };
}

for (const fig of document.querySelectorAll('.compare')) {
 const buttons=[...fig.querySelectorAll('.switches button')];
 const states=[...fig.querySelectorAll('.state')];
 buttons.forEach((b,i)=>b.onclick=()=>{
  buttons.forEach((el,j)=>{el.setAttribute('aria-pressed',String(i===j));states[j].hidden=i!==j});
  const zoom=fig.querySelector('.expand');
  states[i].append(zoom);
 });
 addZoom(states[0],()=>fig.querySelector('.state:not([hidden])'));
}
