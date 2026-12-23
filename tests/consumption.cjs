// Données synthétiques uniquement : aucun fichier éditorial n’est écrit.
const fs=require('fs'), vm=require('vm'), assert=require('assert/strict');
const source=fs.readFileSync('script.js','utf8'), c=vm.createContext({});
vm.runInContext(source.slice(source.indexOf('const REVISIT_TAGS'),source.indexOf('// ── Tri utilitaire')),c);
let checks=0;
function test(name,fn){fn();checks++;console.log('OK '+name);}
const categories=[['film','re-watched','Revu','visionnages'],['série','re-watched','Revue','visionnages'],
 ['anime','re-watched','Revu','visionnages'],['manga','re-read','Relu','lectures'],['livre','re-read','Relu','lectures'],
 ['musique','réécoute','Réécouté','écoutes'],['jeu','rejoué','Rejoué','parties terminées']];
for(const [type,tag,verb,noun] of categories){
 test(type+' : ancien tag = une revisite',()=>{
  const item={title:'Œuvre',tags:[tag]}, s=c.createConsumptionTracker([{item,type}],[]).summary(item,type);
  assert.equal(s.revisits,1);assert.equal(s.total,2);assert.equal(s.atLeast,false);
  assert.equal(c.getRevisitLabel(item,type),verb+' 1 fois · 2 '+noun+' au total');
 });
 for(const sign of ['x','×'])test(type+' : multiplicateur '+sign,()=>{
  const item={tags:[tag+' '+sign+'3']};
  assert.equal(c.getRevisitCount(item,tag),3);
  assert.equal(c.getRevisitLabel(item,type),verb+' 3 fois · 4 '+noun+' au total');
  assert.equal(JSON.stringify(c.getFilterTags(item)),JSON.stringify([tag]));
 });
}
test('doublons et cumuls : maximum sans addition',()=>{
 const item={tags:['réécoute','réécoute x2','réécoute ×3','réécoute x3','archived']};
 assert.equal(c.getRevisitCount(item,'réécoute'),3);
 assert.equal(JSON.stringify(c.getFilterTags(item)),JSON.stringify(['réécoute','archived']));
});
test('espace facultatif autour du multiplicateur',()=>{
 for(const tag of ['réécoutex3','réécoute × 3',' réécoute x3 ','réécoute\tx3'])assert.equal(c.parseRevisitTag(tag).count,3);
});
test('valeurs invalides et débordements ignorés',()=>{
 for(const tag of [null,4,{},'', 'réécoute x0','réécoute x-1','réécoute x1.5','réécoute x2foo','réécoute xInfinity',
 'réécoute x9007199254740991','réécoute x9007199254740992','re-watched x','unknown x3'])assert.equal(c.parseRevisitTag(tag),null);
 assert.equal(c.getRevisitCount({},'réécoute'),0);assert.equal(c.getRevisitLabel({tags:['rejoué x3']},'livre'),'');
});
test('normalisation Unicode et accord mixtape',()=>{
 assert.equal(c.getRevisitCount({tags:['réécoute x3'.normalize('NFD')]},'réécoute'),3);
 assert.equal(c.getRevisitLabel({tags:['réécoute x3'],format:'mixtape'},'musique'),'Réécoutée 3 fois · 4 écoutes au total');
});
function fixture(tags=['réécoute x3']){
 const item={title:'Album',cover:'album.jpg',tags},type='musique';
 const entry=(d,note='réécoute',extra={})=>({d,t:type,title:item.title,img:item.cover,note,...extra});
 return {item,type,entry,summary:es=>c.createConsumptionTracker([{item,type}],es).summary(item,type)};
}
test('cumul éditorial jamais additionné au journal',()=>{
 const f=fixture(), entries=[f.entry('2026-01-01'),f.entry('2026-01-02'),f.entry('2026-01-03')];
 assert.equal(f.summary(entries).total,4);
 assert.equal(f.summary([...entries,...entries]).total,4);
 const repeated=Array.from({length:8},(_,i)=>f.entry('2026-02-0'+(i+1),'réécoute x3',{tags:['réécoute x3']}));
 assert.equal(f.summary(repeated).total,4);assert.equal(f.summary(repeated).datedEvents.length,0);
});
test('tag de catalogue reste autoritaire même si le journal est plus long',()=>{
 const f=fixture(['réécoute']);assert.equal(f.summary([f.entry('2026-01-01'),f.entry('2026-01-02')]).total,2);
});
test('aucune chronologie tirée du tag',()=>{
 const f=fixture();assert.equal(f.summary([]).datedEvents.length,0);
 const es=[f.entry('2025-01-01','première écoute'),f.entry('2026-01-01')];const s=f.summary(es);
 assert.equal(s.datedEvents.length,2);assert.equal(s.datedEvents[0].kind,'first');assert.equal(s.datedEvents[1].kind,'revisit');
 assert.equal(s.datedEvents.filter(e=>e.kind==='first'&&e.date.startsWith('2026')).length,0);
});
test('journal : dédoublonnage conservateur et minimum sans tag',()=>{
 const f=fixture([]), e=f.entry('2026-01-01');const s=f.summary([e,{...e,note:'RÉÉCOUTE'}]);
 assert.equal(s.total,2);assert.equal(s.atLeast,true);assert.equal(s.datedEvents.length,1);
 for(const extra of [{d:'2026-02-30'},{status:'en cours'},{status:'abandonné'},{note:'réécoute partielle'},{note:'30 minutes'}])assert.equal(f.summary([{...e,...extra}]).total,0);
});
test('identités, catégories, homonymes, saisons et absence de mutation',()=>{
 const a={title:'Saison 1',cover:'a.jpg'},b={title:'Saison 1',cover:'b.jpg'};
 const cat=[{item:a,type:'série'},{item:b,type:'série'}];const e={t:'série',title:'Saison 1',d:'2026-01-01',note:'re-watched'};
 const before=JSON.stringify([cat,e]);
 assert.equal(c.createConsumptionTracker(cat,[e]).summary(a,'série').total,0);
 assert.equal(c.createConsumptionTracker(cat,[{...e,img:'a.jpg'}]).summary(a,'série').total,2);
 assert.equal(c.createConsumptionTracker(cat,[{...e,img:'other.jpg'}]).summary(a,'série').total,0);
 assert.equal(c.createConsumptionTracker(cat,[{...e,t:'film',img:'a.jpg'}]).summary(a,'série').total,0);
 assert.equal(JSON.stringify([cat,e]),before);
});
test('ancien champ non requis et sans effet sur la saisie par tags',()=>{
 const f=fixture();f.item.consumption={total:100,through:'2026-01-01'};assert.equal(f.summary([]).total,4);
});
console.log(checks+' scénarios validés');
