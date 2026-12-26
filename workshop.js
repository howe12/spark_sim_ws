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
const {chapter,part,units}=document.body.dataset;
const keys=units.split(',').map(Number), prefix='spark.book.'+chapter+'.';
const links=[...document.querySelectorAll('#directory a')];
let local={};
function get(k){try{return localStorage.getItem(k)??local[k]}catch{return local[k]}}
function set(k,v){local[k]=v;try{localStorage.setItem(k,v)}catch{$('status').textContent='存储不可用，请手动保存记录'}}
function refresh(){
  let count=0;
  links.forEach((a,i)=>{let ok=get(prefix+(i+1))==='ok';a.classList.toggle('ok',ok);if(ok)count++});
  $('progress').value=count;
  $('counter').textContent=count+' / '+links.length;
  $('mark').textContent=get(prefix+part)==='ok'?'撤销本篇完成':'本篇已学完';
}
$('directory').open=matchMedia('(min-width:980px)').matches;
$('mark').onclick=()=>{
  const k=prefix+part, old=get(k)==='ok';
  set(k,old?'':'ok');refresh();
  let done=new Set(JSON.parse(get('spark-done')||'[]'));
  const auto=prefix+'credited';
  if($('progress').value===links.length){
    set(auto,JSON.stringify(keys.filter(i=>!done.has(i))));
    keys.forEach(i=>done.add(i))
  }else if(old){
    JSON.parse(get(auto)||'[]').forEach(i=>done.delete(i));set(auto,'[]')
  }
  set('spark-done',JSON.stringify([...done]));
};
window.addEventListener('pageshow',refresh);refresh();
document.querySelectorAll('.copy').forEach(b=>b.onclick=async()=>{
 const code=b.parentNode.nextElementSibling;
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
if($('work')){
 const key=prefix+'notes';
 $('work').value=get(key)??$('work').value;
 $('work').oninput=()=>set(key,$('work').value);
 $('md').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('work').value],{type:'text/markdown'}));a.download='Spark-'+chapter+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
}