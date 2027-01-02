(function(){'use strict';const p=new URLSearchParams(location.search),id=p.get('id');if(!/^[0-9]{1,25}$/.test(id||''))return;
const host=document.getElementById('tweet-host'),fallback=document.getElementById('tweet-fallback'),url='https://x.com/i/web/status/'+id;document.getElementById('tweet-link').href=url;
const block=document.createElement('blockquote');block.className='twitter-tweet';block.dataset.theme=p.get('theme')==='dark'?'dark':'light';block.dataset.dnt='true';block.dataset.conversation='none';const a=document.createElement('a');a.href=url;a.textContent='Voir le tweet original';block.append(a);host.append(block);
function resize(){if(host.querySelector('iframe,twitter-widget'))fallback.hidden=true;parent.postMessage({type:'slidou-fragment-tweet-height',height:Math.ceil(host.getBoundingClientRect().height+(fallback.hidden?0:fallback.getBoundingClientRect().height+16))+8},'*')}
if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(document.body);
const script=document.createElement('script');script.async=true;script.src='https://platform.twitter.com/widgets.js';script.onload=()=>{try{window.twttr?.widgets?.load(host)}catch{}resize()};script.onerror=resize;document.head.append(script);resize();
})();
