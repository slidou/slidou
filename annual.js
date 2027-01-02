
/* Annual journal analysis. Dated evidence and undated collection totals are separate. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SlidouAnnual = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const normalize = value => String(value ?? '').normalize('NFC').trim().toLowerCase();
  const titleKey = (type, title) => type === 's\u00e9rie' ? normalize(title).replace(/\s+[-\u2013\u2014]\s+/g,' - ') : normalize(title);
  const validDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
  const firstNotes = { film:'premier visionnage', 's\u00e9rie':'premier visionnage', anime:'premier visionnage',
    manga:'premi\u00e8re lecture', livre:'premi\u00e8re lecture', musique:'premi\u00e8re \u00e9coute', jeu:'premi\u00e8re partie termin\u00e9e' };
  const revisitNotes = { film:['re-watched','rewatch','rewatched','re-watch','revisionnage','revisionnement'], 's\u00e9rie':['re-watched','rewatch','rewatched','re-watch','revisionnage','revisionnement'], anime:['re-watched','rewatch','rewatched','re-watch','revisionnage','revisionnement'],
    manga:['re-read','relecture'], livre:['re-read','relecture'], musique:['r\u00e9\u00e9coute','reecoute'], jeu:['rejou\u00e9, termin\u00e9','replay termin\u00e9'] };
  const fullMarker = (note, marker) => marker && (note === marker || (note.startsWith(marker) &&
    /^(?:\s*[,;:.!?\u2013\u2014-]|\s+m\u00eame si\b)/.test(note.slice(marker.length))));
  function hasPartialProgress(entry) {
    if (!['anime', 's\u00e9rie', 'manga', 'livre'].includes(entry.t)) return false;
    const progress = [...normalize(entry.note).matchAll(/(\d+(?:-\d+)*)\s*\/\s*(\d+|\?)/g)];
    return progress.some(m => m[2] === '?' || Number(m[1].split('-').pop()) < Number(m[2]));
  }
  function classify(entry) {
    if (!Object.hasOwn(firstNotes, entry.t)) return [];
    const status = normalize(entry.status);
    if (status === 'en cours' || status === 'abandonn\u00e9' || status === 'en pause') return [];
    const note = normalize(entry.note);
    // A partial episode/chapter count is not evidence that an entire work was completed.
    if (hasPartialProgress(entry)) return [];
    if (entry.t === 'musique' && fullMarker(note, 'premi\u00e8re \u00e9coute et r\u00e9\u00e9coute')) return ['first','revisit'];
    if ((revisitNotes[entry.t] || []).some(marker => fullMarker(note, marker))) return ['revisit'];
    return (fullMarker(note, firstNotes[entry.t]) || (firstNotes[entry.t] && fullMarker(note, 'premi\u00e8re d\u00e9couverte'))) ? ['first'] : [];
  }
  function analyze(catalog, journal, year, options) {
    const cats = options.categories.slice(), groups = new Map(), index = new Map();
    const add = (map, key, record) => { if (!key) return; if (!map.has(key)) map.set(key, []); map.get(key).push(record); };
    catalog.forEach((record, i) => {
      if (!index.has(record.type)) index.set(record.type, { ids:new Map(), titles:new Map(), images:new Map() });
      const ix = index.get(record.type), recordKey = { ...record, key: 'catalog:'+i };
      add(ix.ids, record.item.id == null ? '' : String(record.item.id), recordKey);
      const displayTitle = titleKey(record.type, record.title || record.item.title);
      const itemTitle = titleKey(record.type, record.item.title);
      add(ix.titles, displayTitle, recordKey);
      if (displayTitle !== itemTitle && record.type !== 's\u00e9rie') add(ix.titles, itemTitle, recordKey);
      add(ix.images, record.item.cover || record.item.img, recordKey);
    });
    function resolve(e) {
      const ix = index.get(e.t); if (!ix) return null;
      const title = titleKey(e.t, e.title), image = e.img || e.cover;
      const names = ix.titles.get(title) || [];
      if (e.workId != null) {
        const ids = ix.ids.get(String(e.workId)) || [];
        return ids.length === 1 ? ids[0] : null;
      }
      const images = image ? ix.images.get(image) || [] : [];
      if (images.length) {
        const both = images.filter(r => names.includes(r));
        if (both.length === 1) return both[0];
        // A unique image can disambiguate a season with an alternate display title.
        if (images.length === 1 && (!names.length || both.length)) return images[0];
        return null;
      }
      if (names.length === 1 && (!image || !(names[0].item.cover || names[0].item.img))) return names[0];
      return null;
    }
    const yearStr = String(year);
    const entries = journal.filter(e => e && validDate(e.d) && e.t && e.title)
      .slice().sort((a,b) => a.d.localeCompare(b.d));
    const yearEntries = entries.filter(e => e.d.slice(0,4) === yearStr);
    // Future entries cannot establish an identity or create history for an earlier year.
    const datedRecords = entries.filter(e => e.d.slice(0,4) <= yearStr)
      .map(e => ({e, record:resolve(e), title:'journal:'+e.t+'|'+titleKey(e.t,e.title)}));
    const journalImages = new Map();
    datedRecords.forEach(({e, record, title}) => {
      const image = e.img || e.cover;
      if (record || !image) return;
      if (!journalImages.has(title)) journalImages.set(title, new Set());
      journalImages.get(title).add(image);
    });
    datedRecords.forEach(({e, record, title}) => {
      const image = e.img || e.cover;
      const ix = index.get(e.t), names = ix?.titles.get(titleKey(e.t, e.title)) || [];
      const ambiguous = names.length > 1 || e.workId != null || journalImages.get(title)?.size > 1 ||
        (names.length === 1 && image && (names[0].item.cover || names[0].item.img) && !record);
      const key = record ? record.key : title+(ambiguous?'|'+(e.workId ?? image ?? ''):'');
      if (!groups.has(key)) groups.set(key,{record,all:[]});
      groups.get(key).all.push(e);
    });
    const works = Object.create(null), finished = Object.create(null), ongoing = Object.create(null), endless = [], precision = Object.create(null), favorites = [];
    function ensure(t) {
      if (!Object.hasOwn(finished,t)) {
        finished[t]=[]; ongoing[t]=[]; precision[t]={first:0,revisit:0,firstTrace:0,uncertain:0};
      }
    }
    cats.forEach(ensure);
    for(const [key, group] of groups) {
      const annual = group.all.filter(e => e.d.slice(0,4) === yearStr);
      if (!annual.length) continue;
      const e=annual[0], t=e.t;
      if (!cats.includes(t)) cats.push(t);
      ensure(t);
      const rating = group.record?.item.note;
      const w={t,title:e.title,img:e.img,blur:annual.some(a=>!!a.blur),first:e.d,entries:annual,collectionRating:Number.isFinite(rating)&&rating>=.5&&rating<=5?rating:null};
      works[key]=w;
      const before=group.all.some(item=>item.d.slice(0,4)<yearStr);
      const events=new Map();
      group.all.forEach(item=>classify(item).forEach(kind=>events.set(item.d+'|'+kind,{date:item.d,kind})));
      const allEvents=[...events.values()].sort((a,b)=>a.date.localeCompare(b.date));
      const first=allEvents.find(event=>event.kind==='first');
      const earlierRevisit=first && allEvents.some(event=>event.kind==='revisit' && event.date<first.date);
      const confirmed=!!(first && first.date.slice(0,4)===yearStr && !before && !earlierRevisit);
      const revisitCount=allEvents.filter(event=>event.kind==='revisit' && event.date.slice(0,4)===yearStr).length;
      precision[t].revisit+=revisitCount;
      if(confirmed) precision[t].first++;
      const anyRevisit=allEvents.some(event=>event.kind==='revisit');
      const tagCount=group.record?options.revisitCount(group.record.item,t):0;
      // A first journal trace without contrary evidence is eligible, but is never claimed to be a proven discovery.
      const firstTrace=!first && !before && !anyRevisit && !tagCount;
      const main=t!=='anime'||annual.some(item=>options.isMainAnime(item.note)||classify(item).some(k=>k==='first'||k==='revisit')&&!/\b(?:music|commercial|short)\b/i.test(item.note||''));
      const last=annual[annual.length-1], status=normalize(last.status);
      const isEndless=t==='jeu'&&options.endlessGames.includes(w.title);
      if(isEndless){endless.push(w); continue;}
      if(!main) continue;
      const completedOnLastDay = allEvents.some(event => event.date === last.d);
      if(!completedOnLastDay && (status==='en cours'||status==='en pause'||status==='abandonn\u00e9'||hasPartialProgress(last))){
        ongoing[t].push(w);continue;
      }
      finished[t].push(w);
      if(firstTrace) precision[t].firstTrace++;
      if(!confirmed && !firstTrace && !before && !revisitCount) precision[t].uncertain++;
      if(group.record?.item.note===5 && (confirmed||firstTrace)) favorites.push(w);
    }
    return {year:yearStr, yearEntries, works, categories:cats, finished, ongoing, endless, precision, favorites};
  }
  // Comparison uses the exact same finished works and dated revisits as the annual report.
  function summarize(report) {
    const byCategory = Object.create(null);
    const ratings = [];
    let finished = 0, revisits = 0;
    for (const cat of report.categories) {
      const works = report.finished[cat] || [];
      byCategory[cat] = works.length;
      finished += works.length;
      revisits += report.precision[cat]?.revisit || 0;
      for (const work of works) if (Number.isFinite(work.collectionRating)) ratings.push(work.collectionRating);
    }
    return { finished, revisits, byCategory, rated:ratings.length,
      average:ratings.length ? ratings.reduce((sum,n)=>sum+n,0)/ratings.length : null,
      entries:report.yearEntries.length };
  }
  function comparisonYears(journal, viewedYear, currentYear) {
    const validYear = y => Number.isInteger(y) && y >= 1000 && y <= 9999;
    const years = new Set([viewedYear, currentYear, currentYear-1].filter(validYear));
    for (const item of journal) if (item && validDate(item.d) && item.t && item.title) {
      const y = Number(item.d.slice(0,4)); if(validYear(y)) years.add(y);
    }
    const min=Math.min(...years),max=Math.max(...years);
    if(max-min<=100) for(let y=min;y<=max;y++) years.add(y);
    return [...years].sort((a,b)=>b-a);
  }
  return { classify, analyze, summarize, comparisonYears };
});
