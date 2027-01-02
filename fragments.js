/* Fragments: no third-party network request until a visitor chooses to load it. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SlidouFragments=api;})(typeof window==='object'?window:globalThis,function(){
'use strict';
const LABELS={image:'Image',video:'Vidéo',youtube:'YouTube',spotify:'Spotify',tweet:'Tweet',text:'Texte',link:'Lien'};
const EXT_IMAGE=/\.(?:webp|png|jpe?g|gif|avif)$/i,EXT_VIDEO=/\.(?:mp4|webm)$/i;
function https(value){try{const u=new URL(String(value||''));return u.protocol==='https:'&&!u.username&&!u.password?u:null}catch{return null}}
function provider(value){
 const u=https(value);if(!u||u.port)return null;
 const h=u.hostname.toLowerCase(),path=u.pathname;
 if(['youtube.com','www.youtube.com','m.youtube.com','youtu.be','youtube-nocookie.com','www.youtube-nocookie.com'].includes(h)){
  const id=h==='youtu.be'?path.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1]:/^\/watch\/?$/.test(path)?u.searchParams.get('v'):path.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
  if(/^[A-Za-z0-9_-]{11}$/.test(id||''))return {type:'youtube',id,embed:'https://www.youtube-nocookie.com/embed/'+id};
 }
 if(h==='open.spotify.com'){
  const match=path.match(/^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]{22})\/?$/i);
  if(match){const kind=match[1].toLowerCase(),id=match[2];return {type:'spotify',kind,id,embed:'https://open.spotify.com/embed/'+kind+'/'+id}}
 }
 if(['x.com','www.x.com','twitter.com','www.twitter.com','mobile.twitter.com','mobile.x.com'].includes(h)){
  const match=path.match(/^(?:\/[A-Za-z0-9_]{1,15}|\/i\/web)\/status\/([0-9]{1,25})(?:\/(?:photo|video)\/[0-9]+)?\/?$/);
  if(match)return {type:'tweet',id:match[1],embed:'fragment-tweet.html?id='+match[1]};
 }
 return null;
}
function media(value,type){
 if(typeof value!=='string'||!/^fragments\/[^/\\]+$/.test(value)||/[<>:"|?*#%\x00-\x1f]/.test(value)||value.split('/')[1].startsWith('.'))return '';
 return (type==='image'?EXT_IMAGE:EXT_VIDEO).test(value)?'fragments/'+encodeURIComponent(value.split('/')[1]):'';
}
function asDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';const d=new Date(value+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value?value:''}
function normalize(raw,index=0){
 if(!raw||typeof raw!=='object'||!Object.hasOwn(LABELS,raw.type))return null;
 const type=raw.type,url=https(raw.url),date=asDate(raw.date);
 const title=typeof raw.title==='string'?raw.title.trim():'',note=typeof raw.note==='string'?raw.note.trim():'';
 const local=(type==='image'||type==='video')?media(raw.media,type):'';
 const embed=provider(url?.href);
 if(!date)return null;
 if(['youtube','spotify','tweet'].includes(type)&&!url)return null;
 if(type==='link'&&!url)return null;
 if(type==='text'&&!title&&!note)return null;
 if(['image','video'].includes(type)&&!local&&!url)return null;
 return {type,title,note,date,index,pinned:raw.pinned===true,url:url?.href||'',local,embed:embed?.type===type?embed:null};
}
function ordered(input){
 return (Array.isArray(input)?input:[]).map(normalize).filter(Boolean).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.date.localeCompare(a.date)||b.index-a.index);
}
function elem(tag,cls='',text=''){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
function link(url,label){const a=elem('a','fragment-source',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
let active=null,resize=null,lazyVideo=null,themeObserver=null,layoutFrame=0;
function noteFor(item){return item.note?elem('p','fragment-note',item.note):null}
function fallback(host,msg){host.replaceChildren(elem('p','fragment-failure',msg))}
function addEmbed(host,item){
 const p=item.embed;if(!p)return;
 const b=elem('button','fragment-load',p.type==='tweet'?'Afficher le tweet':p.type==='spotify'?'Charger le lecteur Spotify':'Charger la vidéo YouTube');
 b.type='button';b.prepend(elem('span','fragment-play',p.type==='tweet'?'𝕏':p.type==='spotify'?'♫':'▶'));
 const privacy=elem('small','fragment-privacy','Le contenu externe est chargé sur demande.');
 host.append(b,privacy);
 b.onclick=()=>{
  if(!host.isConnected)return;
  host.replaceChildren();
  const iframe=elem('iframe','fragment-frame');iframe.title=item.title||LABELS[item.type];iframe.loading='lazy';iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allowFullscreen=true;
  iframe.setAttribute('allow','encrypted-media; picture-in-picture; fullscreen');
  if(item.type==='tweet'){
   iframe.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
   iframe.src=p.embed+'&theme='+(document.body.classList.contains('dark-mode')?'dark':'light');iframe.style.height='220px';
  } else {
   iframe.src=p.embed;
   if(item.type==='spotify'){iframe.style.height=p.kind==='track'||p.kind==='episode'?'152px':'352px';iframe.classList.add('fragment-spotify-frame')}
   else iframe.classList.add('fragment-youtube-frame');
  }
  iframe.addEventListener('error',()=>fallback(host,'Le lecteur ne peut pas être chargé. Ouvre la source originale.'));
  host.append(iframe);
 };
}
function addMedia(host,item){
 const local=item.local;
 if(item.type==='image'){
  const show=src=>{const img=elem('img','fragment-image');img.alt=item.title||'Image ajoutée au mur';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>fallback(host,'Image indisponible.'));img.src=src;host.replaceChildren(img)};
  if(local){show(local);return}
  if(item.url&&EXT_IMAGE.test(new URL(item.url).pathname)){const b=elem('button','fragment-load','Afficher l’image externe');b.type='button';b.onclick=()=>show(item.url);host.append(b)}
 }else {
  const show=src=>{const video=elem('video','fragment-video');video.controls=true;video.preload='metadata';video.playsInline=true;video.addEventListener('error',()=>fallback(host,'Vidéo indisponible ou format incompatible.'));host.replaceChildren(video);if(local&&lazyVideo){video.dataset.fragmentSrc=src;lazyVideo.observe(video)}else video.src=src};
  if(local){show(local);return}
  if(item.url&&EXT_VIDEO.test(new URL(item.url).pathname)){const b=elem('button','fragment-load','Charger la vidéo externe');b.type='button';b.onclick=()=>show(item.url);host.append(b)}
 }
}
function build(item){
 const card=elem('article','fragment-card'+(item.pinned?' fragment-pinned':'')+' fragment-type-'+item.type),inside=elem('div','fragment-inner');
 const hasMedia=!!item.embed||['image','video'].includes(item.type);
 if(hasMedia){
  const host=elem('div','fragment-media');
  if(item.embed)addEmbed(host,item);else if(['image','video'].includes(item.type))addMedia(host,item);
  if(host.childNodes.length)inside.append(host);
 }
 const body=elem('div','fragment-card-body'),meta=elem('div','fragment-meta');
 meta.append(elem('span','',LABELS[item.type]+' · '+new Intl.DateTimeFormat('fr-FR',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(item.date+'T12:00:00Z'))));
 if(item.pinned)meta.append(elem('span','fragment-pin','◆ Épinglé'));
 body.append(meta);
 if(item.type==='text'){
  if(item.title)body.append(elem('h3','fragment-card-title',item.title));
  if(item.note)body.append(elem('blockquote','fragment-quote',item.note));
 }else{
  if(item.title)body.append(elem('h3','fragment-card-title',item.title));
  const n=noteFor(item);if(n)body.append(n);
 }
 if(item.url)body.append(link(item.url,item.type==='youtube'?'Ouvrir sur YouTube ↗':item.type==='spotify'?'Ouvrir sur Spotify ↗':item.type==='tweet'?'Voir le tweet original ↗':'Voir la source originale ↗'));
 else if(item.local)body.append(link(item.local,item.type==='image'?'Ouvrir l’image ↗':'Ouvrir la vidéo ↗'));
 inside.append(body);card.append(inside);return card;
}
function layout(){
 layoutFrame=0;if(!active)return;
 const grid=active.querySelector('#fragments-latest');
 if(!grid||getComputedStyle(grid).display!=='grid')return;
 const style=getComputedStyle(grid),row=parseFloat(style.gridAutoRows),gap=parseFloat(style.rowGap);
 if(!(row>0)||!(gap>=0))return;
 for(const card of grid.children){const inner=card.querySelector('.fragment-inner');if(inner)card.style.gridRowEnd='span '+Math.max(1,Math.ceil((inner.getBoundingClientRect().height+2+gap)/(row+gap)))}
}
function requestLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(layout)}
function onTheme(){if(!active)return;const theme=document.body.classList.contains('dark-mode')?'dark':'light';for(const frame of active.querySelectorAll('iframe[sandbox]')){const url=new URL(frame.src,location.href);if(url.searchParams.get('theme')!==theme){url.searchParams.set('theme',theme);frame.src=url.href}}}
function onMessage(e){
 if(!active||!e.data||e.data.type!=='slidou-fragment-tweet-height'||typeof e.data.height!=='number'||!Number.isFinite(e.data.height))return;
 for(const frame of active.querySelectorAll('iframe[sandbox]'))if(e.source===frame.contentWindow){frame.style.height=Math.round(Math.max(100,Math.min(1600,e.data.height)))+'px';break}
}
function unmount(){
 if(resize){resize.disconnect();resize=null}if(lazyVideo){lazyVideo.disconnect();lazyVideo=null}if(themeObserver){themeObserver.disconnect();themeObserver=null}if(layoutFrame){cancelAnimationFrame(layoutFrame);layoutFrame=0}
 if(active){for(const media of active.querySelectorAll('video')){media.pause();media.removeAttribute('src');media.load()}for(const frame of active.querySelectorAll('iframe'))frame.remove();active.querySelectorAll('.fragment-cards').forEach(x=>x.replaceChildren())}
 if(typeof window!=='undefined'){window.removeEventListener('resize',requestLayout);window.removeEventListener('message',onMessage)}active=null;
}
function mount(input){
 unmount();active=document.getElementById('page-fragments');if(!active)return;if(typeof IntersectionObserver==='function')lazyVideo=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting&&entry.target.isConnected){lazyVideo?.unobserve(entry.target);const src=entry.target.dataset.fragmentSrc;if(src){entry.target.src=src;delete entry.target.dataset.fragmentSrc}}}},{rootMargin:'300px'});
 const rows=ordered(input),pinned=rows.filter(x=>x.pinned),latest=rows.filter(x=>!x.pinned);
 active.querySelector('#fragments-count').textContent=rows.length+' fragment'+(rows.length===1?'':'s')+(pinned.length?' · '+pinned.length+' épinglé'+(pinned.length===1?'':'s'):'');
 const missing=active.querySelector('#fragments-empty');missing.hidden=rows.length!==0;
 const a=active.querySelector('#fragments-pinned'),b=active.querySelector('#fragments-latest');
 a.closest('.fragment-section').hidden=!pinned.length;b.closest('.fragment-section').hidden=!latest.length;
 a.classList.toggle('fragment-single',pinned.length===1);
 for(const x of pinned)a.append(build(x));for(const x of latest)b.append(build(x));
 if(typeof ResizeObserver==='function'){resize=new ResizeObserver(requestLayout);b.querySelectorAll('.fragment-inner').forEach(e=>resize.observe(e))}
 window.addEventListener('resize',requestLayout);window.addEventListener('message',onMessage);if(typeof MutationObserver==='function'){themeObserver=new MutationObserver(onTheme);themeObserver.observe(document.body,{attributes:true,attributeFilter:['class']})}requestLayout();
}
return {provider,media,normalize,ordered,mount,unmount};
});
