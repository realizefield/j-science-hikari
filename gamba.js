(function(){
const G=window.GMB||{}, $=(s,r=document)=>[...r.querySelectorAll(s)];
const QUIZ='.mini-section,.q4,.minitest,.minitest-block,.q-block,.mchips,.word-bank-inline,.gm-head,.gm-bar';
const AREA='.read-box,.point-box,.exp-text,.pt-box,.eq-box,.amber-box,.info-box,.memo-box,.warn-box,.unit-body table,.unit table.tbl';
const el=(t,a={},h='')=>{const e=document.createElement(t);for(const k in a)e.setAttribute(k,a[k]);e.innerHTML=h;return e};
const inQuiz=e=>!!e.closest(QUIZ);
function mark(e){e.classList.add('gm-rs');e.setAttribute('tabindex','0')}
/* 1 穴うめ用の語句 → 赤シート */
$('.kw-blank,.blank-q').forEach(k=>{if(inQuiz(k))return;const a=k.getAttribute('data-a')||'';
  if(!k.textContent.replace(/[\s　_＿（）()①-⑳]/g,''))k.textContent=a;
  k.classList.remove('kw-blank','blank-q');mark(k)});
const areas=$(AREA).filter(a=>!inQuiz(a));
/* 2 太字の大事な語句 → 赤シート */
const SKIP=/^(【.*】|.{0,2}(ポイント|重要|注意|参考|覚え).{0,3}|(例題|例|練習|問)\s*[0-9０-９]*)[：:!！]?$/;
areas.forEach(a=>$('b,strong,.kw',a).forEach(b=>{const t=b.textContent.trim();
  if(!t||t.length>45||SKIP.test(t)||/^【/.test(t)||b.closest('h1,h2,h3,h4,.gm-rs,th')||b.querySelector('img,table,.gm-rs'))return;mark(b)}));
/* 3 本文・まとめ・表の中の同じ語句も赤シート */
const terms=[...new Set($('.gm-rs').map(e=>e.textContent.replace(/[（(][ぁ-んー・\s]+[）)]/g,'').trim()))]
  .filter(t=>t.length>=2&&t.length<=14&&!/^[0-9０-９.,％%]+$/.test(t)&&!/^[0-9０-９]{1,2}[^0-9０-９]?$/.test(t));
function wrapNode(n,parts){const f=document.createDocumentFragment();parts.forEach(([s,hit])=>{if(!s)return;
  if(hit){const x=document.createElement('span');x.textContent=s;mark(x);f.appendChild(x)}else f.appendChild(document.createTextNode(s))});n.replaceWith(f)}
function textNodes(a){const w=document.createTreeWalker(a,NodeFilter.SHOW_TEXT),out=[];let n;while(n=w.nextNode()){
  if(n.nodeValue.trim()&&!n.parentElement.closest('.gm-rs,h1,h2,h3,h4,th,.label,button,svg,script,style,caption,.caption'))out.push(n)}return out}
/* 「語句……説明」の形のまとめは、語句の側を隠す */
$('.point-box li').forEach(li=>textNodes(li).forEach(n=>{const m=n.nodeValue.match(/^(\s*)([^…：:。、（(]{2,14})(……|…|：)/);
  if(m&&n===textNodes(li)[0])wrapNode(n,[[m[1]],[m[2],1],[n.nodeValue.slice(m[1].length+m[2].length)]])}));
if(terms.length){const re=new RegExp('('+terms.sort((a,b)=>b.length-a.length).map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')');
  areas.forEach(a=>textNodes(a).forEach(n=>{const p=n.nodeValue.split(re);if(p.length>1)wrapNode(n,p.map((s,i)=>[s,i%2]))}))}
/* 見出し・ボタン類 */
const head=el('header',{class:'gm-head'},'<div class="in"><h1></h1><p></p><nav class="gm-units"></nav></div>');
head.querySelector('h1').textContent=G.title||document.title;head.querySelector('p').textContent=G.sub||'';
(G.units||[]).forEach(u=>{const a=el('a',{href:u[1]});a.textContent=u[0];if(u[2])a.setAttribute('aria-current','page');head.querySelector('nav').appendChild(a)});
document.body.prepend(head);
const count=$('.gm-rs').length;
const bar=el('div',{class:'gm-bar'},'<div class="in"></div>'),box=bar.firstChild;
const list=el('div',{class:'gm-terms'});
if(count){
  document.body.classList.add('gm-sheet');
  const s=el('button',{type:'button','aria-pressed':'true'},'🟥 赤シート');box.appendChild(s);
  s.onclick=()=>{const on=document.body.classList.toggle('gm-sheet');s.setAttribute('aria-pressed',on);$('.gm-rs.open').forEach(e=>e.classList.remove('open'))};
  const t=el('button',{type:'button','aria-pressed':'false'},'📒 用語');box.appendChild(t);
  const seen=new Set();$('.gm-rs').forEach(e=>{const k=e.textContent.trim();if(seen.has(k)||k.length>14)return;seen.add(k);
    const b=el('button',{type:'button'});b.textContent=k;b.onclick=()=>{e.classList.add('open');e.scrollIntoView({behavior:'smooth',block:'center'})};list.appendChild(b)});
  t.onclick=()=>{t.setAttribute('aria-pressed',list.classList.toggle('on'));if(list.classList.contains('on'))list.scrollIntoView({block:'nearest'})};
}
(G.links||[]).forEach(l=>{const a=el('a',{href:l[1],class:'ext'});a.textContent=l[0];box.appendChild(a)});
head.after(bar);bar.after(list);
document.addEventListener('click',e=>{const r=e.target.closest('.gm-rs');if(r)r.classList.toggle('open')});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('gm-rs'))e.target.classList.toggle('open')});
/* 読み上げ（端末の音声） */
if('speechSynthesis' in window)$('.unit,.unit-card').forEach(u=>{const src=$('.read-box,.exp-text,.pt-box',u).filter(x=>!inQuiz(x)&&!x.parentElement.closest('.exp-text,.read-box'));
  if(!src.length)return;const b=el('button',{type:'button',class:'gm-read'},'🔊 読み上げ');src[0].before(b);
  b.onclick=()=>{if(speechSynthesis.speaking){speechSynthesis.cancel();return}
    src.forEach(x=>x.textContent.split(/[。\n]/).map(s=>s.trim()).filter(Boolean).forEach(s=>{const m=new SpeechSynthesisUtterance(s);m.lang='ja-JP';speechSynthesis.speak(m)}))}});
})();
