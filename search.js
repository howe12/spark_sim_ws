(()=>{
'use strict';
const here=Number(document.body.dataset.chapter)||0;
const dialog=document.createElement('dialog');
dialog.id='dictionary';
dialog.setAttribute('aria-label','查词与全书检索');
dialog.innerHTML='<div class="qbar"><input type="search" aria-label="搜索正文、命令或节号" placeholder="输入术语、命令或节号"><button type="button">关闭</button></div><div id="examples"></div><div id="results"></div>';
document.body.append(dialog);
const input=dialog.querySelector('input'),out=dialog.querySelector('#results');
const el=(tag,txt,cls='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=txt;return e};
const key=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
const tokens=s=>key(s).split(' ').filter(Boolean);
const jump=(id)=>{let [n,k]=id.split('.');return (+n===here?'':(here?'../':'./')+'chapter-'+n.padStart(2,'0')+'/')+'#'+(/^\d+$/.test(k)?'s'+k:k)};
function pair(label,txt,id,cls,needle=''){
 const a=el('a','',cls);a.href=jump(id);a.append(el('strong',label),el('small',/^\d+\.\d+$/.test(id)?'§ '+id+' ↗':'第 '+id.split('.')[0]+' 章 ↗'));
 const p=el('p','');const pos=txt.toLowerCase().indexOf(needle);
 if(needle&&pos>=0)p.append(txt.slice(0,pos),el('mark',txt.slice(pos,pos+needle.length)),txt.slice(pos+needle.length));else p.textContent=txt;
 a.append(p);a.addEventListener('click',()=>dialog.close());out.append(a)
}
function run(){
 const q=key(input.value),t=tokens(q);out.replaceChildren();out.scrollTop=0;
 const glossary=window.sparkBook.terms,book=window.sparkBook.pages;
 const matches=glossary.filter(([id,label,desc])=>!q?+id.split('.')[0]===here:id===q||t.every(s=>key(label).includes(s)));
 matches.sort((a,b)=>Number(tokens(b[1]).includes(q))-Number(tokens(a[1]).includes(q)));
 if(matches.length){
  out.append(el('h3',q?'术语释义':'本章常用术语'));
  for(const [id,title,desc] of matches)pair(title,desc,id,'meaning');
 }
 if(!q){out.append(el('h3','按章节查阅'));for(const [id,title,desc] of glossary)if(+id.split('.')[0]!==here)pair(title,desc,id,'meaning');return}
 let found=[];
 for(const [id,title,txt] of book){
  const search=key(title+' '+txt);
  if(id!==q&&!t.every(word=>search.includes(word)))continue;
  const rank=(id===q?100:0)+(matches.some(v=>v[0]===id)?12:0)+(key(title).includes(q)?6:0)+(+id.split('.')[0]===here?2:0);
  found.push([rank,id,title,txt]);
 }
 found.sort((a,b)=>b[0]-a[0]);
 if(!found.length&&!matches.length){out.append(el('p','没有找到相符的小节。试试更短的词，如“轮距”“碰撞”或“里程计”。'));return}
 out.append(el('h3','相关小节 · '+found.length));
 for(const [,id,title,txt] of found){
  const word=t.find(w=>txt.toLowerCase().includes(w))||'',p=Math.max(0,txt.toLowerCase().indexOf(word)-28);
  const clip=(p?'…':'')+txt.slice(p,p+104)+(txt.length>p+104?'…':'');
  pair(title,clip,id,'match',word);
 }
}
function open(q=''){input.value=q;run();if(!dialog.open)dialog.showModal();input.focus();input.select()}
for(const term of ['origin','TF','轮距','/scan','AMCL','内参']){
 const b=el('button',term);b.onclick=()=>open(term);dialog.querySelector('#examples').append(b)
}
dialog.querySelector('button').onclick=()=>dialog.close();
input.addEventListener('input',run);
input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();out.querySelector('a')?.click()}};
document.getElementById('lookup').onclick=()=>open();
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&!e.target.closest('input,textarea,select,[contenteditable]')&&!document.querySelector('dialog[open]')){e.preventDefault();open()}
});
const find=document.getElementById('find');
if(find)find.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)open(find.value)};
if(here){
 const words=new Map();
 for(const [,label] of window.sparkBook.terms)for(const term of label.split(' '))words.set(term.toLowerCase(),term);
 for(const code of document.querySelectorAll('main p code')){
  const term=words.get(code.textContent.trim().toLowerCase());
  if(!term||code.closest('a,button'))continue;
  const b=el('button',code.textContent,'termLink');b.title='查看 '+term+' 的含义';b.onclick=()=>open(term);code.replaceWith(b);
 }
}
})();
