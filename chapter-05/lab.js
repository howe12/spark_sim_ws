const el=id=>document.getElementById(id);
const mem={};function get(k){try{return localStorage.getItem('rover5.'+k)||''}catch{return mem[k]||''}}
function put(k,v){mem[k]=v;try{localStorage.setItem('rover5.'+k,v);return true}catch{return false}}
document.querySelectorAll('button.copy').forEach(b=>b.onclick=async()=>{let code=b.closest('.sample').querySelector('code');try{await navigator.clipboard.writeText(code.textContent);b.textContent='已复制'}catch{window.getSelection().selectAllChildren(code);b.textContent='已选中，请手动复制'}setTimeout(()=>b.textContent='复制',2000)})
const chapter=Number(document.body.dataset.article)
function refresh(){let n=0;for(let i=1;i<=7;i++){let ok=get(i)==='ok';if(ok)n++;el('a'+i).classList.toggle('ok',ok)}el('mark').textContent=get(chapter)==='ok'?'✓ 已学完 · 撤销':'标记本篇已学完';el('counter').textContent=n+' / 7';el('progress').value=n}
el('mark').onclick=()=>{put(chapter,get(chapter)?'':'ok');refresh()};refresh();
if(matchMedia('(min-width:980px)').matches)el('directory').open=true;
function download(name,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
if(el('work')){let w=el('work');w.value=get('report')||w.value;w.oninput=()=>el('saved').textContent=put('report',w.value)?'已保存到当前浏览器':'请导出保存';el('md').onclick=()=>download('chapter-05-report.md',w.value)}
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