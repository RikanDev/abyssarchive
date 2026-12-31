const $=s=>document.querySelector(s)
const paths={music:'M9 18V5l11-2v13M9 18a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0M20 16a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0',mail:'M3 5h18v14H3z M3 6l9 7 9-7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',close:'M6 6l12 12M18 6L6 18',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',expand:'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'}
function icon(key){return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const rich=s=>esc(s).replace(/https?:\/\/\S+/g,url=>'<a href="'+url+'" target="_blank" rel="noopener">출처 보기 ↗</a>')
const num=n=>String(n).padStart(2,'0')

const slides=[cards[0],cards[4],cards[2],cards[1]]
let pos=0
function slide(n){
 pos=(n+slides.length)%slides.length
 const p=slides[pos]
 $('#cover').src=p.src;$('#cover').alt=p.name
 $('#slide').textContent=num(pos+1)
 $('#caption').innerHTML=p.name+icon('expand')
}
slide(0)
$('#prev').onclick=()=>slide(pos-1)
$('#next').onclick=()=>slide(pos+1)
$('#caption').onclick=$('#cover').onclick=()=>show(slides,pos)
document.querySelectorAll('dialog').forEach(d=>{
 const b=document.createElement('button')
 b.className='close';b.innerHTML=icon('close');b.ariaLabel='닫기';b.onclick=()=>d.close();d.append(b)
 d.onclick=e=>{if(e.target===d)d.close()}
})

document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>$('#'+b.dataset.open).showModal())
document.querySelectorAll('.copy').forEach(b=>{
 const original=b.textContent,email='rikandev@gmail.com'
 b.title='이메일 주소 복사'
 b.onclick=async()=>{
   try{await navigator.clipboard.writeText(email)}
   catch{
     const field=document.createElement('textarea')
     field.value=email;field.style.position='fixed';field.style.opacity=0
     ;(b.closest('dialog')||document.body).append(field)
     field.select()
     let ok=false
     try{ok=document.execCommand('copy')}catch{}
     field.remove()
     if(!ok){window.prompt('주소를 선택해 복사해 주세요.',email);return}
   }
   b.textContent='이메일 주소를 복사했습니다'
   clearTimeout(b.timer);b.timer=setTimeout(()=>b.textContent=original,1800)
 }
})
function button(label,action){
 const b=document.createElement('button')
 b.textContent=label;b.onclick=action;return b
}
let list,index
function show(set,n,variant=0){
 list=set;index=(n+set.length)%set.length
 const item=set[index],p=item.items?.[variant]||item,v=$('#viewer')
 $('#detail').innerHTML='<div class="stage"><img alt="'+esc(p.name)+'" src="'+p.src+'"></div>'+
 '<div class="tools"><button aria-label="이전 자료" id="back">'+icon('left')+'</button>'+(index+1)+' / '+list.length+'<button aria-label="다음 자료" id="forward">'+icon('right')+'</button><button id="zoom">원본 크기</button><a href="'+p.src+'" target="_blank" rel="noopener">원본 열기 ↗</a></div>'+
 '<article><small>'+[p.cat,p.tag].filter(Boolean).join(' · ')+'</small><h2>'+esc(p.name)+'</h2><div id="variants"></div>'+(p.desc?'<p>'+rich(p.desc)+'</p>':'')+'</article>'
 if(item.kind=='versions')item.items.forEach((x,i)=>{
   const b=button(x.version,()=>show(set,index,i))
   b.setAttribute('aria-pressed',variant===i);$('#variants').append(b)
 })
 if(!v.open)v.showModal()
 v.scrollTop=0
 $('#back').onclick=()=>show(list,index-1);$('#forward').onclick=()=>show(list,index+1)
 $('#zoom').onclick=$('.stage img').onclick=()=>$('#zoom').textContent=$('.stage').classList.toggle('full')?'화면 맞춤':'원본 크기'
}
$('#viewer').onkeydown=e=>{
 if($('.full'))return
 if(e.key=='ArrowLeft')show(list,index-1)
 if(e.key=='ArrowRight')show(list,index+1)
}
const query=$('#query'),result=$('#results'),trail=$('#trail')
const pics=cards.flatMap(c=>c.items)
const norm=s=>s.toLowerCase().replace(/\s/g,'')
let page,cat,sub,folder,series,episode,filtered,limit
function chips(id,items,value,action){
 const box=$(id);box.replaceChildren()
 items.forEach(x=>{
 const b=button(x||'모두 보기',()=>{
   action(x)
   const hash='#'+page+'/'+encodeURIComponent(cat)+(sub?'/'+encodeURIComponent(sub):'')
   try{history.replaceState(null,'',hash)}catch{}
   render()
 })
 if(x=='전체')b.innerHTML=icon('grid')+'전체'
 b.setAttribute('aria-pressed',x===value)
 box.append(b)
 })
}
function crumb(text,hash){
 const a=document.createElement('a');a.href=hash;a.textContent=text
 trail.append(a,document.createTextNode(' / '))
}
function heading(name,count){
 $('#title').innerHTML=esc(name)+(count==null?'':' <span>'+count+'</span>')
}
function render(){
 const book=page=='guide'
 result.replaceChildren();trail.replaceChildren()
 $('#notice').textContent='';$('#more').hidden=true
 $('#filters').replaceChildren();$('#subs').replaceChildren()
 query.parentElement.hidden=!!episode
 if(page=='comics')return webtoons()
 const source=folder?folder.items:book?guide:cards
 if(folder){
   crumb('자료 전시','#gallery')
   crumb(folder.cat,'#gallery/'+encodeURIComponent(folder.cat))
   if(folder.tag&&folder.cat=='스크린샷'){
     const tag=folder.tag.split(' · ')[0]
     crumb(tag,'#gallery/'+encodeURIComponent(folder.cat)+'/'+encodeURIComponent(tag))
   }
   trail.append(folder.name)
 }else{
   chips('#filters',book?['전체','캐릭터','몬스터','아이템','소환펫','지도','용어']:['전체','일러스트','스크린샷','캐릭터','몬스터','아이템','소환펫','출판물','기타'],cat,x=>{cat=x;sub=''})
   const tags=[...new Set(source.filter(p=>p.cat==cat).map(p=>p.tag?.split(' · ')[0]).filter(Boolean))]
   chips('#subs',tags.length>1?['',...tags]:[],sub,x=>sub=x)
 }
 filtered=source.filter(p=>(folder||cat=='전체'||p.cat==cat)&&(!sub||p.tag.startsWith(sub))&&
   norm([p.name,p.cat,p.tag,p.desc,...(p.items||[]).flatMap(x=>[x.name,x.desc,x.version])].join(' ')).includes(norm(query.value)))
 heading(folder?.name||(book?'게임 도감':'자료 전시'),filtered.length)
 result.className=book?'records':'gallery';limit=0;append()
 if(!filtered.length)empty()
}
function empty(){result.innerHTML='<p class="empty">일치하는 자료가 없습니다. 다른 검색어나 분류를 선택해 주세요.</p>'}
function append(){
 const stop=Math.min(limit+24,filtered.length)
 const images=filtered.filter(x=>x.kind!='folder')
 for(;limit<stop;limit++){
 const p=filtered[limit],card=document.createElement(page=='guide'?'article':'button')
 if(page=='guide'){
   const linked=p.image?[{...p,src:p.image}]:pics.filter(x=>x.entry===guide.indexOf(p))
   card.innerHTML='<small>'+p.cat+'</small><h3>'+esc(p.name)+'</h3><p>'+rich(p.desc)+'</p>'
   linked.forEach((x,j)=>{
     const b=button('',()=>show(linked,j));b.innerHTML='<img loading="lazy" src="'+x.src+'" alt="'+esc(x.name)+'">';card.append(b)
   })
 }else{
   const compact=['캐릭터','몬스터','아이템','소환펫'].includes(p.cat)
   const badge=p.kind?'<span class="badge">'+(p.kind=='folder'?'<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2 5q0-2 2-2h6l3 3h7q2 0 2 2v10q0 2-2 2H4q-2 0-2-2z"/></svg> '+p.items.length+'장':p.items.length+'가지 버전')+'</span>':''
   card.innerHTML='<div class="thumb '+(compact?'compact':'')+'"><img loading="lazy" alt="" src="'+p.src+'">'+badge+'</div><div class="text"><small>'+[p.cat,p.tag].filter(Boolean).join(' · ')+'</small><strong>'+esc(p.name)+'</strong></div>'
   card.onclick=()=>{if(p.kind=='folder')location.hash='folder/'+cards.indexOf(p);else show(images,images.indexOf(p))}
 }
 result.append(card)
 }
 $('#more').hidden=stop>=filtered.length
}
function webtoons(){
 const matches=e=>norm(e.name+' '+e.desc).includes(norm(query.value))
 if(series)crumb('웹툰','#comics')
 if(episode){
   crumb(series.name,'#comics/'+comics.indexOf(series));trail.append(episode.name.split(' ').at(-1)+'화')
   heading(episode.name)
   result.className='reader'
   result.innerHTML='<p>'+rich(episode.desc)+'</p><img draggable="false" src="'+episode.src+'" alt="'+esc(episode.name)+'"><div class="readingNav"></div>'
   const strip=$('.reader img')
   let origin
   strip.onpointerdown=e=>{
     if(e.pointerType!='mouse'||e.button!==0)return
     origin=window.scrollY+e.clientY;strip.setPointerCapture(e.pointerId)
   }
   strip.onpointermove=e=>{if(strip.hasPointerCapture(e.pointerId)&&e.pointerType=='mouse'&&e.buttons===1)window.scrollTo(0,origin-e.clientY)}
   const id=comics.indexOf(series),n=series.episodes.indexOf(episode)
   const controls=$('.readingNav')
   const before=series.episodes.slice(0,n).findLastIndex(e=>e.src)
   const after=series.episodes.findIndex((e,i)=>i>n&&e.src)
   if(before>=0)controls.append(button('← 이전 화',()=>readEpisode(id,before)))
   controls.append(button('목록',()=>location.hash='comics/'+id))
   if(after>=0)controls.append(button('다음 화 →',()=>readEpisode(id,after)))
   return
 }
 result.className='episodes'
 if(series)trail.append(series.name)
 let count=0
 comics.forEach((s,i)=>{
   if(series&&s!==series)return
   const rows=s.episodes.filter(matches)
   if(!rows.length)return
   count+=rows.length
   if(!series&&!query.value){
     const b=button('',()=>location.hash='comics/'+i)
     b.className='series'
     b.innerHTML='<img src="'+rows[0].thumb+'" alt=""><span><small>웹툰 · '+rows.length+'화</small><strong>'+s.name+'</strong></span>'+icon('right')
     result.append(b);return
   }
   rows.forEach(e=>{
     const row=document.createElement('div'),b=button('',()=>readEpisode(i,s.episodes.indexOf(e)))
     row.className=e.src?'episode':'episode lost'
     b.innerHTML='<img src="'+e.thumb+'" alt=""><span><strong>'+esc(e.name)+'</strong><span>'+esc(e.desc.replace(/https?:\/\/\S+/g,'').trim())+'</span></span>'+icon('right')
     row.append(b);result.append(row)
   })
 })
 heading(series?.name||'웹툰',count)
 if(!count)empty()
}
function readEpisode(i,j){
 if(!comics[i].episodes[j].src){$('#missing').showModal();return}
 location.hash='comics/'+i+'/'+j
}
$('#more').onclick=append;query.oninput=render
function route(){
 const [key,a,b]=location.hash.slice(1).split('/')
 page=['guide','comics'].includes(key)?key:'gallery'
 folder=key=='folder'&&cards[a]?.kind=='folder'?cards[a]:null
 series=page=='comics'?comics[a]:null
 episode=series?.episodes[b]
 if(episode&&!episode.src){episode=null;$('#missing').showModal()}
 document.querySelectorAll('nav a').forEach(x=>x.classList.toggle('active',x.hash=='#'+page))
 $('#hero').hidden=page!='gallery'||!!folder
 cat=(key=='gallery'||key=='guide')&&a?decodeURIComponent(a):'전체'
 sub=key=='gallery'&&b?decodeURIComponent(b):''
 query.value='';render()
 window.scrollTo(0,key=='gallery'?$('#catalog').offsetTop-$('header').offsetHeight-16:0)
}
window.onhashchange=route
document.querySelectorAll('header a,footer a').forEach(a=>a.onclick=()=>{if(location.hash==a.hash)route()})
route()
const audio=$('audio'),sound=$('#sound'),panel=$('#player'),seek=$('#seek'),vol=$('#volume')
let current=0,mode='one'
function toggle(on){panel.hidden=!on;sound.setAttribute('aria-expanded',on);if(!on)volumePanel(false)}
function volumePanel(on){$('#volumeBox').hidden=!on;$('#volumeBtn').setAttribute('aria-expanded',on)}
sound.onclick=()=>toggle(panel.hidden);$('#hide').onclick=()=>toggle(false)
$('#volumeBtn').onclick=()=>volumePanel($('#volumeBox').hidden)
document.addEventListener('click',e=>{if(!panel.contains(e.target)&&!sound.contains(e.target))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key=='Escape')toggle(false)})
const clock=t=>Number.isFinite(t)?Math.floor(t/60)+':'+num(Math.floor(t%60)):'0:00'
function track(i){
 current=i;audio.src=music[i].src
 $('#now').textContent=num(i+1)+' · '+music[i].name
 $('#tracks').querySelectorAll('button').forEach((b,j)=>b.classList.toggle('chosen',i==j))
 seek.value=seek.max=0;$('#elapsed').textContent=$('#duration').textContent='0:00'
}
function play(){
 audio.play().catch(e=>{if(e.name!='AbortError')$('#now').textContent='재생하지 못했습니다. 다시 선택해 주세요.'})
}
function setMode(value){
 mode=value;audio.loop=mode=='one'
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode==mode))
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode))
music.forEach((m,i)=>$('#tracks').append(button(num(i+1)+'　'+m.name,()=>{track(i);play()})))
audio.onended=()=>{
 if(mode=='order')track((current+1)%music.length)
 if(mode=='loop')track(Math.floor(Math.random()*music.length))
 play()
}
audio.ondurationchange=()=>{
 seek.max=Number.isFinite(audio.duration)?audio.duration:0
 $('#duration').textContent=clock(audio.duration)
}
audio.ontimeupdate=()=>{seek.value=audio.currentTime;$('#elapsed').textContent=clock(audio.currentTime)}
seek.oninput=()=>{if(audio.readyState)audio.currentTime=Number(seek.value)}
vol.oninput=()=>{audio.volume=Number(vol.value)/100;$('#level').textContent=vol.value+'%'}
$('#play').onclick=()=>audio.paused?play():audio.pause()
audio.onplay=audio.onpause=()=>{
 sound.classList.toggle('playing',!audio.paused)
 $('#play').textContent=audio.paused?'▶':'Ⅱ'
 $('#play').setAttribute('aria-label',audio.paused?'재생':'일시 정지')
}
track(0);setMode('one');vol.oninput()
