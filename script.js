let showOnlyReviewsBiblio = false;

// Le stockage peut être refusé ou plein : conserver la session en mémoire.
const sessionPrefs = new Map();
function readLocal(key) {
  if (sessionPrefs.has(key)) return sessionPrefs.get(key);
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, value); sessionPrefs.delete(key); }
  catch (e) { sessionPrefs.set(key, value); }
}

function filterByReview(data) {
  const result = {};
  for (const category in data) {
    const reviewedItems = data[category].filter(item => item.review);
    if (reviewedItems.length > 0) result[category] = reviewedItems;
  }
  return result;
}

// Reconstruit les données biblio en respectant le filtre "reviews" ET la recherche en cours
// (comportement aligné sur les autres pages : trier/filtrer ne perd plus la recherche active)
function biblioData() {
  const base = showOnlyReviewsBiblio ? filterByReview(books) : books;
  const q = document.getElementById('search-biblio').value;
  return q ? filterData(base, q) : base;
}

// ── Chargement des données ──
let books, films, series, games, musique, journal;
try { books = booksData; } catch(e) { books = {}; }
try { films = filmsData; } catch(e) { films = {}; }
try { series = seriesData; } catch(e) { series = {}; }
try { games = gamesData; } catch(e) { games = []; }
try { musique = musicData; } catch(e) { musique = {}; }
try { journal = Array.isArray(journalData) ? journalData : []; } catch(e) { journal = []; }
let ecransSearchQuery = '';

// ── Tags de revisite : cumul, sans chronologie ajoutée ──
const REVISIT_TAGS = { film: 're-watched', 'série': 're-watched', anime: 're-watched',
  manga: 're-read', livre: 're-read', musique: 'réécoute', jeu: 'rejoué' };
function parseRevisitTag(value) {
  if (typeof value !== 'string') return null;
  const match = /^(re-watched|re-read|réécoute|rejoué)(?:\s*[x×]\s*([1-9]\d*))?$/.exec(value.normalize('NFC').trim());
  if (!match) return null;
  const count = match[2] ? Number(match[2]) : 1;
  return Number.isSafeInteger(count) && count < Number.MAX_SAFE_INTEGER ? { tag: match[1], count } : null;
}
function getRevisitCount(item, tag) {
  return (Array.isArray(item.tags) ? item.tags : []).reduce((count, value) => {
    const parsed = parseRevisitTag(value);
    return parsed && parsed.tag === tag ? Math.max(count, parsed.count) : count;
  }, 0);
}
function getFilterTags(item) {
  return [...new Set((Array.isArray(item.tags) ? item.tags : []).map(value => {
    const parsed = parseRevisitTag(value);
    return parsed ? parsed.tag : value;
  }))];
}
function getRevisitLabel(item, type) {
  const count = getRevisitCount(item, REVISIT_TAGS[type]);
  if (!count) return '';
  const total = count + 1;
  const words = { film: ['Revu', 'visionnages'], 'série': ['Revue', 'visionnages'], anime: ['Revu', 'visionnages'],
    manga: ['Relu', 'lectures'], livre: ['Relu', 'lectures'],
    musique: [item.format === 'mixtape' ? 'Réécoutée' : 'Réécouté', 'écoutes'], jeu: ['Rejoué', 'parties terminées'] }[type];
  return words[0] + ' ' + count + ' fois · ' + total + ' ' + words[1] + ' au total';
}

// ── Consommations : totaux non datés et événements du journal restent séparés ──
// Fonction pure, également testée avec des catalogues et journaux synthétiques.
function createConsumptionTracker(catalog, entries) {
  const normalize = value => String(value || '').normalize('NFC').trim().toLowerCase();
  const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  const byType = new Map(), events = new Map();
  catalog.forEach(record => {
    if (!byType.has(record.type)) byType.set(record.type, []);
    byType.get(record.type).push(record);
    events.set(record.item, []);
  });
  function resolve(item, type, journalEntry) {
    const records = byType.get(type) || [];
    const id = journalEntry ? item.workId : item.id;
    if (id != null) {
      const matches = records.filter(r => String(r.item.id) === String(id));
      return matches.length === 1 ? matches[0] : null;
    }
    const image = item.cover || item.img;
    if (image) {
      const matches = records.filter(r => (r.item.cover || r.item.img) === image);
      if (matches.length) return matches.length === 1 ? matches[0] : null;
    }
    const title = normalize(item.title);
    const matches = records.filter(r => normalize(r.item.title) === title || normalize(r.title) === title);
    // Une image différente désigne potentiellement une autre édition/saison.
    return matches.length === 1 && (!image || !(matches[0].item.cover || matches[0].item.img)) ? matches[0] : null;
  }
  const seen = new Set();
  entries.forEach(entry => {
    if (!validDate(entry.d)) return;
    const record = resolve(entry, entry.t, true);
    if (!record) return;
    SlidouAnnual.classify(entry).forEach(kind => {
      const key = catalog.indexOf(record) + '|' + kind + '|' + entry.d;
      if (seen.has(key)) return;
      seen.add(key);
      events.get(record.item).push({ date: entry.d, kind });
    });
  });
  return {
    summary(item, type) {
      const record = catalog.find(r => r.type === type && r.item === item) || resolve(item, type, false);
      const datedEvents = record ? events.get(record.item).slice().sort((a, b) => a.date.localeCompare(b.date)) : [];
      const tag = REVISIT_TAGS[type];
      const count = getRevisitCount(item, tag);
      // Le tag est un cumul éditorial : jamais additionné au journal.
      // Les événements datés restent séparés pour un futur bilan.
      const knownRevisits = datedEvents.filter(e => e.kind === 'revisit').length;
      const revisits = count || knownRevisits;
      return { total: revisits ? revisits + 1 : datedEvents.length ? 1 : 0,
        revisits, atLeast: !count, datedEvents };
    }
  };
}

function buildConsumptionCatalog() {
  const catalog = [];
  const add = (data, type) => {
    if (Array.isArray(data)) data.forEach(item => catalog.push({ item, type }));
    else Object.keys(data || {}).forEach(group => data[group].forEach(item => catalog.push({ item, type,
      title: type === 'série' ? group.replace(' [completed]', '') + ' — ' + item.title : item.title })));
  };
  add(books, 'livre'); add(films, 'film'); add(series, 'série'); add(games, 'jeu'); add(musique, 'musique');
  if (typeof animeList !== 'undefined') add(animeList, 'anime');
  if (typeof mangaData !== 'undefined') add(mangaData, 'manga');
  return catalog;
}

let consumptionTracker, consumptionJournal;
function getConsumptionSummary(item, type) {
  if (!consumptionTracker || consumptionJournal !== journal) {
    consumptionTracker = createConsumptionTracker(buildConsumptionCatalog(), journal);
    consumptionJournal = journal;
  }
  return consumptionTracker.summary(item, type);
}
// ── Tri utilitaire ──
function sortDataKeys(data) {
  return Object.keys(data).sort(function(a, b) {
    const aClean = a.replace(' [completed]', '');
    const bClean = b.replace(' [completed]', '');
    
    if (data[b].length !== data[a].length) return data[b].length - data[a].length;
    const aN = data[a].map(function(m) { return m.note; }).filter(function(n) { return n !== null; });
    const bN = data[b].map(function(m) { return m.note; }).filter(function(n) { return n !== null; });
    const aA = aN.length ? aN.reduce(function(x, y) { return x + y; }, 0) / aN.length : 0;
    const bA = bN.length ? bN.reduce(function(x, y) { return x + y; }, 0) / bN.length : 0;
    return bA - aA || aClean.localeCompare(bClean);
  });
}

function compareCollectionEntries(a, b, mode, dir, titleOf = item => item.title) {
  const titleOrder = String(titleOf(a) ?? "").localeCompare(String(titleOf(b) ?? ""));
  if (mode !== "note") return titleOrder * dir;
  const aRated = Number.isFinite(a.note), bRated = Number.isFinite(b.note);
  if (aRated !== bRated) return aRated ? -1 : 1;
  return (aRated ? (b.note - a.note) * dir : 0) || titleOrder;
}

function sortEntriesByNote(entries) {
  return entries.slice().sort((a, b) => compareCollectionEntries(a, b, "note", 1));
}

// ── Dark Mode Toggle ──
const toggleBtn = document.getElementById('theme-toggle');
const body = document.body;

if (readLocal('theme') === 'dark') {
  body.classList.add('dark-mode');
  toggleBtn.textContent = '☀️';
}

toggleBtn.addEventListener('click', () => {
  body.classList.toggle('dark-mode');
  
  if (body.classList.contains('dark-mode')) {
    toggleBtn.textContent = '☀️';
    writeLocal('theme', 'dark');
  } else {
    toggleBtn.textContent = '🌙';
    writeLocal('theme', 'light');
  }
});

// ── Protection HTML ──
function escapeHtml(str) {
  return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// ── Helper pour le badge de format musique ──
function getMusicFormatBadge(item) {
  const format = item.format ? item.format.toLowerCase() : 'album'; // v32 (A6)
  if (format === 'album' || format === 'ep' || format === 'single' || format === 'mixtape') {
    return '<span class="music-format-badge">' + format + '</span>';
  }
  return '';
}

// ── Helper pour les badges de Collection (Archived, Bought, Re-watch/read) ──
function getCollectionBadges(item, type) {
  let badges = '';
  const revisitLabel = getRevisitLabel(item, type);
  const rewatchTag = revisitLabel !== '';
  const hasBought = item.tags && item.tags.indexOf('bought') !== -1;
  const hasAr = item.tags && item.tags.indexOf('archived') !== -1;

  if (rewatchTag || hasBought || hasAr) {
    badges = '<div class="anime-badges">';
    // L'icône de re-conso (la petite flèche qui tourne)
    if (rewatchTag) badges += '<button type="button" class="anime-badge revisit-trigger" aria-label="' + escapeHtml(revisitLabel) + '" aria-expanded="false" data-revisit-label="' + escapeHtml(revisitLabel) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg></button>';
    // L'icône archived (le petit livre)
    if (hasAr) badges += '<span class="anime-badge" title="archived"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-9 9H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7a9 9 0 0 1 9 9z"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="9" x2="13" y2="9"/><line x1="9" y1="17" x2="15" y2="17"/></svg></span>';
    // L'icône bought (le petit sac)
    if (hasBought) badges += '<span class="anime-badge" title="bought"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg></span>';
    badges += '</div>';
  }
  return badges;
}

// Une infobulle commune, hors des liens et des cartes qui peuvent être transformées.
// Les boutons sont frères du lien couvrant la fiche (voir separateReviewLink).
(function setupRevisitTooltip() {
  const tip = document.createElement('div');
  tip.id = 'revisit-tooltip';
  tip.className = 'revisit-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.appendChild(tip);
  let trigger = null, pinned = false, dismissed = null, leaveTimer;
  function hide() {
    clearTimeout(leaveTimer);
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-describedby');
    }
    tip.hidden = true;
    trigger = null;
    pinned = false;
  }
  function show(button) {
    clearTimeout(leaveTimer);
    if (dismissed === button) return;
    if (trigger !== button) hide();
    trigger = button;
    tip.textContent = button.dataset.revisitLabel;
    tip.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-describedby', tip.id);
    const r = button.getBoundingClientRect();
    const width = tip.offsetWidth, height = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - width - 8, r.left + r.width / 2 - width / 2)) + 'px';
    const below = r.bottom + 8;
    tip.style.top = Math.max(8, below + height <= window.innerHeight - 8 ? below : r.top - height - 8) + 'px';
  }
  document.addEventListener('click', function(e) {
    const button = e.target.closest('.revisit-trigger');
    if (button) {
      e.preventDefault();
      e.stopPropagation();
      if (trigger === button && pinned) { dismissed = button; hide(); }
      else { dismissed = null; show(button); pinned = true; }
    } else if (!tip.contains(e.target)) { dismissed = null; hide(); }
  });
  document.addEventListener('focusin', function(e) {
    if (e.target.matches('.revisit-trigger')) { dismissed = null; show(e.target); }
  });
  document.addEventListener('focusout', function(e) {
    if (e.target === trigger || e.target === dismissed) { dismissed = null; hide(); }
  });
  document.addEventListener('pointerover', function(e) {
    const button = e.target.closest('.revisit-trigger');
    if (button && !pinned && window.matchMedia('(hover: hover)').matches) show(button);
  });
  document.addEventListener('pointerout', function(e) {
    const button = e.target.closest('.revisit-trigger');
    if (button && !button.contains(e.relatedTarget) && !tip.contains(e.relatedTarget)) {
      if (dismissed === button) dismissed = null;
      if (!pinned && document.activeElement !== button) leaveTimer = setTimeout(hide, 180);
    }
  });
  tip.addEventListener('pointerenter', function() { clearTimeout(leaveTimer); });
  tip.addEventListener('pointerleave', function(e) {
    if (!pinned && trigger !== document.activeElement && !(trigger && trigger.contains(e.relatedTarget))) hide();
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && trigger) { dismissed = trigger; hide(); }
  });
  window.addEventListener('resize', hide);
  document.addEventListener('scroll', hide, true);
  // Une navigation ou un filtre peut supprimer le bouton focalisé sans focusout.
  new MutationObserver(function() { if (trigger && !trigger.isConnected) hide(); })
    .observe(document.body, { childList: true, subtree: true });
})();

// ── Helper pour le badge Intégrale ──
// role=button + tabindex + aria-expanded : les titres de créateurs se replient au clavier aussi
function getCreatorHeader(name, count) {
  const isIntegral = name.indexOf('[completed]') !== -1;
  const cleanName = escapeHtml(name.replace(' [completed]', ''));
  const arrow = '<span class="creator-arrow">▼</span>';
  
  if (isIntegral) {
    return '<h2 class="integral-title creator-toggle" role="button" tabindex="0" aria-expanded="true">' + cleanName + " ( " + count + " )" + ' <span class="integral-badge">intégrale</span>' + arrow + '</h2>';
  } else {
    return '<h2 class="creator-toggle" role="button" tabindex="0" aria-expanded="true">' + cleanName + " ( " + count + " )" + arrow + '</h2>';
  }
}

// ── Review popup ──
const dialogReturnFocus = new WeakMap();
function focusDialog(dialog) {
  if (!dialogReturnFocus.has(dialog)) dialogReturnFocus.set(dialog, document.activeElement);
  const first = dialog.querySelector('input, button, [href], [tabindex="0"]');
  if (first) first.focus({ preventScroll: true });
}
function restoreDialogFocus(dialog) {
  const trigger = dialogReturnFocus.get(dialog);
  dialogReturnFocus.delete(dialog);
  if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
}
document.addEventListener('keydown', function(e) {
  if (e.key !== 'Tab') return;
  const dialog = [...document.querySelectorAll('[aria-modal="true"]')].reverse().find(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  if (!dialog) return;
  const items = [...dialog.querySelectorAll('button, input, [href], [tabindex="0"]')].filter(el => !el.disabled && el.getClientRects().length);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (!dialog.contains(document.activeElement) || (!e.shiftKey && document.activeElement === last) || (e.shiftKey && document.activeElement === first)) {
    e.preventDefault(); (e.shiftKey ? last : first).focus();
  }
});
document.addEventListener('click', function(e) {
  if (!e.target.classList.contains('review-btn')) return;
  e.preventDefault();
  e.stopPropagation();
  const reviewData = e.target.nextElementSibling;
  const titleData = e.target.closest('.book-card').querySelector('.book-title');
  document.getElementById('review-popup-title').textContent = titleData ? titleData.textContent : '';
  document.getElementById('review-popup-text').textContent = reviewData ? reviewData.textContent : '';
  document.getElementById('review-popup').classList.add('visible');
  focusDialog(document.getElementById('review-popup'));
});

document.getElementById('review-popup').addEventListener('click', function(e) {
  if (e.target.id === 'review-popup' || e.target.id === 'review-popup-close') {
    document.getElementById('review-popup').classList.remove('visible');
    restoreDialogFocus(document.getElementById('review-popup'));
  }
});

document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    document.getElementById('review-popup').classList.remove('visible');
    restoreDialogFocus(document.getElementById('review-popup'));
  }
});

// ── Système d'étoiles (gère les demis et les notes vides) ──
function getStars(note) {
  if (!note) return '';
  let stars = '★'.repeat(Math.floor(note));
  if (note % 1 !== 0) stars += '½'; 
  stars += '☆'.repeat(5 - Math.ceil(note)); 
  return stars;
}

// ── Helper pour l'ancienne note ──
function getOldNote(item) {
  if (item.oldNote !== undefined && item.oldNote !== null) {
    return '<div class="old-note">anciennement ' + item.oldNote + '/5</div>';
  }
  return '';
}

// ── Navigation ──
// v26 : l'ancien handler « menu-toggle → nav.open » est retiré — la nav
// latérale est remplacée sur mobile par la barre basse + la feuille « plus »
// (mobile.css v24) et le bouton ☰ est caché sur PC : ce code ne servait plus.
// Reprise de navigation, uniquement pendant la session : garder les vues DOM et leurs lots.
const collectionViews = new Set(['bibliographie', 'films', 'series', 'jeux', 'musique', 'anime', 'manga']);
const renderedCollections = new Set();
const collectionScroll = (() => {
  const saved = new Map();
  let active = null, generation = 0;
  const box = () => document.querySelector('.content');
  function remember() {
    const position = { win: window.scrollY, box: box().scrollTop, width: window.innerWidth };
    if (!position.win && !position.box) return position;
    const page = document.querySelector('.page.active');
    const view = page?.id === 'page-ecrans' ? page.querySelector('.sub-page.active') : page;
    const middle = window.innerHeight / 2;
    for (const card of view?.querySelectorAll('.book-card') || []) {
      const rect = card.getBoundingClientRect();
      if (!rect.height) continue;
      if (rect.top > middle) break;
      // Garder la fin de la rangée lue si elle se répartit sur plusieurs rangées.
      if (rect.bottom >= middle) position.anchor = card;
    }
    return position;
  }
  function put(position) {
    if (position.width !== window.innerWidth && position.anchor?.getClientRects().length) {
      position.anchor.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      return;
    }
    window.scrollTo({ top: position.win, behavior: 'instant' });
    box().scrollTo({ top: position.box, behavior: 'instant' });
  }
  return {
    leave(key) {
      ++generation;
      if (collectionViews.has(key)) saved.set(key, remember());
    },
    enter(key) {
      active = key;
      const token = ++generation;
      const position = saved.get(key) || { win: 0, box: 0 };
      put(position);
      // Le menu mobile libère le scroll en fin de clic ; ne jamais écraser une recherche ultérieure.
      if (document.body.style.overflow === 'hidden') queueMicrotask(() => {
        if (token === generation) put(position);
      });
    },
    reset(...keys) {
      ++generation;
      for (const key of keys) saved.delete(key);
      if (keys.includes(active)) put({ win: 0, box: 0 });
    }
  };
})();
function collectionKey(page) {
  return page === 'ecrans' ? document.querySelector('.sub-nav-link.active')?.dataset.subpage : page;
}
function renderCollectionOnce(key, render) {
  if (renderedCollections.has(key)) return;
  render();
  renderedCollections.add(key);
}
function navigateTo(page) {
  const previous = document.querySelector('.page.active')?.id.slice(5);
  collectionScroll.leave(collectionKey(previous));
  if(previous === "fragments" && page !== "fragments") window.SlidouFragments?.unmount();
  document.querySelectorAll('[data-page]').forEach(l => l.classList.remove('active'));
  document.querySelector(`[data-page="${page}"]`).classList.add('active');

  var currentPage = document.querySelector('.page.active');
  var nextPage = document.getElementById('page-' + page);
  
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
    p.style.animation = 'none';
  });
  
  nextPage.classList.add('active');
  nextPage.offsetHeight;
  nextPage.style.animation = 'pageFadeIn 0.3s ease';
  nextPage.setAttribute('tabindex', '-1');
  nextPage.focus({ preventScroll: true });

  writeLocal('activePage', page);
  
  if (page === 'home') initHome();
  if (page === 'bibliographie') {
    renderCollectionOnce('bibliographie', () => generateBibliography(biblioData(), !!document.getElementById('search-biblio').value));
  }
  if (page === 'ecrans') {
    const activeSubEcran = collectionKey(page);
    setupEcransSort(activeSubEcran);
    renderCollectionOnce(activeSubEcran, () => {
      if (activeSubEcran === 'series') generateSeries(filterData(series, ecransSearchQuery), !!ecransSearchQuery);
      else generateFilms(filterData(films, ecransSearchQuery), !!ecransSearchQuery);
    });
  }
  if (page === 'jeux') renderCollectionOnce(page, () => generateGames());
  if (page === 'musique') renderCollectionOnce(page, () => generateMusique());
  if (page === 'anime') renderCollectionOnce(page, () => generateAnime());
  if (page === 'manga') renderCollectionOnce(page, () => generateManga());
  if (page === 'statistiques') generateStats();
  if (page === 'fragments') window.SlidouFragments?.mount(typeof fragmentsData !== 'undefined' ? fragmentsData : []);
  if (page === 'apropos') {
    updateTamagotchiUI();
    renderCurrently(); // <-- On ajoute ça
  }

  budgieOnNavigate(page); // perruches passives : arrivée / retour au nid

  // v24 : synchronise l'état actif de la barre de navigation mobile
  if (typeof window.slidouSyncMobileNav === 'function') window.slidouSyncMobileNav(page);
  collectionScroll.enter(collectionKey(page));
}

document.querySelectorAll('[data-page]').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    // v36 (N1) : déjà sur cette page → clic inerte (ni re-rendu, ni animation)
    if (link.classList.contains('active')) return;
    navigateTo(link.dataset.page);
  });
});

// ── Citations ──
const quotes = [
  { text: "Ce que la névrose fait à un homme, elle le dépossède de son être.", author: "Moi" },
  { text: "Lorsque l'homme crée une oeuvre, il s'offre à elle.", author: "Moi" },
  { text: "Le vague à l'âme nous enivre.", author: "Moi" },
  { text: "Perdre son temps, c'est la plus merveilleuse façon de le gagner.", author: "Bernard Montangero" },
  { text: "Dès l'aurore, dis-toi d'avance : je vais rencontrer un indiscret, un ingrat, un insolent, un fourbe, un envieux, un égoïste.", author: "Marc-Aurèle" },
  { text: "L'ignorant affirme, le savant doute, le sage réfléchit.", author: "Aristote" },
  { text: "Nous vivons avec des idées qui, si nous les éprouvions vraiment, devraient bouleverser toute notre vie. - Le Mythe de Sisyphe", author: "Albert Camus" },
  { text: "Le sentiment du droit, la satisfaction d'avoir raison, la joie de s'estimer soi-même, cher monsieur, sont des ressorts puissants pour nous tenir debout ou nous faire avancer. - La Chute", author: "Albert Camus" },
  { text: "N'attendez pas le Jugement dernier. Il a lieu tous les jours. - La Chute", author: "Albert Camus" },
  { text: "La bêtise insiste toujours, on s'en apercevrait si l'on ne pensait pas toujours à soi.", author: "Albert Camus" },
  { text: "Quand une démocratie est malade, le fascisme vient toujours à son chevet, mais ce n'est jamais pour prendre de ses nouvelles.", author: "Albert Camus" },
  { text: "Mal nommer les choses, c'est ajouter au malheur du monde !", author: "Albert Camus" },
  { text: "Du moment qu'on meurt, comment et quand, cela n'importe pas, c'était évident. - L'Étranger", author: "Albert Camus" },
  { text: "Le conflit est générateur d'intelligence.", author: "Nietzsche" },
  { text: "Car de son vague ennui le néant les enivre, Car le plus lourd fardeau, c'est d'exister sans vivre. - Les Châtiments", author: "Victor Hugo" },
  { text: "Voyez Claude Gueux. Cerveau bien fait, coeur bien fait, sans nul doute. Mais le sort le met dans une société si mal faite qu'il finit par tuer. Qui est réellement coupable ? Est ce lui ? Est ce nous ? - Claude Gueux", author: "Victor Hugo" },
  { text: "Vous vous querellez après pour savoir si les boutons de la garde nationale doivent être blancs ou jaunes... le gros du peuple souffre ! Que vous l'appeliez république ou monarchie, le peuple souffre. - Claude Gueux", author: "Victor Hugo" },
  { text: "Démontez moi cette vieille échelle boiteuse des crimes et des peines, et refaites là. Refaites votre pénalité, refaites vos codes, refaites vos prisons, refaites vos juges. - Claude Gueux", author: "Victor Hugo" },
  { text: "Avec la solde de vos quatre-vingts bourreaux, vous paierez six cents maîtres d'écoles. - Claude Gueux", author: "Victor Hugo" },
  { text: "Or de ces pauvres têtes mal conformées, le premier tort est à la nature sans doute, le second à l'éducation. - Claude Gueux", author: "Victor Hugo" },
  { text: "Donnez au peuple qui travaille et qui souffre... la croyance à un meilleur monde fait pour lui. Il sera tranquille, il sera patient. La patience est faite d'espérance. - Claude Gueux", author: "Victor Hugo" },
  { text: "Cette tête de l'homme du peuple, cultivez-la, défrichez-la, arrosez-la, fécondez-la, éclairez-la, moralisez-la, utilisez-la ; vous n'aurez pas besoin de la couper. - Claude Gueux", author: "Victor Hugo" },
  { text: "Il faut se prêter aux autres et se donner a soi-même.", author: "Montaigne" },
  { text: "La simplicité est la sophistication suprême.", author: "Léonard de Vinci" },
  { text: "Mes moeurs sont celles de la solitude, et non point des hommes.", author: "Chateaubriand" },
  { text: "Le monde est un grand bal ou chacun porte un masque.", author: "Vauvenargues" },
  { text: "La tendresse a des secondes qui battent plus lentement que les autres.", author: "Romain Gary" },
  { text: "Ce n'est pas en éteignant les autres que l'on brille plus.", author: "Frédéric Delavier" },
  { text: "En général une mère aime davantage elle-même dans son fils que son fils lui même.", author: "Frédéric Delavier" },
  { text: "Si l'amitié unit les hommes miséreux, bien souvent elle disparaît quand l'un d'eux réussit.", author: "Frédéric Delavier" },
  { text: "La photographie, c'est la vérité et le cinéma, c'est vingt-quatre fois la vérité par seconde. - Le Petit Soldat", author: "Jean-Luc Godard" },
  { text: "Laugh and the world laughs with you. Weep and you weep alone. - Oldboy", author: "Park Chan-wook" },
  { text: "C'est un poète, c'est-à-dire qu'il est indispensable mais je ne sais pas à quoi. - Le Testament d'Orphée", author: "Jean Cocteau" },
  { text: "Vous passez votre temps à vous efforcer d'être, c'est ce qui vous empêche de vivre. - Le Testament d'Orphée", author: "Jean Cocteau" },
  { text: "Vous êtes accusé d'innocence, c'est à dire d'atteinte à la justice en étant capable et coupable de tous les crimes au lieu de l'être d'un seul... - Le Testament d'Orphée", author: "Jean Cocteau" },
  { text: "La commission rogatoire vous condamne préventivement à la peine de vivre. - Le Testament d'Orphée", author: "Jean Cocteau" },
  { text: "Nous ne pouvons être condamnés à pire, à juger les autres, à être des juges. - Le Testament d'Orphée", author: "Jean Cocteau" },
  { text: "Sans la désobéissance que feraient les enfants et les artistes. - Le Testament d'Orphée", author: "Jean Cocteau" },
  { text: "C'est seulement à cause de leur stupidité qu'ils peuvent être aussi sûr d'eux. - Le Procès", author: "Kafka" },
  { text: "Il y a des moments où je suis convaincu que je suis inapte à toute relation humaine.", author: "Kafka" },
  { text: "J'ai passé ma vie à me défendre de l'envie d'y mettre fin.", author: "Kafka" },
  { text: "J'ai eu honte de moi quand j'ai réalisé que la vie était une fête costumée, et que j'y ai assisté avec mon vrai visage.", author: "Kafka" },
  { text: "Raconter tout au long comment j'ai manqué ma vie en me déshabituant de vivre, en rageant sans cesse dans mon sous-sol, non vraiment, ce n'est pas intéressant. - Sous-sol", author: "Dostoïevski" },
  { text: "La vie réelle à laquelle je n'étais pas habitué, m'oppressait tellement que j'en étouffais. - Sous-sol", author: "Dostoïevski" },
  { text: "Isole-toi autant que tu veux pour devenir plus fort, même si tu vois que la solitude est un enfer insupportable, elle vaut beaucoup mieux que les multiples masques des humains.", author: "Dostoïevski" },
  { text: "Des années d'amour ont été effacées par la haine d'une seule minute.", author: "Edgar Allan Poe" },
  { text: "La personne qui saisit chaque occasion de s'en prendre aux autres est souvent qualifiée à tort de sadique. En réalité, cette personne est un masochiste mal orienté qui travaille à sa propre destruction...", author: "Anton Lavey" },
  { text: "Dans les démocraties, chaque génération est un peuple nouveau.", author: "Tocqueville" },
  { text: "Mon Dieu ! mon Dieu ! je vais mourir... Ce coeur avide et capable d'amour va bientôt cesser de battre... Est-il possible qu'il se taise à jamais sans avoir une seule fois connu le bonheur. - Le Journal d'un homme de trop", author: "Ivan Turgenev" },
  { text: "Non, le vrai chercheur, celui qui a vraiment le désir de trouver, ne devrait embrasser aucune doctrine. - Siddhartha", author: "Hermann Hesse" },
  { text: "Vous qui entrez, laissez toute espérance. - L'Enfer, Chant III", author: "Dante" },
  { text: "Can you remember who you were, before the world told you who you should be?", author: "Charles Bukowski" },
  { text: "La valeur de l'homme ne réside pas dans la vérité qu'il possède, ou qu'il croit posséder, mais dans la peine sincère qu'il assume en la cherchant...", author: "Gotthold Ephraim Lessing" },
  { text: "Nous assistons à ce spectacle infâme, des hommes perdus de dettes et de crimes dont on proclame l'innocence, tandis qu'on frappe l'honneur même... Quand une société en est là, elle tombe en décomposition. - J'accuse!", author: "Emile Zola" },
  { text: "Quand on enferme la vérité sous terre, elle s'y amasse, elle y prend une force telle d'explosion, que, le jour où elle éclate, elle fait tout sauter avec elle. - J'accuse!", author: "Emile Zola" },
  { text: "Je n'ai qu'une passion, celle de la lumière, au nom de l'humanité qui a tant souffert et qui a droit au bonheur. - J'accuse!", author: "Emile Zola" },
  { text: "Qu'ai-je fais ici bas ? J'étais fait pour vivre, et je meurs sans avoir vécu. - Les Rêveries du promeneur solitaire", author: "Jean-Jacques Rousseau" },
  { text: "Les petites privations s'endurent sans peine quand le coeur est mieux traité que le corps. - Les Rêveries du promeneur solitaire", author: "Jean-Jacques Rousseau" },
  { text: "La religion est l'opium du peuple. - Critique de la philosophie du droit de Hegel", author: "Karl Marx" },
  { text: "Ne nous suicidons pas tout de suite, il y a encore quelqu'un à décevoir.", author: "Cioran" },
  { text: "Ce qui distingue l'homme de l'animal c'est la raison ; confiné dans le présent, il se reporte vers le passé et songe à l'avenir : de là sa prudence, ses soucis, ses appréhensions fréquentes. - Essai sur les femmes", author: "Schopenhauer" },
  { text: "Annihilation has no terrors for me, because I have already tried it before I was born... - The Autobiography of Mark Twain", author: "Mark Twain" },
  { text: "Ne plus rien vouloir. Attendre jusqu'à ce qu'il n'y ait plus rien à attendre. [...] Ce sera devant toi, au fil du temps, une vie immobile, sans crise, sans désordre... - Un homme qui dort", author: "Georges Perec" },
  { text: "Tu n'as rien appris, sinon que la solitude n'apprend rien, que l'indifférence n'apprend rien: c'était un leurre, une illusion fascinante et piégée... - Un homme qui dort", author: "Georges Perec" },
  { text: "Notre être tout entier n'est qu'une lutte contre les forces obscures qui sont en nous. Vivre c'est faire la guerre dans notre coeur et notre âme. Écrire, c'est de juger soi-meme.", author: "Henrik Ibsen" },
  { text: "La plupart des gens préfèrent s'accrocher à des idées et des principes. Ils ont secrètement peur de l'incertain et de l'inconnu. Ils remplacent la curiosité par la conviction.", author: "Robert Greene" },
  { text: "C'est un garçon sans importance collective, c'est tout juste un individu. - La Nausée", author: "Jean-Paul Sartre" },
  { text: "L'absurde naît de cette confrontation entre l'appel humain et le silence déraisonnable du monde.", author: "Albert Camus" },
  { text: "J'étais un enfant, ce monstre que les adultes fabriquent avec leurs regrets.", author: "Sartre" },
  { text: "L'ironie est le premier signe que la conscience prend conscience d'elle même.", author: "Fernando Pessoa" },
  { text: "On peut douter de tout sauf de la mort.", author: "Cioran" },
  { text: "La science peut seule éveiller dans les âmes, à défaut du soleil, l'astre de la raison.", author: "Lucrece" },
  { text: "La justice sans la force est impuissante, la force sans la justice est tyrannique.", author: "Blaise Pascal" },
  { text: "Cet égoïsme de ton suicide te déplaisait. Mais dans la balance, l'accalmie de ta mort l'emporta sur l'agitation douloureuse de ta vie. - Suicide", author: "Édouard Levé" }
];

// ── Moteur de recherche ──
function filterData(data, query) {
  if (!query) return data; 
  const normalize = str => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[''`']/g, "");
  const q = normalize(query);
  
  // Si c'est une liste plate (comme les jeux), on filtre directement dedans
  if (Array.isArray(data)) {
    return data.filter(item => {
      const matchTitle = normalize(item.title).includes(q);
      const matchEngTitle = item.englishTitle != null && normalize(item.englishTitle).includes(q);
      return matchTitle || matchEngTitle;
    });
  }

  // Sinon, on filtre par catégorie (comme avant)
  const result = {};
  for (const category in data) {
    const matchCategory = normalize(category).includes(q);
    const filteredItems = data[category].filter(item => {
      const matchTitle = normalize(item.title).includes(q);
      const matchEngTitle = item.englishTitle != null && normalize(item.englishTitle).includes(q);
      return matchTitle || matchEngTitle || matchCategory;
    });
    if (filteredItems.length > 0) result[category] = filteredItems;
  }
  return result;
}

// ── Carte livre : un seul gabarit pour la vue tri et la vue par auteur ──
// (cover 404 → placeholder .book-cover-ph via coverImgFallback, comme anime/manga)
const BOOK_PLACEHOLDER = '<div class="book-cover-ph"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg></div>';

// Lien couvrant la carte, review et icône de revisite : cibles natives distinctes.
function separateReviewLink(card) {
  const review = card.querySelector('.review-btn');
  if (!review && !card.querySelector('.revisit-trigger')) return card;
  const wrapper = document.createElement('div');
  for (const attr of card.attributes) {
    if (!['href', 'target', 'rel'].includes(attr.name)) wrapper.setAttribute(attr.name, attr.value);
  }
  const link = document.createElement('a');
  link.className = 'book-card-link';
  link.href = card.href;
  link.target = card.target;
  link.rel = card.rel;
  const title = card.querySelector('.book-title').textContent;
  link.setAttribute('aria-label', title);
  if (review) review.setAttribute('aria-label', 'lire la review de ' + title);
  wrapper.appendChild(link);
  while (card.firstChild) wrapper.appendChild(card.firstChild);
  return wrapper;
}

function buildBookCard(book) {
  const card = document.createElement('a');
  card.href = book.link;
  card.target = '_blank';
  card.rel = 'noopener';
  card.className = 'book-card';

  const starsHtml = book.note !== null ? '<div class="book-meta">' + getStars(book.note) + '</div>' : '';
  const reviewHtml = book.review ? '<button class="review-btn">review</button><span class="review-data" style="display:none">' + escapeHtml(book.review) + '</span>' : '';

  card.innerHTML = '<img loading="lazy" src="' + escapeHtml(book.cover) + '" alt="' + escapeHtml(book.title) + '" data-ph="' + encodeURIComponent(BOOK_PLACEHOLDER) + '" onerror="coverImgFallback(this)">'
    + getCollectionBadges(book, 'livre')
    + '<div class="book-title">' + escapeHtml(book.title) + '</div>'
    + starsHtml
    + getOldNote(book)
    + reviewHtml;
  return separateReviewLink(card);
}

// ── Cartes film & saison : un seul gabarit pour la vue tri et la vue par créateur ──
// (v29 : remplace les 4 gabarits dupliqués films/séries — A6 ; title/cover échappés — A5 ;
//  cover 404 → placeholder via coverImgFallback comme les livres — S3 ; alt des saisons composé — S4)
const FILM_PLACEHOLDER = '<div class="book-cover-ph"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5"/></svg></div>';
const SERIE_PLACEHOLDER = '<div class="book-cover-ph"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="13" rx="2"/><path d="m17 2-5 5-5-5"/></svg></div>';

function buildFilmCard(movie) {
  const card = document.createElement('a');
  card.href = movie.link;
  card.target = '_blank';
  card.rel = 'noopener';
  card.className = 'book-card' + (movie.tags && getFilterTags(movie).indexOf('coup de coeur') !== -1 ? ' coup-de-coeur-card' : '');

  const starsHtml = movie.note !== null ? '<div class="book-meta">' + getStars(movie.note) + '</div>' : '';
  const reviewHtml = movie.review ? '<button class="review-btn">review</button><span class="review-data" style="display:none">' + escapeHtml(movie.review) + '</span>' : '';

  card.innerHTML = '<img loading="lazy" src="' + escapeHtml(movie.cover) + '" alt="' + escapeHtml(movie.title) + '" data-ph="' + encodeURIComponent(FILM_PLACEHOLDER) + '" onerror="coverImgFallback(this)">'
    + getFilmFormatBadge(movie)
    + getCollectionBadges(movie, 'film')
    + '<div class="book-title">' + escapeHtml(movie.title) + '</div>'
    + starsHtml
    + getOldNote(movie)
    + reviewHtml;
  return separateReviewLink(card);
}

function buildSeasonCard(season, showName, compositeTitle) {
  const card = document.createElement('a');
  card.href = season.link;
  card.target = '_blank';
  card.rel = 'noopener';
  card.className = 'book-card' + (season.tags && getFilterTags(season).indexOf('coup de coeur') !== -1 ? ' coup-de-coeur-card' : '');

  // v29 (S4) : « Breaking Bad — Saison 1 » — utile en vue plate (tri), où « Saison 1 » seul est anonyme
  const fullTitle = showName.replace(' [completed]', '') + ' — ' + season.title;
  const starsHtml = season.note !== null ? '<div class="book-meta">' + getStars(season.note) + '</div>' : '';
  const reviewHtml = season.review ? '<button class="review-btn">review</button><span class="review-data" style="display:none">' + escapeHtml(season.review) + '</span>' : '';

  card.innerHTML = '<img loading="lazy" src="' + escapeHtml(season.cover) + '" alt="' + escapeHtml(fullTitle) + '" data-ph="' + encodeURIComponent(SERIE_PLACEHOLDER) + '" onerror="coverImgFallback(this)">'
    + getCollectionBadges(season, 'série')
    + '<div class="book-title">' + escapeHtml(compositeTitle ? fullTitle : season.title) + '</div>'
    + starsHtml
    + getOldNote(season)
    + reviewHtml;
  return separateReviewLink(card);
}


// ── Generate Bibliography ──
function generateBibliography(data = books, isSearch = false) {
  const container = document.getElementById('bibliographyContent');

  // --- FILTRES & BARRE COLLECTION BIBLIO ---
  const bF = document.getElementById('biblio-filters');
  if (bF) {
    bF.innerHTML = '';
    const collCounts = { 're-read': 0, 'bought': 0, 'archived': 0 };
    let hasReview = false;
    for (const aut in books) {
      books[aut].forEach(function(b) {
        if (b.review) hasReview = true;
        if (b.tags) getFilterTags(b).forEach(function(t) { if (collCounts[t] !== undefined) collCounts[t]++; });
      });
    }
    const topRow = document.createElement('div');
    topRow.className = 'biblio-top-row';
    const allBtn = document.createElement('button');
    allBtn.className = 'anime-tag-btn' + (biblioCollectionFilters.length === 0 && !showOnlyReviewsBiblio ? ' active' : '');
    allBtn.setAttribute('aria-pressed', biblioCollectionFilters.length === 0 && !showOnlyReviewsBiblio ? 'true' : 'false');
    allBtn.textContent = 'tous';
    allBtn.addEventListener('click', function() {
      /* v37 : « tous » inerte quand rien n'est filtré (anti-spam, motif v36) */
      if (biblioCollectionFilters.length === 0 && !showOnlyReviewsBiblio) return;
      biblioCollectionFilters = []; showOnlyReviewsBiblio = false; savePrefs('bibliographie', { tags: biblioCollectionFilters, reviews: showOnlyReviewsBiblio }); generateBibliography(biblioData(), !!document.getElementById('search-biblio').value);
    });
    topRow.appendChild(allBtn);

    if (hasReview) {
      const reviewBtn = document.createElement('button');
      reviewBtn.className = 'anime-tag-btn' + (showOnlyReviewsBiblio ? ' active' : '');
      reviewBtn.setAttribute('aria-pressed', showOnlyReviewsBiblio ? 'true' : 'false');
      reviewBtn.textContent = 'reviews';
      reviewBtn.addEventListener('click', function() {
        showOnlyReviewsBiblio = !showOnlyReviewsBiblio;
        savePrefs('bibliographie', { reviews: showOnlyReviewsBiblio });
        generateBibliography(biblioData(), !!document.getElementById('search-biblio').value);
      });
      topRow.appendChild(reviewBtn);
    }
    bF.appendChild(topRow);

    const collSection = document.createElement('div'); collSection.className = 'anime-tag-section';
    const collLabel = document.createElement('div'); collLabel.className = 'anime-tag-section-label'; collLabel.textContent = 'collection'; collSection.appendChild(collLabel);
    const collWrap = document.createElement('div'); collWrap.className = 'anime-tag-section-tags';
    
    for (const tag in collCounts) {
      if (collCounts[tag] > 0) {
        const btn = document.createElement('button');
        btn.className = 'anime-tag-btn' + (biblioCollectionFilters.indexOf(tag) !== -1 ? ' active' : '');
        btn.setAttribute('aria-pressed', biblioCollectionFilters.indexOf(tag) !== -1 ? 'true' : 'false');
        btn.textContent = tag + ' (' + collCounts[tag] + ')';
        btn.addEventListener('click', function(t) { return function() { biblioCollectionFilters = toggleArr(biblioCollectionFilters, t); savePrefs('bibliographie', { tags: biblioCollectionFilters }); generateBibliography(biblioData(), !!document.getElementById('search-biblio').value); }; }(tag));
        collWrap.appendChild(btn);
      }
    }
    if (collWrap.children.length > 0) { collSection.appendChild(collWrap); bF.appendChild(collSection); }
  }

  const bBar = document.getElementById('biblio-project-bar');
  if (bBar) {
    let rereadCount = 0; let totalB = 0;
    for (const a in books) {
      books[a].forEach(function(b) {
        totalB++;
        if (b.tags && getFilterTags(b).indexOf('re-read') !== -1) rereadCount++;
      });
    }
    if (totalB > 0) {
      const pct = (rereadCount / totalB * 100).toFixed(1);
      bBar.innerHTML = '<div class="project-bar"><span class="project-label">projet relecture : ' + rereadCount + ' / ' + totalB + ' (' + pct + '%)</span><div class="project-track"><div class="project-fill" style="width:' + pct + '%"></div></div></div>';
    } else { bBar.innerHTML = ''; }
  }

  if (biblioCollectionFilters.length) {
    const filteredBiblio = {};
    for (const auth in data) {
      const validBooks = data[auth].filter(function(b) {
        return b.tags && biblioCollectionFilters.some(function(t) { return getFilterTags(b).indexOf(t) !== -1; });
      });
      if (validBooks.length > 0) filteredBiblio[auth] = validBooks;
    }
    data = filteredBiblio;
  }

  // Compteur : calculé APRÈS application du filtre collection (sinon il affiche le total non filtré)
  let totalBooks = 0;
  for (const author in data) totalBooks += data[author].length;
  let globalTotalBooks = 0;
  for (const a in books) globalTotalBooks += books[a].length;

  let label;
  if (isSearch || biblioCollectionFilters.length) {
    label = totalBooks + " / " + globalTotalBooks + " livre" + (globalTotalBooks !== 1 ? "s" : "");
  } else if (showOnlyReviewsBiblio) {
    label = totalBooks + " / " + globalTotalBooks + " review" + (globalTotalBooks !== 1 ? "s" : "");
  } else {
    label = totalBooks + " livre" + (totalBooks !== 1 ? "s" : "") + " lu" + (totalBooks !== 1 ? "s" : "");
  }

  document.getElementById('biblio-counter').textContent = label;

    // Tri Bibliographie
  const sortContainer = document.getElementById('biblio-sort');
  sortContainer.innerHTML = '<span class="anime-sort-label">tri :</span>';
  ['note', 'titre', 'auteur'].forEach(function(mode) {
    const btn = document.createElement('button');
    const internalMode = mode === 'titre' ? 'alpha' : mode;
    btn.className = 'anime-sort-btn' + (biblioSortMode === internalMode ? ' active' : '');
    btn.setAttribute('aria-pressed', biblioSortMode === internalMode ? 'true' : 'false');
    btn.textContent = mode;
    // Flèche de sens sur le bouton actif (note : 1 = de la meilleure à la moins bonne ; titre : 1 = de A à Z)
    if (biblioSortMode === internalMode && internalMode !== 'auteur') {
      const isDesc = internalMode === 'note' ? biblioSortDir === 1 : biblioSortDir === -1;
      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'sort-arrow';
      arrowSpan.textContent = isDesc ? '▼' : '▲';
      btn.appendChild(arrowSpan);
    }
    btn.addEventListener('click', function() {
      // v36 (N2) : déjà en vue « auteur » → clic inerte (pas de re-rendu/flash)
      if (biblioSortMode === internalMode && internalMode === 'auteur') return;
      if (biblioSortMode === internalMode && internalMode !== 'auteur') {
        biblioSortDir *= -1;
      } else {
        biblioSortMode = internalMode;
        biblioSortDir = 1;
      }
      savePrefs('bibliographie', { sortMode: biblioSortMode, sortDir: biblioSortDir });
      sortContainer.querySelectorAll('.anime-sort-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      document.getElementById('bibliographyContent').dataset.initialized = '';
      
      // On régénère en respectant le mode "reviews" ET la recherche en cours
      generateBibliography(biblioData(), !!document.getElementById('search-biblio').value);
    });
    sortContainer.appendChild(btn);
  });

  // --- VUE GLOBALE BIBLIO ---
  if (biblioSortMode !== 'auteur') {
    const allBooks = [];
    for (const author in data) {
      data[author].forEach(function(book) { allBooks.push(book); });
    }

    allBooks.sort((a, b) => compareCollectionEntries(a, b, biblioSortMode, biblioSortDir));

    if (allBooks.length === 0) {
      container.innerHTML = '<p class="empty-state">aucun résultat</p>';
      return;
    }

    const div = document.createElement('div'); div.className = 'books';
    allBooks.forEach(function(book) {
      div.appendChild(buildBookCard(book));
    });
    
    container.innerHTML = '';
    container.appendChild(div);
    return; 
  }

  if (!container.dataset.initialized) {
    container.innerHTML = '';

    const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
    const quoteDiv = document.createElement('div');
    quoteDiv.className = 'random-quote';
    quoteDiv.innerHTML = `« ${randomQuote.text} » <span class="quote-author">— ${randomQuote.author}</span>`;
    container.appendChild(quoteDiv);

    const listDiv = document.createElement('div');
    listDiv.id = 'authors-list';
    container.appendChild(listDiv);

    container.dataset.initialized = "true";
  }

  const listContainer = document.getElementById('authors-list');
  listContainer.innerHTML = '';

  const sortedAuthors = sortDataKeys(data);
  if (sortedAuthors.length === 0) {
    listContainer.innerHTML = '<p class="empty-state">aucun résultat</p>';
    return;
  }

  sortedAuthors.forEach(function(author) {
    listContainer.insertAdjacentHTML('beforeend', getCreatorHeader(author, data[author].length));

    const notesValides = data[author].map(b => b.note).filter(n => n !== null);
    if (notesValides.length > 1) {
      const moyenne = (notesValides.reduce((acc, note) => acc + note, 0) / notesValides.length).toFixed(1);
      const avgDiv = document.createElement('div');
      avgDiv.className = 'show-average';
      avgDiv.textContent = "moyenne : " + moyenne;
      listContainer.appendChild(avgDiv);
    }

    const booksDiv = document.createElement('div');
    booksDiv.className = 'books';

    sortEntriesByNote(data[author]).forEach(function(book) {
      booksDiv.appendChild(buildBookCard(book));
    });

    listContainer.appendChild(booksDiv);
  });
}

function setupEcransSort(subpage) {
  const isSeries = subpage === "series";
  let modeState = isSeries ? seriesSortMode : ecransSortMode;
  let dirState = isSeries ? seriesSortDir : ecransSortDir;

  const sortContainer = document.getElementById('ecrans-sort');
  sortContainer.innerHTML = '<span class="anime-sort-label">tri :</span>';

  const modes = isSeries
    ? ['note', 'titre', 'série']
    : ['note', 'titre', 'réalisateur'];

  modes.forEach(function(mode) {
    // On fait correspondre "série" à "réalisateur" en interne pour pas casser le code
    const internalMode = mode === 'titre' ? 'alpha' : (mode === 'série' ? 'réalisateur' : mode);

    const btn = document.createElement('button');
    btn.className = 'anime-sort-btn' + (modeState === internalMode ? ' active' : '');
    btn.setAttribute('aria-pressed', modeState === internalMode ? 'true' : 'false'); // v29 (S1)
    btn.textContent = mode;
    // v29 (S2) : flèche de sens sur le bouton actif (note : 1 = de la meilleure à la moins bonne ; titre : 1 = de A à Z)
    if (modeState === internalMode && internalMode !== 'réalisateur') {
      const isDesc = internalMode === 'note' ? dirState === 1 : dirState === -1;
      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'sort-arrow';
      arrowSpan.textContent = isDesc ? '▼' : '▲';
      btn.appendChild(arrowSpan);
    }
    btn.addEventListener('click', function() {
      // v36 (N2) : déjà en vue « réalisateur/série » → clic inerte (pas de re-rendu/flash)
      if (modeState === internalMode && internalMode === 'réalisateur') return;
      if (modeState === internalMode && internalMode !== 'réalisateur') {
        dirState *= -1;
      } else {
        modeState = internalMode;
        dirState = 1;
      }
      if (isSeries) { seriesSortMode = modeState; seriesSortDir = dirState; }
      else { ecransSortMode = modeState; ecransSortDir = dirState; }
      savePrefs(subpage, { sortMode: modeState, sortDir: dirState });
      // v29 (S1/S2) : états à jour sans reconstruire la rangée (le focus clavier est préservé)
      sortContainer.querySelectorAll('.anime-sort-btn').forEach(function(b) {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
        const oldArrow = b.querySelector('.sort-arrow');
        if (oldArrow) oldArrow.remove();
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      if (internalMode !== 'réalisateur') {
        const isDesc = internalMode === 'note' ? dirState === 1 : dirState === -1;
        const arrowSpan = document.createElement('span');
        arrowSpan.className = 'sort-arrow';
        arrowSpan.textContent = isDesc ? '▼' : '▲';
        btn.appendChild(arrowSpan);
      }

      if (subpage === 'films') generateFilms(filterData(films, ecransSearchQuery), !!ecransSearchQuery);
      else if (subpage === 'series') generateSeries(filterData(series, ecransSearchQuery), !!ecransSearchQuery);
    });
    sortContainer.appendChild(btn);
  });
}

// ── Sous-navigation Écrans ──
document.querySelectorAll('.sub-nav-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    // v36 (N3) : sous-onglet déjà actif → clic inerte (pas de re-rendu)
    if (link.classList.contains('active')) return;
    const subpage = link.dataset.subpage;
    collectionScroll.leave(collectionKey('ecrans'));

    setupEcransSort(subpage);

    document.querySelectorAll('.sub-nav-link').forEach(l => {
      l.classList.remove('active');
      l.removeAttribute('aria-current'); // v29 (S1)
    });
    link.classList.add('active');
    link.setAttribute('aria-current', 'true'); // v29 (S1)

    document.querySelectorAll('.sub-page').forEach(p => p.classList.remove('active'));
    document.getElementById('subpage-' + subpage).classList.add('active');

    const filteredFilms = filterData(films, ecransSearchQuery);
    const filteredSeries = filterData(series, ecransSearchQuery);
    const isSearch = !!ecransSearchQuery;

    // v29 (A4) : plus d'écriture du compteur ici — generateFilms/generateSeries passent par setEcransCounter
    renderCollectionOnce(subpage, () => {
      if (subpage === 'films') generateFilms(filteredFilms, isSearch);
      if (subpage === 'series') generateSeries(filteredSeries, isSearch);
    });
    collectionScroll.enter(subpage);
  });
});

// ── Compteur Écrans ──
// v29 (A3/A4) : un seul facteur d'écriture — updateEcransCounter (quasi morte, unité « séries »
// divergente des « saisons » utilisées partout ailleurs) est supprimée ; le compteur est réécrit
// par generateFilms/generateSeries via cette fonction.
function setEcransCounter(filmsShown, seriesShown, filmsFiltered, seriesFiltered) {
  const globalFilms = Object.values(films).reduce((acc, arr) => acc + arr.length, 0);
  const globalSeries = Object.values(series).reduce((acc, arr) => acc + arr.length, 0);

  const textFilms = filmsFiltered
    ? filmsShown + " / " + globalFilms + " film" + (globalFilms !== 1 ? "s" : "")
    : globalFilms + " film" + (globalFilms !== 1 ? "s" : "") + " vu" + (globalFilms !== 1 ? "s" : "");
  const textSeries = seriesFiltered
    ? seriesShown + " / " + globalSeries + " saison" + (globalSeries !== 1 ? "s" : "")
    : globalSeries + " saison" + (globalSeries !== 1 ? "s" : "") + " suivie" + (globalSeries !== 1 ? "s" : "");

  document.getElementById('ecrans-counter').textContent = textFilms + " • " + textSeries;
}

// ── Generate Films ──
function generateFilms(data = films, isSearch = false) {
  const container = document.getElementById('filmsContent');

  let shortCount = 0;
  let featureCount = 0;
  for (const director in films) {
    films[director].forEach(function(movie) {
      if (movie.tags && movie.tags.indexOf('court métrage') !== -1) shortCount++;
      else featureCount++;
    });
  }

  const fC = document.getElementById('films-filters');
  if (fC) {
    fC.innerHTML = '';

    const row1 = document.createElement('div');
    row1.className = 'biblio-top-row'; // v29 (A8) : classe commune au lieu du style inline

    const allBtn = document.createElement('button');
    allBtn.className = 'anime-tag-btn' + (filmsFormatFilters.length === 0 && filmsCollectionFilters.length === 0 ? ' active' : '');
    allBtn.setAttribute('aria-pressed', filmsFormatFilters.length === 0 && filmsCollectionFilters.length === 0 ? 'true' : 'false'); // v29 (S1)
    allBtn.textContent = 'tous (' + (shortCount + featureCount) + ')';
    allBtn.addEventListener('click', function() {
      /* v37 : « tous » inerte quand aucun filtre actif (anti-spam, motif v36) */
      if (filmsFormatFilters.length === 0 && filmsCollectionFilters.length === 0) return;
      filmsFormatFilters = [];
      filmsCollectionFilters = [];
      savePrefs('films', { tags: filmsCollectionFilters, formats: filmsFormatFilters });
      generateFilms(filterData(films, ecransSearchQuery), !!ecransSearchQuery);
    });
    row1.appendChild(allBtn);
    fC.appendChild(row1);

    const fmtSection = document.createElement('div'); fmtSection.className = 'anime-tag-section';
    const fmtLabel = document.createElement('div'); fmtLabel.className = 'anime-tag-section-label'; fmtLabel.textContent = 'format'; fmtSection.appendChild(fmtLabel);
    const fmtWrap = document.createElement('div'); fmtWrap.className = 'anime-tag-section-tags';
    if (featureCount > 0) {
      const featBtn = document.createElement('button');
      featBtn.className = 'anime-tag-btn' + (filmsFormatFilters.indexOf('long') !== -1 ? ' active' : '');
      featBtn.setAttribute('aria-pressed', filmsFormatFilters.indexOf('long') !== -1 ? 'true' : 'false');
      featBtn.textContent = 'longs métrages (' + featureCount + ')';
      featBtn.addEventListener('click', function() { filmsFormatFilters = toggleArr(filmsFormatFilters, 'long'); savePrefs('films', { formats: filmsFormatFilters }); generateFilms(filterData(films, ecransSearchQuery), !!ecransSearchQuery); });
      fmtWrap.appendChild(featBtn);
    }
    if (shortCount > 0) {
      const shortBtn = document.createElement('button');
      shortBtn.className = 'anime-tag-btn' + (filmsFormatFilters.indexOf('court') !== -1 ? ' active' : '');
      shortBtn.setAttribute('aria-pressed', filmsFormatFilters.indexOf('court') !== -1 ? 'true' : 'false');
      shortBtn.textContent = 'courts métrages (' + shortCount + ')';
      shortBtn.addEventListener('click', function() { filmsFormatFilters = toggleArr(filmsFormatFilters, 'court'); savePrefs('films', { formats: filmsFormatFilters }); generateFilms(filterData(films, ecransSearchQuery), !!ecransSearchQuery); });
      fmtWrap.appendChild(shortBtn);
    }
    if (fmtWrap.children.length > 0) { fmtSection.appendChild(fmtWrap); fC.appendChild(fmtSection); }

    // SECTION GENRE FILMS
    const fGenreCounts = { 'documentaire': 0 };
    for (const dG in films) {
      films[dG].forEach(function(mG) {
        if (mG.tags) getFilterTags(mG).forEach(function(t) { if (fGenreCounts[t] !== undefined) fGenreCounts[t]++; });
      });
    }
    const fGenreSection = document.createElement('div'); fGenreSection.className = 'anime-tag-section';
    const fGenreLabel = document.createElement('div'); fGenreLabel.className = 'anime-tag-section-label'; fGenreLabel.textContent = 'genre'; fGenreSection.appendChild(fGenreLabel);
    const fGenreWrap = document.createElement('div'); fGenreWrap.className = 'anime-tag-section-tags';
    for (const fGT in fGenreCounts) {
      if (fGenreCounts[fGT] > 0) {
        const fGBTn = document.createElement('button');
        fGBTn.className = 'anime-tag-btn' + (filmsCollectionFilters.indexOf(fGT) !== -1 ? ' active' : '');
        fGBTn.setAttribute('aria-pressed', filmsCollectionFilters.indexOf(fGT) !== -1 ? 'true' : 'false');
        fGBTn.textContent = fGT + ' (' + fGenreCounts[fGT] + ')';
        fGBTn.addEventListener('click', function(t) { return function() { filmsCollectionFilters = toggleArr(filmsCollectionFilters, t); savePrefs('films', { tags: filmsCollectionFilters }); generateFilms(filterData(films, ecransSearchQuery), !!ecransSearchQuery); }; }(fGT));
        fGenreWrap.appendChild(fGBTn);
      }
    }
    if (fGenreWrap.children.length > 0) { fGenreSection.appendChild(fGenreWrap); fC.appendChild(fGenreSection); }

    // SECTION COLLECTION FILMS
    const fCollCounts = { 're-watched': 0, 'archived': 0, 'bought': 0 };
    for (const d in films) {
      films[d].forEach(function(m) {
        if (m.tags) getFilterTags(m).forEach(function(t) { if (fCollCounts[t] !== undefined) fCollCounts[t]++; });
      });
    }
    const fCollSection = document.createElement('div'); fCollSection.className = 'anime-tag-section';
    const fCollLabel = document.createElement('div'); fCollLabel.className = 'anime-tag-section-label'; fCollLabel.textContent = 'collection'; fCollSection.appendChild(fCollLabel);
    const fCollWrap = document.createElement('div'); fCollWrap.className = 'anime-tag-section-tags';
    for (const fTag in fCollCounts) {
      if (fCollCounts[fTag] > 0) {
        const fBtn = document.createElement('button');
        fBtn.className = 'anime-tag-btn' + (filmsCollectionFilters.indexOf(fTag) !== -1 ? ' active' : '');
        fBtn.setAttribute('aria-pressed', filmsCollectionFilters.indexOf(fTag) !== -1 ? 'true' : 'false');
        fBtn.textContent = fTag + ' (' + fCollCounts[fTag] + ')';
        fBtn.addEventListener('click', function(t) { return function() { filmsCollectionFilters = toggleArr(filmsCollectionFilters, t); savePrefs('films', { tags: filmsCollectionFilters }); generateFilms(filterData(films, ecransSearchQuery), !!ecransSearchQuery); }; }(fTag));
        fCollWrap.appendChild(fBtn);
      }
    }
    if (fCollWrap.children.length > 0) { fCollSection.appendChild(fCollWrap); fC.appendChild(fCollSection); }

    // SECTION QUALITÉ FILMS
    const fQualCounts = { 'coup de coeur': 0 };
    for (const d2 in films) {
      films[d2].forEach(function(m2) {
        if (m2.tags) getFilterTags(m2).forEach(function(t) { if (fQualCounts[t] !== undefined) fQualCounts[t]++; });
      });
    }
    const fQualSection = document.createElement('div'); fQualSection.className = 'anime-tag-section';
    const fQualLabel = document.createElement('div'); fQualLabel.className = 'anime-tag-section-label'; fQualLabel.textContent = 'qualité'; fQualSection.appendChild(fQualLabel);
    const fQualWrap = document.createElement('div'); fQualWrap.className = 'anime-tag-section-tags';
    for (const fQualTag in fQualCounts) {
      if (fQualCounts[fQualTag] > 0) {
        const fQualBtn = document.createElement('button');
        fQualBtn.className = 'anime-tag-btn quality-tag' + (filmsCollectionFilters.indexOf(fQualTag) !== -1 ? ' active' : '');
        fQualBtn.setAttribute('aria-pressed', filmsCollectionFilters.indexOf(fQualTag) !== -1 ? 'true' : 'false');
        fQualBtn.textContent = fQualTag + ' (' + fQualCounts[fQualTag] + ')';
        fQualBtn.addEventListener('click', function(t) { return function() { filmsCollectionFilters = toggleArr(filmsCollectionFilters, t); savePrefs('films', { tags: filmsCollectionFilters }); generateFilms(filterData(films, ecransSearchQuery), !!ecransSearchQuery); }; }(fQualTag));
        fQualWrap.appendChild(fQualBtn);
      }
    }
    if (fQualWrap.children.length > 0) { fQualSection.appendChild(fQualWrap); fC.appendChild(fQualSection); }
  }

  if (filmsFormatFilters.length || filmsCollectionFilters.length) {
    const filteredData = {};
    for (const director in data) {
      const validMovies = data[director].filter(function(movie) {
        const isShort = movie.tags && movie.tags.indexOf('court métrage') !== -1;
        const fmtOk = filmsFormatFilters.length === 0 || filmsFormatFilters.some(function(f) { return f === 'court' ? isShort : !isShort; });
        const collOk = filmsCollectionFilters.length === 0 || (movie.tags && filmsCollectionFilters.some(function(t) { return getFilterTags(movie).indexOf(t) !== -1; }));
        return fmtOk && collOk;
      });
      if (validMovies.length > 0) filteredData[director] = validMovies;
    }
    data = filteredData;
  }

  // Compteur (v29 A4) : un seul facteur, setEcransCounter — la part séries tient compte de la recherche
  const fCount = Object.values(data).reduce(function(acc, arr) { return acc + arr.length; }, 0);
  const isFilt = isSearch || filmsFormatFilters.length || filmsCollectionFilters.length;

  const sBase = filterData(series, ecransSearchQuery); // la part séries du compteur doit tenir compte de la recherche
  const sCount = Object.values(sBase).reduce(function(acc, arr) {
    return acc + (seriesCollectionFilters.length ? arr.filter(function(s) { return s.tags && seriesCollectionFilters.some(function(t) { return getFilterTags(s).indexOf(t) !== -1; }); }).length : arr.length);
  }, 0);
  setEcransCounter(fCount, sCount, isFilt, isSearch || seriesCollectionFilters.length);

  const fBar = document.getElementById('ecrans-project-bar');
  if (fBar) {
    let fRewatchCount = 0; let fTotal = 0;
    for (const dir in films) {
      films[dir].forEach(function(m) {
        fTotal++;
        if (m.tags && getFilterTags(m).indexOf('re-watched') !== -1) fRewatchCount++;
      });
    }
    if (fTotal > 0) {
      const fPct = (fRewatchCount / fTotal * 100).toFixed(1);
      fBar.innerHTML = '<div class="project-bar"><span class="project-label">projet revisionnage : ' + fRewatchCount + ' / ' + fTotal + ' (' + fPct + '%)</span><div class="project-track"><div class="project-fill" style="width:' + fPct + '%"></div></div></div>';
    } else { fBar.innerHTML = ''; }
  }

  if (ecransSortMode !== 'réalisateur') {
    const allMovies = [];
    for (const dir in data) {
      data[dir].forEach(function(movie) { allMovies.push(movie); });
    }
    allMovies.sort((a, b) => compareCollectionEntries(a, b, ecransSortMode, ecransSortDir));
    if (allMovies.length === 0) { container.innerHTML = '<p class="empty-state">aucun résultat</p>'; return; }
    const div = document.createElement('div'); div.className = 'books';
    allMovies.forEach(function(movie) {
      div.appendChild(buildFilmCard(movie)); // v29 (A6) : gabarit unique
    });
    container.innerHTML = '';
    container.appendChild(div);
    return;
  }

  container.innerHTML = '';
  if (sortDataKeys(data).length === 0) { container.innerHTML = '<p class="empty-state">aucun résultat</p>'; return; }

  sortDataKeys(data).forEach(function(director) {
    container.insertAdjacentHTML('beforeend', getCreatorHeader(director, data[director].length));
    const notesValides = data[director].map(m => m.note).filter(n => n !== null);
    if (notesValides.length > 1) {
      const moyenne = (notesValides.reduce((acc, note) => acc + note, 0) / notesValides.length).toFixed(1);
      const avgDiv = document.createElement('div');
      avgDiv.className = 'show-average'; avgDiv.textContent = "moyenne : " + moyenne;
      container.appendChild(avgDiv);
    }
    const div = document.createElement('div'); div.className = 'books';
    sortEntriesByNote(data[director]).forEach(function(movie) {
      div.appendChild(buildFilmCard(movie)); // v29 (A6) : gabarit unique
    });
    container.appendChild(div);
  });
}

// ── Generate Séries ──
function generateSeries(data = series, isSearch = false) {
  const container = document.getElementById('seriesContent');

  const sF = document.getElementById('series-filters');
  if (sF) {
    sF.innerHTML = '';
    const sCollCounts = { 're-watched': 0, 'archived': 0 };
    for (const show in series) {
      series[show].forEach(function(s) {
        if (s.tags) getFilterTags(s).forEach(function(t) { if (sCollCounts[t] !== undefined) sCollCounts[t]++; });
      });
    }
    const sTopRow = document.createElement('div');
    sTopRow.className = 'biblio-top-row'; // v29 (A8) : classe commune au lieu du style inline
    const sAllBtn = document.createElement('button');
    sAllBtn.className = 'anime-tag-btn' + (seriesCollectionFilters.length === 0 ? ' active' : '');
    sAllBtn.setAttribute('aria-pressed', seriesCollectionFilters.length === 0 ? 'true' : 'false'); // v29 (S1)
    sAllBtn.textContent = 'tous';
    sAllBtn.addEventListener('click', function() {
      /* v37 : « tous » inerte quand aucun filtre actif (anti-spam, motif v36) */
      if (seriesCollectionFilters.length === 0) return;
      seriesCollectionFilters = []; savePrefs('series', { tags: seriesCollectionFilters }); generateSeries(filterData(series, ecransSearchQuery), !!ecransSearchQuery);
    });
    sTopRow.appendChild(sAllBtn);
    sF.appendChild(sTopRow);

    const sCollSection = document.createElement('div'); sCollSection.className = 'anime-tag-section';
    const sCollLabel = document.createElement('div'); sCollLabel.className = 'anime-tag-section-label'; sCollLabel.textContent = 'collection'; sCollSection.appendChild(sCollLabel);
    const sCollWrap = document.createElement('div'); sCollWrap.className = 'anime-tag-section-tags';
    for (const sTag in sCollCounts) {
      if (sCollCounts[sTag] > 0) {
        const sBtn = document.createElement('button');
        sBtn.className = 'anime-tag-btn' + (seriesCollectionFilters.indexOf(sTag) !== -1 ? ' active' : '');
        sBtn.setAttribute('aria-pressed', seriesCollectionFilters.indexOf(sTag) !== -1 ? 'true' : 'false');
        sBtn.textContent = sTag + ' (' + sCollCounts[sTag] + ')';
        sBtn.addEventListener('click', function(t) { return function() { seriesCollectionFilters = toggleArr(seriesCollectionFilters, t); savePrefs('series', { tags: seriesCollectionFilters }); generateSeries(filterData(series, ecransSearchQuery), !!ecransSearchQuery); }; }(sTag));
        sCollWrap.appendChild(sBtn);
      }
    }
    if (sCollWrap.children.length > 0) { sCollSection.appendChild(sCollWrap); sF.appendChild(sCollSection); }

    const sQualCounts = { 'coup de coeur': 0 };
    for (const sh2 in series) {
      series[sh2].forEach(function(s2) {
        if (s2.tags) getFilterTags(s2).forEach(function(t) { if (sQualCounts[t] !== undefined) sQualCounts[t]++; });
      });
    }
    const sQualSection = document.createElement('div'); sQualSection.className = 'anime-tag-section';
    const sQualLabel = document.createElement('div'); sQualLabel.className = 'anime-tag-section-label'; sQualLabel.textContent = 'qualité'; sQualSection.appendChild(sQualLabel);
    const sQualWrap = document.createElement('div'); sQualWrap.className = 'anime-tag-section-tags';
    for (const sQualTag in sQualCounts) {
      if (sQualCounts[sQualTag] > 0) {
        const sQualBtn = document.createElement('button');
        sQualBtn.className = 'anime-tag-btn quality-tag' + (seriesCollectionFilters.indexOf(sQualTag) !== -1 ? ' active' : '');
        sQualBtn.setAttribute('aria-pressed', seriesCollectionFilters.indexOf(sQualTag) !== -1 ? 'true' : 'false');
        sQualBtn.textContent = sQualTag + ' (' + sQualCounts[sQualTag] + ')';
        sQualBtn.addEventListener('click', function(t) { return function() { seriesCollectionFilters = toggleArr(seriesCollectionFilters, t); savePrefs('series', { tags: seriesCollectionFilters }); generateSeries(filterData(series, ecransSearchQuery), !!ecransSearchQuery); }; }(sQualTag));
        sQualWrap.appendChild(sQualBtn);
      }
    }
    if (sQualWrap.children.length > 0) { sQualSection.appendChild(sQualWrap); sF.appendChild(sQualSection); }
  }

  const sBar = document.getElementById('ecrans-project-bar');
  if (sBar) {
    let sRewatchCount = 0; let sTotal = 0;
    for (const sh in series) {
      series[sh].forEach(function(s) {
        sTotal++;
        if (s.tags && getFilterTags(s).indexOf('re-watched') !== -1) sRewatchCount++;
      });
    }
    if (sTotal > 0) {
      const sPct = (sRewatchCount / sTotal * 100).toFixed(1);
      sBar.innerHTML = '<div class="project-bar"><span class="project-label">projet revisionnage : ' + sRewatchCount + ' / ' + sTotal + ' (' + sPct + '%)</span><div class="project-track"><div class="project-fill" style="width:' + sPct + '%"></div></div></div>';
    } else { sBar.innerHTML = ''; }
  }

  if (seriesCollectionFilters.length) {
    const filteredSeriesData = {};
    for (const showKey in data) {
      const validSeasons = data[showKey].filter(function(season) {
        return season.tags && seriesCollectionFilters.some(function(t) { return getFilterTags(season).indexOf(t) !== -1; });
      });
      if (validSeasons.length > 0) filteredSeriesData[showKey] = validSeasons;
    }
    data = filteredSeriesData;
  }

  // Compteur (v29 A4) : un seul facteur, setEcransCounter — la part films tient compte de la recherche
  // et des filtres films (comportement v28 conservé : calcul APRÈS application du filtre collection)
  const sCount = Object.values(data).reduce(function(acc, arr) { return acc + arr.length; }, 0);
  const sFilt = isSearch || seriesCollectionFilters.length;

  const fBase = filterData(films, ecransSearchQuery);
  const fCount = Object.values(fBase).reduce(function(acc, arr) {
    return acc + (filmsFormatFilters.length || filmsCollectionFilters.length ? arr.filter(function(m) {
      const isShort = m.tags && m.tags.indexOf('court métrage') !== -1;
      const fmtOk = filmsFormatFilters.length === 0 || filmsFormatFilters.some(function(f) { return f === 'court' ? isShort : !isShort; });
      const collOk = filmsCollectionFilters.length === 0 || (m.tags && filmsCollectionFilters.some(function(t) { return getFilterTags(m).indexOf(t) !== -1; }));
      return fmtOk && collOk;
    }).length : arr.length);
  }, 0);
  setEcransCounter(fCount, sCount, isSearch || filmsCollectionFilters.length || filmsFormatFilters.length, sFilt);

  if (seriesSortMode !== 'réalisateur') {
    const allSeries = [];
    for (const show in data) {
      // v29 (S4) : le nom du show voyage avec la saison pour le titre composé en vue plate
      data[show].forEach(function(season) { allSeries.push(Object.assign({}, season, { showName: show })); });
    }
    allSeries.sort((a, b) => compareCollectionEntries(a, b, seriesSortMode, seriesSortDir, item => item.showName.replace(" [completed]", "") + " - " + item.title));
    if (allSeries.length === 0) { container.innerHTML = '<p class="empty-state">aucun résultat</p>'; return; }
    const div = document.createElement('div'); div.className = 'books';
    allSeries.forEach(function(season) {
      div.appendChild(buildSeasonCard(season, season.showName, true)); // v29 (A6) : gabarit unique + titre composé
    });
    container.innerHTML = '';
    container.appendChild(div);
    return;
  }

  container.innerHTML = '';
  if (sortDataKeys(data).length === 0) { container.innerHTML = '<p class="empty-state">aucun résultat</p>'; return; }

  sortDataKeys(data).forEach(function(show) {
    container.insertAdjacentHTML('beforeend', getCreatorHeader(show, data[show].length));
    const notesValides = data[show].map(s => s.note).filter(n => n !== null);
    if (notesValides.length > 1) {
      const moyenne = (notesValides.reduce((acc, note) => acc + note, 0) / notesValides.length).toFixed(1);
      const avgDiv = document.createElement('div');
      avgDiv.className = 'show-average'; avgDiv.textContent = "moyenne : " + moyenne;
      container.appendChild(avgDiv);
    }
    const div = document.createElement('div'); div.className = 'books';
    sortEntriesByNote(data[show]).forEach(function(season) {
      div.appendChild(buildSeasonCard(season, show, false)); // v29 (A6) : gabarit unique (titre d'origine sous l'en-tête du show)
    });
    container.appendChild(div);
  });
}

// ── Generate Jeux vidéo ──
// v33 (A5) : gabarit unique des cartes jeux (motif buildBookCard v28 / buildFilmCard v29 /
// buildMangaCard v31 / buildMusicCard v32).
// v33 (A2) : title échappé dans l'alt et le book-title (0 caractère à risque dans les données
// aujourd'hui — blindage gratuit motif v28-v32).
function buildGameCard(game) {
  const card = document.createElement('a');
  card.href = game.link;
  card.target = '_blank';
  card.rel = 'noopener';
  card.className = 'book-card';

  const starsHtml = game.note !== null ? '<div class="book-meta">' + getStars(game.note) + '</div>' : '';
  const reviewHtml = game.review ? '<button class="review-btn">review</button><span class="review-data" style="display:none">' + escapeHtml(game.review) + '</span>' : '';

  card.innerHTML = '<img loading="lazy" src="' + escapeHtml(game.cover) + '" alt="' + escapeHtml(game.title) + '">'
    + getCollectionBadges(game, 'jeu')
    + '<div class="book-title">' + escapeHtml(game.title) + '</div>'
    + starsHtml
    + getOldNote(game)
    + reviewHtml;
  return separateReviewLink(card);
}

function generateGames(data = games, isSearch = false) {
  // v33 (A4) : var→const/let sur toute la zone jeux (motif v32 musique)

  // 1. Filtres collection Jeux
  const gF = document.getElementById('jeux-filters');
  if (gF) {
    gF.innerHTML = '';
    const gCollCounts = { 'rejoué': 0, 'archived': 0 };
    games.forEach(function(g) {
      if (g.tags) getFilterTags(g).forEach(function(t) { if (gCollCounts[t] !== undefined) gCollCounts[t]++; });
    });
    // v33 (S3) : purge silencieuse des tags fantômes — un chip mémorisé qui n'existe plus dans
    // les données laisserait un filtre invisible actif (le chip n'est plus rendu) jusqu'au clic
    // « tous » (motif v30 anime / v31 manga ; théorique aujourd'hui : 0 tag dans les données)
    const purgedTags = jeuxCollectionFilters.filter(function(t) { return gCollCounts[t] > 0; });
    if (purgedTags.length !== jeuxCollectionFilters.length) {
      jeuxCollectionFilters = purgedTags;
      savePrefs('jeux', { tags: jeuxCollectionFilters });
    }
    // v33 (A3) : la rangée « tous » réutilise .biblio-top-row (style inline supprimé — l'inline
    // d'origine était identique au pixel près, aucune règle CSS à ajouter, contrairement à musique)
    const gTopRow = document.createElement('div');
    gTopRow.className = 'biblio-top-row';
    const gAllActive = jeuxCollectionFilters.length === 0;
    const gAllBtn = document.createElement('button');
    gAllBtn.className = 'anime-tag-btn' + (gAllActive ? ' active' : '');
    gAllBtn.setAttribute('aria-pressed', gAllActive ? 'true' : 'false'); // v33 (S1)
    gAllBtn.textContent = 'tous';
    const gSearchVal = document.getElementById('search-jeux').value;
    gAllBtn.addEventListener('click', function() {
      /* v37 : « tous » inerte quand aucun filtre actif (anti-spam, motif v36) */
      if (jeuxCollectionFilters.length === 0) return;
      jeuxCollectionFilters = []; savePrefs('jeux', { tags: jeuxCollectionFilters }); generateGames(filterData(games, gSearchVal), !!gSearchVal);
    });
    gTopRow.appendChild(gAllBtn);
    if (jeuxCollectionFilters.length) gF.appendChild(gTopRow);

    const gCollSection = document.createElement('div'); gCollSection.className = 'anime-tag-section';
    const gCollLabel = document.createElement('div'); gCollLabel.className = 'anime-tag-section-label'; gCollLabel.textContent = 'collection'; gCollSection.appendChild(gCollLabel);
    const gCollWrap = document.createElement('div'); gCollWrap.className = 'anime-tag-section-tags';
    for (const gTag in gCollCounts) {
      if (gCollCounts[gTag] > 0) {
        const gBtn = document.createElement('button');
        const gActive = jeuxCollectionFilters.indexOf(gTag) !== -1;
        gBtn.className = 'anime-tag-btn' + (gActive ? ' active' : '');
        gBtn.setAttribute('aria-pressed', gActive ? 'true' : 'false'); // v33 (S1)
        gBtn.textContent = gTag + ' (' + gCollCounts[gTag] + ')';
        gBtn.addEventListener('click', function(t) { return function() { jeuxCollectionFilters = toggleArr(jeuxCollectionFilters, t); savePrefs('jeux', { tags: jeuxCollectionFilters }); generateGames(filterData(games, gSearchVal), !!gSearchVal); }; }(gTag));
        gCollWrap.appendChild(gBtn);
      }
    }
    if (gCollWrap.children.length > 0) { gCollSection.appendChild(gCollWrap); gF.appendChild(gCollSection); }
    gF.style.display = gF.children.length ? "" : "none";
  }

  // Application du filtre
  if (jeuxCollectionFilters.length) {
    data = data.filter(function(g) {
      return g.tags && jeuxCollectionFilters.some(function(t) { return getFilterTags(g).indexOf(t) !== -1; });
    });
  }

  // Comme data est maintenant une liste plate, on prend directement sa longueur
  let totalGames = data.length;
  let globalTotalGames = games.length;
  const label = (isSearch || jeuxCollectionFilters.length) 
    ? totalGames + " / " + globalTotalGames + " jeu" + (globalTotalGames !== 1 ? "x" : "")
    : totalGames + " jeu" + (totalGames !== 1 ? "x" : "") + " joué" + (totalGames !== 1 ? "s" : "");
  document.getElementById('jeux-counter').textContent = label;

  // Tri Jeux
  const sortContainer = document.getElementById('jeux-sort');
  sortContainer.innerHTML = '<span class="anime-sort-label">tri :</span>';
  ['note', 'titre'].forEach(function(mode) {
    const btn = document.createElement('button');
    const internalMode = mode === 'titre' ? 'alpha' : mode;
    const active = jeuxSortMode === internalMode;
    btn.className = 'anime-sort-btn' + (active ? ' active' : '');
    btn.setAttribute('aria-pressed', active ? 'true' : 'false'); // v33 (S1)
    btn.textContent = mode;
    // v33 (S2) : flèche de sens sur le bouton actif (les 2 modes basculent le sens ;
    // note : 1 = de la meilleure à la moins bonne, titre : 1 = de A à Z — motif v31 manga)
    if (active) {
      const isDesc = internalMode === 'note' ? jeuxSortDir === 1 : jeuxSortDir === -1;
      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'sort-arrow';
      arrowSpan.textContent = isDesc ? '▼' : '▲';
      btn.appendChild(arrowSpan);
    }
    btn.addEventListener('click', function() {
      if (jeuxSortMode === internalMode) {
        jeuxSortDir *= -1;
      } else {
        jeuxSortMode = internalMode;
        jeuxSortDir = 1;
      }
      savePrefs('jeux', { sortMode: jeuxSortMode, sortDir: jeuxSortDir });
      // v33 (S1/S2) : états à jour sans reconstruire la rangée (le focus clavier est préservé)
      sortContainer.querySelectorAll('.anime-sort-btn').forEach(function(b) {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
        const oldArrow = b.querySelector('.sort-arrow');
        if (oldArrow) oldArrow.remove();
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      const isDesc = internalMode === 'note' ? jeuxSortDir === 1 : jeuxSortDir === -1;
      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'sort-arrow';
      arrowSpan.textContent = isDesc ? '▼' : '▲';
      btn.appendChild(arrowSpan);
      // v33 (A1) : le clic tri perdait la recherche en cours — generateGames() sans arguments
      // réaffichait toutes les cartes avec le texte resté dans l'input (prouvé captures
      // desktop-02 / desktop-03). On repasse par le même appel que les chips (motif v32 musique).
      generateGames(filterData(games, document.getElementById('search-jeux').value), isSearch);
    });
    sortContainer.appendChild(btn);
  });

  const container = document.getElementById('jeuxContent');

  // On copie le tableau pour ne pas modifier l'original lors du tri
  const allGames = data.slice();

  allGames.sort((a, b) => compareCollectionEntries(a, b, jeuxSortMode, jeuxSortDir));

  if (allGames.length === 0) {
    container.innerHTML = '<p class="empty-state">aucun résultat</p>';
    return;
  }

  const div = document.createElement('div'); 
  div.className = 'books';
  
  allGames.forEach(function(game) {
    div.appendChild(buildGameCard(game)); // v33 (A5) : gabarit unique
  });
  
  container.innerHTML = '';
  container.appendChild(div);
}

// ── Generate Musique ──

// v32 (A2) : gabarit unique des cartes musique (motif buildBookCard v28 / buildFilmCard v29 /
// buildMangaCard v31) — remplace les deux blocs identiques vue globale / vue auteur.
// v32 (A3) : title échappé dans l'alt et le book-title (2 « & » + 6 apostrophes dans les
// données, aucun ne casse aujourd'hui — alt en guillemets doubles, blindage gratuit motif v28-v31).
function buildMusicCard(album) {
  const card = document.createElement('a');
  card.href = album.link;
  card.target = '_blank';
  card.rel = 'noopener';
  card.className = 'book-card';

  const starsHtml = album.note !== null ? '<div class="book-meta">' + getStars(album.note) + '</div>' : '';
  const reviewHtml = album.review ? '<button class="review-btn">review</button><span class="review-data" style="display:none">' + escapeHtml(album.review) + '</span>' : '';

  card.innerHTML = '<img loading="lazy" src="' + escapeHtml(album.cover) + '" alt="' + escapeHtml(album.title) + '">'
    + getMusicFormatBadge(album)
    + getCollectionBadges(album, 'musique')
    + '<div class="book-title">' + escapeHtml(album.title) + '</div>'
    + starsHtml
    + getOldNote(album)
    + reviewHtml;
  return separateReviewLink(card);
}

function generateMusique(data = musique, isSearch = false) {
  // 1. Génération des boutons de filtre
  // v32 (A6) : var→const/let sur toute la zone musique (item parked à échéance)
  const formatCounts = { album: 0, ep: 0, single: 0, mixtape: 0 };
  for (const artist in musique) {
    musique[artist].forEach(function(album) {
      const fmt = album.format ? album.format.toLowerCase() : 'album';
      if (formatCounts[fmt] !== undefined) formatCounts[fmt]++;
    });
  }

  // v33 (S3) : purge silencieuse des filtres fantômes — un chip mémorisé qui n'existe plus dans
  // les données laisserait un filtre invisible actif (le chip n'est plus rendu) jusqu'au clic
  // « tous » (motif v30 anime / v31 manga). Les compteurs collection sont calculés ici aussi,
  // pour purger AVANT la construction des chips (état « tous » toujours synchronisé).
  const mCollCounts = { 'réécoute': 0, 'archived': 0, 'bought': 0 };
  for (const art in musique) {
    musique[art].forEach(function(m) {
      if (m.tags) getFilterTags(m).forEach(function(t) { if (mCollCounts[t] !== undefined) mCollCounts[t]++; });
    });
  }
  const purgedFormats = musiqueFormatFilters.filter(function(f) { return formatCounts[f] > 0; });
  if (purgedFormats.length !== musiqueFormatFilters.length) {
    musiqueFormatFilters = purgedFormats;
    savePrefs('musique', { formats: musiqueFormatFilters });
  }
  const purgedColl = musiqueCollectionFilters.filter(function(t) { return mCollCounts[t] > 0; });
  if (purgedColl.length !== musiqueCollectionFilters.length) {
    musiqueCollectionFilters = purgedColl;
    savePrefs('musique', { tags: musiqueCollectionFilters });
  }

  const fC = document.getElementById('musique-filters');
  if (fC) {
    fC.innerHTML = '';
    // v32 (A4) : la rangée « tous » réutilise .biblio-top-row (style inline supprimé —
    // override #musique-filters dans style.css pour un rendu identique au pixel près)
    const topRow = document.createElement('div'); topRow.className = 'biblio-top-row';
    const allBtn = document.createElement('button');
    allBtn.className = 'anime-tag-btn' + (musiqueFormatFilters.length === 0 && musiqueCollectionFilters.length === 0 ? ' active' : '');
    allBtn.setAttribute('aria-pressed', musiqueFormatFilters.length === 0 && musiqueCollectionFilters.length === 0 ? 'true' : 'false'); // v32 (S1)
    const totalAll = formatCounts.album + formatCounts.ep + formatCounts.single + formatCounts.mixtape;
    allBtn.textContent = 'tous (' + totalAll + ')';
    allBtn.addEventListener('click', function() { 
      /* v37 : « tous » inerte quand aucun filtre actif (anti-spam, motif v36) */
      if (musiqueFormatFilters.length === 0 && musiqueCollectionFilters.length === 0) return;
      musiqueFormatFilters = []; 
      musiqueCollectionFilters = []; 
      savePrefs('musique', { formats: musiqueFormatFilters, tags: musiqueCollectionFilters });
      generateMusique(filterData(musique, document.getElementById('search-musique').value), isSearch); 
    });
    topRow.appendChild(allBtn);
    fC.appendChild(topRow);

    // v32 (A5) : fabrique locale des sections de chips (format/collection) — remplace les 2
    // blocs inline identiques (motif buildMangaSection v31). v32 (S1) : aria-pressed posé à la
    // création, resynchronisé au clic par la reconstruction de generateMusique (motif v30 anime).
    const buildMusicChipSection = function(label, entries, kind) {
      const section = document.createElement('div');
      section.className = 'anime-tag-section';
      const lbl = document.createElement('div');
      lbl.className = 'anime-tag-section-label';
      lbl.textContent = label;
      section.appendChild(lbl);
      const wrap = document.createElement('div');
      wrap.className = 'anime-tag-section-tags';
      entries.forEach(function(entry) {
        const tag = entry[0], count = entry[1];
        const btn = document.createElement('button');
        const active = kind === 'format' ? musiqueFormatFilters.indexOf(tag) !== -1 : musiqueCollectionFilters.indexOf(tag) !== -1;
        btn.className = 'anime-tag-btn' + (active ? ' active' : '');
        btn.setAttribute('aria-pressed', active ? 'true' : 'false'); // v32 (S1)
        btn.textContent = tag + ' (' + count + ')';
        btn.addEventListener('click', function() {
          if (kind === 'format') {
            musiqueFormatFilters = toggleArr(musiqueFormatFilters, tag);
            savePrefs('musique', { formats: musiqueFormatFilters });
          } else {
            musiqueCollectionFilters = toggleArr(musiqueCollectionFilters, tag);
            savePrefs('musique', { tags: musiqueCollectionFilters });
          }
          generateMusique(filterData(musique, document.getElementById('search-musique').value), isSearch);
        });
        wrap.appendChild(btn);
      });
      section.appendChild(wrap);
      fC.appendChild(section);
    };

    const fmtEntries = ['album', 'ep', 'single', 'mixtape']
      .map(function(fmt) { return [fmt, formatCounts[fmt]]; })
      .filter(function(entry) { return entry[1] > 0; });
    buildMusicChipSection('format', fmtEntries, 'format');

    // v33 (S3) : mCollCounts calculé en tête de fonction (purge avant rendu)
    const mCollEntries = Object.keys(mCollCounts)
      .map(function(tag) { return [tag, mCollCounts[tag]]; })
      .filter(function(entry) { return entry[1] > 0; });
    if (mCollEntries.length) buildMusicChipSection('collection', mCollEntries, 'collection');
  }

  // 2. Application du filtre sur les données
  if (musiqueFormatFilters.length || musiqueCollectionFilters.length) {
    const filteredData = {};
    for (const artist in data) {
      const validAlbums = data[artist].filter(function(album) {
        const fmt = album.format ? album.format.toLowerCase() : 'album';
        const fmtOk = musiqueFormatFilters.length === 0 || musiqueFormatFilters.indexOf(fmt) !== -1;
        const collOk = musiqueCollectionFilters.length === 0 || (album.tags && musiqueCollectionFilters.some(function(t) { return getFilterTags(album).indexOf(t) !== -1; }));
        return fmtOk && collOk;
      });
      if (validAlbums.length > 0) filteredData[artist] = validAlbums;
    }
    data = filteredData;
  }

  // 3. Compteur de la vue actuelle
  let displayedAlbums = 0;
  for (const artist in data) {
    displayedAlbums += data[artist].length;
  }

  let globalTotalMusique = 0;
  for (const art in musique) globalTotalMusique += musique[art].length;

  const label = (isSearch || musiqueFormatFilters.length || musiqueCollectionFilters.length) 
    ? displayedAlbums + " / " + globalTotalMusique + " projet" + (globalTotalMusique !== 1 ? "s" : "")
    : displayedAlbums + " projet" + (displayedAlbums !== 1 ? "s" : "") + " écouté" + (displayedAlbums !== 1 ? "s" : "");
  document.getElementById('musique-counter').textContent = label;

  // 4. Barre réécoute (Toujours basée sur la totalité des projets, peu importe le filtre)
  const relistenBar = document.getElementById('musique-relisten-bar');
  if (relistenBar) {
    let globalTotal = 0;
    let globalRelisten = 0;
    for (const artist in musique) {
      musique[artist].forEach(function(album) {
        globalTotal++;
        if (album.tags && getFilterTags(album).indexOf('réécoute') !== -1) globalRelisten++;
      });
    }
    
    if (globalTotal > 0) {
      const percentage = (globalRelisten / globalTotal) * 100;
      relistenBar.innerHTML = '<div class="project-bar"><span class="project-label">projet réécoute : ' + globalRelisten + ' / ' + globalTotal + ' (' + percentage.toFixed(1) + '%)</span><div class="project-track"><div class="project-fill" style="width: ' + percentage + '%"></div></div></div>';
    } else {
      relistenBar.innerHTML = '';
    }
  }

  // Tri Musique
  const sortContainer = document.getElementById('musique-sort');
  sortContainer.innerHTML = '<span class="anime-sort-label">tri :</span>';
  ['note', 'titre', 'artiste'].forEach(function(mode) {
    const btn = document.createElement('button');
    const internalMode = mode === 'titre' ? 'alpha' : mode;
    btn.className = 'anime-sort-btn' + (musiqueSortMode === internalMode ? ' active' : '');
    btn.setAttribute('aria-pressed', musiqueSortMode === internalMode ? 'true' : 'false'); // v32 (S1, motif v28-v31)
    btn.textContent = mode;
    // v33 (S2) : flèche de sens sur le bouton actif (note : 1 = de la meilleure à la moins
    // bonne ; titre : 1 = de A à Z) — artiste sans flèche (pas de bascule de sens, motif v31 manga)
    if (musiqueSortMode === internalMode && internalMode !== 'artiste') {
      const isDesc = internalMode === 'note' ? musiqueSortDir === 1 : musiqueSortDir === -1;
      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'sort-arrow';
      arrowSpan.textContent = isDesc ? '▼' : '▲';
      btn.appendChild(arrowSpan);
    }
    btn.addEventListener('click', function() {
      // v36 (N2) : déjà en vue « artiste » → clic inerte (pas de re-rendu/flash)
      if (musiqueSortMode === internalMode && internalMode === 'artiste') return;
      if (musiqueSortMode === internalMode && internalMode !== 'artiste') {
        musiqueSortDir *= -1;
      } else {
        musiqueSortMode = internalMode;
        musiqueSortDir = 1;
      }
      savePrefs('musique', { sortMode: musiqueSortMode, sortDir: musiqueSortDir });
      // v32 (S1) / v33 (S2) : aria-pressed + flèche synchronisés avec la classe active
      sortContainer.querySelectorAll('.anime-sort-btn').forEach(function(b) {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
        const oldArrow = b.querySelector('.sort-arrow');
        if (oldArrow) oldArrow.remove();
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      if (internalMode !== 'artiste') {
        const isDesc = internalMode === 'note' ? musiqueSortDir === 1 : musiqueSortDir === -1;
        const arrowSpan = document.createElement('span');
        arrowSpan.className = 'sort-arrow';
        arrowSpan.textContent = isDesc ? '▼' : '▲';
        btn.appendChild(arrowSpan);
      }
      // v32 (A1) : le clic tri perdait la recherche en cours — generateMusique() sans arguments
      // réaffichait toutes les cartes avec le texte resté dans l'input (prouvé capture
      // desktop-03). On repasse par le même appel que les chips (motif v29 A1).
      generateMusique(filterData(musique, document.getElementById('search-musique').value), isSearch);
    });
    sortContainer.appendChild(btn);
  });

  const container = document.getElementById('musiqueContent');

  // --- VUE GLOBALE MUSIQUE ---
  if (musiqueSortMode !== 'artiste') {
    const allAlbums = [];
    for (const artist in data) {
      data[artist].forEach(function(album) { allAlbums.push(album); });
    }

    allAlbums.sort((a, b) => compareCollectionEntries(a, b, musiqueSortMode, musiqueSortDir));

    if (allAlbums.length === 0) {
      container.innerHTML = '<p class="empty-state">aucun résultat</p>';
      return;
    }

    const div = document.createElement('div'); div.className = 'books';
    allAlbums.forEach(function(album) {
      div.appendChild(buildMusicCard(album)); // v32 (A2/A3) : gabarit unique + title échappé
    });
    
    container.innerHTML = '';
    container.appendChild(div);
    return; 
  }

  container.innerHTML = '';

  if (sortDataKeys(data).length === 0) {
    container.innerHTML = '<p class="empty-state">aucun résultat</p>';
    return;
  }

  sortDataKeys(data).forEach(function(artist) {
    container.insertAdjacentHTML('beforeend', getCreatorHeader(artist, data[artist].length));

    const notesValides = data[artist].map(m => m.note).filter(n => n !== null);
    if (notesValides.length > 1) {
      const moyenne = (notesValides.reduce((acc, note) => acc + note, 0) / notesValides.length).toFixed(1);
      const avgDiv = document.createElement('div');
      avgDiv.className = 'show-average';
      avgDiv.textContent = "moyenne : " + moyenne;
      container.appendChild(avgDiv);
    }

    const div = document.createElement('div');
    div.className = 'books';
    sortEntriesByNote(data[artist]).forEach(function(album) {
      div.appendChild(buildMusicCard(album)); // v32 (A2/A3) : gabarit unique + title échappé
    });
    container.appendChild(div);
  });
}

// ── Helper pour le badge de format film ──
function getFilmFormatBadge(movie) {
  // On vérifie "documentaire" en premier pour qu'il prenne le dessus
  if (movie.tags && movie.tags.indexOf('documentaire') !== -1) {
    return '<span class="film-format-badge">documentaire</span>';
  }
  if (movie.tags && movie.tags.indexOf('court métrage') !== -1) {
    return '<span class="film-format-badge">court métrage</span>';
  }
  return '';
}

// ── TAMAGOTCHI PERRUCHES ──
const TAMAGOTCHI_KEY = 'slidou_budgie_state';

// Fonction pour lancer une animation temporaire
function spawnAnim(parentElement, cssClass, emoji) {
  const el = document.createElement('span');
  el.className = cssClass;
  el.innerHTML = emoji;
  parentElement.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}

// ── Yeux ^^ temporaires ──
let isBirdHappy = false;

function triggerHappyEyes() {
  isBirdHappy = true;
  updateTamagotchiUI(); // Redessine avec les yeux ^^
  setTimeout(() => {
    isBirdHappy = false;
    updateTamagotchiUI(); // Redessine avec les yeux normaux
  }, 1500); // Revient à la normale après 1,5 secondes
}

// Fonction pour faire rebondir les barres
function bounceBars(birdId) {
  ['faim', 'bonheur', 'energie'].forEach(stat => {
    const bar = document.getElementById('stat-' + stat + '-' + birdId);
    if (!bar) return;
    bar.classList.remove('bar-bounce');
    void bar.offsetWidth; // Force le navigateur à relancer l'animation
    bar.classList.add('bar-bounce');
  });
}

const BIRD_COLORS = {
  pistachio: { body: '#66BB6A', belly: '#A5D6A7', wing: '#43A047' },
  cielazur: { body: '#42A5F5', belly: '#90CAF9', wing: '#1E88E5' }
};

const thoughts = [
  "Pistachio regarde la pluie tomber sur le rebord de la fenêtre.",
  "Ciel Azur a fredonné un air de Schumann pendant dix minutes.",
  "Elles se sont perchées côte à côte en silence.",
  "Un rayon de soleil traverse la pièce, Pistachio ferme les yeux.",
  "Ciel Azur donne un petit coup de bec au rebord de l'écran.",
  "Pistachio s'est endormie en écoutant le clavier cliquer.",
  "Elles se toiletent mutuellement, très concentrées.",
  "Ciel Azur a laissé tomber une graine, Pistachio l'a récupérée.",
  "Pistachio observe les lettres défiler avec curiosité.",
  "Ciel Azur a écarquillé les yeux en entendant un bruit sourd."
];

function getDefaultState() {
  return {
    pistachio: { faim: 80, bonheur: 80, energie: 80 },
    cielazur: { faim: 80, bonheur: 80, energie: 80 },
    friendSince: Date.now(),
    lastUpdate: Date.now()
  };
}

function getBudgieState() {
  let state = null;
  try { state = JSON.parse(readLocal(TAMAGOTCHI_KEY)); } catch (e) { state = null; }
  if (!state || typeof state !== 'object' || Array.isArray(state)) return getDefaultState();
  if (state.faim !== undefined) state = getDefaultState();
  if (!Number.isFinite(state.friendSince) || state.friendSince <= 0) state.friendSince = Date.now();
  if (!Number.isFinite(state.lastUpdate) || state.lastUpdate <= 0) state.lastUpdate = Date.now();

  const now = Date.now();
  const elapsedMinutes = Math.max(0, now - state.lastUpdate) / (1000 * 60);
  const decay = elapsedMinutes * 0.055;
  
  ['pistachio', 'cielazur'].forEach(bird => {
    if (!state[bird] || typeof state[bird] !== 'object' || Array.isArray(state[bird])) state[bird] = {};
    ['faim', 'bonheur', 'energie'].forEach(key => {
      state[bird][key] = Number.isFinite(state[bird][key]) ? Math.min(100, Math.max(0, state[bird][key])) : 80;
    });
    state[bird].faim = Math.max(0, state[bird].faim - decay);
    state[bird].bonheur = Math.max(0, state[bird].bonheur - (decay * 0.8));
    state[bird].energie = Math.max(0, state[bird].energie - (decay * 0.3));
  });
  
  saveBudgieState(state);
  return state;
}

function saveBudgieState(state) {
  state.lastUpdate = Date.now();
  writeLocal(TAMAGOTCHI_KEY, JSON.stringify(state));
}

function drawBudgie(birdId, state) {
  const container = document.getElementById('wrapper-' + birdId);
  if (!container) return;

  // la perruche explore le site : sa cage l'attend, vide
  if (typeof budgieAmbient !== 'undefined' && budgieAmbient.bird === birdId) {
    container.innerHTML = '<div class="cage-away">partie explorer…</div>';
    return;
  }

  const birdState = state[birdId];
  const colors = BIRD_COLORS[birdId];
  const avgStat = (birdState.faim + birdState.bonheur + birdState.energie) / 3;

  let eye = `<circle cx="54" cy="32" r="3" fill="#333"/>`;
  let beak = `<polygon points="64,38 58,44 70,44" fill="#FF9800"/>`;
  let extra = '';

  // NOUVEAU : Les yeux ^^
  if (isBirdHappy) {
    eye = `<path d="M51 34 L53 30 M55 30 L57 34" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  } else if (birdState.energie < 20) {
    eye = `<line x1="51" y1="32" x2="57" y2="32" stroke="#333" stroke-width="2" stroke-linecap="round"/>`;
    beak = `<polygon points="64,38 59,42 69,42" fill="#FF9800"/>`;
    // v36 (P4) : « Zzz » décalé à gauche (x 85 → 76) — le dernier z dépassait
    // le bord droit du viewBox 100×100 et était rogné ; les trois lettres sont
    // désormais entièrement visibles, quelle que soit la largeur d'écran.
    extra = `<text x="76" y="25" font-family="Space Grotesk" font-size="10" fill="#999" font-style="italic">Zzz</text>`;
  } else if (birdState.faim < 30 || avgStat < 40) {
    eye = `<circle cx="54" cy="32" r="3" fill="#333"/><line x1="50" y1="28" x2="48" y2="26" stroke="${colors.wing}" stroke-width="1.5" stroke-linecap="round"/>`;
    extra = `<text x="40" y="70" font-family="Space Grotesk" font-size="8" fill="#e57373">...</text>`;
  } else if (avgStat > 70) {
    beak = `<polygon points="64,38 58,43 70,43" fill="#FF9800"/>`;
    extra = `<circle cx="80" cy="35" r="2" fill="#FFD54F" opacity="0.8"/><circle cx="85" cy="30" r="1.5" fill="#FFD54F" opacity="0.6"/>`;
  }

  container.innerHTML = `
    <svg width="100" height="100" viewBox="0 0 100 100">
      <ellipse cx="50" cy="65" rx="22" ry="28" fill="${colors.body}"/>
      <ellipse cx="50" cy="72" rx="14" ry="18" fill="${colors.belly}"/>
      <path d="M28,55 Q40,50 35,80 Q40,75 45,75 Q42,60 28,55Z" fill="${colors.wing}"/>
      <circle cx="50" cy="35" r="18" fill="${colors.body}"/>
      ${eye}
      ${beak}
      ${extra}
    </svg>
  `;
}

var budgieLastThought = "";
function setRandomThought() {
  const thoughtEl = document.getElementById('bird-thought');
  const pool = thoughts.concat(budgieDynamicThoughts());
  let randomThought = pool[Math.floor(Math.random() * pool.length)];
  let guard = 0;
  while (randomThought === budgieLastThought && pool.length > 1 && guard < 8) {
    randomThought = pool[Math.floor(Math.random() * pool.length)];
    guard++;
  }
  budgieLastThought = randomThought;
  thoughtEl.classList.remove('visible');
  setTimeout(() => {
    thoughtEl.textContent = "« " + randomThought + " »";
    thoughtEl.classList.add('visible');
  }, 300);
}

function updateTamagotchiUI() {
  const state = getBudgieState();
  
  const daysSince = Math.floor((Date.now() - state.friendSince) / (1000 * 60 * 60 * 24));
  document.getElementById('bird-friendship').textContent = "amies depuis " + daysSince + " jour" + (daysSince > 1 ? "s" : "");
  
  ['pistachio', 'cielazur'].forEach(bird => {
    const bs = state[bird];
    document.getElementById('stat-faim-' + bird).style.width = bs.faim + '%';
    document.getElementById('stat-bonheur-' + bird).style.width = bs.bonheur + '%';
    document.getElementById('stat-energie-' + bird).style.width = bs.energie + '%';
    
    document.getElementById('stat-faim-' + bird).style.background = bs.faim < 30 ? '#e57373' : 'var(--link-color)';
    document.getElementById('stat-bonheur-' + bird).style.background = bs.bonheur < 30 ? '#e57373' : 'var(--link-color)';
    document.getElementById('stat-energie-' + bird).style.background = bs.energie < 30 ? '#e57373' : 'var(--link-color)';

    drawBudgie(bird, state);
  });

  const harmonyEl = document.getElementById('bird-harmony');
  if (state.pistachio.bonheur > 70 && state.cielazur.bonheur > 70) {
    harmonyEl.classList.add('visible');
  } else {
    harmonyEl.classList.remove('visible');
  }

  if (!document.getElementById('bird-thought').classList.contains('visible')) {
    setRandomThought();
  }
}

function petBird(birdId) {
  const state = getBudgieState();
  state[birdId].bonheur = Math.min(100, state[birdId].bonheur + 5);
  saveBudgieState(state);
  
  const bs = state[birdId];
  document.getElementById('stat-bonheur-' + birdId).style.width = bs.bonheur + '%';
  document.getElementById('stat-bonheur-' + birdId).style.background = bs.bonheur < 30 ? '#e57373' : 'var(--link-color)';
  
  drawBudgie(birdId, state);
  
  const wrapper = document.getElementById('wrapper-' + birdId);
  wrapper.classList.remove('bird-jump');
  void wrapper.offsetWidth; 
  wrapper.classList.add('bird-jump');
  spawnAnim(wrapper.parentElement, 'pop-heart', '❤️');
  budgieOnPet(birdId); // la copine réagit aussi
  bounceBars(birdId);
  
  const harmonyEl = document.getElementById('bird-harmony');
  if (state.pistachio.bonheur > 70 && state.cielazur.bonheur > 70) {
    harmonyEl.classList.add('visible');
  } else {
    harmonyEl.classList.remove('visible');
  }
  
  setRandomThought();
}

document.getElementById('btn-nourrir').addEventListener('click', () => {
  const state = getBudgieState();
  ['pistachio', 'cielazur'].forEach(bird => {
    state[bird].faim = Math.min(100, state[bird].faim + 30);
    state[bird].energie = Math.max(0, state[bird].energie - 5);
    
    const cage = document.getElementById('cage-' + bird);
    spawnAnim(cage, 'falling-seed', '🌻');
    bounceBars(bird);
  });
  saveBudgieState(state);
  setRandomThought();
  triggerHappyEyes();
});

document.getElementById('btn-jouer').addEventListener('click', () => {
  const state = getBudgieState();
  ['pistachio', 'cielazur'].forEach(bird => {
    if (state[bird].energie < 10) return; 
    state[bird].bonheur = Math.min(100, state[bird].bonheur + 30);
    state[bird].energie = Math.max(0, state[bird].energie - 15);
    state[bird].faim = Math.max(0, state[bird].faim - 10);
    
    const wrapper = document.getElementById('wrapper-' + bird);
    wrapper.classList.remove('bird-jump', 'bird-spin');
    void wrapper.offsetWidth; 
    wrapper.classList.add('bird-spin');
    bounceBars(bird);
  });
  saveBudgieState(state);
  setRandomThought();
  triggerHappyEyes();
});

document.getElementById('btn-dormir').addEventListener('click', () => {
  const state = getBudgieState();
  ['pistachio', 'cielazur'].forEach(bird => {
    state[bird].energie = Math.min(100, state[bird].energie + 40);
    state[bird].faim = Math.max(0, state[bird].faim - 5);
    
    const cage = document.getElementById('cage-' + bird);
    spawnAnim(cage, 'floating-zzz', 'Z z z');
    bounceBars(bird);
  });
  saveBudgieState(state);
  setRandomThought();
  updateTamagotchiUI();
});

document.getElementById('cage-pistachio').addEventListener('click', () => petBird('pistachio'));
document.getElementById('cage-cielazur').addEventListener('click', () => petBird('cielazur'));
['pistachio', 'cielazur'].forEach(function(bird) {
  const cage = document.getElementById('cage-' + bird);
  cage.setAttribute('role', 'button');
  cage.tabIndex = 0;
  cage.setAttribute('aria-label', 'caresser ' + (bird === 'pistachio' ? 'Pistachio' : 'Ciel Azur'));
  cage.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) cage.click();
    }
  });
});

['wrapper-pistachio', 'wrapper-cielazur'].forEach(id => {
  document.getElementById(id).addEventListener('animationend', () => {
    document.getElementById(id).classList.remove('bird-jump');
  });
});

// ════════════════════════════════════════════════════════════
// ── PERRUCHES PASSIVES : le perchoir ambulant ──
// Une perruche sort parfois de sa cage, vient se poser sur la page en
// cours, vit sa vie (picore, lisse ses plumes, somnole…), REDÉCOLLE de
// temps en temps vers un autre coin de l'écran (perchoir ambulant),
// puis rentre au nid (page à propos).
// 100 % décoratif : pointer-events none, aucune interaction captée.
// ════════════════════════════════════════════════════════════
var budgieAmbient = {
  el: null, holder: null, fx: null,
  bird: null,          // 'pistachio' | 'cielazur' quand elle est dehors
  state: 'home',       // home | flying-in | perched | flying-out
  pose: 'idle',
  page: '',
  arrivalTimer: null, poseTimer: null, leaveTimer: null, safetyTimer: null,
  hopTimer: null, markTimer: null, landTimer: null,
  wanderTimer: null,   // perchoir ambulant : prochain déménagement
  spot: null,          // position actuelle { r, b } en px (right / bottom)
  wanderTo: null,      // destination du vol en cours
  reducedMotion: false
};

// une perruche attitrée par page (à propos = chez elles, pas de sortie)
var BUDGIE_PAGE_BIRDS = {
  home: 'pistachio',
  bibliographie: 'pistachio',
  ecrans: 'pistachio',
  jeux: 'pistachio',
  anime: 'cielazur',
  manga: 'cielazur',
  musique: 'cielazur',
  statistiques: 'cielazur'
};

var BUDGIE_POSE_POOL = ['idle', 'idle', 'look', 'look', 'peck', 'peck', 'preen', 'sleep'];

(function budgieAmbientInit() {
  var el = document.createElement('div');
  el.id = 'budgie-ambient';
  el.className = 'budgie-ambient';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<div class="ba-bird-zone">' +
      '<div class="ba-bird-holder"></div>' +
      '<svg class="ba-perch" viewBox="0 0 90 16" aria-hidden="true">' +
        '<path d="M2,10 Q28,3 56,8 T88,7" fill="none" stroke="var(--border-color)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M40,7 q6,-8 15,-7 q-5,8 -15,7z" fill="var(--link-color)" opacity="0.5"/>' +
      '</svg>' +
      '<div class="ba-shadow"></div>' +
    '</div>' +
    '<div class="ba-mark">?</div>' +
    '<div class="ba-fx"></div>';
  document.body.appendChild(el);
  budgieAmbient.el = el;
  budgieAmbient.holder = el.querySelector('.ba-bird-holder');
  budgieAmbient.fx = el.querySelector('.ba-fx');
  budgieAmbient.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // fin des vols : on filtre les animationend (ceux des poses internes bubblent aussi)
  el.addEventListener('animationend', function(e) {
    if (e.target !== budgieAmbient.el) return;
    if (e.animationName === 'budgieFlyIn') budgieLanded();
    else if (e.animationName === 'budgieFlyAcross') budgieWanderEnd();
    else if (e.animationName === 'budgieFlyOut') budgieCleanup();
  });
})();

function budgieAmbientSVG(birdId) {
  var c = BIRD_COLORS[birdId];
  if (!c) return '';
  return '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    '<g class="ab-all">' +
      '<ellipse class="ab-body" cx="50" cy="65" rx="22" ry="28" fill="' + c.body + '"/>' +
      '<ellipse cx="50" cy="73" rx="14" ry="17" fill="' + c.belly + '"/>' +
      '<path class="ab-wing" d="M28,55 Q40,50 35,80 Q40,75 45,75 Q42,60 28,55Z" fill="' + c.wing + '"/>' +
      '<g class="ab-head">' +
        '<circle cx="50" cy="35" r="18" fill="' + c.body + '"/>' +
        '<circle class="ab-eye-open" cx="55" cy="32" r="3" fill="#333"/>' +
        '<line class="ab-eye-closed" x1="51" y1="32" x2="59" y2="32" stroke="#333" stroke-width="2" stroke-linecap="round"/>' +
        '<polygon points="64,38 58,44 70,44" fill="#FF9800"/>' +
      '</g>' +
    '</g>' +
    '<g class="ab-zzz"><text x="72" y="28">Z</text><text x="82" y="20">z</text><text x="90" y="13">z</text></g>' +
  '</svg>';
}

function budgieBirdName(birdId) { return birdId === 'pistachio' ? 'Pistachio' : 'Ciel Azur'; }

function budgieThought(text) {
  var el = document.getElementById('bird-thought');
  if (!el) return;
  el.classList.remove('visible');
  setTimeout(function() {
    el.textContent = text;
    el.classList.add('visible');
  }, 300);
}

function setBudgiePose(p) {
  var el = budgieAmbient.el;
  if (!el) return;
  budgieAmbient.pose = p;
  ['pose-idle', 'pose-look', 'pose-peck', 'pose-preen', 'pose-sleep'].forEach(function(c) { el.classList.remove(c); });
  el.classList.add('pose-' + p);
}

function scheduleBudgiePoses() {
  clearTimeout(budgieAmbient.poseTimer);
  var delay = 5800 + Math.random() * 4200;
  if (budgieAmbient.pose === 'sleep') delay += 5200;
  budgieAmbient.poseTimer = setTimeout(function() {
    if (budgieAmbient.state !== 'perched') return;
    // en plein déménagement : on ne pose pas, on retentera plus tard
    if (budgieAmbient.el && budgieAmbient.el.classList.contains('ba-across')) { scheduleBudgiePoses(); return; }
    var next = BUDGIE_POSE_POOL[Math.floor(Math.random() * BUDGIE_POSE_POOL.length)];
    if (next === budgieAmbient.pose) next = 'idle';
    setBudgiePose(next);
    scheduleBudgiePoses();
  }, delay);
}

// ── Le perchoir ambulant : elle redécolle vers un autre spot de l'écran ──
function budgieHomeSpot() {
  return window.innerWidth <= 768 ? { r: 6, b: 6 } : { r: 18, b: 10 };
}

function budgieScheduleWander(extra) {
  clearTimeout(budgieAmbient.wanderTimer);
  if (budgieAmbient.reducedMotion) return; // mouvement réduit : elle reste sage
  budgieAmbient.wanderTimer = setTimeout(budgieWander, (extra || 0) + 9000 + Math.random() * 14000);
}

function budgieWanderSpots() {
  var w = window.innerWidth, h = window.innerHeight;
  if (w <= 768) {
    return [
      { r: 6, b: 6 },
      { r: Math.round(w * 0.3), b: 8 },
      { r: 8, b: Math.round(h * 0.16) }
    ];
  }
  var spots = [
    { r: 18, b: 10 },                                                   // le perchoir d'origine
    { r: Math.round(w * 0.24), b: 14 },                                 // bas de page, à gauche
    { r: Math.round(w * 0.46), b: 12 },                                 // bas centre
    { r: 14, b: Math.round(h * 0.22) },                                 // bord droit, plus haut
    { r: Math.round(w * 0.2), b: Math.round(h * 0.18) }                 // en plein vol libre
  ];
  if (budgieAmbient.page === 'musique') spots.splice(2, 1); // ne pas se poser sur le lecteur
  return spots;
}

function budgieWander() {
  var a = budgieAmbient;
  if (!a.el || a.state !== 'perched' || a.reducedMotion || !a.spot) return;
  var spots = budgieWanderSpots();
  var pick = spots[Math.floor(Math.random() * spots.length)];
  var guard = 0;
  while (guard < 8 && Math.abs(pick.r - a.spot.r) < 60 && Math.abs(pick.b - a.spot.b) < 60) {
    pick = spots[Math.floor(Math.random() * spots.length)];
    guard++;
  }
  a.wanderTo = pick;
  a.el.style.setProperty('--wx', (a.spot.r - pick.r) + 'px'); // droite positive
  a.el.style.setProperty('--wy', (a.spot.b - pick.b) + 'px'); // bas positif
  ['pose-idle', 'pose-look', 'pose-peck', 'pose-preen', 'pose-sleep', 'act-hop', 'act-mark'].forEach(function(c) { a.el.classList.remove(c); });
  a.el.classList.add('flying', 'ba-across');
  clearTimeout(a.safetyTimer);
  a.safetyTimer = setTimeout(budgieWanderEnd, 1600); // filet si animationend manque
}

function budgieWanderEnd() {
  var a = budgieAmbient;
  if (!a.el || a.state !== 'perched' || !a.el.classList.contains('ba-across')) return;
  clearTimeout(a.safetyTimer);
  if (a.wanderTo) a.spot = a.wanderTo;
  a.wanderTo = null;
  a.el.style.setProperty('--br', a.spot.r + 'px');
  a.el.style.setProperty('--bb', a.spot.b + 'px');
  a.el.style.removeProperty('--wx');
  a.el.style.removeProperty('--wy');
  a.el.classList.remove('flying', 'ba-across');
  a.el.classList.add('ba-landed');
  clearTimeout(a.landTimer);
  a.landTimer = setTimeout(function() { a.el.classList.remove('ba-landed'); }, 460);
  setBudgiePose('idle');
  scheduleBudgiePoses();
  budgieScheduleWander();
}

function budgieFlyIn(birdId, page) {
  var a = budgieAmbient;
  if (!a.el || a.bird || a.state !== 'home') return;
  a.bird = birdId;
  a.state = 'flying-in';
  a.page = page;
  a.pose = 'idle';
  a.holder.innerHTML = budgieAmbientSVG(birdId);
  updateTamagotchiUI(); // sa cage se vide aussitôt
  a.el.classList.add('ba-visible', 'flying', 'pose-idle');
  if (a.reducedMotion) {
    budgieLanded();
  } else {
    a.el.classList.add('ba-fly-in');
    clearTimeout(a.safetyTimer);
    a.safetyTimer = setTimeout(budgieLanded, 1500); // filet si animationend manque
  }
}

function budgieLanded() {
  var a = budgieAmbient;
  if (a.state !== 'flying-in') return;
  a.state = 'perched';
  clearTimeout(a.safetyTimer);
  a.el.classList.remove('flying', 'ba-fly-in');
  // ancre sa position de départ (le perchoir ambulant partira d'ici)
  a.spot = budgieHomeSpot();
  a.el.style.setProperty('--br', a.spot.r + 'px');
  a.el.style.setProperty('--bb', a.spot.b + 'px');
  setBudgiePose('idle');
  if (!a.reducedMotion) {
    a.el.classList.add('ba-landed');
    clearTimeout(a.landTimer);
    a.landTimer = setTimeout(function() { a.el.classList.remove('ba-landed'); }, 460);
  }
  // petite touche selon la page d'accueil
  if (a.page === 'statistiques') setBudgiePose('peck');   // picore près du panthéon
  else if (a.page === 'anime' || a.page === 'manga') setBudgiePose('look');
  if (a.page === 'musique') setTimeout(function() { budgieReact('note'); }, 750);
  scheduleBudgiePoses();
  budgieScheduleWander();
  clearTimeout(a.leaveTimer);
  a.leaveTimer = setTimeout(budgieFlyOut, 46000 + Math.random() * 34000);
}

function budgieFlyOut() {
  var a = budgieAmbient;
  if (a.state === 'flying-in') { budgieCleanup(); return; }
  if (a.state !== 'perched') return;
  a.state = 'flying-out';
  clearTimeout(a.poseTimer); clearTimeout(a.leaveTimer); clearTimeout(a.safetyTimer);
  clearTimeout(a.wanderTimer);
  if (a.el && a.el.classList.contains('ba-across')) {
    // elle était en plein déménagement : on ancre la destination avant le départ
    if (a.wanderTo) a.spot = a.wanderTo;
    a.wanderTo = null;
    a.el.style.setProperty('--br', a.spot.r + 'px');
    a.el.style.setProperty('--bb', a.spot.b + 'px');
    a.el.style.removeProperty('--wx');
    a.el.style.removeProperty('--wy');
    a.el.classList.remove('ba-across');
  }
  if (!a.el || a.reducedMotion) { budgieCleanup(); return; }
  a.el.classList.remove('pose-idle', 'pose-look', 'pose-peck', 'pose-preen', 'pose-sleep', 'ba-landed', 'act-hop', 'act-mark');
  a.el.classList.add('flying', 'ba-fly-out');
  clearTimeout(a.safetyTimer);
  a.safetyTimer = setTimeout(budgieCleanup, 1100); // filet
}

function budgieCleanup() {
  var a = budgieAmbient;
  clearTimeout(a.safetyTimer); clearTimeout(a.poseTimer); clearTimeout(a.leaveTimer); clearTimeout(a.wanderTimer);
  var who = a.bird;
  a.bird = null; a.state = 'home'; a.pose = 'idle'; a.page = '';
  a.wanderTo = null; a.spot = null;
  if (a.el) {
    a.el.className = 'budgie-ambient';
    ['--br', '--bb', '--wx', '--wy'].forEach(function(p) { a.el.style.removeProperty(p); });
    if (a.holder) a.holder.innerHTML = '';
    if (a.fx) a.fx.innerHTML = '';
  }
  if (!who) return;
  // retrouvailles : la cage se remplit, la copine réagit
  updateTamagotchiUI();
  var w = document.getElementById('wrapper-' + who);
  if (w) { w.classList.remove('bird-jump'); void w.offsetWidth; w.classList.add('bird-jump'); }
  var other = who === 'pistachio' ? 'cielazur' : 'pistachio';
  var cageOther = document.getElementById('cage-' + other);
  if (cageOther) spawnAnim(cageOther, 'pop-heart', '❤️');
  budgieThought('« ' + budgieBirdName(who) + ' est rentrée au nid. »');
}

function budgieOnNavigate(page) {
  clearTimeout(budgieAmbient.arrivalTimer);
  if (budgieAmbient.bird) budgieFlyOut();
  var who = BUDGIE_PAGE_BIRDS[page];
  if (!who) return;
  budgieAmbient.arrivalTimer = setTimeout(function() {
    if (document.hidden || budgieAmbient.bird || budgieAmbient.state !== 'home') return;
    budgieFlyIn(who, page);
  }, 1400 + Math.random() * 1800);
}

function budgieReact(kind) {
  var a = budgieAmbient;
  if (!a.el || a.state !== 'perched') return;
  if (kind === 'hop') {
    a.el.classList.remove('act-hop');
    void a.el.offsetWidth;
    a.el.classList.add('act-hop');
    clearTimeout(a.hopTimer);
    a.hopTimer = setTimeout(function() { a.el.classList.remove('act-hop'); }, 700);
  } else if (kind === 'perdu') {
    setBudgiePose('look');
    a.el.classList.add('act-mark');
    clearTimeout(a.markTimer);
    a.markTimer = setTimeout(function() { a.el.classList.remove('act-mark'); }, 2900);
  } else if (kind === 'coeur' || kind === 'note') {
    if (!a.fx) return;
    var s = document.createElement('span');
    s.textContent = kind === 'coeur' ? '❤️' : '♪';
    a.fx.appendChild(s);
    var done = function() { if (s.parentNode) s.parentNode.removeChild(s); };
    s.addEventListener('animationend', done);
    setTimeout(done, 1400);
    if (kind === 'note') setBudgiePose('look');
  }
}

// Quand on caresse une perruche dans sa cage, la copine réagit aussi
function budgieOnPet(birdId) {
  var other = birdId === 'pistachio' ? 'cielazur' : 'pistachio';
  if (budgieAmbient.bird === other && budgieAmbient.state === 'perched') {
    budgieReact('coeur');
    return;
  }
  var w = document.getElementById('wrapper-' + other);
  if (!w) return;
  var cage = document.getElementById('cage-' + other);
  if (cage) spawnAnim(cage, 'pop-heart', '❤️');
  w.classList.remove('bird-jump');
  void w.offsetWidth;
  w.classList.add('bird-jump');
}

// Recherche sans résultat → « ? » (détection par .empty-state, zéro intrusion)
document.addEventListener('input', function(e) {
  var t = e.target;
  if (!t || !t.classList || !t.classList.contains('search-bar')) return;
  var q = (t.value || '').trim();
  if (!q) return;
  setTimeout(function() {
    if ((t.value || '').trim() !== q) return;
    var page = document.querySelector('.page.active');
    if (!page) return;
    var scope = page.querySelector('.sub-page.active') || page;
    if (scope.querySelector('.empty-state')) budgieReact('perdu');
  }, 280);
});

// Un chip de filtre coché → petit saut (délégation EN CAPTURE : les handlers
// de chips reconstruisent leur conteneur, en bulle le bouton serait détaché)
document.addEventListener('click', function(e) {
  if (!budgieAmbient.el || budgieAmbient.state !== 'perched') return;
  var t = e.target;
  if (t && t.closest && t.closest('.manga-filters button, .anime-tags button')) budgieReact('hop');
}, true);

// ── Pensées vivantes : ancrées dans les vraies données du site ──
var budgieStatsCache = null;
function budgieSiteStats() {
  if (budgieStatsCache) return budgieStatsCache;
  var s = { total: 0, cinq: [], mangaAvg: 0, animeNormal: 0, dernier: null };
  var fams = [
    (typeof animeList !== 'undefined' ? animeList : null),
    (typeof mangaData !== 'undefined' ? mangaData : null),
    (typeof books !== 'undefined' ? books : null),
    (typeof games !== 'undefined' ? games : null),
    (typeof musique !== 'undefined' ? musique : null),
    (typeof films !== 'undefined' ? films : null),
    (typeof series !== 'undefined' ? series : null)
  ];
  fams.forEach(function(d) {
    if (!d) return;
    var arr = flattenWorks(d);
    s.total += arr.length;
    arr.forEach(function(it) { if (it && it.note === 5 && it.title) s.cinq.push(it.title); });
  });
  var notes = notesOf(typeof mangaData !== 'undefined' ? flattenWorks(mangaData) : []);
  if (notes.length) s.mangaAvg = notes.reduce(function(x, y) { return x + y; }, 0) / notes.length;
  var animes = typeof animeList !== 'undefined' ? flattenWorks(animeList) : [];
  s.animeNormal = animes.filter(function(x) { return (x.tags || []).indexOf('normal episode') !== -1; }).length;
  var jd = typeof journalData !== 'undefined' ? journalData : [];
  // À date égale, la dernière entrée saisie dans la journée gagne (>= et non >)
  jd.forEach(function(en) { if (en && en.d && en.title && (!s.dernier || en.d >= s.dernier.d)) s.dernier = en; });
  budgieStatsCache = s;
  return s;
}

function budgieTrunc(txt, n) {
  txt = String(txt);
  return txt.length > n ? txt.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : txt;
}

function budgieDynamicThoughts() {
  var out = [];
  var s = budgieSiteStats();
  var h = new Date().getHours();
  if (s.cinq.length) out.push("Ciel Azur picore près de tes " + s.cinq.length + " coups de cœur 5/5.");
  if (s.mangaAvg) out.push("Pistachio trouve que tu notes les mangas sévèrement (" + s.mangaAvg.toFixed(2).replace(".", ",") + " de moyenne).");
  if (s.animeNormal) out.push("Elles ont recensé " + s.animeNormal + " animes « normal episode » sur le site.");
  if (s.dernier) out.push("Dernière entrée du journal : « " + budgieTrunc(s.dernier.title, 34) + " ».");
  if (s.cinq.length) out.push("Pistachio repense à « " + budgieTrunc(s.cinq[Math.floor(Math.random() * s.cinq.length)], 30) + " », l'une de tes pépites.");
  if (s.total) out.push("Elles surveillent les " + s.total + " œuvres du site du bout du bec.");
  if (h >= 22 || h < 6) out.push("Il est tard : Ciel Azur somnole sur son perchoir.");
  else if (h < 12) out.push("Fraîche matinée : Pistachio étire ses ailes.");
  else if (h >= 18) out.push("Fin de journée, elles jacassent près de la fenêtre.");
  try {
    var st = getBudgieState();
    if (st.pistachio.faim > 85) out.push("Pistachio a le jabot bien plein.");
    if (st.cielazur.energie < 25) out.push("Ciel Azur traîne des ailes, faute d'énergie.");
  } catch (err) { /* état tamagotchi indisponible : on s'en passe */ }
  return out;
}
// ── fin perruches passives ──

// ── Événements de Recherche ──
document.getElementById('search-biblio').addEventListener('input', e => {
  const query = e.target.value;
  let dataToSearch = showOnlyReviewsBiblio ? filterByReview(books) : books;
  generateBibliography(filterData(dataToSearch, query), true);
  collectionScroll.reset('bibliographie');
});

document.getElementById('search-ecrans').addEventListener('input', e => {
  ecransSearchQuery = e.target.value;
  const filteredFilms = filterData(films, ecransSearchQuery);
  const filteredSeries = filterData(series, ecransSearchQuery);
  const isSearch = !!ecransSearchQuery;

  // v29 (A4) : plus d'écriture du compteur ici — les deux générateurs passent par setEcransCounter
  generateFilms(filteredFilms, isSearch);
  generateSeries(filteredSeries, isSearch);
  renderedCollections.add('films'); renderedCollections.add('series');
  collectionScroll.reset('films', 'series');
});

document.getElementById('search-jeux').addEventListener('input', e => {
  const query = e.target.value;
  generateGames(filterData(games, query), true);
  collectionScroll.reset('jeux');
});

document.getElementById('search-musique').addEventListener('input', e => {
  const query = e.target.value;
  generateMusique(filterData(musique, query), true);
  collectionScroll.reset('musique');
});

const typeColors = { film: "dot-film", livre: "dot-livre", jeu: "dot-jeu", musique: "dot-musique", anime: "dot-anime", "série": "dot-serie", manga: "dot-manga" };
const moisNoms = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const joursNoms = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"]; // semaine du lundi au dimanche (affichée en majuscules par le CSS sur PC, masquée sur mobile)

// Date locale au format YYYY-MM-DD.
// (toISOString() renverrait la date UTC, fausse pour un visiteur en France dès qu'on approche minuit)
function toLocalDateStr(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Variables pour la navigation dans le temps
let viewedYear = new Date().getFullYear();
let viewedMonth = new Date().getMonth();

// ── Calcul de la Streak ──
function renderStreak() {
  const container = document.getElementById('home-streak');
  if (!journal || journal.length === 0) {
    container.innerHTML = '';
    return;
  }

  // On crée un Set de toutes les dates uniques du journal pour aller vite
  const datesInJournal = new Set(journal.map(j => j.d));

  let streakCount = 0;
  let isPaused = false;
  let checkDate = new Date();
  checkDate.setHours(0, 0, 0, 0);

  // Si on n'a rien rentré aujourd'hui, la streak est "en pause", on commence à checker depuis hier
  const todayStr = toLocalDateStr(checkDate);
  if (!datesInJournal.has(todayStr)) {
    isPaused = true;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // On remonte le temps
  while (true) {
    const dateStr = toLocalDateStr(checkDate);
    if (datesInJournal.has(dateStr)) {
      streakCount++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  // Affichage propre
  if (streakCount === 0) {
    container.innerHTML = '';
    return;
  }

  const countHtml = `<span class="home-streak-count">${streakCount}</span>`;
  const pausedHtml = isPaused ? `<span class="home-streak-paused"> · en pause</span>` : '';
  
  const text = streakCount === 1 ? 'jour d\'affilée' : 'jours d\'affilée';
  container.innerHTML = `${countHtml} ${text}${pausedHtml}`;
}

// ── RECAP ANNUEL (Bouton d'ouverture) ──
let recapYear = new Date().getFullYear();

document.getElementById('toggle-recap-btn').addEventListener('click', function() {
  const recapEl = document.getElementById('home-recap');
  const dashboardEl = document.getElementById('home-dashboard');
  const calendarHeaderEl = document.querySelector('.home-calendar-header');
  const calendarGridEl = document.getElementById('home-calendar-grid');
  
  const isRecapVisible = recapEl.classList.contains('visible');
  
  if (isRecapVisible) {
    // Si le recap est ouvert, on le ferme et on remet le calendrier
    recapEl.classList.remove('visible');
    document.getElementById('page-home').classList.remove('recap-open');
    recapEl.before(this);
    this.focus();
    dashboardEl.classList.remove('hide-for-recap');
    calendarHeaderEl.classList.remove('hide-for-recap');
    calendarGridEl.classList.remove('hide-for-recap');
    this.textContent = 'bilan ' + recapYear;
    this.setAttribute('aria-expanded', 'false'); // v35 (S1)
  } else {
    // Si le recap est fermé, on l'ouvre et on cache le calendrier
    recapEl.classList.add('visible');
    document.getElementById('page-home').classList.add('recap-open');
    document.getElementById('recap-breadcrumb').prepend(this);
    this.focus();
    dashboardEl.classList.add('hide-for-recap');
    calendarHeaderEl.classList.add('hide-for-recap');
    calendarGridEl.classList.add('hide-for-recap');
    this.textContent = 'retour au calendrier';
    this.setAttribute('aria-expanded', 'true'); // v35 (S1)
    document.getElementById('recap-year-title').textContent = recapYear; // resynchronise le titre avec l'année courante
    renderRecap(); // recalcule le bilan pour l'année affichée
  }
});

document.getElementById('recap-prev-year').addEventListener('click', () => {
  recapYear--;
  document.getElementById('recap-year-title').textContent = recapYear;
  renderRecap(); // recalcule le bilan pour l'année affichée
});

document.getElementById('recap-next-year').addEventListener('click', () => {
  recapYear++;
  document.getElementById('recap-year-title').textContent = recapYear;
  renderRecap(); // recalcule le bilan pour l'année affichée
});

// ── RECAP ANNUEL (Calcul des données) ──
// v36 (O1) : l'ordre des familles suit l'ordre des onglets du site
// (bibliographie → écrans → jeux vidéo → musique → anime → manga) — galeries
// du bilan, lignes « en précision » et détail de la carte wrapped alignés.
const RECAP_CATS = ['livre', 'film', 'série', 'jeu', 'musique', 'anime', 'manga'];
const RECAP_PLURAL = { livre: 'livres', film: 'films', série: 'séries', anime: 'animes', manga: 'mangas', jeu: 'jeux', musique: 'projets' };
// Jeux « sans fin » : jouables à l'infini, jamais comptés « en cours »
const ENDLESS_GAMES = ['Minecraft', 'Valorant', 'Counter-Strike 2'];

// Une entrée anime est « principale » si… (règle auteur, étendue aux films d'animation)
function recapIsMainAnime(note) {
  if (!note) return true;
  const n = note.toLowerCase();
  if (n.includes('épisode') || n.includes('episode')) return true;
  if (/\d+\/\d+/.test(n)) return true;
  if (n.includes('short film')) return true;
  if (n.includes('hentai')) return true;
  if (n.includes('movie')) return true;
  return false;
}

// Unités d'une entrée chiffrée : « 3/12 » → 3 ; « 2-3/13 » → 2 ; « 2-3-4/24 » → 3 ; « 1/? » → 1
function recapUnits(note) {
  const m = (note || '').match(/(\d+(?:-\d+)*)\/(\d+|\?)/);
  if (!m) return 0;
  const parts = m[1].split('-').map(Number);
  if (m[2] === '?') return parts.length;
  return Math.max(1, parts[parts.length - 1] - parts[0] + 1);
}

function analyzeAnnualJournal(yearStr) {
  return SlidouAnnual.analyze(buildConsumptionCatalog(), journal, yearStr, {
    categories: RECAP_CATS, isMainAnime: recapIsMainAnime, endlessGames: ENDLESS_GAMES,
    revisitCount: (item, type) => getRevisitCount(item, REVISIT_TAGS[type])
  });
}

// Compare annual reports without altering recapYear, currentRecap or the journal.
const recapCompareDialog = document.getElementById('recap-compare-dialog');
const recapCompareButton = document.getElementById('recap-compare-btn');
const recapCompareA = document.getElementById('recap-compare-a');
const recapCompareB = document.getElementById('recap-compare-b');
function renderRecapComparison() {
  const years = [Number(recapCompareA.value),Number(recapCompareB.value)];
  const currentYear = new Date().getFullYear();
  if (years[0] === years[1] || !years.every(y=>Number.isInteger(y)&&y>=1000&&y<=9999)) return;
  const reports = years.map(y=>SlidouAnnual.summarize(analyzeAnnualJournal(String(y))));
  for (const [select,other] of [[recapCompareA,years[1]],[recapCompareB,years[0]]]) {
    for (const option of select.options) option.disabled = Number(option.value) === other;
  }
  const host=document.getElementById('recap-compare-result');
  const table=document.createElement('table'); table.className='recap-compare-table';
  const colgroup=document.createElement('colgroup');for(let i=0;i<3;i++)colgroup.append(document.createElement('col'));table.append(colgroup);
  const thead=table.createTHead(),heading=thead.insertRow();
  const topLabel=document.createElement('th');topLabel.scope='col';topLabel.textContent='Indicateurs';heading.append(topLabel);
  const status=(y,r)=>y===currentYear?(r.entries?'En cours':'En cours · aucune activité'):y>currentYear?(r.entries?'Année future':'Aucune activité'):(r.entries?'':'Aucune activité');
  years.forEach((y,i)=>{const th=document.createElement('th');th.scope='col';th.textContent=String(y);const label=status(y,reports[i]);if(label){const small=document.createElement('small');small.textContent=label;th.append(small);}heading.append(th);});
  const body=table.createTBody(); const format=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
  const row=(label,get,category=false)=>{const tr=body.insertRow();if(category)tr.className='compare-category';const th=document.createElement('th');th.scope='row';th.textContent=label;tr.append(th);for(const r of reports){const td=tr.insertCell();const v=get(r);td.textContent=v.text;if(v.detail){const small=document.createElement('small');small.textContent=v.detail;td.append(small);}}};
  row('Œuvres terminées',r=>({text:format.format(r.finished)}));
  row('Revisites datées',r=>({text:format.format(r.revisits)}));
  row('Note moyenne',r=>({text:r.average===null?'—':format.format(r.average)+'/5',detail:r.rated?format.format(r.rated)+(r.rated===1?' notée':' notées'):'aucune note'}));
  const split=body.insertRow(),section=document.createElement('th');split.className='compare-subheading';section.colSpan=3;section.textContent='Répartition des œuvres terminées';split.append(section);
  const cats=[...new Set([...RECAP_CATS,...reports.flatMap(r=>Object.keys(r.byCategory))])];
  for(const cat of cats) row(RECAP_LABELS[cat]||cat,r=>({text:format.format(r.byCategory[cat]||0)}),true);
  host.replaceChildren(table);
}
function openRecapComparison() {
  if (recapCompareDialog.open) return;
  const years=SlidouAnnual.comparisonYears(journal,recapYear,new Date().getFullYear());
  const a=years.includes(recapYear)?recapYear:years[0];
  const b=years.find(y=>y<a)??years.find(y=>y!==a);
  if(b===undefined)return;
  for(const select of [recapCompareA,recapCompareB]) select.replaceChildren(...years.map(y=>new Option(String(y),String(y))));
  recapCompareA.value=String(a);recapCompareB.value=String(b);
  renderRecapComparison();
  recapCompareDialog.showModal();recapCompareButton.setAttribute('aria-expanded','true');recapCompareA.focus({preventScroll:true});
}
recapCompareButton.addEventListener('click',openRecapComparison);
for(const select of [recapCompareA,recapCompareB])select.addEventListener('change',renderRecapComparison);
document.getElementById('recap-compare-close').addEventListener('click',()=>recapCompareDialog.close());
recapCompareDialog.addEventListener('close',()=>{recapCompareButton.setAttribute('aria-expanded','false');if(recapCompareButton.getClientRects().length)recapCompareButton.focus({preventScroll:true});});
recapCompareDialog.addEventListener('click',e=>{if(e.target!==recapCompareDialog)return;const b=recapCompareDialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)recapCompareDialog.close();});

function renderRecap() {
  const yearStr = recapYear.toString();
  const report = analyzeAnnualJournal(yearStr);
  const { yearEntries, works, finished, ongoing, endless, precision, categories } = report;

  const elEmpty = document.getElementById('recap-empty');
  const elContent = document.getElementById('recap-content');
  document.getElementById('recap-hero-year').textContent = yearStr;
  document.getElementById('wrapped-open-btn').disabled = yearEntries.length === 0;
  if (!yearEntries.length) { currentRecap = null; document.getElementById('recap-visual').replaceChildren(); }

  if (yearEntries.length === 0) {
    elEmpty.style.display = '';
    elContent.style.display = 'none';
    return;
  }
  elEmpty.style.display = 'none';
  elContent.style.display = '';

  // ── Bandeau principal ──
  const totalFinished = categories.reduce((n, t) => n + finished[t].length, 0);
  const totalOngoing = categories.reduce((n, t) => n + ongoing[t].length, 0);
  const fmtCat = arr => arr.length + ' ' + (arr.length > 1 ? (RECAP_PLURAL[arr[0].t] || arr[0].t + 's') : arr[0].t);
  document.getElementById('recap-finished-count').textContent = totalFinished;
  document.getElementById('recap-revisit-count').textContent = categories.reduce((n,t) => n + precision[t].revisit, 0);
  document.getElementById('recap-finished-detail').textContent =
    categories.map(t => finished[t]).filter(a => a.length > 0).map(fmtCat).join(' · ');
  document.getElementById('recap-ongoing-count').textContent = totalOngoing;
  document.getElementById('recap-ongoing-detail').textContent =
    categories.map(t => ongoing[t]).filter(a => a.length > 0).map(fmtCat).join(' · ') || '—';

  // ── Heatmap ──
  buildRecapHeatmap(yearStr, yearEntries);

  // ── Précisions ──
  let epNormaux = 0, epShorts = 0, secShorts = 0, secClips = 0, secPubs = 0;
  yearEntries.forEach(e => {
    if (e.t !== 'anime') return;
    if (recapIsMainAnime(e.note)) {
      if (/short episode/i.test(e.note || '')) epShorts += recapUnits(e.note);
      else epNormaux += recapUnits(e.note);
    } else {
      const n = (e.note || '').toLowerCase();
      if (n.includes('short')) secShorts++;
      else if (n.includes('music')) secClips++;
      else if (n.includes('commercial') || n.includes('cms')) secPubs++;
    }
  });
  // Chapitres de manga : delta entre entrées successives d'une même œuvre
  let chapitres = 0;
  Object.values(works).forEach(w => {
    if (w.t !== 'manga') return;
    let prev = 0;
    w.entries.forEach(e => {
      const m = (e.note || '').match(/(\d+(?:-\d+)*)\/(\d+|\?)/);
      if (!m) return;
      const nums = m[1].split('-').map(Number);
      const pos = nums[nums.length - 1];
      chapitres += (prev === 0 ? nums.length : Math.max(1, pos - prev));
      prev = pos;
    });
  });
  // Films : courts-métrages détectés dans les notes
  const courtMetra = new Set();
  yearEntries.forEach(e => {
    if (e.t === 'film' && /court[- ](métrage|metrage|documentaire)/i.test(e.note || '')) courtMetra.add(e.title);
  });
  // v36 (O1) : lignes « en précision » réordonnées comme les onglets du site
  // (livres, films, séries, jeux, projets, animes, mangas — avant : animes/mangas
  // entre films et séries).
  const precisionLines = [];
  if (finished.livre.length) precisionLines.push('livres — ' + finished.livre.length + ' terminé' + (finished.livre.length > 1 ? 's' : ''));
  if (finished.film.length) precisionLines.push('films — ' + finished.film.length + ' vu' + (finished.film.length > 1 ? 's' : '') + (courtMetra.size ? ', dont ' + courtMetra.size + ' courts-métrages' : ''));
  if (ongoing.série.length) precisionLines.push('séries — ' + ongoing.série.length + ' en cours');
  if (finished.jeu.length || ongoing.jeu.length || endless.length) {
    let l = 'jeux — ';
    const p = [];
    if (finished.jeu.length) p.push(finished.jeu.length + ' terminé' + (finished.jeu.length > 1 ? 's' : ''));
    if (ongoing.jeu.length) p.push(ongoing.jeu.length + ' en cours');
    l += p.join(' · ');
    if (endless.length) l += (p.length ? ' · ' : '') + 'des sessions sans fin sur ' + endless.map(w => w.title).join(', ');
    precisionLines.push(l);
  }
  if (finished.musique.length) {
    precisionLines.push('projets — ' + finished.musique.length + ' écouté' + (finished.musique.length > 1 ? 's' : ''));
  }
  if (finished.anime.length || ongoing.anime.length) {
    let l = 'animes — ';
    const p = [];
    if (finished.anime.length) p.push(finished.anime.length + ' terminé' + (finished.anime.length > 1 ? 's' : ''));
    if (ongoing.anime.length) p.push(ongoing.anime.length + ' en cours');
    l += p.join(' · ');
    if (epNormaux || epShorts) l += ' · ~' + epNormaux + ' épisodes vus' + (epShorts ? ' + ~' + epShorts + ' shorts' : '');
    const secTot = secShorts + secClips + secPubs;
    if (secTot) {
      // v36 (T1) : « musics » → « musiques » — le tag auteur reste « music » dans
      // les notes du journal, seul l'affichage public passe en français.
      const secParts = [];
      if (secShorts) secParts.push(secShorts + ' courts');
      if (secClips) secParts.push(secClips + ' musiques');
      if (secPubs) secParts.push(secPubs + ' pubs');
      l += ' · ' + secTot + ' à côté (' + secParts.join(', ') + ')';
    }
    precisionLines.push(l);
  }
  if (finished.manga.length || ongoing.manga.length) {
    let l = 'mangas — ';
    const p = [];
    if (finished.manga.length) p.push(finished.manga.length + ' terminé' + (finished.manga.length > 1 ? 's' : ''));
    if (ongoing.manga.length) p.push(ongoing.manga.length + ' en cours');
    l += p.join(' · ');
    if (chapitres) l += ' · ~' + chapitres + ' chapitres lus';
    precisionLines.push(l);
  }
  // Les revisites ne proviennent que des événements datés du journal.
  categories.forEach(t => {
    const p = precision[t], parts = [];
    if (p.first) parts.push(p.first + ' découverte' + (p.first > 1 ? 's' : '') + ' attestée' + (p.first > 1 ? 's' : ''));
    if (p.revisit) parts.push(p.revisit + ' revisite' + (p.revisit > 1 ? 's' : '') + ' datée' + (p.revisit > 1 ? 's' : ''));
    if (p.firstTrace) parts.push(p.firstTrace + ' première' + (p.firstTrace > 1 ? 's' : '') + ' trace' + (p.firstTrace > 1 ? 's' : '') + ' non confirmée' + (p.firstTrace > 1 ? 's' : ''));
    if (p.uncertain) parts.push(p.uncertain + ' date' + (p.uncertain > 1 ? 's' : '') + ' de découverte inconnue' + (p.uncertain > 1 ? 's' : ''));
    if (parts.length) precisionLines.push((RECAP_PLURAL[t] || t) + ' — ' + parts.join(' · '));
  });
  if (categories.some(t => precision[t].firstTrace || precision[t].uncertain)) {
    precisionLines.push('Les premières traces ne prouvent pas la date de découverte. Les tags cumulés ne sont pas répartis par année.');
  }
  document.getElementById('recap-precision').innerHTML =
    precisionLines.map(l => '<div class="recap-precision-row">' + l + '</div>').join('');

  // ── Coups de cœur (note 5/5, via les listes du site) ──
  const favs = report.favorites;
  // v35 (A2/H1) : gabarit carte unique pour favoris + galeries (avant : deux copies),
  // titres et images échappés comme tous les autres gabarits du site (motif v28-v32).
  const favSection = document.getElementById('recap-favorites-section');
  const favGrid = document.getElementById('recap-favorites');
  favGrid.innerHTML = '';
  if (favs.length > 0) {
    favSection.style.display = '';
    favs.forEach(w => favGrid.appendChild(buildRecapCard(w, recapCardClass(w.t), true)));
  } else {
    favSection.style.display = 'none';
  }

  currentRecap = report;
  renderRecapDistribution(report);
  renderRecapChapters();
}

const RECAP_LABELS = { livre:"Livres", film:"Films", série:"Séries", jeu:"Jeux vidéo", musique:"Musique", anime:"Animes", manga:"Mangas" };
let currentRecap = null, recapChapter = "overview", recapFilter = "all";
function recapCardClass(cat) { return cat === "musique" ? "recap-music-card" : (cat === "film" || cat === "série") ? "recap-ecrans-card" : ""; }
function buildRecapCard(item, extraClass, favorite = false, status = "") {
  const card = document.createElement("div"); card.className = "book-card " + extraClass;
  const img = document.createElement("img"); img.loading = "lazy"; img.alt = item.title;
  if (favorite) {
    const applyRatio = () => { if (img.naturalWidth && img.naturalHeight) card.style.setProperty("--fav-ratio", img.naturalWidth / img.naturalHeight); };
    img.addEventListener("load", applyRatio, {once:true});
    if (item.img) img.src = item.img;
    if (img.complete) applyRatio();
  } else if (item.img) img.src = item.img;
  if (item.blur) img.style.filter = "blur(6px)";
  const title = document.createElement("div"); title.className = "book-title"; title.textContent = item.title; card.append(img, title);
  if (favorite || status) { const meta = document.createElement("div"); meta.className = "recap-card-meta"; meta.textContent = favorite ? (RECAP_LABELS[item.t] || item.t) : status; card.append(meta); }
  return card;
}
function recapItems(cat) { let r = currentRecap; return [...r.finished[cat].map(w=>[w,"Terminée","finished"]), ...r.ongoing[cat].map(w=>[w,"En cours","ongoing"]), ...(cat==="jeu"?r.endless.map(w=>[w,"Sans fin","endless"]):[])]; }
function renderRecapDistribution(r) {
  const host = document.getElementById("recap-distribution"); host.replaceChildren(); const max = Math.max(1,...r.categories.map(t=>r.finished[t].length));
  for (const cat of r.categories) { const count=r.finished[cat].length; const row=document.createElement("div"); row.className="recap-dist-row"; const label=document.createElement("span"); label.textContent=RECAP_LABELS[cat] || cat; const bar=document.createElement("span"); bar.className="recap-dist-track"; const fill=document.createElement("i"); fill.style.width=(100*count/max)+"%"; bar.append(fill); const num=document.createElement("b"); num.textContent=count; row.append(label,bar,num);host.append(row); }
}
function renderRecapChapters() {
  if (recapChapter !== "overview" && !currentRecap.categories.includes(recapChapter)) {
    recapChapter = "overview";
    recapFilter = "all";
  }
  const list=document.getElementById("recap-chapter-list"); list.replaceChildren();
  for (const cat of ["overview", ...currentRecap.categories]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "recap-chapter-button";
    button.dataset.chapter = cat;
    button.setAttribute("aria-pressed", String(cat === recapChapter));
    const label = document.createElement("span");
    label.textContent = cat === "overview" ? "Vue générale" : (RECAP_LABELS[cat] || cat);
    button.append(label);
    if (cat !== "overview") {
      const count = document.createElement("small");
      count.textContent = recapItems(cat).length;
      button.append(count);
    }
    button.addEventListener("click", () => {
      if (recapChapter === cat) return;
      recapChapter = cat;
      recapFilter = "all";
      showRecapChapter();
    });
    list.append(button);
  }
  showRecapChapter();
}
function showRecapChapter() {
  const overview=recapChapter==="overview", r=currentRecap; if(!r)return;
  document.getElementById("recap-overview").hidden=!overview;
  document.getElementById("recap-chapter").hidden=overview;
  document.querySelectorAll(".recap-chapter-button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.chapter===recapChapter)));
  if(overview){document.getElementById("recap-visual").replaceChildren();return;}
  const cat=recapChapter, items=recapItems(cat), p=r.precision[cat];
  document.getElementById("recap-chapter-kicker").textContent=recapYear+" · collection";
  document.getElementById("recap-chapter-title").textContent=RECAP_LABELS[cat] || cat;
  const stats=document.getElementById("recap-chapter-stats");stats.replaceChildren();
  for(const [n,label] of [[r.finished[cat].length,cat==="musique"?"projets écoutés":"œuvres terminées"],[p.revisit,"revisites datées"],[p.first,"découvertes attestées"]]){const e=document.createElement("span"),b=document.createElement("strong");b.textContent=n;e.append(b," "+label);stats.append(e);}
  const filters=document.getElementById("recap-filters");filters.replaceChildren();
  for(const [key,label] of [["all","Toutes les œuvres"],["finished","Terminées"],["ongoing","En cours"],...(cat==="jeu"?[["endless","Sans fin"]]:[])]){const b=document.createElement("button");b.type="button";b.dataset.filter=key;b.textContent=label+" "+(key==="all"?items.length:items.filter(i=>i[2]===key).length);b.setAttribute("aria-pressed",String(recapFilter===key));b.addEventListener("click",()=>{recapFilter=key;renderRecapGallery();});filters.append(b);}
  renderRecapGallery();
}
function renderRecapGallery() {
  const host=document.getElementById("recap-visual"), items=recapItems(recapChapter).filter(i=>recapFilter==="all"||i[2]===recapFilter);host.replaceChildren();
  document.querySelectorAll("#recap-filters button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===recapFilter)));
  const grid=document.createElement("div");grid.className="books recap-gallery-grid"; for(const [w,status] of items)grid.append(buildRecapCard(w,recapCardClass(recapChapter),false,status));host.append(grid);
  document.getElementById("recap-chapter-empty").hidden=!!items.length;
}

// Grille d'activité annuelle : colonnes = semaines, lignes = jours, intensité = entrées
function buildRecapHeatmap(yearStr, yearEntries) {
  const host = document.getElementById('recap-heatmap');
  const counts = {};
  yearEntries.forEach(e => { counts[e.d] = (counts[e.d] || 0) + 1; });

  const start = Date.UTC(+yearStr, 0, 1);
  const totalDays = (Date.UTC(+yearStr + 1, 0, 1) - start) / 86400000;
  const offset = (new Date(start).getUTCDay() + 6) % 7; // lundi = 0
  const weeks = Math.ceil((offset + totalDays) / 7);
  const MONTHS = ['jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'août', 'sep', 'oct', 'nov', 'déc'];

  // Étiquettes de mois, placées sur la colonne du 1er du mois
  const labels = new Array(weeks).fill('');
  for (let m = 0; m < 12; m++) {
    const w = Math.floor(((Date.UTC(+yearStr, m, 1) - start) / 86400000 + offset) / 7);
    if (labels[w] === '') labels[w] = MONTHS[m];
  }
  let monthsHtml = '';
  for (let w = 0; w < weeks; w++) monthsHtml += '<span>' + labels[w] + '</span>';

  let cellsHtml = '';
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const dayIndex = w * 7 + d - offset;
      if (dayIndex < 0 || dayIndex >= totalDays) { cellsHtml += '<span class="hm-cell hm-off"></span>'; continue; }
      const dt = new Date(start + dayIndex * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const c = counts[iso] || 0;
      const lvl = c >= 7 ? 'hm-l4' : c >= 4 ? 'hm-l3' : c >= 2 ? 'hm-l2' : c >= 1 ? 'hm-l1' : 'hm-l0';
      cellsHtml += '<span class="hm-cell ' + lvl + '" title="' + dt.getUTCDate() + ' ' + MONTHS[dt.getUTCMonth()] + ' · ' + c + (c > 1 ? ' activités' : ' activité') + '"></span>';
    }
  }
  host.innerHTML = '<div class="hm-inner"><div class="hm-months">' + monthsHtml + '</div><div class="hm-grid">' + cellsHtml + '</div></div>';
}

function initHome() {
  renderDashboard();
  renderCalendar();
  renderStreak();
}

function renderDashboard() {
  const container = document.getElementById('home-dashboard');
  
  // On définit les catégories à chercher et le texte à afficher
const categories = ['livre', 'film', 'série', 'anime', 'manga', 'jeu', 'musique'];
const labels = { 
  livre: 'dernier livre lu', 
  film: 'dernier film visionné', 
  série: 'dernière série visionnée', 
  anime: 'dernier anime visionné', 
  manga: 'dernier manga lu', 
  jeu: 'dernier jeu joué', 
  musique: 'dernier projet écouté' 
};
  
  let html = `<div class="home-dashboard-title">dernières activités</div><div class="home-dashboard-grid">`;
  let hasAnyActivity = false;

  categories.forEach(cat => {
    // On filtre le journal pour ne garder que cette catégorie
    const catEntries = journal.filter(j => j.t === cat);
    
    if (catEntries.length > 0) {
      hasAnyActivity = true;
      // On prend l'entrée la plus récente ; à date égale, la dernière saisie de la journée gagne
      const latestEntry = catEntries.reduce((best, e) => (!best || e.d >= best.d ? e : best), null);
      
      const ratioClass = cat === 'musique' ? ' dash-card-square' : ' dash-card-cover';
      const blurClass = latestEntry.blur ? ' blur-entry' : ''; // même classe que le calendrier/popup (flou levé au survol PC)
      // v35 (A2) : titre et image échappés (même blindage que les autres gabarits)
      html += `
        <div class="home-dash-card${ratioClass}${blurClass}">
          <img loading="lazy" src="${escapeHtml(latestEntry.img)}" alt="${escapeHtml(latestEntry.title)}">
          <span class="dash-label">${labels[cat]}</span>
          <span class="dash-title">${escapeHtml(latestEntry.title)}</span>
        </div>`;
    }
  });

  if (!hasAnyActivity) {
    html += `<div class="home-empty">aucune activité pour le moment.</div>`;
  }

  html += `</div>`;
  container.innerHTML = html;
}

function renderCalendar() {
  const grid = document.getElementById('home-calendar-grid');
  const title = document.getElementById('home-month-title');
  
  title.textContent = moisNoms[viewedMonth] + " " + viewedYear;
  title.setAttribute("aria-label", title.textContent + ", choisir le mois et l’année");
  
  let html = joursNoms.map(j => `<div class="calendar-day-header">${j}</div>`).join('');
  
  const firstDay = (new Date(viewedYear, viewedMonth, 1).getDay() + 6) % 7; // décalage pour une semaine débutant lundi
  const daysInMonth = new Date(viewedYear, viewedMonth + 1, 0).getDate();
  
  for (let i = 0; i < firstDay; i++) {
    html += `<div class="calendar-day empty"></div>`;
  }
  
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${viewedYear}-${String(viewedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayEntries = journal.filter(j => j.d === dateStr);
    
    if (dayEntries.length > 0) {
      const badge = dayEntries.length > 1 ? `<div class="calendar-badge">+${dayEntries.length - 1}</div>` : '';
      const blurClass = dayEntries[0].blur ? ' blur-entry' : '';
      const dayStatus = getStatusLabel(dayEntries[0]);
      const statusDot = dayStatus === 'en cours' ? '<div class="calendar-status-dot ongoing"></div>' : (dayStatus === 'abandonné' ? '<div class="calendar-status-dot dropped"></div>' : '');
        html += `
        <div class="calendar-day has-data${blurClass}" data-date="${dateStr}" role="button" tabindex="0" aria-label="activités du ${day} ${moisNoms[viewedMonth]} ${viewedYear}">
          ${statusDot}
          <div class="calendar-day-num">${day}</div>
          <img loading="lazy" src="${escapeHtml(dayEntries[0].img)}" alt="${escapeHtml(dayEntries[0].title)}">
          ${badge}
        </div>`;
    } else {
      html += `<div class="calendar-day"><div class="calendar-day-num">${day}</div></div>`;
    }
  }
  
  grid.innerHTML = html;
  
  document.querySelectorAll('.calendar-day.has-data').forEach(el => {
    el.addEventListener('click', (e) => openPopup(el.dataset.date));
    el.addEventListener('keydown', (e) => { // accessible au clavier (Tab + Entrée/Espace)
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPopup(el.dataset.date); }
    });
  });
}

function changeMonth(offset) {
  viewedMonth += offset;
  if (viewedMonth > 11) {
    viewedMonth = 0;
    viewedYear++;
  } else if (viewedMonth < 0) {
    viewedMonth = 11;
    viewedYear--;
  }
  renderCalendar();
}

// Accès direct à un mois du journal, sans toucher à la navigation existante.
const monthPicker = document.getElementById("calendar-month-picker");
const monthTrigger = document.getElementById("home-month-title");
const monthSelect = document.getElementById("calendar-picker-month");
const yearSelect = document.getElementById("calendar-picker-year");
function calendarPickerYears() {
  const years = new Set([new Date().getFullYear(), viewedYear]);
  for (const entry of (typeof journal !== "undefined" && Array.isArray(journal) ? journal : [])) {
    const date = entry?.d;
    if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
        && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date) {
      const year = Number(date.slice(0, 4));
      if (year >= 1000 && year <= 9999) years.add(year);
    }
  }
  const min = Math.min(...years), max = Math.max(...years);
  // Includes empty years between the oldest trace and the current year, without creating an unbounded list.
  if (max - min <= 100) for (let year = min; year <= max; year++) years.add(year);
  return [...years].sort((a,b) => b-a);
}
function fillCalendarPicker() {
  monthSelect.replaceChildren(...moisNoms.map((name,i) => new Option(name, String(i))));
  yearSelect.replaceChildren(...calendarPickerYears().map(year => new Option(String(year), String(year))));
  monthSelect.value = String(viewedMonth);
  yearSelect.value = String(viewedYear);
}
function openCalendarPicker() {
  if (monthPicker.open) return;
  fillCalendarPicker();
  monthPicker.showModal();
  monthTrigger.setAttribute("aria-expanded", "true");
  monthSelect.focus({preventScroll:true});
}
function jumpCalendarMonth(year, month) {
  if (!Number.isInteger(year) || year < 1000 || year > 9999 || !Number.isInteger(month) || month < 0 || month > 11) return false;
  viewedYear = year;
  viewedMonth = month;
  renderCalendar();
  monthPicker.close();
  return true;
}
monthTrigger.addEventListener("click", openCalendarPicker);
document.getElementById("calendar-picker-form").addEventListener("submit", e => {
  e.preventDefault();
  if (!monthSelect.value || !yearSelect.value) return;
  jumpCalendarMonth(Number(yearSelect.value), Number(monthSelect.value));
});
document.getElementById("calendar-picker-today").addEventListener("click", () => {
  const today = new Date();
  jumpCalendarMonth(today.getFullYear(), today.getMonth());
});
document.getElementById("calendar-picker-cancel").addEventListener("click", () => monthPicker.close());
monthPicker.addEventListener("close", () => {
  monthTrigger.setAttribute("aria-expanded", "false");
  if (monthTrigger.getClientRects().length) monthTrigger.focus({preventScroll:true});
});
monthPicker.addEventListener("click", e => {
  if (e.target !== monthPicker) return;
  const box = monthPicker.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) monthPicker.close();
});

// ── Statuts automatiques du journal ──
function getStatusLabel(entry) {
  // Si tu as précisé un statut manuellement, on l'utilise
  if (entry.status === 'en cours') return 'en cours';
  if (entry.status === 'abandonné') return 'abandonné';
  
  // Sinon, on devine en fonction du type (t:)
  const labels = {
    'livre': 'lu',
    'manga': 'lu',
    'film': 'vu',
    'série': 'vu',
    'anime': 'terminé',
    'jeu': 'terminé',
    'musique': 'écouté'
  };
  return labels[entry.t] || '';
}

function openPopup(dateStr) {
  const popup = document.getElementById('calendar-popup');
  const content = document.getElementById('calendar-popup-content');
  const entries = journal.filter(j => j.d === dateStr);
  
  const dateObj = new Date(dateStr + "T00:00:00");
  const dateFormatee = dateObj.getDate() + " " + moisNoms[dateObj.getMonth()] + " " + dateObj.getFullYear();
  
  let html = `
    <button class="popup-close" id="popup-close-btn" title="fermer" aria-label="fermer">&times;</button>
    <div class="popup-date">${dateFormatee}</div>
    <div class="popup-items">
  `;
  
  entries.forEach(item => {
    const dotClass = typeColors[item.t] || "";
    const noteHtml = item.note ? `<div class="popup-item-note">${escapeHtml(item.note)}</div>` : '';
    const blurClass = item.blur ? ' blur-entry' : '';
    const statusLabel = getStatusLabel(item);
    const statusClass = statusLabel === 'en cours' ? 'status-ongoing' : (statusLabel === 'abandonné' ? 'status-dropped' : 'status-done');
    const statusHtml = statusLabel ? '<div class="popup-item-status ' + statusClass + '">' + statusLabel + '</div>' : '';
    // v35 (A2) : titre et image échappés ; v35 (S2) : classe popup-music-square pour la
    // pochette musique en carré pur (le cover-stack v22 la convertit en slot ratio-square).
    const musicSquareClass = item.t === 'musique' ? ' popup-music-square' : '';
    html += `
      <div class="popup-item${blurClass}${musicSquareClass}">
        <img loading="lazy" src="${escapeHtml(item.img)}" alt="${escapeHtml(item.title)}">
        <div class="popup-item-title"><span class="popup-type-dot ${dotClass}"></span>${escapeHtml(item.title)}</div>
        ${noteHtml}
        ${statusHtml}
      </div>
    `;
  });
  
  html += `</div>`;
  content.innerHTML = html;
  popup.classList.add('visible');
  focusDialog(popup);
}

function closePopup() {
  document.getElementById('calendar-popup').classList.remove('visible');
  restoreDialogFocus(document.getElementById('calendar-popup'));
}

// Event Listeners
document.getElementById('btn-prev-month').addEventListener('click', () => changeMonth(-1));
document.getElementById('btn-next-month').addEventListener('click', () => changeMonth(1));

document.getElementById('calendar-popup').addEventListener('click', (e) => {
  if (e.target.id === 'calendar-popup' || e.target.id === 'popup-close-btn') {
    closePopup();
  }
});

document.getElementById('footer-year').textContent = new Date().getFullYear();

// Au chargement, on restaure la bonne page
window.addEventListener('load', () => {
  initHome();
  const savedPage = readLocal('activePage');
  if (savedPage && savedPage !== 'home' && document.getElementById('page-' + savedPage)) {
    navigateTo(savedPage);
  } else {
    budgieOnNavigate('home');
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closePopup();
});

// ── ANIME ──
const ANIME_BATCH = 50;
const TAG_BLACKLIST = ['+', '*', 'recap', 'arg', 'music.archived', 'watched', 'plan to watch', 'dropped', 'on hold', 'watching', 'rank', 'completed', ''];
const FORMAT_TAGS = ['normal episode', 'short episode', 'movie', 'short film', 'music', 'short', 'commercial', 'hentai'];
const QUALITY_TAGS = ['favorite', 'gem'];
const COLLECTION_TAGS = ['bought', 'archived', 're-watched'];
const TAG_REST_LIMIT = 20;
let animeFiltered = [];
let animeDisplayed = 0;
let activeTags = [];
let showOnlyReviewsAnime = false;
let tagsExpanded = false;
let animeSortMode = 'note';
let animeSortDir = 1; // 1 = Normal, -1 = Inversé
let _fmtE = [], _quaE = [], _rstE = [], _colE = [];

// ── Covers 100 % locales (chantier 3) ──
// Chaîne de résolution : img de l'entrée → image du journal (titre normalisé) → covers/{type}/{id}.webp → placeholder.
// Plus AUCUNE requête externe : tout est servi depuis le site (dossiers journal + covers/).
function coverNormKey(t) {
  return String(t || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* Mapping auto titre → image du journal, construit au chargement.
   Les titres homonymes (plusieurs œuvres du même type) sont écartés :
   ces œuvres-là utilisent leur cover par id (covers/{type}/{id}.webp). */
const journalCoverMap = { anime: Object.create(null), manga: Object.create(null) };
(function() {
  try {
    const counts = { anime: Object.create(null), manga: Object.create(null) };
    if (typeof animeList !== 'undefined') animeList.forEach(function(a) {
      const k = coverNormKey(a.title); if (k) counts.anime[k] = (counts.anime[k] || 0) + 1;
    });
    if (typeof mangaData !== 'undefined') flattenWorks(mangaData).forEach(function(m) {
      const k = coverNormKey(m.title); if (k) counts.manga[k] = (counts.manga[k] || 0) + 1;
    });
    if (typeof journalData !== 'undefined') journalData.forEach(function(e) {
      if ((e.t !== 'anime' && e.t !== 'manga') || !e.title || !e.img) return;
      const k = coverNormKey(e.title);
      if (!k || counts[e.t][k] !== 1) return;
      if (!journalCoverMap[e.t][k]) journalCoverMap[e.t][k] = e.img;
    });
  } catch (e) {}
})();

/* Résout la source d'image d'une œuvre anime/manga. */
function coverSrc(type, id, title, entryImg) {
  if (entryImg) return entryImg;
  const k = coverNormKey(title);
  if (k && journalCoverMap[type][k]) return journalCoverMap[type][k];
  return 'covers/' + type + '/' + id + '.webp';
}

/* Fallback : cover absente (404) → placeholder définitif, aucune requête externe.
   Avec data-ph : remplace l'<img> par le placeholder fourni (cartes, top-lists).
   Sans data-ph (palette Ctrl+K) : l'<img> devient une simple pastille grise. */
function coverImgFallback(img) {
  const ph = img.getAttribute('data-ph');
  if (ph) {
    const holder = document.createElement('div');
    holder.innerHTML = decodeURIComponent(ph);
    const node = holder.firstChild;
    if (node) { img.replaceWith(node); return; }
  }
  img.removeAttribute('src');
  img.style.cssText = 'width:32px;height:48px;background:var(--border-color);border-radius:3px;flex-shrink:0;display:inline-block;';
}

/* Purge des anciens caches Jikan (devenus inutiles). */
try { localStorage.removeItem('anime_img_cache'); localStorage.removeItem('manga_img_cache'); } catch (e) {}

// ── Tags ──
function generateAnime() {
  if (typeof animeList === 'undefined') {
    document.getElementById('animeContent').innerHTML = '<p class="empty-state">aucun résultat</p>';
    return;
  }
  // v30 (A3) : l'écriture du compteur ici était morte — applyAnimeFilter (appelé plus bas) le réécrit dans ses 4 états

  const rewatches = animeList.filter(function(a) { return getFilterTags(a).indexOf('re-watched') !== -1; }).length;
  const pct = animeList.length ? (rewatches / animeList.length * 100).toFixed(1) : 0;
  const barHtml = '<div class="project-bar"><span class="project-label">projet revisionnage : ' + rewatches + ' / ' + animeList.length + ' (' + pct + '%)</span><div class="project-track"><div class="project-fill" style="width:' + pct + '%"></div></div></div>';
  document.getElementById('anime-project-bar').innerHTML = barHtml;

  const sortContainer = document.getElementById('anime-sort');
  sortContainer.innerHTML = '<span class="anime-sort-label">tri :</span>';
  ['note', 'titre'].forEach(function(mode) {
    const btn = document.createElement('button');
    btn.className = 'anime-sort-btn' + (animeSortMode === mode ? ' active' : '');
    btn.setAttribute('aria-pressed', animeSortMode === mode ? 'true' : 'false'); // v30 (S1, motif v28/v29)
    btn.textContent = mode;
    // v30 (S2) : flèche de sens sur le bouton actif (note : 1 = de la meilleure à la moins bonne ; titre : 1 = de A à Z)
    if (animeSortMode === mode) {
      const isDesc = mode === 'note' ? animeSortDir === 1 : animeSortDir === -1;
      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'sort-arrow';
      arrowSpan.textContent = isDesc ? '▼' : '▲';
      btn.appendChild(arrowSpan);
    }
    btn.addEventListener('click', function() {
      // Si on clique sur le bouton QUI EST DÉJÀ actif, on inverse le sens
      if (animeSortMode === mode) {
        animeSortDir *= -1; // Passe de 1 à -1, ou de -1 à 1
      } else {
        // Sinon on change de mode et on remet le sens par défaut
        animeSortMode = mode;
        animeSortDir = 1;
      }
      savePrefs('anime', { sortMode: animeSortMode, sortDir: animeSortDir });

      // v30 (S1/S2) : états à jour sans reconstruire la rangée (le focus clavier est préservé)
      sortContainer.querySelectorAll('.anime-sort-btn').forEach(function(b) {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
        const oldArrow = b.querySelector('.sort-arrow');
        if (oldArrow) oldArrow.remove();
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      const isDesc = mode === 'note' ? animeSortDir === 1 : animeSortDir === -1;
      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'sort-arrow';
      arrowSpan.textContent = isDesc ? '▼' : '▲';
      btn.appendChild(arrowSpan);

      animeDisplayed = 0;
      applyAnimeFilter();
    });
    sortContainer.appendChild(btn);
  });

  const tagCount = {};
  animeList.forEach(function(a) {
    const hasHentai = a.tags.indexOf('hentai') !== -1;
    const hasCommercial = a.tags.indexOf('commercial') !== -1;
    getFilterTags(a).forEach(function(t) {
      if (TAG_BLACKLIST.indexOf(t) !== -1 || t.indexOf('rank:') === 0) return;
      if (hasHentai && (t === 'normal episode' || t === 'short episode')) return;
      if (hasCommercial && (t === 'short' || t === 'music' || t === 'short episode')) return;
      tagCount[t] = (tagCount[t] || 0) + 1;
    });
  });
  // v30 (S4) : purge silencieuse des tags fantômes — un chip mémorisé qui n'existe plus dans les
  // données laisserait un filtre invisible actif (le chip n'est plus rendu) jusqu'au clic « tous »
  const purgedTags = activeTags.filter(function(t) { return tagCount[t] !== undefined; });
  if (purgedTags.length !== activeTags.length) {
    activeTags = purgedTags;
    savePrefs('anime', { tags: activeTags });
  }
  _fmtE = FORMAT_TAGS.map(function(ft) { return [ft, tagCount[ft] || 0]; }).filter(function(e) { return e[1] > 0; });
  _quaE = QUALITY_TAGS.map(function(qt) { return [qt, tagCount[qt] || 0]; }).filter(function(e) { return e[1] > 0; });
  _colE = COLLECTION_TAGS.map(function(ct) { return [ct, tagCount[ct] || 0]; }).filter(function(e) { return e[1] > 0; });
  _rstE = Object.entries(tagCount).filter(function(e) { return FORMAT_TAGS.indexOf(e[0]) === -1 && QUALITY_TAGS.indexOf(e[0]) === -1 && COLLECTION_TAGS.indexOf(e[0]) === -1; }).sort(function(a, b) { return b[1] - a[1]; });
  renderAnimeTags();
  applyAnimeFilter();
}

function renderAnimeTags() {
  const container = document.getElementById('anime-tags');
  const toggleBtn = document.getElementById('toggle-tags-btn');
  container.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.className = 'anime-tag-btn' + (activeTags.length === 0 ? ' active' : '');
  allBtn.setAttribute('aria-pressed', activeTags.length === 0 ? 'true' : 'false'); // v30 (S1)
  allBtn.textContent = 'tous (' + animeList.length + ')';
    allBtn.addEventListener('click', function() {
      /* v37 : « tous » inerte quand aucun tag ni reviews actif (anti-spam, motif v36) */
      if (activeTags.length === 0 && !showOnlyReviewsAnime) return;
      activeTags = []; showOnlyReviewsAnime = false; animeDisplayed = 0; savePrefs('anime', { tags: activeTags, reviews: showOnlyReviewsAnime }); renderAnimeTags(); applyAnimeFilter();
    });
    
    // Petite boîte horizontale pour aligner "tous" et "reviews"
    // v30 (A5) : classe partagée biblio/écrans — l'override .anime-tags .biblio-top-row conserve l'espacement et le wrap d'origine
    const topRow = document.createElement('div');
    topRow.className = 'biblio-top-row';
    topRow.appendChild(allBtn);

    // Bouton Reviews pour Anime
    const hasReview = animeList.some(function(a) { return a.review; });
    if (hasReview) {
      const reviewBtn = document.createElement('button');
      reviewBtn.className = 'anime-tag-btn' + (showOnlyReviewsAnime ? ' active' : '');
      reviewBtn.setAttribute('aria-pressed', showOnlyReviewsAnime ? 'true' : 'false'); // v30 (S1)
      reviewBtn.textContent = 'reviews';
      reviewBtn.addEventListener('click', function() {
        showOnlyReviewsAnime = !showOnlyReviewsAnime;
        animeDisplayed = 0;
        savePrefs('anime', { reviews: showOnlyReviewsAnime });
        renderAnimeTags();
        applyAnimeFilter();
      });
      topRow.appendChild(reviewBtn); // On l'ajoute à la boîte, pas directement au container
    }
    
    container.appendChild(topRow); // On ajoute la boîte au container

  if (_fmtE.length) buildSection(container, 'format', _fmtE);
  if (_quaE.length) buildSection(container, 'qualité', _quaE);
  if (_colE.length) buildSection(container, 'collection', _colE);
  const visRest = tagsExpanded ? _rstE : _rstE.slice(0, TAG_REST_LIMIT);
  if (visRest.length) buildSection(container, 'autres', visRest);

  // v30 (S5) : aria-expanded synchronisé (motif socle loupe/feuille plus)
  toggleBtn.setAttribute('aria-expanded', String(tagsExpanded));
  if (_rstE.length > TAG_REST_LIMIT) {
    toggleBtn.style.display = 'inline-block';
    toggleBtn.textContent = tagsExpanded ? 'moins' : '+' + (_rstE.length - TAG_REST_LIMIT) + ' autres';
  } else {
    toggleBtn.style.display = 'none';
  }
}

function buildSection(parent, label, entries) {
  const section = document.createElement('div');
  section.className = 'anime-tag-section';
  const lbl = document.createElement('div');
  lbl.className = 'anime-tag-section-label';
  lbl.textContent = label;
  section.appendChild(lbl);
  const wrap = document.createElement('div');
  wrap.className = 'anime-tag-section-tags';
  entries.forEach(function(entry) {
    const tag = entry[0], count = entry[1];
    const btn = document.createElement('button');
    btn.className = 'anime-tag-btn';
    if (QUALITY_TAGS.indexOf(tag) !== -1) btn.classList.add('quality-tag');
    if (activeTags.indexOf(tag) !== -1) btn.classList.add('active');
    btn.setAttribute('aria-pressed', activeTags.indexOf(tag) !== -1 ? 'true' : 'false'); // v30 (S1)
    btn.textContent = tag + ' (' + count + ')';
    // v36 (F1) : « favorite » devient un statut EXCLUSIF (sémantique top 10) —
    // il ne se cumule plus avec aucun autre chip : cliquer « favorite » vide les
    // autres tags, cliquer n'importe quel autre tag fait partir « favorite ».
    // Re-cliquer « favorite » le retire (bascule normale). Motif identique manga.
    btn.addEventListener('click', function() {
      if (tag === 'favorite') {
        activeTags = activeTags.indexOf('favorite') !== -1
          ? activeTags.filter(function(t) { return t !== 'favorite'; })
          : ['favorite'];
      } else {
        const rest = activeTags.filter(function(t) { return t !== 'favorite'; });
        activeTags = toggleArr(rest, tag);
      }
      animeDisplayed = 0; savePrefs('anime', { tags: activeTags }); renderAnimeTags(); applyAnimeFilter();
    });
    wrap.appendChild(btn);
  });
  section.appendChild(wrap);
  parent.appendChild(section);
}

// ── Filtre & rendu ──
function applyAnimeFilter() {
  const query = document.getElementById('search-anime').value;
  const norm = function(str) { return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };

  animeFiltered = animeList.filter(function(a) {
    if (showOnlyReviewsAnime && !a.review) return false;
    if (activeTags.length) {
      // visible si éligible à au moins un des chips cochés (règles auteur dans animeMatchesTag)
      let tagOk = false;
      for (let i = 0; i < activeTags.length; i++) {
        if (animeMatchesTag(a, activeTags[i])) { tagOk = true; break; }
      }
      if (!tagOk) return false;
    }
    if (query) {
      const q = norm(query);
      return norm(a.title).indexOf(q) !== -1;
    }
    return true;
  });

  animeFiltered.sort((a, b) => compareCollectionEntries(a, b, animeSortMode, animeSortDir));

  const displayedIds = {};
  animeFiltered.forEach(function(a) { displayedIds[a.id] = true; });

  let counterText = '';
  if (showOnlyReviewsAnime) {
    counterText = animeFiltered.length + " review" + (animeFiltered.length !== 1 ? "s" : "");
  } else if (activeTags.length) {
    counterText = animeFiltered.length + ' / ' + animeList.length + ' animes';
  } else if (query) {
    counterText = animeFiltered.length + " anime" + (animeFiltered.length !== 1 ? "s" : "") + " trouvé" + (animeFiltered.length !== 1 ? "s" : "");
  } else {
    counterText = animeList.length + " anime" + (animeList.length !== 1 ? "s" : "") + " terminé" + (animeList.length !== 1 ? "s" : "");
  }
  document.getElementById('anime-counter').textContent = counterText;
  animeDisplayed = 0;
  document.getElementById('animeContent').innerHTML = '';

  if (animeFiltered.length === 0) {
    document.getElementById('animeContent').innerHTML = '<p class="empty-state">aucun résultat</p>';
    document.getElementById('load-more-anime').style.display = 'none';
    return;
  }

  renderAnimeBatch();
}

function renderAnimeBatch() {
  const container = document.getElementById('animeContent');
  const btn = document.getElementById('load-more-anime');

  if (activeTags.length === 1 && activeTags[0] === 'favorite') {
    renderTopList(container, animeFiltered, 'anime');
    btn.style.display = 'none';
    return;
  }

  const end = Math.min(animeDisplayed + ANIME_BATCH, animeFiltered.length);

  for (let i = animeDisplayed; i < end; i++) {
    const a = animeFiltered[i];
    const hue = (a.id * 137) % 360;
    const starsHtml = a.note !== null ? '<div class="book-meta">' + getStars(a.note) + '</div>' : '';

    // v30 (A2) : getCollectionBadges (motif v28 unique) remplace le bloc inline —
    // les 3 SVG re-watched/archived/bought y étaient reconstruits mot pour mot à l'identique
    const badges = getCollectionBadges(a, 'anime');

    // v30 (A4) : l'inline de style est supprimé — le CSS .anime-card img porte exactement ces valeurs
    // et le cover-stack (v22) l'écrase de toute façon : l'inline était du code mort depuis v22
    const phAnime = '<div class="anime-placeholder" style="--hue:' + hue + '"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg></div>';
    const imgBlock = '<img loading="lazy" src="' + escapeHtml(coverSrc('anime', a.id, a.title, a.img)) + '" alt="" data-ph="' + encodeURIComponent(phAnime) + '" onerror="coverImgFallback(this)">';

    const card = document.createElement('a');
    card.href = 'https://myanimelist.net/anime/' + a.id;
    card.target = '_blank';
    card.rel = 'noopener';
    card.className = 'book-card anime-card';
    if (a.tags.indexOf('hentai') !== -1) card.className += ' hentai-card';
    if (a.tags.indexOf('favorite') !== -1) card.className += ' coup-de-coeur-card';
    if (a.tags.indexOf('gem') !== -1) card.className += ' gem-card';
    card.setAttribute('data-id', a.id);
    const reviewHtml = a.review ? '<button class="review-btn">review</button><span class="review-data" style="display:none">' + escapeHtml(a.review) + '</span>' : '';
    // v30 (A1) : title échappé (motif v28/v29 — même gabarit que buildBookCard/buildFilmCard)
    card.innerHTML = imgBlock + badges + '<div class="book-title">' + escapeHtml(a.title) + '</div>' + starsHtml + getOldNote(a) + reviewHtml;
    container.appendChild(separateReviewLink(card));
  }

  animeDisplayed = end;
  if (animeDisplayed < animeFiltered.length) {
    btn.style.display = 'inline-block';
    btn.textContent = 'charger plus (' + (animeFiltered.length - animeDisplayed) + ' restants)';
  } else {
    btn.style.display = 'none';
  }
}

function renderTopList(container, items, type) {
  const list = document.createElement('div');
  list.className = 'top-list';

  const sorted = items.slice().sort(function(a, b) {
    let aRank = null, bRank = null;
    a.tags.forEach(function(t) { const m = t.match(/^rank:(\d+)$/); if (m) aRank = parseInt(m[1]); });
    b.tags.forEach(function(t) { const m = t.match(/^rank:(\d+)$/); if (m) bRank = parseInt(m[1]); });
    if (aRank !== null && bRank !== null) return aRank - bRank;
    if (aRank !== null) return -1;
    if (bRank !== null) return 1;
    if (a.note === null && b.note === null) return a.title.localeCompare(b.title);
    if (a.note === null) return 1; if (b.note === null) return -1;
    return b.note - a.note;
  });

  sorted.forEach(function(item, i) {
    const hue = (item.id * 137) % 360;
    const starsHtml = item.note !== null ? '<div class="top-stars">' + getStars(item.note) + '</div>' : '';

    const phTop = '<div class="' + (type === 'manga' ? 'manga-placeholder' : '') + ' anime-placeholder" style="--hue:' + hue + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg></div>';
    const imgBlock = '<img loading="lazy" src="' + escapeHtml(coverSrc(type, item.id, item.title, item.img)) + '" alt="" data-ph="' + encodeURIComponent(phTop) + '" onerror="coverImgFallback(this)">';

    const card = document.createElement('a');
    card.href = 'https://myanimelist.net/' + type + '/' + item.id;
    card.target = '_blank';
    card.rel = 'noopener';
    card.className = 'top-item';
    // v30 (A1) : title échappé (motif v28/v29)
    card.innerHTML = '<div class="top-rank">' + (i + 1) + '</div>' + imgBlock + '<div class="top-info"><div class="top-title">' + escapeHtml(item.title) + '</div>' + starsHtml + '</div>';
    list.appendChild(card);
  });

  container.appendChild(list);
}

// ── MANGA ──
// v31 (A8) : var→const/let zone manga (motif des tranches précédentes)
const MANGA_COLLECTION_TAGS = ['bought', 'archived', 're-read'];
let mangaActiveTags = [];
let mangaSortMode = 'note';
let mangaSortDir = 1;
let biblioSortMode = 'note';
let biblioSortDir = 1;
let biblioCollectionFilters = [];
let musiqueSortMode = 'note';
let musiqueFormatFilters = [];
let musiqueCollectionFilters = [];
let musiqueSortDir = 1;
let jeuxSortMode = 'note';
let jeuxSortDir = 1;
let jeuxCollectionFilters = [];
let ecransSortMode = 'note';
let filmsFormatFilters = [];
let filmsCollectionFilters = [];
let seriesCollectionFilters = [];
let ecransSortDir = 1;
let seriesSortMode = 'note';
let seriesSortDir = 1;

// ── Mémorisation tris/filtres (chantier 8) : une clé localStorage pour toutes les pages ──
// Chaque page stocke : tags/formats actifs, reviews, tri (mode + sens). Restauration silencieuse au chargement.
const SLIDOU_PREFS_KEY = 'slidou-prefs';
function getAllPrefs() {
  try {
    const prefs = JSON.parse(readLocal(SLIDOU_PREFS_KEY));
    return prefs && typeof prefs === 'object' && !Array.isArray(prefs) ? prefs : {};
  } catch (e) { return {}; }
}
function savePrefs(page, patch) {
  try {
    const all = getAllPrefs();
    const cur = all[page] && typeof all[page] === 'object' && !Array.isArray(all[page]) ? all[page] : {};
    for (const k in patch) cur[k] = patch[k];
    all[page] = cur;
    writeLocal(SLIDOU_PREFS_KEY, JSON.stringify(all));
  } catch (e) {}
}
function toggleArr(arr, val) {
  const i = arr.indexOf(val);
  if (i === -1) return arr.concat([val]);
  const out = arr.slice(); out.splice(i, 1);
  return out;
}
// Éligibilité d'une œuvre à un chip (règles auteur conservées du filtre mono)
function animeMatchesTag(a, tag) {
  if (getFilterTags(a).indexOf(tag) === -1) return false;
  if (tag === 'normal episode' || tag === 'short episode') {
    if (a.tags.indexOf('hentai') !== -1) return false;
  }
  if (tag === 'short' || tag === 'music' || tag === 'short episode') {
    if (a.tags.indexOf('commercial') !== -1) return false;
  }
  return true;
}
function mangaMatchesTag(m, tag) {
  if (getFilterTags(m).indexOf(tag) === -1) return false;
  if (tag === 'one-shot' && m.tags.indexOf('hentai') !== -1) return false;
  return true;
}
// Restauration des préférences (une seule fois, avant le premier rendu de page)
(function restoreSlidouPrefs() {
  const p = getAllPrefs();
  const modes = { bibliographie: ['auteur', 'note', 'alpha'], films: ['réalisateur', 'note', 'alpha'], series: ['réalisateur', 'note', 'alpha'], jeux: ['note', 'alpha'], musique: ['artiste', 'note', 'alpha'], anime: ['note', 'titre'], manga: ['auteur', 'note', 'alpha'] };
  Object.keys(modes).forEach(page => {
    const value = p[page];
    if (!value || typeof value !== 'object' || Array.isArray(value)) { delete p[page]; return; }
    ['tags', 'formats'].forEach(key => {
      value[key] = Array.isArray(value[key]) ? value[key].filter(x => typeof x === 'string') : [];
    });
    if (!modes[page].includes(value.sortMode)) delete value.sortMode;
    if (value.sortDir !== 1 && value.sortDir !== -1) delete value.sortDir;
  });
  if (p['bibliographie']) {
    biblioCollectionFilters = (p['bibliographie'].tags || []).slice();
    showOnlyReviewsBiblio = !!p['bibliographie'].reviews;
    if (p['bibliographie'].sortMode) biblioSortMode = p['bibliographie'].sortMode;
    if (p['bibliographie'].sortDir) biblioSortDir = p['bibliographie'].sortDir;
  }
  if (p['films']) {
    filmsCollectionFilters = (p['films'].tags || []).slice();
    filmsFormatFilters = (p['films'].formats || []).slice();
    if (p['films'].sortMode) ecransSortMode = p['films'].sortMode;
    if (p['films'].sortDir) ecransSortDir = p['films'].sortDir;
  }
  if (p['series']) {
    seriesCollectionFilters = (p['series'].tags || []).slice();
    if (p['series'].sortMode) seriesSortMode = p['series'].sortMode;
    if (p['series'].sortDir) seriesSortDir = p['series'].sortDir;
  }
  if (p['jeux']) {
    jeuxCollectionFilters = (p['jeux'].tags || []).slice();
    if (p['jeux'].sortMode) jeuxSortMode = p['jeux'].sortMode;
    if (p['jeux'].sortDir) jeuxSortDir = p['jeux'].sortDir;
  }
  if (p['musique']) {
    musiqueFormatFilters = (p['musique'].formats || []).slice();
    musiqueCollectionFilters = (p['musique'].tags || []).slice();
    if (p['musique'].sortMode) musiqueSortMode = p['musique'].sortMode;
    if (p['musique'].sortDir) musiqueSortDir = p['musique'].sortDir;
  }
  if (p['anime']) {
    activeTags = (p['anime'].tags || []).slice();
    showOnlyReviewsAnime = !!p['anime'].reviews;
    if (p['anime'].sortMode) animeSortMode = p['anime'].sortMode;
    if (p['anime'].sortDir) animeSortDir = p['anime'].sortDir;
  }
  if (p['manga']) {
    mangaActiveTags = (p['manga'].tags || []).slice();
    if (p['manga'].sortMode) mangaSortMode = p['manga'].sortMode;
    if (p['manga'].sortDir) mangaSortDir = p['manga'].sortDir;
  }
})();

// v31 (A6) : gabarit unique des cartes manga (motif buildBookCard v28 / buildFilmCard v29) —
// remplace les deux blocs identiques vue globale / vue auteur.
// v31 (A1) : title échappé (1 titre sur 399 contient « & », aucun ne casse, blindage gratuit).
// v31 (A2) : badges via getCollectionBadges (socle v28) — les SVG inline archived/bought passent
// de stroke-width 2 à 2.5 comme partout (micro-unification documentée au rapport).
function buildMangaCard(m) {
  const card = document.createElement('a');
  card.href = 'https://myanimelist.net/manga/' + m.id;
  card.target = '_blank';
  card.rel = 'noopener';
  card.className = 'book-card manga-card';
  if (m.tags.indexOf('hentai') !== -1) card.classList.add('hentai-card');
  if (m.tags.indexOf('favorite') !== -1) card.classList.add('coup-de-coeur-card');
  if (m.tags.indexOf('gem') !== -1) card.classList.add('gem-card');
  card.setAttribute('data-id', m.id);

  const hue = (m.id * 137) % 360;
  const starsHtml = m.note !== null ? '<div class="book-meta">' + getStars(m.note) + '</div>' : '';
  const reviewHtml = m.review ? '<button class="review-btn">review</button><span class="review-data" style="display:none">' + escapeHtml(m.review) + '</span>' : '';
  const phManga = '<div class="manga-placeholder anime-placeholder" style="--hue:' + hue + '"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg></div>';

  card.innerHTML = '<img loading="lazy" src="' + escapeHtml(coverSrc('manga', m.id, m.title, m.img)) + '" alt="" class="manga-img-render" data-ph="' + encodeURIComponent(phManga) + '" onerror="coverImgFallback(this)">'
    + getCollectionBadges(m, 'manga')
    + '<div class="book-title">' + escapeHtml(m.title) + '</div>'
    + starsHtml
    + getOldNote(m)
    + reviewHtml;
  return separateReviewLink(card);
}

function generateManga() {
  if (typeof mangaData === 'undefined') {
    document.getElementById('mangaContent').innerHTML = '<p class="empty-state">aucun résultat</p>';
    return;
  }
  let total = 0; for (const a in mangaData) total += mangaData[a].length;
  // v31 (A3) : l'écriture du compteur ici était morte — renderManga (appelé en fin de
  // generateManga) le réécrit dans tous ses états (favorite, vue globale, vue auteur)

  let rereads = 0;
  for (const a in mangaData) {
mangaData[a].forEach(function(m) {
    if (m.tags && getFilterTags(m).indexOf('re-read') !== -1) {
        rereads++;
    }
});
  }
  const pct = total ? (rereads / total * 100).toFixed(1) : 0;
  const barHtml = '<div class="project-bar"><span class="project-label">projet relecture : ' + rereads + ' / ' + total + ' (' + pct + '%)</span><div class="project-track"><div class="project-fill" style="width:' + pct + '%"></div></div></div>';
  document.getElementById('manga-project-bar').innerHTML = barHtml;

  const sortContainer = document.getElementById('manga-sort');
  sortContainer.innerHTML = '<span class="anime-sort-label">tri :</span>';
  ['note', 'titre', 'auteur'].forEach(function(mode) {
    const btn = document.createElement('button');
    const internalMode = mode === 'titre' ? 'alpha' : mode;
    btn.className = 'anime-sort-btn' + (mangaSortMode === internalMode ? ' active' : '');
    btn.setAttribute('aria-pressed', mangaSortMode === internalMode ? 'true' : 'false'); // v31 (S1, motif v28/v29/v30)
    btn.textContent = mode;
    // v31 (S2) : flèche de sens sur le bouton actif (note : 1 = de la meilleure à la moins bonne ;
    // titre : 1 = de A à Z) — auteur sans flèche (pas de bascule de sens, motif v30)
    if (mangaSortMode === internalMode && internalMode !== 'auteur') {
      const isDesc = internalMode === 'note' ? mangaSortDir === 1 : mangaSortDir === -1;
      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'sort-arrow';
      arrowSpan.textContent = isDesc ? '▼' : '▲';
      btn.appendChild(arrowSpan);
    }
    btn.addEventListener('click', function() {
      // v36 (N2) : déjà en vue « auteur » → clic inerte (pas de re-rendu/flash)
      if (mangaSortMode === internalMode && internalMode === 'auteur') return;
      if (mangaSortMode === internalMode && internalMode !== 'auteur') {
        mangaSortDir *= -1;
      } else {
        mangaSortMode = internalMode;
        mangaSortDir = 1;
      }
      savePrefs('manga', { sortMode: mangaSortMode, sortDir: mangaSortDir });
      // v31 (S1/S2) : états à jour sans reconstruire la rangée (le focus clavier est préservé)
      sortContainer.querySelectorAll('.anime-sort-btn').forEach(function(b) {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
        const oldArrow = b.querySelector('.sort-arrow');
        if (oldArrow) oldArrow.remove();
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      if (internalMode !== 'auteur') {
        const isDesc = internalMode === 'note' ? mangaSortDir === 1 : mangaSortDir === -1;
        const arrowSpan = document.createElement('span');
        arrowSpan.className = 'sort-arrow';
        arrowSpan.textContent = isDesc ? '▼' : '▲';
        btn.appendChild(arrowSpan);
      }
      renderManga();
    });
    sortContainer.appendChild(btn);
  });

  const fC = document.getElementById('manga-filters'); fC.innerHTML = '';
  const allBtn = document.createElement('button');
  allBtn.className = 'anime-tag-btn' + (mangaActiveTags.length === 0 ? ' active' : '');
  allBtn.setAttribute('aria-pressed', mangaActiveTags.length === 0 ? 'true' : 'false'); // v31 (S1)
  allBtn.dataset.tag = '__all__';
  allBtn.textContent = 'tous (' + total + ')';
  allBtn.addEventListener('click', function() {
    /* v37 : « tous » inerte quand aucun tag actif (anti-spam, motif v36) */
    if (mangaActiveTags.length === 0) return;
    mangaActiveTags = []; savePrefs('manga', { tags: mangaActiveTags }); renderMangaFilters(); renderManga();
  });
  fC.appendChild(allBtn);

  const fmtTags = ['one-shot', 'hentai'];
  const quaTags = ['favorite', 'gem'];

  const mangaTagCount = {};
  for (const a in mangaData) {
    mangaData[a].forEach(function(m) {
      const isHentai = m.tags.indexOf('hentai') !== -1;
      getFilterTags(m).forEach(function(t) {
        if (t === 'one-shot' && isHentai) return;
        mangaTagCount[t] = (mangaTagCount[t] || 0) + 1;
      });
    });
  }
  // v31 (S3) : purge silencieuse des tags fantômes — un chip mémorisé qui n'existe plus dans les
  // données laisserait un filtre invisible actif (le chip n'est plus rendu) jusqu'au clic « tous »
  const purgedTags = mangaActiveTags.filter(function(t) { return mangaTagCount[t] !== undefined; });
  if (purgedTags.length !== mangaActiveTags.length) {
    mangaActiveTags = purgedTags;
    savePrefs('manga', { tags: mangaActiveTags });
  }
  const fmtArr = fmtTags.map(function(t) { return [t, mangaTagCount[t] || 0]; }).filter(function(e) { return e[1] > 0; });
  const quaArr = quaTags.map(function(t) { return [t, mangaTagCount[t] || 0]; }).filter(function(e) { return e[1] > 0; });
  const colArr = MANGA_COLLECTION_TAGS.map(function(t) { return [t, mangaTagCount[t] || 0]; }).filter(function(e) { return e[1] > 0; });

  // v31 (A7) : les 3 sections de chips construites par une fabrique unique (motif buildSection anime)
  if (fmtArr.length) buildMangaSection(fC, 'format', fmtArr);
  if (quaArr.length) buildMangaSection(fC, 'qualité', quaArr, 'quality-tag');
  if (colArr.length) buildMangaSection(fC, 'collection', colArr);

  renderManga();
}

// v31 (A7) : fabrique des sections de chips manga (format/qualité/collection) — remplace les 3
// blocs inline identiques. v31 (S1) : aria-pressed posé à la création, resynchronisé au clic
// par renderMangaFilters (motif v30).
function buildMangaSection(parent, label, entries, extraClass) {
  const section = document.createElement('div');
  section.className = 'anime-tag-section';
  const lbl = document.createElement('div');
  lbl.className = 'anime-tag-section-label';
  lbl.textContent = label;
  section.appendChild(lbl);
  const wrap = document.createElement('div');
  wrap.className = 'anime-tag-section-tags';
  entries.forEach(function(entry) {
    const tag = entry[0], count = entry[1];
    const btn = document.createElement('button');
    btn.className = 'anime-tag-btn' + (extraClass ? ' ' + extraClass : '');
    if (mangaActiveTags.indexOf(tag) !== -1) btn.classList.add('active');
    btn.setAttribute('aria-pressed', mangaActiveTags.indexOf(tag) !== -1 ? 'true' : 'false'); // v31 (S1)
    btn.dataset.tag = tag;
    btn.textContent = tag + ' (' + count + ')';
    // v36 (F1) : « favorite » exclusif ici aussi (même règle que la page anime :
    // un clic dessus vide les autres chips, un clic sur un autre chip le retire).
    btn.addEventListener('click', function() {
      if (tag === 'favorite') {
        mangaActiveTags = mangaActiveTags.indexOf('favorite') !== -1
          ? mangaActiveTags.filter(function(t) { return t !== 'favorite'; })
          : ['favorite'];
      } else {
        const rest = mangaActiveTags.filter(function(t) { return t !== 'favorite'; });
        mangaActiveTags = toggleArr(rest, tag);
      }
      savePrefs('manga', { tags: mangaActiveTags }); renderMangaFilters(); renderManga();
    });
    wrap.appendChild(btn);
  });
  section.appendChild(wrap);
  parent.appendChild(section);
}

function renderMangaFilters() {
  document.querySelectorAll('#manga-filters .anime-tag-btn').forEach(function(btn) {
    btn.classList.remove('active');
    const t = btn.dataset.tag;
    if (t === '__all__') { if (mangaActiveTags.length === 0) btn.classList.add('active'); }
    else if (t && mangaActiveTags.indexOf(t) !== -1) btn.classList.add('active');
    btn.setAttribute('aria-pressed', btn.classList.contains('active') ? 'true' : 'false'); // v31 (S1)
  });
}

function renderManga() {
  const container = document.getElementById('mangaContent'); container.innerHTML = '';
  const query = document.getElementById('search-manga').value;
  const norm = function(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
  const q = query ? norm(query) : '';
  
  let total = 0; for (const a in mangaData) total += mangaData[a].length;

  if (mangaActiveTags.length === 1 && mangaActiveTags[0] === 'favorite') {
    const allFav = [];
    for (const a in mangaData) {
      mangaData[a].forEach(function(m) {
        if (m.tags.indexOf('favorite') !== -1) {
          if (q) { if (norm(m.title).indexOf(q) !== -1) allFav.push(m); }
          else { allFav.push(m); }
        }
      });
    }
    if (allFav.length === 0) {
      container.innerHTML = '<p class="empty-state">aucun résultat</p>';
      return;
    }
    document.getElementById('manga-counter').textContent = allFav.length + ' / ' + total + ' mangas';
    renderTopList(container, allFav, 'manga');
    return;
  }

  // --- VUE GLOBALE (Si on clique sur Note ou Titre) ---
  if (mangaSortMode !== 'auteur') {
    const allMangas = [];
    for (const a in mangaData) {
      const cleanAuthor = a.replace(' [completed]', '');
      mangaData[a].forEach(function(m) { 
        m._authorName = cleanAuthor; // On stocke le nom de l'auteur dans le manga
        allMangas.push(m); 
      });
    }

    const filteredGlobal = allMangas.filter(function(m) {
      if (mangaActiveTags.length) {
        let tagOk = false;
        for (let i = 0; i < mangaActiveTags.length; i++) {
          if (mangaMatchesTag(m, mangaActiveTags[i])) { tagOk = true; break; }
        }
        if (!tagOk) return false;
      }
      if (q) { return norm(m.title).indexOf(q) !== -1 || norm(m._authorName).indexOf(q) !== -1; }
      return true;
    });

    filteredGlobal.sort((a, b) => compareCollectionEntries(a, b, mangaSortMode, mangaSortDir));

    const mangaLabel = q
      ? filteredGlobal.length + " manga" + (filteredGlobal.length !== 1 ? "s" : "") + " trouvé" + (filteredGlobal.length !== 1 ? "s" : "") // v31 (A4) : « 1 manga trouvé » (motif anime)
      : mangaActiveTags.length
        ? filteredGlobal.length + " / " + total + " mangas"
        : total + " mangas lu" + (total !== 1 ? "s" : "");
    document.getElementById('manga-counter').textContent = mangaLabel;

    if (filteredGlobal.length === 0) {
      container.innerHTML = '<p class="empty-state">aucun résultat</p>';
      return;
    }

    const div = document.createElement('div'); div.className = 'books';
    filteredGlobal.forEach(function(m) {
      div.appendChild(buildMangaCard(m)); // v31 (A6) : gabarit unique
    });
    container.appendChild(div);
    return; 
  }

  // --- ANCIEN CODE (Si on est en mode "auteur") ---
  // v31 (A5) : socle de tri commun biblio/écrans/musique (sortDataKeys) — seule micro-différence
  // documentée au rapport : le tiebreak alpha compare le nom nettoyé (« [completed] » enlevé)
  const keys = sortDataKeys(mangaData);

  let totalFiltered = 0;
  keys.forEach(function(author) {
    // On vérifie d'abord si la recherche correspond au nom de l'auteur
    const authorMatch = q ? norm(author.replace(' [completed]', '')).indexOf(q) !== -1 : false;
    
    // v31 (A5) : ordre intra-auteur fixe « note desc » via le socle (sortEntriesByNote) au lieu
    // d'hériter du sens d'un tri note/titre précédent (le bouton auteur ne bascule pas de sens)
    const filtered = sortEntriesByNote(mangaData[author].filter(function(m) {
      if (mangaActiveTags.length) {
        let tagOk = false;
        for (let i = 0; i < mangaActiveTags.length; i++) {
          if (mangaMatchesTag(m, mangaActiveTags[i])) { tagOk = true; break; }
        }
        if (!tagOk) return false;
      }
      // Si l'auteur correspond, on garde toutes ses œuvres. Sinon, on cherche par titre.
      if (q) { return authorMatch || norm(m.title).indexOf(q) !== -1; }
      return true;
    }));
    totalFiltered += filtered.length;
    if (author === keys[keys.length - 1]) {
      const mangaLabel = q
        ? totalFiltered + " manga" + (totalFiltered !== 1 ? "s" : "") + " trouvé" + (totalFiltered !== 1 ? "s" : "") // v31 (A4)
        : mangaActiveTags.length
          ? totalFiltered + " / " + total + " mangas"
          : total + " mangas lu" + (total !== 1 ? "s" : "");
      document.getElementById('manga-counter').textContent = mangaLabel;

      if (totalFiltered === 0) {
        container.innerHTML = '<p class="empty-state">aucun résultat</p>';
        return;
      }
    }
    if (filtered.length === 0) return;
    
    container.insertAdjacentHTML('beforeend', getCreatorHeader(author, filtered.length));

    const nv = filtered.map(function(m) { return m.note; }).filter(function(n) { return n !== null; });
    if (nv.length > 1) {
      const avg = document.createElement('div'); avg.className = 'show-average';
      avg.textContent = 'moyenne : ' + (nv.reduce(function(x, y) { return x + y; }, 0) / nv.length).toFixed(1);
      container.appendChild(avg);
    }

    const div = document.createElement('div'); div.className = 'books';
    filtered.forEach(function(m) {
      div.appendChild(buildMangaCard(m)); // v31 (A6) : gabarit unique
    });
    container.appendChild(div);
  });
}

// ── Outils partagés des stats enrichies ──
function flattenWorks(d) {
  if (Array.isArray(d)) return d.slice();
  let out = [];
  for (const k in d) { if (Object.prototype.hasOwnProperty.call(d, k)) out = out.concat(d[k]); }
  return out;
}
function notesOf(items) {
  return items.map(function(i) { return i.note; }).filter(function(n) { return n !== null && n !== undefined; });
}

// ── PANTHÉON : toutes les œuvres notées 5/5, une ligne carrousel par famille ──
// Covers animes/mangas : 100 % locales (journal + covers/ par id MAL) — lecture passive, aucune requête.
function buildPantheon(container) {
  const familles = [
    { nom: 'animes',  icon: '🌸', data: (typeof animeList !== 'undefined' ? animeList : null) },
    { nom: 'mangas',  icon: '📖', data: (typeof mangaData !== 'undefined' ? mangaData : null) },
    { nom: 'livres',  icon: '📚', data: (typeof books !== 'undefined' ? books : null) },
    { nom: 'jeux',    icon: '🎮', data: (typeof games !== 'undefined' ? games : null) },
    { nom: 'projets', icon: '🎵', data: (typeof musique !== 'undefined' ? musique : null) },
    { nom: 'films',   icon: '🎬', data: (typeof films !== 'undefined' ? films : null) }
  ];
  const rows = [];
  familles.forEach(function(f) {
    if (!f.data) return;
    const cinq = flattenWorks(f.data).filter(function(it) { return it.note === 5; });
    if (cinq.length) rows.push({ nom: f.nom, icon: f.icon, items: cinq });
  });
  if (!rows.length) return;
  rows.sort(function(a, b) { return b.items.length - a.items.length; });
  const total = rows.reduce(function(a, r) { return a + r.items.length; }, 0);

  const sec = document.createElement('div');
  sec.className = 'pantheon';
  const head = document.createElement('div');
  head.className = 'stats-header';
  head.innerHTML = '<span class="stats-name">panthéon</span><span class="stats-sep"></span><span class="pantheon-total">' + total + ' coups de cœur 5/5</span>';
  sec.appendChild(head);

  rows.forEach(function(r) {
    const row = document.createElement('div');
    row.className = 'pantheon-row';
    const label = document.createElement('div');
    label.className = 'pantheon-row-label';
    label.innerHTML = '<span>' + r.icon + '</span><span>' + r.nom + '</span><span class="pantheon-row-count">' + r.items.length + '</span>';
    row.appendChild(label);
    const strip = document.createElement('div');
    strip.className = 'pantheon-strip';
    r.items.forEach(function(it) {
      // v34 (S1/A1) : cellule avec lien = vrai <a target=_blank rel=noopener> (clavier OK,
      // reverse tabnabbing réglé, window.open supprimé) — sans lien : <div> comme avant.
      const linked = !!it.link;
      const cell = document.createElement(linked ? 'a' : 'div');
      if (linked) {
        cell.href = it.link;
        cell.target = '_blank';
        cell.rel = 'noopener';
        cell.setAttribute('aria-label', (it.title || '') + ' — 5/5');
      }
      cell.className = 'pantheon-cover';
      cell.title = (it.title || '') + ' — 5/5';
      // v36 (S1) : les œuvres taguées hentai retrouvent leur flou sur le panthéon
      // (même signal que les cartes hentai-card) — survol PC pour lever le voile.
      if (it.tags && it.tags.indexOf('hentai') !== -1) cell.classList.add('pantheon-blur');
      const cov = it.cover
        || (r.nom === 'animes' && it.id ? coverSrc('anime', it.id, it.title, it.img) : '')
        || (r.nom === 'mangas' && it.id ? coverSrc('manga', it.id, it.title, it.img) : '');
      if (cov) {
        const img = document.createElement('img');
        img.src = cov; img.alt = ''; img.loading = 'lazy';
        img.addEventListener('error', function() { img.remove(); cell.classList.add('no-cover'); });
        cell.appendChild(img);
      } else {
        cell.classList.add('no-cover');
      }
      if (linked) cell.classList.add('has-link');
      strip.appendChild(cell);
    });
    row.appendChild(strip);
    sec.appendChild(row);
  });
  container.appendChild(sec);
}

// ── SÉVÉRITÉ COMPARÉE : la moyenne de chaque famille, côte à côte ──
// « principaux » animes = règle de l'auteur : tagués normal episode, short episode, movie ou short film
const ANIME_MAIN_FORMATS = ['normal episode', 'short episode', 'movie', 'short film'];

function buildSeverity(container) {
  const tous = typeof animeList !== 'undefined' ? animeList : [];
  const isMain = function(a) {
    return (a.tags || []).some(function(t) { return ANIME_MAIN_FORMATS.indexOf(t) !== -1; });
  };
  const aMain = tous.filter(isMain);
  const aSec = tous.filter(function(a) { return !isMain(a); });

  const defs = [];
  const addFam = function(nom, data, isAnimeMain) {
    if (!data) return;
    const items = flattenWorks(data);
    const notes = notesOf(items);
    if (!notes.length) return;
    defs.push({ nom: nom, notes: notes, total: items.length, isAnimeMain: !!isAnimeMain });
  };
  addFam('mangas', typeof mangaData !== 'undefined' ? mangaData : null);
  addFam('saisons', typeof series !== 'undefined' ? series : null); // v34 (H2) : gardes typeof
  addFam('livres', typeof books !== 'undefined' ? books : null);
  addFam('films', typeof films !== 'undefined' ? films : null);
  addFam('animes', aMain, true);
  addFam('jeux', typeof games !== 'undefined' ? games : null);
  addFam('projets', typeof musique !== 'undefined' ? musique : null);
  if (defs.length < 2) return;

  defs.forEach(function(d) {
    d.moy = d.notes.reduce(function(a, b) { return a + b; }, 0) / d.notes.length;
    d.p45 = Math.round(100 * d.notes.filter(function(x) { return x >= 4.5; }).length / d.notes.length);
    d.p2 = Math.round(100 * d.notes.filter(function(x) { return x <= 2; }).length / d.notes.length);
  });
  defs.sort(function(a, b) { return b.moy - a.moy; });

  const sec = document.createElement('div');
  sec.className = 'sev-block';
  const head = document.createElement('div');
  head.className = 'stats-header';
  head.innerHTML = '<span class="stats-name">sévérité comparée</span><span class="stats-sep"></span><span class="sev-head-note">moyenne des notes, famille par famille</span>';
  sec.appendChild(head);
  // v36 (S2) : ligne de lecture pour les visiteurs de passage — formulation
  // neutre, aucun « tu » (le site est public) ; l'ancienne note « comment tu
  // notes, famille par famille » est retirée.
  const intro = document.createElement('div');
  intro.className = 'sev-intro';
  intro.textContent = 'chaque barre montre la note moyenne d\u2019une famille (sur 5) — une barre courte signale une famille notée plus sévèrement.';
  sec.appendChild(intro);

  defs.forEach(function(d) {
    const i = d.moy / 5;
    const col = 'hsl(' + Math.round(220 * i) + ', ' + Math.round(55 + i * 15) + '%, ' + Math.round(40 + i * 15) + '%)';
    const row = document.createElement('div');
    row.className = 'sev-row';
    row.innerHTML = '<span class="sev-label">' + d.nom + (d.isAnimeMain ? '<span class="sev-asterisk">*</span>' : '') + '</span>'
      + '<div class="sev-track"><div class="sev-fill" style="width:' + (d.moy / 5 * 100).toFixed(1) + '%;background:' + col + '"></div></div>'
      + '<span class="sev-val">' + d.moy.toFixed(2) + '</span>';
    sec.appendChild(row);
    const sub = document.createElement('div');
    sub.className = 'sev-sub';
    const parts = [d.notes.length + ' notées' + (d.total > d.notes.length ? ' / ' + d.total : ''), d.p45 + ' % ≥ 4.5', d.p2 + ' % ≤ 2'];
    sub.textContent = parts.join(' · ');
    sec.appendChild(sub);
  });

  const foot = [];
  const nTous = notesOf(tous);
  const nSec = notesOf(aSec);
  if (aSec.length && nSec.length) {
    const mTous = nTous.length ? (nTous.reduce(function(a, b) { return a + b; }, 0) / nTous.length).toFixed(2) : '-';
    const mSec = (nSec.reduce(function(a, b) { return a + b; }, 0) / nSec.length).toFixed(2);
    foot.push('* la famille « animes » ne compte que les formats principaux (épisodes, films et courts-métrages) — clips musicaux et publicités en sont exclus : moyenne tout confondu ' + mTous + ' · à côté seulement ' + mSec + ' (' + aSec.length + ' entrées)');
  }
  const top = defs[0], bot = defs[defs.length - 1];
  if (top.moy - bot.moy >= 0.3) {
    foot.push('écart max : ' + top.nom + ' ' + top.moy.toFixed(2) + ' → ' + bot.nom + ' ' + bot.moy.toFixed(2) + ' (' + (top.moy - bot.moy).toFixed(2) + ' pt)');
  }
  if (foot.length) {
    const noteEl = document.createElement('div');
    noteEl.className = 'sev-note';
    foot.forEach(function(t) {
      const l = document.createElement('div');
      l.textContent = t;
      noteEl.appendChild(l);
    });
    sec.appendChild(noteEl);
  }
  container.appendChild(sec);
}

function generateStats() {
  const container = document.getElementById('statsContent');
  container.innerHTML = '';
  buildPantheon(container);

  // v34 (H2) : gardes typeof sur toutes les familles (motif buildPantheon/animeList)
  const sections = [
    { name: 'livres', data: (typeof books !== 'undefined' ? books : null), creatorLabel: 'auteur' },
    { name: 'films', data: (typeof films !== 'undefined' ? films : null), creatorLabel: 'réalisateur' },
    { name: 'saisons', data: (typeof series !== 'undefined' ? series : null), creatorLabel: 'série' },
    { name: 'projets', data: (typeof musique !== 'undefined' ? musique : null), creatorLabel: 'artiste' }
  ];

  // v36 (S3) : les familles suivent l'ordre des onglets du site —
  // jeux avant animes (animes restent à l'avant-dernière place, juste avant mangas).
  if (typeof games !== 'undefined' && games.length > 0) {
    const gameNotes = games.map(function(g) { return g.note; }).filter(function(n) { return n !== null; });
    if (gameNotes.length > 0) sections.push({ name: 'jeux', notes: gameNotes });
  }

  if (typeof animeList !== 'undefined') {
    const animeNotes = animeList.map(function(a) { return a.note; }).filter(function(n) { return n !== null; });
    if (animeNotes.length > 0) sections.push({ name: 'animes', notes: animeNotes }); // v34 (H1) : pluriel
  }

  if (typeof mangaData !== 'undefined') {
    sections.push({ name: 'mangas', data: mangaData, creatorLabel: 'auteur' }); // v34 (H1) : pluriel
  }

  // --- CARTES RÉSUMÉ ---
  const cardsContainer = document.createElement('div');
  cardsContainer.className = 'stats-cards';
  
  const cardData = [
    { name: 'livres', data: (typeof books !== 'undefined' ? books : null), icon: '📚' }, // v34 (H2)
    { name: 'films', data: (typeof films !== 'undefined' ? films : null), icon: '🎬' },
    { name: 'saisons', data: (typeof series !== 'undefined' ? series : null), icon: '📺' },
    { name: 'jeux', data: (typeof games !== 'undefined' ? games : null), isFlat: true, icon: '🎮' },
    { name: 'projets', data: (typeof musique !== 'undefined' ? musique : null), icon: '🎵' },
    { name: 'animes', data: (typeof animeList !== 'undefined' ? animeList : null), isFlat: true, icon: '🌸' },
    { name: 'mangas', data: (typeof mangaData !== 'undefined' ? mangaData : null), icon: '📖' }
  ];

  cardData.forEach(function(cat) {
    if (!cat.data) return;
    let total = 0;
    const notes = [];
    
    if (cat.isFlat) {
      cat.data.forEach(function(item) { 
        total++; 
        if (item.note !== null) notes.push(item.note); 
      });
    } else {
      for (const k in cat.data) {
        cat.data[k].forEach(function(item) {
          total++;
          if (item.note !== null) notes.push(item.note);
        });
      }
    }
    
    if (total > 0) {
      const avg = notes.length > 0 ? (notes.reduce(function(a, b) { return a + b; }, 0) / notes.length).toFixed(1) : '-';
      const card = document.createElement('div');
      card.className = 'stats-card';
      card.innerHTML = `
        <div class="stats-card-icon">${cat.icon}</div>
        <div class="stats-card-count">${total}</div>
        <div class="stats-card-label">${cat.name}</div>
        <div class="stats-card-avg">moy. ${avg}</div>
      `;
      cardsContainer.appendChild(card);
    }
  });
  container.appendChild(cardsContainer);
  buildSeverity(container);

  sections.forEach(function(section) {
    let allNotes = [];
    if (section.notes) {
      allNotes = section.notes;
    } else {
      for (const key in section.data) {
        section.data[key].forEach(function(item) {
          if (item.note !== null) allNotes.push(item.note);
        });
      }
    }

    if (allNotes.length === 0) return;

    const moyenne = (allNotes.reduce(function(a, b) { return a + b; }, 0) / allNotes.length).toFixed(1);
    const counts = {};
    allNotes.forEach(function(n) {
      const k = n % 1 === 0 ? n.toString() : n.toFixed(1);
      counts[k] = (counts[k] || 0) + 1;
    });

    const sortedKeys = Object.keys(counts).sort(function(a, b) { return parseFloat(a) - parseFloat(b); });
    const maxCount = Math.max.apply(null, sortedKeys.map(function(k) { return counts[k]; }));
    const maxBarHeight = 120;

    const sectionDiv = document.createElement('div');
    sectionDiv.className = 'stats-section';

    const header = document.createElement('div');
    header.className = 'stats-header';
    header.innerHTML = '<span class="stats-name">' + section.name + '</span><span class="stats-sep"></span><span class="stats-moy">moy. ' + moyenne + '</span><span class="stats-sep"></span><span class="stats-total">' + allNotes.length + ' noté' + (allNotes.length !== 1 ? 's' : '') + '</span>';
    sectionDiv.appendChild(header);

    const barsDiv = document.createElement('div');
    barsDiv.className = 'stats-bars';

    sortedKeys.forEach(function(key) {
      const noteVal = parseFloat(key);
      const barHeight = maxCount ? Math.max(3, (counts[key] / maxCount) * maxBarHeight) : 0;

      const intensity = noteVal / 5;
      const hue = 220 * intensity;
      const sat = 55 + intensity * 15;
      const light = 40 + intensity * 15;
      const barColor = 'hsl(' + hue + ', ' + sat + '%, ' + light + '%)';

      const col = document.createElement('div');
      col.className = 'stats-vbar-col';
      col.innerHTML = '<span class="stats-vbar-count">' + counts[key] + '</span><div class="stats-vbar-fill" style="height:' + barHeight + 'px;background:' + barColor + '"></div><span class="stats-vbar-label">' + key + '</span>';
      barsDiv.appendChild(col);
    });

    // On crée la boîte flex qui contiendra le graphique et le top 3
    const mainFlex = document.createElement('div');
    mainFlex.className = 'stats-main-flex';

    const chartCol = document.createElement('div');
    chartCol.className = 'stats-chart-col';
    chartCol.appendChild(barsDiv);

    const xAxis = document.createElement('div');
    xAxis.className = 'stats-axis-x';
    xAxis.textContent = 'notes';
    chartCol.appendChild(xAxis);

    const yAxis = document.createElement('div');
    yAxis.className = 'stats-axis-y';
    yAxis.textContent = 'nombres';
    chartCol.appendChild(yAxis);

    mainFlex.appendChild(chartCol);

    if (section.creatorLabel && section.data) { // v34 (H2) : && section.data
      const topKeys = Object.keys(section.data).map(function(key) {
        const cleanName = key.replace(' [completed]', '');
        const notes = section.data[key].map(function(item) { return item.note; }).filter(function(n) { return n !== null; });
        const avg = notes.length ? (notes.reduce(function(a, b) { return a + b; }, 0) / notes.length).toFixed(1) : '-';
        return { name: cleanName, count: section.data[key].length, avg: avg };
      }).sort(function(a, b) { return b.count - a.count; }).slice(0, 3);

      if (topKeys.length > 0) {
        const topDiv = document.createElement('div');
        topDiv.className = 'stats-top';
        topKeys.forEach(function(item, i) {
          const topItem = document.createElement('div');
          topItem.className = 'stats-top-item';
          const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1);
          topItem.innerHTML = '<span class="stats-top-rank">' + medal + '</span><span class="stats-top-name">' + escapeHtml(item.name) + '</span><span class="stats-top-info">' + item.count + ' · moy. ' + item.avg + '</span>'; // v34 (A2)
          topDiv.appendChild(topItem);
        });
        mainFlex.appendChild(topDiv); // On met le Top 3 dans la boîte flex, à droite
      }
    }

    sectionDiv.appendChild(mainFlex);
    container.appendChild(sectionDiv);
  });
}

// ── Lecteur MP3 ──
// v32 (A6) : var→const/let (zone musique, item parked « var musique » à échéance)
let currentTrack = 0;
let isPlaying = false;
let playRequest = 0;
const audio = document.getElementById('player-audio');
const playerBar = document.getElementById('player-bar');

function syncPlayerAccessibility() {
  const btn = document.getElementById('player-play');
  btn.setAttribute('aria-label', isPlaying ? 'mettre en pause' : 'lancer la lecture');
  btn.setAttribute('aria-pressed', String(isPlaying));
  const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
  playerBar.setAttribute('aria-disabled', String(!duration));
  playerBar.setAttribute('aria-valuemax', String(duration));
  playerBar.setAttribute('aria-valuenow', String(duration ? Math.min(duration, audio.currentTime) : 0));
  playerBar.setAttribute('aria-valuetext', duration ? formatTime(audio.currentTime) + ' sur ' + formatTime(duration) : 'durée indisponible');
}

['play', 'pause', 'ended', 'error'].forEach(function(event) {
  audio.addEventListener(event, function() {
    isPlaying = !audio.paused && !audio.ended && !audio.error;
    const btn = document.getElementById('player-play');
    btn.textContent = isPlaying ? '❚❚' : '▶';
    btn.classList.toggle('playing', isPlaying);
    syncPlayerAccessibility();
  });
});
['timeupdate', 'loadedmetadata', 'durationchange', 'emptied'].forEach(function(event) {
  audio.addEventListener(event, syncPlayerAccessibility);
});

playerBar.addEventListener('keydown', function(e) {
  const steps = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -10, PageUp: 10 };
  if (!(e.key in steps) && e.key !== 'Home' && e.key !== 'End') return;
  e.preventDefault();
  if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
  audio.currentTime = e.key === 'Home' ? 0 : e.key === 'End' ? audio.duration : Math.max(0, Math.min(audio.duration, audio.currentTime + steps[e.key]));
  syncPlayerAccessibility();
});

function loadTrack(index) {
  if (typeof playerTracks === 'undefined' || playerTracks.length === 0) return;
  playRequest++;
  currentTrack = index;
  const track = playerTracks[currentTrack];
  audio.src = track.file;
  document.querySelector('.player-title').textContent = track.title;
  document.querySelector('.player-artist').textContent = track.artiste;
  document.getElementById('player-bar-fill').style.width = '0%';
  document.getElementById('player-time-current').textContent = '0:00';
  document.getElementById('player-time-total').textContent = '0:00';
  document.querySelector('.player-btn-play').textContent = '▶';
  document.querySelector('.player-btn-play').classList.remove('playing');
  isPlaying = false;
  syncPlayerAccessibility();
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m + ':' + (s < 10 ? '0' : '') + s;
}

audio.addEventListener('timeupdate', function() {
  if (audio.duration) {
    const pct = (audio.currentTime / audio.duration) * 100;
    document.getElementById('player-bar-fill').style.width = pct + '%';
    document.getElementById('player-time-current').textContent = formatTime(audio.currentTime);
    document.getElementById('player-time-total').textContent = formatTime(audio.duration);
  }
});

// Lance la lecture en absorbant les rejets de promesse (fichier manquant, politique autoplay…)
// sinon chaque échec de play() génère une erreur "Unhandled rejection" dans la console
function safePlay() {
  const request = ++playRequest;
  const p = audio.play();
  if (p && p.catch) {
    p.catch(function() {
      if (request !== playRequest) return;
      isPlaying = false;
      const btn = document.querySelector('.player-btn-play');
      if (btn) { btn.textContent = '▶'; btn.classList.remove('playing'); }
      syncPlayerAccessibility();
    });
  }
}

audio.addEventListener('ended', function() {
  if (typeof playerTracks === 'undefined' || playerTracks.length === 0) return;
  if (currentTrack < playerTracks.length - 1) {
    loadTrack(currentTrack + 1);
    safePlay();
    isPlaying = true;
    document.querySelector('.player-btn-play').textContent = '❚❚';
    document.querySelector('.player-btn-play').classList.add('playing');
  } else {
    isPlaying = false;
    document.querySelector('.player-btn-play').textContent = '▶';
    document.querySelector('.player-btn-play').classList.remove('playing');
    document.getElementById('player-bar-fill').style.width = '0%';
  }
});

document.getElementById('player-play').addEventListener('click', function() {
  if (typeof playerTracks === 'undefined' || playerTracks.length === 0) return;
  if (isPlaying) {
    playRequest++;
    audio.pause();
    isPlaying = false;
    this.textContent = '▶';
    this.classList.remove('playing');
  } else {
    if (audio.src === '') loadTrack(0);
    safePlay();
    isPlaying = true;
    this.textContent = '❚❚';
    this.classList.add('playing');
  }
  syncPlayerAccessibility();
});

document.getElementById('player-prev').addEventListener('click', function() {
  if (typeof playerTracks === 'undefined' || playerTracks.length === 0) return;
  let idx = currentTrack - 1;
  if (idx < 0) idx = playerTracks.length - 1;
  const resume = isPlaying;
  loadTrack(idx);
  if (resume) document.getElementById('player-play').click();
});

document.getElementById('player-next').addEventListener('click', function() {
  if (typeof playerTracks === 'undefined' || playerTracks.length === 0) return;
  let idx = currentTrack + 1;
  if (idx >= playerTracks.length) idx = 0;
  const resume = isPlaying;
  loadTrack(idx);
  if (resume) document.getElementById('player-play').click();
});

document.getElementById('player-bar').addEventListener('click', function(e) {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    const rect = this.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.currentTime = pct * audio.duration;
    syncPlayerAccessibility();
  }
});

if (typeof playerTracks !== 'undefined' && playerTracks.length > 0) loadTrack(0);

document.getElementById('toggle-tags-btn').addEventListener('click', function() { tagsExpanded = !tagsExpanded; renderAnimeTags(); });
document.getElementById('search-anime').addEventListener('input', function() { animeDisplayed = 0; applyAnimeFilter(); collectionScroll.reset('anime'); });
document.getElementById('load-more-anime').addEventListener('click', renderAnimeBatch);
document.getElementById('search-manga').addEventListener('input', function() { renderManga(); collectionScroll.reset('manga'); });

// ── RÉDUIRE LES CRÉATEURS (Écouteur global) ──
document.addEventListener('click', function(e) {
  // Si on clique sur le titre d'un créateur (ou un enfant comme le badge)
  const header = e.target.closest('h2.creator-toggle');
  if (!header) return;

  // On cherche tous les éléments qui suivent le titre jusqu'au prochain titre
  let sibling = header.nextElementSibling;
  while (sibling && sibling.tagName !== 'H2') {
    if (sibling.classList.contains('books') || sibling.classList.contains('show-average')) {
      sibling.classList.toggle('hidden-books');
    }
    sibling = sibling.nextElementSibling;
  }
  
  // On fait tourner la flèche
  header.classList.toggle('collapsed-creator');
  header.setAttribute('aria-expanded', header.classList.contains('collapsed-creator') ? 'false' : 'true');
});

// Repli/dépli des créateurs au clavier (Entrée ou Espace) — même comportement qu'au clic
// v36 (C1) : vise aussi les catégories du bilan (recap-cat-toggle)
document.addEventListener('keydown', function(e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const header = e.target.closest('h2.creator-toggle, h2.recap-cat-toggle');
  if (!header) return;
  e.preventDefault();
  header.click();
});

// ── v36 (C1) : Replier/déplier les catégories du bilan (écouteur global) ──
// Même mécanique que les créateurs : on bascule .hidden-books sur la grille
// qui suit le titre, la flèche tourne, aria-expanded suit. Uniquement la
// grille (pas de moyenne show-average dans le bilan).
document.addEventListener('click', function(e) {
  const header = e.target.closest('h2.recap-cat-toggle');
  if (!header) return;
  const grid = header.nextElementSibling;
  if (grid && grid.classList.contains('books')) grid.classList.toggle('hidden-books');
  const closed = header.classList.toggle('recap-cat-closed');
  header.setAttribute('aria-expanded', closed ? 'false' : 'true');
});

// ── Remplir "En ce moment" sur la page À propos ──
function renderCurrently() {
  var list = document.getElementById('currently-list');
  if (!list) return;
  list.innerHTML = '';

  var current = {
    livre: null, film: null, série: null, 
    anime: null, manga: null, jeu: null, musique: null
  };
  var labels = {
    livre: 'lecture', film: 'film', série: 'série', 
    anime: 'anime', manga: 'manga', jeu: 'jeu', musique: 'musique'
  };

  // On parcourt le journal à l'envers (du plus récent au plus ancien)
  for (var i = journal.length - 1; i >= 0; i--) {
    var entry = journal[i];
    // Si c'est "en cours" et qu'on n'a pas encore trouvé ce type de média
    if (entry.status === 'en cours' && current[entry.t] === null) {
      current[entry.t] = entry.title;
    }
  }

  var hasContent = false;
  for (var cat in current) {
    if (current[cat]) {
      hasContent = true;
      var li = document.createElement('li');
      // v36 (V1) : gabarit structuré étiquette + titre (échappé, motif v28) —
      // la présentation graphique est refaite côté CSS, le contenu est inchangé.
      li.innerHTML = '<span class="cur-label">' + labels[cat] + '</span><span class="cur-work">' + escapeHtml(current[cat]) + '</span>';
      list.appendChild(li);
    }
  }

  if (!hasContent) {
    list.innerHTML = '<li><span class="cur-label">actuellement</span><span class="cur-work">rien en cours pour le moment</span></li>';
  }
}

// ── RECHERCHE GLOBALE (palette Ctrl+K) ──
// Palette centrée ouverte par Ctrl+K / ⌘K, l'input de la sidebar ou un bouton loupe (mobile).
// Moteur : ET multi-mots insensible accents/casse, score préfixe > début de mot > sous-chaîne,
// créateurs favorisés (règle historique), surlignage des fragments, limite par catégorie.
(function() {
  const palette = document.getElementById('search-palette');
  const input = document.getElementById('palette-input');
  const results = document.getElementById('palette-results');
  const trigger = document.getElementById('global-search');
  const mobileBtn = document.getElementById('search-toggle');
  if (!palette || !input || !results || !trigger) return;

  const typeColors = {
    'Livre': "#ef5350", 'Film': "#42A5F5", 'Série': "#26A69A",
    'Jeu': "#66BB6A", 'Musique': "#AB47BC", 'Anime': "#EC407A", 'Manga': "#FF7043"
  };
  const pageMap = {
    'Livre': { page: 'bibliographie', input: 'search-biblio' },
    'Film': { page: 'ecrans', input: 'search-ecrans' },
    'Série': { page: 'ecrans', input: 'search-ecrans' },
    'Jeu': { page: 'jeux', input: 'search-jeux' },
    'Musique': { page: 'musique', input: 'search-musique' },
    'Anime': { page: 'anime', input: 'search-anime' },
    'Manga': { page: 'manga', input: 'search-manga' }
  };
  const MAX_PAR_CATEGORIE = { creator: 3, oeuvre: 6 };
  const MAX_TOTAL = 40;

  let items = [];       // éléments .gs-item affichés (navigation clavier)
  let selIndex = -1;
  let lastMatches = [];
  let candidats = null; // cache : listes aplaties en candidats de recherche

  const norm = function(str) { return (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };

  // Normalise en conservant la correspondance vers les indices d'origine (pour le surlignage)
  function normMap(str) {
    const src = String(str || '');
    let out = '', map = [], ends = [];
    // Intervalles UTF-16 dans l'original, accent précomposé ou décomposé compris.
    for (const match of src.matchAll(/.[\u0300-\u036f]*/gsu)) {
      const chunk = match[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      out += chunk;
      for (let i = 0; i < chunk.length; i++) {
        map.push(match.index);
        ends.push(match.index + match[0].length);
      }
    }
    return { s: out.toLowerCase(), map: map, ends: ends };
  }

  // Entoure de <mark> chaque fragment qui matche un token (indices remappés sur la chaîne d'origine)
  function highlight(text, tokens) {
    const src = String(text || '');
    const nm = normMap(src);
    const ranges = [];
    tokens.forEach(function(tk) {
      let from = 0, idx;
      while ((idx = nm.s.indexOf(tk, from)) !== -1) {
        const s = nm.map[idx], e = nm.ends[idx + tk.length - 1];
        if (s !== undefined && e !== undefined) ranges.push([s, e]);
        from = idx + 1;
      }
    });
    if (!ranges.length) return escapeHtml(src);
    ranges.sort(function(a, b) { return a[0] - b[0]; });
    const merged = [ranges[0]];
    for (let i = 1; i < ranges.length; i++) {
      const last = merged[merged.length - 1];
      if (ranges[i][0] <= last[1]) last[1] = Math.max(last[1], ranges[i][1]);
      else merged.push(ranges[i]);
    }
    let out = '', pos = 0;
    merged.forEach(function(r) {
      out += escapeHtml(src.slice(pos, r[0])) + '<mark>' + escapeHtml(src.slice(r[0], r[1])) + '</mark>';
      pos = r[1];
    });
    return out + escapeHtml(src.slice(pos));
  }

  // Aplatit les 7 listes en candidats {cat, title, sub, isCreator, creator, item}
  function collectCandidats() {
    const cands = [];
    function scanGrouped(data, catName, creatorLabel) {
      if (!data) return;
      Object.keys(data).forEach(function(key) {
        const cleanKey = key.replace(' [completed]', '');
        cands.push({ cat: catName, title: cleanKey, sub: creatorLabel + ' · ' + data[key].length + ' œuvres', isCreator: true, creator: '' });
        data[key].forEach(function(item) {
          cands.push({ cat: catName, title: item.title, sub: cleanKey, isCreator: false, creator: cleanKey, item: item });
        });
      });
    }
    function scanFlat(data, catName) {
      if (!data) return;
      (Array.isArray(data) ? data : []).forEach(function(item) {
        cands.push({ cat: catName, title: item.title, sub: '', isCreator: false, creator: '', item: item });
      });
    }
    if (typeof books !== 'undefined') scanGrouped(books, 'Livre', 'Auteur');
    if (typeof films !== 'undefined') scanGrouped(films, 'Film', 'Réalisateur');
    if (typeof series !== 'undefined') scanGrouped(series, 'Série', 'Série');
    if (typeof games !== 'undefined' && games.length) scanFlat(games, 'Jeu');
    if (typeof musique !== 'undefined') scanGrouped(musique, 'Musique', 'Artiste');
    if (typeof animeList !== 'undefined') scanFlat(animeList, 'Anime');
    if (typeof mangaData !== 'undefined') scanGrouped(mangaData, 'Manga', 'Auteur');
    return cands;
  }

  // -1 = ne matche pas, sinon score (chaque token doit matcher titre OU créateur)
  function scoreCandidat(m, tokens) {
    const t = norm(m.title);
    const c = m.isCreator ? '' : norm(m.creator);
    let score = 0;
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      const ti = t.indexOf(tk), ci = c ? c.indexOf(tk) : -1;
      if (ti === -1 && ci === -1) return -1;
      let best = 0;
      if (ti !== -1) {
        if (ti === 0) best = 60;                                   // préfixe du titre
        else if (/[^a-z0-9]/.test(t.charAt(ti - 1))) best = 35;    // début de mot
        else best = 10;                                            // sous-chaîne
      }
      if (ci !== -1) best = Math.max(best, 20);                    // match créateur
      score += best;
    }
    if (t === tokens.join(' ')) score += 300;                      // titre exact
    return score;
  }

  function coverOf(m) {
    if (!m.item) return '';
    if (m.cat === 'Anime' && m.item.id) return coverSrc('anime', m.item.id, m.item.title, m.item.img);
    if (m.cat === 'Manga' && m.item.id) return coverSrc('manga', m.item.id, m.item.title, m.item.img);
    return m.item.cover || '';
  }

  function showHint(html) {
    items = []; selIndex = -1; lastMatches = [];
    results.innerHTML = '<div class="search-palette-hint">' + html + '</div>';
  }

  function runSearch(qRaw) {
    const tokens = norm(qRaw).split(/\s+/).filter(Boolean);
    if (!tokens.length) { showHint('commence à taper pour chercher dans toutes les listes…'); return; }
    if (!candidats) candidats = collectCandidats();

    const scored = [];
    candidats.forEach(function(m) {
      const s = scoreCandidat(m, tokens);
      if (s > 0) scored.push({ m: m, s: s });
    });
    scored.sort(function(a, b) {
      if (a.m.isCreator !== b.m.isCreator) return a.m.isCreator ? -1 : 1; // créateurs en haut (règle historique)
      if (b.s !== a.s) return b.s - a.s;
      if (a.m.title.length !== b.m.title.length) return a.m.title.length - b.m.title.length;
      return a.m.title.localeCompare(b.m.title);
    });

    // limite par catégorie pour que toutes les familles restent visibles
    const parCat = {}, final = [];
    for (let i = 0; i < scored.length && final.length < MAX_TOTAL; i++) {
      const m = scored[i].m;
      const cap = m.isCreator ? MAX_PAR_CATEGORIE.creator : MAX_PAR_CATEGORIE.oeuvre;
      parCat[m.cat] = parCat[m.cat] || 0;
      if (parCat[m.cat] >= cap) continue;
      parCat[m.cat]++;
      final.push(m);
    }

    // rendu
    items = []; selIndex = -1; lastMatches = final;
    results.innerHTML = '';
    if (!final.length) {
      results.innerHTML = '<div class="search-palette-hint">aucun résultat pour « ' + escapeHtml(qRaw) + ' »</div>';
      return;
    }
    const frag = document.createDocumentFragment();
    final.forEach(function(m, i) {
      const el = document.createElement('div');
      el.className = 'gs-item';
      el.style.cursor = 'pointer';
      const dot = '<span class="popup-type-dot" style="background:' + typeColors[m.cat] + '; margin-right:0; flex-shrink:0;"></span>';
      let imgHtml;
      if (m.isCreator) {
        imgHtml = '<div class="gs-creator-avatar"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg></div>';
      } else {
        const cov = coverOf(m);
        imgHtml = cov ? '<img src="' + escapeHtml(cov) + '" alt="" onerror="coverImgFallback(this)">' : '<div style="width:32px;height:48px;background:var(--border-color);border-radius:3px;flex-shrink:0;"></div>';
      }
      const subHtml = m.isCreator ? escapeHtml(m.sub) : escapeHtml(m.cat.toLowerCase() + (m.sub ? ' · ' + m.sub : ''));
      el.innerHTML = dot + imgHtml + '<div class="gs-item-info"><div class="gs-item-title">' + highlight(m.title, tokens) + '</div><div class="gs-item-sub">' + subHtml + '</div></div>';
      el.addEventListener('click', function() { openResult(m); });
      el.addEventListener('mousemove', function() { select(i); });
      frag.appendChild(el);
      items.push(el);
    });
    results.appendChild(frag);
  }

  function select(i) {
    if (!items.length) return;
    if (selIndex >= 0 && items[selIndex]) items[selIndex].classList.remove('selected');
    selIndex = i;
    items[selIndex].classList.add('selected');
    items[selIndex].scrollIntoView({ block: 'nearest' });
  }

  function openResult(m) {
    closePalette();
    navigateTo(pageMap[m.cat].page);
    // Page Écrans : bascule sur la bonne sous-page (films ou séries)
    if (m.cat === 'Film' || m.cat === 'Série') {
      const targetSub = (m.cat === 'Série') ? 'series' : 'films';
      const activeSub = document.querySelector('.sub-nav-link.active');
      if (!activeSub || activeSub.dataset.subpage !== targetSub) {
        const subLink = document.querySelector('.sub-nav-link[data-subpage="' + targetSub + '"]');
        if (subLink) subLink.click();
      }
    }
    const localInput = document.getElementById(pageMap[m.cat].input);
    if (localInput) {
      localInput.value = m.title;
      localInput.dispatchEvent(new Event('input'));
    }
  }

  function openPalette() {
    focusDialog(palette);
    palette.classList.add('open');
    if (mobileBtn) mobileBtn.setAttribute('aria-expanded', 'true');
    input.value = '';
    showHint('commence à taper pour chercher dans toutes les listes…');
    input.focus();
  }
  function closePalette() {
    palette.classList.remove('open');
    if (mobileBtn) mobileBtn.setAttribute('aria-expanded', 'false');
    input.blur();
    restoreDialogFocus(palette);
  }

  // Déclencheurs
  trigger.addEventListener('click', openPalette);
  if (mobileBtn) mobileBtn.addEventListener('click', openPalette);
  const closeButton = document.getElementById('palette-close');
  if (closeButton) closeButton.addEventListener('click', closePalette);
  palette.addEventListener('click', function(e) { if (e.target === palette) closePalette(); });

  // Raccourcis clavier globaux : Ctrl+K / ⌘K ouvre, Échap ferme
  document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
      e.preventDefault();
      if (monthPicker.open || recapCompareDialog.open) return;
      if (palette.classList.contains('open')) input.focus(); else openPalette();
    } else if (e.key === 'Escape' && palette.classList.contains('open')) {
      closePalette();
    }
  });

  // Clavier dans la palette : ↑ ↓ naviguent, Entrée ouvre
  input.addEventListener('keydown', function(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (items.length) select((selIndex + 1) % items.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (items.length) select((selIndex - 1 + items.length) % items.length); }
    else if (e.key === 'Enter') { e.preventDefault(); if (selIndex >= 0 && items[selIndex]) items[selIndex].click(); }
  });

  // Recherche à la frappe (léger debounce)
  let searchTimer;
  input.addEventListener('input', function() {
    clearTimeout(searchTimer);
    const v = input.value;
    searchTimer = setTimeout(function() { runSearch(v); }, 120);
  });
})();

// ── PWA : enregistrement du service worker ──
// (uniquement en contexte sécurisé : https en production, localhost en test local)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('sw.js').catch(function() {
      /* en cas d'échec (fichier absent, vieux navigateur…), le site fonctionne comme avant */
    });
  });
}
/* ═══════════════════════════════════════════════════════════════
   Carte Wrapped — l'année en image partageable (chantier 13, v19)
   ─────────────────────────────────────────────────────────────
   Bouton « carte à partager » dans le bilan → canvas 4:5 (1080×
   1350, export 2×) dessiné à la main : avatar + wordmark, année
   héros, œuvres terminées, heatmap, 3 coups de cœur 5/5 (tirage
   aléatoire à chaque génération, variété d'étagère, floutés
   écartés), signature perruche. Switch jour/nuit dans la modale,
   export PNG local (zéro dépendance, zéro requête externe).
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var W = 1080, H = 1440, SCALE = 2;

  var WRAPPED_MODES = {
    jour: {
      bg: '#f4f1ea', ink: '#2b2b2b', secondary: 'rgba(43,43,43,.68)',
      faint: 'rgba(43,43,43,.30)', filet: 'rgba(43,43,43,.40)', filetSoft: 'rgba(43,43,43,.18)',
      hm: ['rgba(43,91,158,.10)', 'rgba(43,91,158,.28)', 'rgba(43,91,158,.48)', 'rgba(43,91,158,.68)', 'rgba(43,91,158,.92)'],
      hmOff: 'rgba(43,43,43,.05)', accent: '#b8860b'
    },
    nuit: {
      bg: '#121212', ink: '#e0e0e0', secondary: 'rgba(224,224,224,.62)',
      faint: 'rgba(224,224,224,.32)', filet: 'rgba(224,224,224,.36)', filetSoft: 'rgba(224,224,224,.16)',
      hm: ['rgba(123,170,247,.12)', 'rgba(123,170,247,.30)', 'rgba(123,170,247,.50)', 'rgba(123,170,247,.70)', 'rgba(123,170,247,.95)'],
      hmOff: 'rgba(224,224,224,.06)', accent: '#f5c542'
    }
  };

  /* Signature : la perruche du site (géométrie des cages/perchoir — ellipse
     corps, ventre, aile, tête ronde, œil, bec orange, pattes) posée sur sa
     branche. v36 (W3) : remplace le gabarit abstrait illisible — couleurs
     Pistachio, l'identité visuelle du site, lisibles sur les deux ambiances. */
  function budgieURI() {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 8 84 90">' +
      '<path d="M12,90 Q50,81 88,87" fill="none" stroke="#8d6748" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="63" rx="22" ry="27" fill="#66BB6A"/>' +
      '<ellipse cx="50" cy="71" rx="13" ry="16" fill="#A5D6A7"/>' +
      '<path d="M28,54 Q40,49 35,79 Q40,74 45,74 Q42,59 28,54Z" fill="#43A047"/>' +
      '<circle cx="50" cy="34" r="18" fill="#66BB6A"/>' +
      '<circle cx="55" cy="31" r="3" fill="#333"/>' +
      '<polygon points="64,37 58,43 70,43" fill="#FF9800"/>' +
      '<rect x="42" y="86" width="4.5" height="7" rx="2.2" fill="#43A047"/>' +
      '<rect x="53.5" y="86" width="4.5" height="7" rx="2.2" fill="#43A047"/>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function loadImg(src) {
    return new Promise(function (res) {
      if (!src) { res(null); return; }
      var im = new Image();
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; res(null); } }, 6000);
      im.onload = function () { if (!done) { done = true; clearTimeout(t); res(im); } };
      im.onerror = function () { if (!done) { done = true; clearTimeout(t); res(null); } };
      im.src = src;
    });
  }

  function wrappedFonts() {
    var l = [];
    try { l.push(document.fonts.load('700 92px "Space Grotesk"')); } catch (e) {}
    try { l.push(document.fonts.load('500 31px "Space Grotesk"')); } catch (e) {}
    try { l.push(document.fonts.load('500 25px "Space Grotesk"')); } catch (e) {}
    try { l.push(document.fonts.load('170px "IM Fell English"')); } catch (e) {}
    try { l.push(document.fonts.load('italic 28px "IM Fell English"')); } catch (e) {}
    return Promise.all(l).catch(function () {});
  }

  // Tirage par emplacement : les choix verrouillés restent en place, sans doublons.
  function wrappedPick(favorites, previous = [], locks = new Set()) {
    const pool = favorites.slice(), oldKeys = new Set(previous.map(w => w.key));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const size = Math.min(3, pool.length), picks = new Array(size), used = new Set();
    for (let i = 0; i < size; i++) {
      const old = previous[i], match = old && locks.has(old.key) && pool.find(w => w.key === old.key);
      if (match && !used.has(match.key)) { picks[i] = match; used.add(match.key); }
    }
    const available = pool.filter(w => !used.has(w.key));
    // Privilégier les nouveaux choix, compléter avec les anciens si nécessaire.
    const order = available.filter(w => !oldKeys.has(w.key)).concat(available.filter(w => oldKeys.has(w.key)));
    for (let i = 0; i < size; i++) if (!picks[i]) { picks[i] = order.find(w => !used.has(w.key)); used.add(picks[i].key); }
    if (picks.length === 3 && picks.every(w => w.t === picks[0].t)) {
      const alt = order.find(w => !used.has(w.key) && w.t !== picks[0].t);
      const swap = picks.map((w, i) => locks.has(w.key) ? -1 : i).filter(i => i >= 0).pop();
      if (alt && swap !== undefined) picks[swap] = alt;
    }
    return picks;
  }

  function wrappedCollect(yearStr, previous, locks) {
    var report = analyzeAnnualJournal(yearStr);
    var yearEntries = report.yearEntries, finished = report.finished, ongoing = report.ongoing, categories = report.categories;
    if (!yearEntries.length) return null;

    var totalFinished = categories.reduce(function (n, t) { return n + finished[t].length; }, 0);
    var totalOngoing = categories.reduce(function (n, t) { return n + ongoing[t].length; }, 0);
    var detail = categories.map(function (t) { return finished[t]; }).filter(function (a) { return a.length > 0; })
      .map(function (arr) { return arr.length + ' ' + (arr.length > 1 ? (RECAP_PLURAL[arr[0].t] || arr[0].t + 's') : arr[0].t); }).join('  ·  ');

    /* heatmap : mêmes paliers que le bilan */
    var counts = {};
    yearEntries.forEach(function (e) { counts[e.d] = (counts[e.d] || 0) + 1; });
    var start = Date.UTC(+yearStr, 0, 1);
    var totalDays = Math.round((Date.UTC(+yearStr + 1, 0, 1) - start) / 86400000);
    var offset = (new Date(start).getUTCDay() + 6) % 7;
    var weeks = Math.ceil((offset + totalDays) / 7);
    var cells = [];
    for (var wI = 0; wI < weeks; wI++) {
      for (var dI = 0; dI < 7; dI++) {
        var di = wI * 7 + dI - offset;
        if (di < 0 || di >= totalDays) { cells.push(-1); continue; }
        var c = counts[new Date(start + di * 86400000).toISOString().slice(0, 10)] || 0;
        cells.push(c >= 7 ? 4 : c >= 4 ? 3 : c >= 2 ? 2 : c >= 1 ? 1 : 0);
      }
    }
    var MONTHS = ['jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'août', 'sep', 'oct', 'nov', 'déc'];
    var monthLabels = new Array(weeks).fill('');
    for (var m = 0; m < 12; m++) {
      var w2 = Math.floor(((Date.UTC(+yearStr, m, 1) - start) / 86400000 + offset) / 7);
      if (monthLabels[w2] === '') monthLabels[w2] = MONTHS[m];
    }

    /* coups de cœur 5/5 — hors couvertures floutées (carte publique) */
    const keys = new Map(Object.entries(report.works).map(([key, work]) => [work, key]));
    const favs = report.favorites.filter(w => !w.blur).map(w => ({ ...w, key: keys.get(w) }));
    const picks = wrappedPick(favs, previous, locks);

    /* v36 (W2) : les compteurs de progression (épisodes vus, chapitres lus)
       quittent la carte — la ligne de signature ne garde que le « encore en
       cours », qui n'est pas un compteur de progression. */
    var stats = [];
    var datedRevisits = categories.reduce(function(n,t) { return n + report.precision[t].revisit; },0);
    if (datedRevisits) stats.push(datedRevisits + ' revisite' + (datedRevisits > 1 ? 's' : '') + ' datée' + (datedRevisits > 1 ? 's' : ''));
    if (totalOngoing > 0) stats.push(totalOngoing + ' œuvre' + (totalOngoing > 1 ? 's' : '') + ' encore en cours');

    return { year: yearStr, totalFinished: totalFinished, detail: detail, cells: cells, weeks: weeks,
             monthLabels: monthLabels, picks: picks, eligibleCount: favs.length, stats: stats.slice(0, 2) };
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitDraw(ctx, img, x, y, w, h, r) {
    ctx.save();
    rr(ctx, x, y, w, h, r); ctx.clip();
    if (img) {
      var ir = img.width / img.height, tr = w / h, dw, dh;
      if (ir > tr) { dh = h; dw = h * ir; } else { dw = w; dh = w / ir; }
      ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = 'rgba(128,118,100,.18)';
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  function wrappedFavoriteLayout(count) {
    const width = 280, gap = 24, y = 898;
    const start = (W - count * width - (count - 1) * gap) / 2;
    return Array.from({length: count}, (_, i) => ({ x: start + i * (width + gap), y, width }));
  }

  // Retour à la ligne sur des mots, puis sur caractères si nécessaire. Au plus trois lignes,
  // sans réduire les caractères jusqu’à les rendre illisibles sur le PNG partagé.
  function wrappedTitleLines(ctx, title, width) {
    let remaining = String(title || '').trim().replace(/\s+/gu, ' ');
    const lines = [];
    while (remaining && lines.length < 3) {
      if (ctx.measureText(remaining).width <= width) { lines.push(remaining); break; }
      const last = lines.length === 2, units = Array.from(remaining);
      const suffix = last ? '…' : '';
      let low = 1, high = units.length - 1, count = 0;
      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        if (ctx.measureText(units.slice(0, mid).join('') + suffix).width <= width) {
          count = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
      if (!count) { lines.push('…'); break; }
      let fits = units.slice(0, count).join('');
      const space = fits.lastIndexOf(' ');
      if (!last && space > 0) { count = Array.from(fits.slice(0, space)).length; fits = units.slice(0, count).join(''); }
      lines.push(fits.trimEnd() + suffix);
      if (last) break;
      remaining = units.slice(count).join('').trimStart();
    }
    return lines;
  }

  function drawWrapped(canvas, data, mode, imgs) {
    var P = WRAPPED_MODES[mode];
    var hasFavs = data.picks.length > 0;
    // Sans couvertures, répartir les blocs sur la même carte au lieu de réserver leur emplacement.
    var heroOffset = hasFavs ? 0 : 44;
    var activityOffset = hasFavs ? 0 : 130;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';

    /* fond + double filet */
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = P.filet; ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, W - 60, H - 60);
    ctx.strokeStyle = P.filetSoft; ctx.lineWidth = 1;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    /* ── en-tête : avatar rond + wordmark ── */
    var ax = 98, ay = 100, ar = 38;
    ctx.save();
    ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.clip();
    if (imgs.avatar) {
      var im = imgs.avatar, ir = im.width / im.height, dw, dh;
      if (ir > 1) { dh = ar * 2; dw = dh * ir; } else { dw = ar * 2; dh = dw / ir; }
      ctx.drawImage(im, ax - dw / 2, ay - dh / 2, dw, dh);
    } else {
      ctx.fillStyle = P.faint; ctx.fillRect(ax - ar, ay - ar, ar * 2, ar * 2);
      ctx.fillStyle = P.bg; ctx.font = '44px "IM Fell English"';
      ctx.textAlign = 'center'; ctx.fillText('S', ax, ay + 16);
    }
    ctx.restore();
    ctx.strokeStyle = P.filet; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = P.filetSoft; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(ax, ay, ar + 8, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = P.secondary;
    ctx.font = '500 21px "Space Grotesk"';
    try { ctx.letterSpacing = '7px'; } catch (e) {}
    ctx.textAlign = 'right';
    ctx.fillText('SLIDOU.ME', W - 74, 108);
    try { ctx.letterSpacing = '0px'; } catch (e) {}

    /* ── année héros ── */
    ctx.fillStyle = P.ink;
    ctx.font = '170px "IM Fell English"';
    ctx.textAlign = 'center';
    ctx.fillStyle = P.secondary;
    ctx.font = '500 21px "Space Grotesk", sans-serif'; ctx.fillText('BILAN CULTUREL', W / 2, 224 + heroOffset);
    ctx.fillStyle = P.ink; ctx.font = '170px "IM Fell English"';
    const yearWidth = ctx.measureText(data.year + '.').width;
    ctx.fillText(data.year, W / 2 - ctx.measureText('.').width / 2, 366 + heroOffset);
    ctx.fillStyle = P.hm[4]; ctx.textAlign = 'left'; ctx.fillText('.', (W-yearWidth)/2+ctx.measureText(data.year).width,366 + heroOffset);ctx.textAlign='center';ctx.fillStyle=P.ink;

    /* ── œuvres terminées ── */
    ctx.font = '700 92px "Space Grotesk"';
    ctx.fillText(String(data.totalFinished), W / 2, 478 + heroOffset);
    ctx.fillStyle = P.secondary;
    ctx.font = '500 24px "Space Grotesk"';
    try { ctx.letterSpacing = '4px'; } catch (e) {}
    ctx.fillText('ŒUVRES TERMINÉES', W / 2, 522 + heroOffset);
    try { ctx.letterSpacing = '0px'; } catch (e) {}
    if (data.detail) {
      var fs = 25;
      ctx.font = fs + 'px "Space Grotesk"';
      while (ctx.measureText(data.detail).width > 920 && fs > 16) { fs--; ctx.font = fs + 'px "Space Grotesk"'; }
      ctx.fillText(data.detail, W / 2, 568 + heroOffset, 920);
    }

    /* ── heatmap ── */
    ctx.fillStyle = P.secondary;
    ctx.font = '500 23px "Space Grotesk", sans-serif';
    try { ctx.letterSpacing = '5px'; } catch (e) {}
    ctx.fillText("ACTIVITÉ DE L'ANNÉE", W / 2, 640 + activityOffset);
    try { ctx.letterSpacing = '0px'; } catch (e) {}
    var cw = 11.5, gap = 3.4, step = cw + gap;
    var gw = data.weeks * step - gap;
    var x0 = (W - gw) / 2, gy = 700 + activityOffset;
    var rowStep = hasFavs ? step : 26;
    ctx.font = '18px "Space Grotesk", sans-serif';
    ctx.fillStyle = P.secondary;
    ctx.textAlign = 'left';
    for (var wI = 0; wI < data.weeks; wI++) {
      if (data.monthLabels[wI]) ctx.fillText(data.monthLabels[wI], x0 + wI * step, gy - 14);
    }
    for (var i = 0; i < data.cells.length; i++) {
      var lvl = data.cells[i];
      if (lvl < 0) continue;
      var cx = x0 + Math.floor(i / 7) * step, cy = gy + (i % 7) * rowStep;
      ctx.fillStyle = lvl === 0 ? P.hmOff : P.hm[lvl];
      rr(ctx, cx, cy, cw, cw, 3); ctx.fill();
    }

    /* ── coups de cœur ── */
    ctx.strokeStyle=P.filetSoft; ctx.lineWidth=1;
    var activityStart = hasFavs ? 600 : 698;
    var activityEnd = hasFavs ? 830 : 1030;
    ctx.beginPath();ctx.moveTo(90,activityStart);ctx.lineTo(W-90,activityStart);ctx.stroke();
    ctx.beginPath();ctx.moveTo(90,activityEnd);ctx.lineTo(W-90,activityEnd);ctx.stroke();
    var favTop = 878;
    if (hasFavs) {
      ctx.fillStyle = P.secondary;
      ctx.textAlign = 'center';
      ctx.font = '500 23px "Space Grotesk", sans-serif';
      try { ctx.letterSpacing = '5px'; } catch (e) {}
      ctx.fillText('COUPS DE CŒUR · 5/5', W / 2, favTop);
      try { ctx.letterSpacing = '0px'; } catch (e) {}
      const tiles = wrappedFavoriteLayout(data.picks.length);
      ctx.font = '500 31px "Space Grotesk", sans-serif';
      const titles = data.picks.map((pick, i) => wrappedTitleLines(ctx, pick.title, tiles[i].width - 8));
      const maxLines = Math.max(1, ...titles.map(lines => lines.length));
      const height = 228 - (maxLines - 1) * 21, lineHeight = 32;
      const firstBaseline = tiles[0].y + height + 34;
      const categoryBaseline = firstBaseline + (maxLines - 1) * lineHeight + 29;
      for (let f = 0; f < data.picks.length; f++) {
        const {x, y, width} = tiles[f];
        const cover = imgs.covers[f], center = x + width / 2;
        if (cover) { const k = Math.min(width / cover.width, height / cover.height); const dw = cover.width * k, dh = cover.height * k; ctx.drawImage(cover, center - dw / 2, y + (height - dh) / 2, dw, dh); }
        else { ctx.fillStyle = P.filetSoft; ctx.fillRect(center - 59, y, 118, height); }
        ctx.fillStyle = P.ink;
        ctx.font = '500 31px "Space Grotesk", sans-serif';
        const lines = titles[f], titleOffset = (maxLines - lines.length) * lineHeight / 2;
        lines.forEach((line, i) => ctx.fillText(line, center, firstBaseline + titleOffset + i * lineHeight));
        ctx.fillStyle = P.secondary;
        ctx.font = '500 25px "Space Grotesk", sans-serif';
        ctx.fillText(RECAP_LABELS[data.picks[f].t] || data.picks[f].t, center, categoryBaseline);
      }
    }

    /* ── stats signature ── */
    var sy = hasFavs ? 1265 : 1110;
    if (hasFavs) {
      ctx.strokeStyle=P.filetSoft;ctx.beginPath();ctx.moveTo(90,1224);ctx.lineTo(W-90,1224);ctx.stroke();
    }
    ctx.fillStyle = P.secondary;
    ctx.textAlign = 'center';
    for (var s = 0; s < data.stats.length; s++) {
      ctx.font = '500 27px "Space Grotesk"';
      ctx.fillText(data.stats[s], W / 2, sy + s * 32);
    }

    /* ── signature : perruche + devise ── */
    var dev = 'l\u2019antre culturelle';
    ctx.font = 'italic 28px "IM Fell English"';
    var tw = ctx.measureText(dev).width;
    var bh = 42, bw = bh * 84 / 90;
    var gtot = bw + 22 + tw;
    var gleft = W / 2 - gtot / 2;
    var signatureY = hasFavs ? 1368 : (data.stats.length ? 1280 : 1210);
    if (imgs.budgie) ctx.drawImage(imgs.budgie, gleft, signatureY + 4 - bh, bw, bh);
    ctx.fillStyle = P.secondary;
    ctx.textAlign = 'left';
    ctx.fillText(dev, gleft + bw + 22, signatureY);
  }

  /* ── modale ── */
  var refs = null, lastData = null, lastMode = null, generation = 0;
  let lockedPicks = new Set(), loadingWrapped = false;

  function ensureModal() {
    if (refs) return refs;
    var ov = document.createElement('div');
    ov.className = 'wrapped-overlay';
    /* v35 (P1) : aria-modal + labels en minuscules (motif calendar-popup/review-popup
       v27/v29) ; bouton d'ambiance avec aria-label (title seul avant). */
    ov.innerHTML =
      '<div class="wrapped-dialog" role="dialog" aria-modal="true" aria-label="carte wrapped">' +
        '<button class="wrapped-close" aria-label="fermer">×</button>' +
        '<div class="wrapped-stage"><canvas width="' + (W * SCALE) + '" height="' + (H * SCALE) + '"></canvas></div>' +
        '<div class="wrapped-actions">' +
          '<button class="wrapped-mode" title="changer d\u2019ambiance" aria-label="changer d\u2019ambiance">🌙</button>' +
          '<button class="wrapped-reroll" type="button" title="Relancer les coups de cœur non verrouillés">Relancer</button>' +
          '<button class="wrapped-dl">télécharger PNG</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    refs = { ov: ov, canvas: ov.querySelector('canvas'), mode: ov.querySelector('.wrapped-mode'), dl: ov.querySelector('.wrapped-dl'), reroll: ov.querySelector('.wrapped-reroll'), locks: [] };

    const stage = ov.querySelector('.wrapped-stage');
    for (let i = 0; i < 3; i++) {
      const lock = document.createElement('button');
      lock.type = 'button'; lock.className = 'wrapped-lock'; lock.hidden = true;
      lock.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path class="lock-closed" d="M8 10V7a4 4 0 0 1 8 0v3"/><path class="lock-open" d="M8 10V7a4 4 0 0 1 7.3-2.2"/></svg>';
      lock.addEventListener('click', () => {
        const pick = lastData && lastData.picks[i]; if (!pick) return;
        if (lockedPicks.has(pick.key)) lockedPicks.delete(pick.key); else lockedPicks.add(pick.key);
        syncWrappedControls();
      });
      stage.appendChild(lock); refs.locks.push(lock);
    }
    refs.reroll.addEventListener('click', () => {
      if (!lastData || loadingWrapped || refs.reroll.disabled) return;
      const data = wrappedCollect(lastData.year, lastData.picks, lockedPicks);
      if (data) renderWrappedData(data);
    });
    ov.addEventListener('click', function (e) { if (e.target === ov) closeWrapped(); });
    ov.querySelector('.wrapped-close').addEventListener('click', closeWrapped);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && refs && refs.ov.parentNode) closeWrapped();
    });
    refs.mode.addEventListener('click', function () {
      lastMode = lastMode === 'jour' ? 'nuit' : 'jour';
      refs.mode.textContent = lastMode === 'jour' ? '🌙' : '☀️';
      redraw();
    });
    refs.dl.addEventListener('click', function () {
      if (!lastData) return;
      var request = generation, year = lastData.year;
      refs.canvas.toBlob(function (blob) {
        if (!blob || request !== generation) return;
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'slidou-wrapped-' + year + '.png';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, 'image/png');
    });
    return refs;
  }

  function redraw() {
    if (!lastData) return;
    refs.ov.dataset.wrappedMode = lastMode;
    drawWrapped(refs.canvas, lastData, lastMode, currentImgs);
  }

  var currentImgs = { avatar: null, covers: [], budgie: null };

  function syncWrappedControls() {
    const picks = lastData ? lastData.picks : [];
    const tiles = wrappedFavoriteLayout(picks.length);
    refs.locks.forEach((button, i) => {
      const pick = picks[i]; button.hidden = !pick || lastData.eligibleCount <= picks.length;
      if (!pick) return;
      const tile = tiles[i], locked = lockedPicks.has(pick.key);
      button.style.left = ((tile.x + tile.width) / W * 100) + '%';
      button.style.top = (tile.y / H * 100) + '%';
      button.setAttribute('aria-pressed', String(locked));
      const label = (locked ? 'Déverrouiller ' : 'Verrouiller ') + pick.title;
      button.setAttribute('aria-label', label); button.title = label;
    });
    refs.reroll.hidden = !picks.length || lastData.eligibleCount <= picks.length;
    refs.reroll.disabled = loadingWrapped || picks.every(w => lockedPicks.has(w.key));
  }

  function renderWrappedData(data) {
    const request = ++generation;
    lastData = data; loadingWrapped = true;
    currentImgs = { avatar: null, covers: [], budgie: null };
    refs.dl.disabled = true; syncWrappedControls();
    refs.canvas.getContext('2d').clearRect(0, 0, refs.canvas.width, refs.canvas.height);
    wrappedFonts().then(function () {
      if (request !== generation) return;
      redraw();
      const jobs = [loadImg('pfp.jpg')];
      for (let i = 0; i < 3; i++) jobs.push(i < data.picks.length ? loadImg(data.picks[i].img) : Promise.resolve(null));
      jobs.push(loadImg(budgieURI())); return Promise.all(jobs);
    }).then(function (out) {
      if (out && request === generation) {
        currentImgs = { avatar: out[0], covers: [out[1], out[2], out[3]], budgie: out[4] };
        redraw(); loadingWrapped = false; refs.dl.disabled = false; syncWrappedControls();
      }
    });
  }

  function openWrapped() {
    const data = wrappedCollect(recapYear);
    if (!data) return;
    lockedPicks = new Set();
    lastMode = document.body.classList.contains('dark-mode') ? 'nuit' : 'jour';
    const m = ensureModal();
    m.mode.textContent = lastMode === 'jour' ? '🌙' : '☀️';
    m.ov.style.display = 'flex';
    renderWrappedData(data); focusDialog(m.ov);
  }

  function closeWrapped() {
    generation++; loadingWrapped = false; lockedPicks.clear();
    if (refs) refs.ov.style.display = 'none';
    if (refs) restoreDialogFocus(refs.ov);
  }

  var btn = document.getElementById('wrapped-open-btn');
  if (btn) btn.addEventListener('click', openWrapped);

  window.slidouWrapped = { open: openWrapped, collect: wrappedCollect, modes: WRAPPED_MODES };
})();

/* ═══════════════════════════════════════════════════════════════
   v22 — COVER STACK (continuité de la cover + contours gem/coup de cœur)
   ─────────────────────────────────────────────────────────────
   Enveloppe chaque cover des zones concernées dans un « stack » :
   • fond = la même image zoomée + floutée (peinte uniquement quand la
     cover est réellement chargée — le lazy loading est préservé) ;
   • devant = la cover entière (object-fit: contain).
   Œuvre masquée (blur) → fond renforcé blur 30px : rien n'est révélé.
   Aucune fonction de rendu existante n'est modifiée : un observateur
   traite le DOM après chaque affichage (recherches, filtres, popup…).
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* Zones couvertes (périmètre v21) : pages animes / mangas / livres /
     films / séries, dernières activités, popup du calendrier,
     coups de cœur + galeries du bilan. */
  var ZONE_SELECTOR = [
    '#animeContent .anime-card > img',
    '#mangaContent .manga-card > img',
    '#bibliographyContent .book-card > img',
    '#filmsContent .book-card > img',
    '#seriesContent .book-card > img',
    '#home-dashboard .home-dash-card > img',
    '#calendar-popup-content .popup-item > img',
    '#recap-favorites .book-card > img',
    '#recap-visual .book-card > img'
  ].join(',');

  /* Musique → slot carré (dernières activités + galeries du bilan + popup v35 S2) */
  function isSquare(img) {
    var card = img.parentElement;
    if (!card || !card.classList) return false;
    return card.classList.contains('dash-card-square') ||
           card.classList.contains('recap-music-card') ||
           card.classList.contains('popup-music-square');
  }

  function wrapImg(img) {
    if (img.getAttribute('data-cs')) return;
    img.setAttribute('data-cs', '1');
    var parent = img.parentNode;
    if (!parent) return;

    var stack = document.createElement('span');
    stack.className = 'cover-stack' + (isSquare(img) ? ' ratio-square' : '');

    var blur = document.createElement('span');
    blur.className = 'cover-blur';
    stack.appendChild(blur);

    parent.insertBefore(stack, img);
    stack.appendChild(img);

    /* Le fond ne se peint qu'une fois la cover chargée (lazy préservé) */
    var paint = function () {
      var src = img.currentSrc || img.src;
      if (src) blur.style.backgroundImage = 'url("' + src + '")';
    };
    if (img.complete && img.naturalWidth > 0) paint();
    else img.addEventListener('load', paint, { once: true });

    /* Cover en erreur → pas de fond (le placeholder prend le relais) */
    img.addEventListener('error', function () {
      blur.style.backgroundImage = '';
    }, { once: true });

    /* Œuvre masquée : le fond ne doit rien révéler */
    var st = img.getAttribute('style') || '';
    if (st.indexOf('blur') !== -1) stack.classList.add('blur-zone');
  }

  function scan() {
    var imgs = document.querySelectorAll(ZONE_SELECTOR);
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (img.hasAttribute('src') && img.getAttribute('src') !== '') wrapImg(img);
    }
  }

  var pending = null;
  function schedule() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      scan();
    }, 60);
  }

  scan();

  var observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true });
})();

/* ═══════════════════════════════════════════════════════════════
   v24 — NAVIGATION MOBILE : barre du bas + feuille « plus »
   ─────────────────────────────────────────────────────────────
   Pur ajout : aucun handler existant n'est modifié ou retiré.
   • La barre basse réutilise les data-page → navigateTo() déjà
     branché sur tous les [data-page] fonctionne tel quel.
   • ☰ (menu-toggle) ouvre la feuille « plus » sur mobile ; sur PC
     le bouton est simplement caché (l'ancien comportement hamburger
     a été retiré en v26 : il ne servait plus).
   • L'état actif est resynchronisé à chaque navigateTo() via
     window.slidouSyncMobileNav (appelé en fin de navigateTo).
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var mq = window.matchMedia('(max-width: 768px)');
  var nav = document.getElementById('mobile-nav');
  var sheet = document.getElementById('mobile-plus-sheet');

  /* État actif de la barre basse (page courante) */
  function syncMobileNav(page) {
    if (!nav) return;
    var btns = nav.querySelectorAll('.mobile-nav-btn');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-page') === page) btns[i].classList.add('active');
      else btns[i].classList.remove('active');
    }
  }
  window.slidouSyncMobileNav = syncMobileNav;

  /* Feedback visuel immédiat au tap (navigateTo reconfirmera) */
  if (nav) {
    nav.addEventListener('click', function (e) {
      var btn = e.target.closest('.mobile-nav-btn');
      if (btn) syncMobileNav(btn.getAttribute('data-page'));
    });
  }

  /* Feuille « plus » : ouverture / fermeture + blocage du scroll fond */
  function openSheet() {
    if (!sheet) return;
    sheet.classList.add('open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    focusDialog(sheet);
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.classList.remove('open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    restoreDialogFocus(sheet);
  }

  var menuBtn = document.getElementById('menu-toggle');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      if (!mq.matches) return; /* PC : bouton caché, rien à faire */
      if (sheet && sheet.classList.contains('open')) closeSheet();
      else openSheet();
    });
  }

  if (sheet) {
    /* Tap sur le fond sombre ou sur ✕ → fermer */
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet || e.target.closest('.mobile-plus-close')) closeSheet();
    });
    /* Navigation depuis la feuille → la fermer */
    var sheetLinks = sheet.querySelectorAll('[data-page]');
    for (var j = 0; j < sheetLinks.length; j++) {
      sheetLinks[j].addEventListener('click', function () { closeSheet(); });
    }
  }

  /* v24.1 — « Recherche globale » dans la feuille plus : ouvre la
     palette plein écran (même action que la loupe du haut), puis
     referme la feuille pour ne rien laisser derrière. Pur ajout :
     on simule un tap sur le #search-toggle existant, aucun handler
     de la palette n'est modifié. */
  var sheetSearch = document.getElementById('mobile-plus-search');
  if (sheetSearch) {
    sheetSearch.addEventListener('click', function (e) {
      e.preventDefault();
      closeSheet();
      var loupe = document.getElementById('search-toggle');
      if (loupe) loupe.click();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSheet();
  });

  /* État actif correct dès l'arrivée (page restaurée de localStorage) */
  window.addEventListener('load', function () {
    var saved = null;
    saved = readLocal('activePage');
    syncMobileNav(saved || 'home');
  });
})();

/* ═══════════════════════════════════════════════════════════════
   v26 — META THEME-COLOR SYNCHRONISÉE AVEC LE FOND RÉEL
   ─────────────────────────────────────────────────────────────
   La barre d'adresse du téléphone suivait la couleur beige claire
   statique du <head>, même en plein Halloween ou en mode nuit.
   Ici on recopie dans la meta le fond calculé de <body>, à chaque
   changement de classe (mode nuit, saison, spécial…). Pur ajout :
   aucune autre fonction n'est touchée, et le site hors PWA ne
   voit aucune différence.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;

  var timer = null;
  function sync() {
    var bg = getComputedStyle(document.body).backgroundColor;
    if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
      meta.setAttribute('content', bg);
    }
  }
  /* double lecture : immédiate + après la transition de fond (0.3s) */
  function syncSoon() {
    sync();
    if (timer) clearTimeout(timer);
    timer = setTimeout(sync, 420);
  }

  syncSoon();
  window.addEventListener('load', syncSoon);
  new MutationObserver(syncSoon).observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
  new MutationObserver(syncSoon).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
})();
