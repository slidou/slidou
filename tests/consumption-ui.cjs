const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const suite=require('./corrections.cjs');const out='audit/revisit-tags';fs.mkdirSync(out,{recursive:true});
const results={checks:[],errors:[]};let browser;
function check(name,ok,details){results.checks.push({name,ok,details});assert(ok,name);}
function hashes(){return Object.fromEntries(fs.readdirSync('.').filter(f=>f.endsWith('-data.js')).map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]));}
const categories=[['bibliographie','bibliographyContent','biblio-filters','re-read','Relu 3 fois · 4 lectures au total'],
 ['ecrans','filmsContent','films-filters','re-watched','Revu 3 fois · 4 visionnages au total'],
 ['series','seriesContent','series-filters','re-watched','Revue 3 fois · 4 visionnages au total'],
 ['jeux','jeuxContent','jeux-filters','rejoué','Rejoué 3 fois · 4 parties terminées au total'],
 ['musique','musiqueContent','musique-filters','réécoute','Réécouté 3 fois · 4 écoutes au total'],
 ['anime','animeContent','anime-tags','re-watched','Revu 3 fois · 4 visionnages au total'],
 ['manga','mangaContent','manga-filters','re-read','Relu 3 fois · 4 lectures au total']];
(async()=>{
 const before=hashes();const init=await suite.init();browser=init.browser;
 for(const width of [390,1440])for(const theme of ['light','dark']){
  const mobile=width===390,context=await suite.page(false,{viewport:{width,height:900},isMobile:mobile,hasTouch:mobile});
  const {c,p}=context;p.on('pageerror',e=>results.errors.push(e.message));
  await p.addInitScript(t=>localStorage.setItem('theme',t),theme);await p.goto(init.url+'?season=off');
  await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
  // Premier passage sur les vraies données, puis fixtures de test en mémoire seulement.
  for(const name of ['bibliographie','ecrans','jeux','musique','anime','manga']){
   await p.evaluate(n=>navigateTo(n),name);check('navigation données existantes '+name+' '+width+' '+theme,await p.locator('.page.active .book-card').count()>0);
  }
  await p.evaluate(()=>{
   const make=(base,sign='x')=>[
    {title:'Test revisites',note:4,cover:'pfp.jpg',img:'pfp.jpg',id:90000001,link:'#test-revisit',tags:[base+' '+sign+'3',base+' x2','archived','bought'],review:'Review témoin'},
    {title:'Ancien tag',note:3,cover:'pfp.jpg',img:'pfp.jpg',id:90000002,link:'#test-legacy',tags:[base]},
    {title:'Sans revisite',note:2,cover:'pfp.jpg',img:'pfp.jpg',id:90000003,link:'#test-none',tags:[]}];
   books={Auteur:make('re-read')};films={Réalisateur:make('re-watched','×')};series={Série:make('re-watched')};
   games=make('rejoué','×');musique={Artiste:make('réécoute')};
   animeList.splice(0,animeList.length,...make('re-watched','×'));
   Object.keys(mangaData).forEach(k=>delete mangaData[k]);mangaData.Auteur=make('re-read');
   biblioCollectionFilters=[];filmsCollectionFilters=[];seriesCollectionFilters=[];jeuxCollectionFilters=[];musiqueCollectionFilters=[];activeTags=[];mangaActiveTags=[];
  });
  for(const [page,id,filters,tag,label] of categories){
   const labelId=page+' '+width+' '+theme;
   if(page==='series')await p.locator('.sub-nav-link[data-subpage="series"]').click();
   else await p.evaluate(n=>navigateTo(n),page);
   const zone=p.locator('#'+id),buttons=zone.locator('.revisit-trigger');
   const bar={bibliographie:'biblio-project-bar',ecrans:'ecrans-project-bar',series:'ecrans-project-bar',jeux:'jeux-project-bar',musique:'musique-relisten-bar',anime:'anime-project-bar',manga:'manga-project-bar'}[page];
   check('progression par œuvre '+labelId,(await p.locator('#'+bar).textContent()).includes('2 / 3'));
   check('trois fiches '+labelId,await zone.locator('.book-card').count()===3);
   check('deux icônes sans texte permanent '+labelId,await buttons.count()===2 && await zone.locator('.consumption-count').count()===0 && await zone.locator('a button').count()===0);
   const trigger=buttons.first();check('infobulle cumulée '+labelId,await trigger.getAttribute('aria-label')===label);
   check('ancien tag compatible '+labelId,(await buttons.nth(1).getAttribute('aria-label')).includes(' 1 fois · 2 '));
   const geometry=await trigger.evaluate(el=>({width:parseFloat(getComputedStyle(el).width),height:parseFloat(getComputedStyle(el).height),svg:el.querySelector('svg').outerHTML,tab:el.tabIndex}));
   check('mini-icône 18px accessible '+labelId,geometry.width===18&&geometry.height===18&&geometry.tab===0,geometry);
   if(mobile)await trigger.tap();else await trigger.hover();
   await p.locator('#revisit-tooltip').waitFor({state:'visible'});
   check('appui ou survol ouvre '+labelId,await p.locator('#revisit-tooltip').textContent()===label && await trigger.getAttribute('aria-describedby')==='revisit-tooltip');
   const box=await p.locator('#revisit-tooltip').boundingBox();check('infobulle dans écran '+labelId,box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=900,box);
   check('aucune ouverture du lien '+labelId,c.pages().length===1&&!p.url().includes('#test-'));
   if(page==='musique')await p.screenshot({path:path.join(out,'infobulle-'+width+'-'+theme+'.png')});
   if(mobile){
    await trigger.tap();check('second appui ferme '+labelId,await p.locator('#revisit-tooltip').isHidden());
    await trigger.tap();check('nouvel appui ouvre '+labelId,await p.locator('#revisit-tooltip').isVisible());
    await p.locator('.page.active .search-bar').click();check('appui ailleurs ferme '+labelId,await p.locator('#revisit-tooltip').isHidden());
    await trigger.tap();
   }
   await p.keyboard.press('Escape');check('Échap ferme '+labelId,await p.locator('#revisit-tooltip').isHidden());
   // Le bouton natif reçoit le focus, Entrée puis Espace activent la même interaction.
   await p.mouse.move(0,0);await trigger.focus();await p.keyboard.press('Enter');
   check('Entrée ouvre '+labelId,await p.locator('#revisit-tooltip').isVisible());
   await p.keyboard.press('Space');check('Espace referme '+labelId,await p.locator('#revisit-tooltip').isHidden());
   await p.keyboard.press('Tab');await p.keyboard.press('Shift+Tab');
   check('focus clavier natif '+labelId,await trigger.evaluate(el=>el===document.activeElement));
   await p.keyboard.press('Escape');
   const chip=p.locator('#'+filters+' .anime-tag-btn').filter({hasText:new RegExp('^'+tag+' \\(2\\)$')});
   check('filtre de base unique '+labelId,await chip.count()===1&&await p.locator('#'+filters+' .anime-tag-btn').filter({hasText:/[x×]3/}).count()===0);
   await chip.click();check('filtre inclut multiplicateurs '+labelId,await zone.locator('.book-card').count()===2);
   // Review et lien restent des cibles indépendantes de l’icône.
   await zone.locator('.review-btn').click();check('review conservée '+labelId,await p.locator('#review-popup-text').innerText()==='Review témoin');await p.keyboard.press('Escape');
  }
  check('thème conservé '+width+' '+theme,await p.evaluate(t=>document.body.classList.contains('dark-mode')===(t==='dark'),theme));
  await c.close();
 }
 check('aucune erreur JS',results.errors.length===0,results.errors);check('données protégées inchangées',JSON.stringify(before)===JSON.stringify(hashes()));results.protectedHashes=before;
})().catch(e=>{results.fatal=e.stack;process.exitCode=1;}).finally(async()=>{
 if(browser)await browser.close();suite.server.close();fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));
 console.log(JSON.stringify({checks:results.checks.length,failed:results.checks.filter(x=>!x.ok),errors:results.errors,fatal:results.fatal},null,2));
});
