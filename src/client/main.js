/* Spiny.sk — menu, filtre akcií, meranie preklikov (GA4). Bez závislostí. */
(function () {
  /* Akcia, ktorá skončila medzi dvoma zostaveniami webu, sa skryje sama. */
  document.querySelectorAll('[data-do]').forEach(function (t) { if (t.dataset.do * 1000 < Date.now()) t.remove(); });
  var burger = document.querySelector('.sp-burger'), nav = document.getElementById('sp-nav');
  if (burger && nav) burger.addEventListener('click', function () {
    var o = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', o ? 'true' : 'false');
  });
  document.querySelectorAll('.sp-sub-tlac').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.parentNode, o = li.classList.toggle('is-open');
      b.setAttribute('aria-expanded', o ? 'true' : 'false');
    });
  });

  document.querySelectorAll('.sp-zetony').forEach(function (bar) {
    var grid = bar.nextElementSibling;
    if (!grid) return;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      bar.querySelectorAll('button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      var f = b.getAttribute('data-f');
      grid.querySelectorAll('.sp-tiket').forEach(function (t) {
        var ok = f === 'vsetko'
          || (f === 'konci' && t.dataset.konci === '1')
          || (f.indexOf('partner:') === 0 && t.dataset.partner === f.slice(8))
          || (f.indexOf('druh:') === 0 && t.dataset.druh === f.slice(5));
        t.hidden = !ok;
      });
    });
  });

  /* Demo automaty: iframe až po kliknutí (rýchlosť stránky); filtre mriežky hier */
  document.querySelectorAll('.sp-demo__hraj').forEach(function (b) {
    b.addEventListener('click', function () {
      var box = b.closest('.sp-demo'); if (!box || box.querySelector('iframe')) return;
      var f = document.createElement('iframe');
      f.src = box.getAttribute('data-src'); f.title = box.getAttribute('data-nazov') + ' – demo';
      f.allow = 'autoplay; fullscreen'; f.setAttribute('allowfullscreen', ''); f.referrerPolicy = 'origin';
      box.appendChild(f); b.hidden = true;
      var p = box.querySelector('.sp-demo__pozn'); if (p) p.hidden = true;
    });
  });
  document.querySelectorAll('.sp-zetony--hry').forEach(function (bar) {
    var grid = bar.nextElementSibling; if (!grid) return;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      bar.querySelectorAll('button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      var f = b.getAttribute('data-f');
      grid.querySelectorAll('.sp-hra').forEach(function (t) {
        t.hidden = !(f === 'vsetko' || (f.indexOf('tag:') === 0 && (t.dataset.tagy || '').split(' ').indexOf(f.slice(4)) > -1));
      });
    });
  });

  /* Overenie tipu: porovná čísla s poslednými žrebovaniami (dáta v data-atribútoch, žiadne volanie servera). */
  document.querySelectorAll('.sp-overenie').forEach(function (box) {
    var cfg, ziebr;
    try { cfg = JSON.parse(box.getAttribute('data-cfg')); ziebr = JSON.parse(box.getAttribute('data-ziebr')); } catch (e) { return; }
    var polia = box.querySelector('.sp-overenie__polia'), vysl = box.querySelector('.sp-overenie__vysl'), form = box.querySelector('form');
    function skupina(popis, n, max, trieda) {
      var g = document.createElement('fieldset'); g.className = 'sp-overenie__skupina ' + trieda;
      var l = document.createElement('legend'); l.textContent = popis + ' (1–' + max + ')'; g.appendChild(l);
      for (var i = 0; i < n; i++) {
        var inp = document.createElement('input'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = 1; inp.max = max; inp.step = 1;
        inp.setAttribute('aria-label', popis + ' ' + (i + 1)); g.appendChild(inp);
      }
      polia.appendChild(g);
    }
    skupina('Tvoje čísla', cfg.hlavne, cfg.z, 'je-hlavne');
    if (cfg.dod) skupina(cfg.dod_nazov, cfg.dod, cfg.dod_z, 'je-dod');
    function nacitaj(sel, max) {
      var v = [], zle = false;
      box.querySelectorAll(sel + ' input').forEach(function (i) {
        if (i.value === '') return;
        var n = parseInt(i.value, 10);
        if (isNaN(n) || n < 1 || n > max) { zle = true; return; }
        v.push(n);
      });
      return {v: v, zle: zle};
    }
    function zhody(a, b) { return a.filter(function (x) { return b.indexOf(x) > -1; }).length; }
    function dat(d) { var p = d.split('-'); return parseInt(p[2], 10) + '. ' + parseInt(p[1], 10) + '. ' + p[0]; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var h = nacitaj('.je-hlavne', cfg.z), d = cfg.dod ? nacitaj('.je-dod', cfg.dod_z) : {v: [], zle: false};
      var min = cfg.min || cfg.hlavne;
      vysl.innerHTML = '';
      function sprava(t) { var p = document.createElement('p'); p.className = 'sp-overenie__chyba'; p.textContent = t; vysl.appendChild(p); }
      if (h.zle || d.zle) { sprava('Čísla musia byť celé a v povolenom rozsahu.'); return; }
      if (new Set(h.v).size !== h.v.length || new Set(d.v).size !== d.v.length) { sprava('Niektoré číslo si zadal dvakrát.'); return; }
      if (h.v.length < min || h.v.length > cfg.hlavne) { sprava('Zadaj ' + (min === cfg.hlavne ? cfg.hlavne : 'aspoň ' + min + ' (najviac ' + cfg.hlavne + ')') + ' čísel.'); return; }
      if (cfg.dod && d.v.length !== cfg.dod) { sprava('Zadaj aj ' + cfg.dod_nazov.toLowerCase() + ' (' + cfg.dod + ').'); return; }
      var ul = document.createElement('ul'); ul.className = 'sp-overenie__zoznam';
      ziebr.forEach(function (z) {
        z.tahy.forEach(function (t) {
          var m = zhody(h.v, t.cisla), md = cfg.dod ? zhody(d.v, t.dod) : 0;
          var li = document.createElement('li');
          var nad = document.createElement('strong'); nad.textContent = dat(z.datum) + (z.tahy.length > 1 ? ' – ' + t.nazov : '') + ': ';
          li.appendChild(nad);
          var dh = '';
          if (cfg.dod_hl && zhody(h.v, t.dod)) { md = 1; dh = ' + dodatkové číslo'; }
          // class of the win: "4+1", or without the extra number when that class does not exist
          var w = t.v && (t.v[m + '+' + md] || t.v[m + '+0']), nas = cfg.keno && (cfg.keno[h.v.length] || {})[m], ma = t.v && Object.keys(t.v).length;
          var vyh = nas ? ' Násobok vkladu ' + nas.toLocaleString('sk-SK') + '× (bez Keno Plus).' : cfg.keno || (ma && !w) ? ' Bez výhry.' : w ? ' ' + w[0] + '. trieda, ' + (/^0(,00)? €$/.test(w[1]) ? 'výšku výhry over v TIPOS.' : 'výhra ' + w[1] + '.') : '';
          li.appendChild(document.createTextNode('zhoda ' + m + ' z ' + h.v.length + ' čísel' + dh + (cfg.dod ? ', ' + cfg.dod_nazov.toLowerCase() + ': ' + md + ' z ' + cfg.dod : '') + '.' + vyh));
          if (nas || w) li.className = 'je-trafa';
          ul.appendChild(li);
        });
      });
      vysl.appendChild(ul);
      var p = document.createElement('p'); p.className = 'sp-overenie__pozn';
      p.textContent = (cfg.keno ? 'Násobok platí na vklad za jedno pole.' : 'Výhra platí pre jedno pole, podľa tabuľky výhier TIPOS k danému žrebovaniu.') + ' Joker sa overuje zvlášť. Záväzné je overenie priamo u TIPOS.';
      vysl.appendChild(p);
      if (typeof window.gtag === 'function') window.gtag('event', 'overenie_tipu', {hra: box.getAttribute('data-hra')});
    });
  });

  /* Tabuľky v texte: popisky stĺpcov do data-label (na mobile sa z riadkov stanú karty), dlhé fakty tiketov na celú šírku. */
  document.querySelectorAll('.wp-block-table table, .sp-prose table').forEach(function (t) {
    var th = Array.prototype.map.call(t.querySelectorAll('thead th, tr:first-child th'), function (x) { return x.textContent.trim(); });
    t.querySelectorAll('tbody tr').forEach(function (r) {
      Array.prototype.forEach.call(r.children, function (c, i) { if (c.tagName === 'TD' && th[i]) c.setAttribute('data-label', th[i]); });
    });
  });
  document.querySelectorAll('.sp-tiket__fakty li').forEach(function (li) { if (li.textContent.length > 38) li.classList.add('is-dlhe'); });

  /* Tiket: Podrobnosti (na mobile skryté fakty 3+) */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.sp-tiket__viac');
    if (!b) return;
    var t = b.closest('.sp-tiket'); var o = t.classList.toggle('is-open');
    b.setAttribute('aria-expanded', o ? 'true' : 'false'); b.textContent = o ? 'Menej' : 'Podrobnosti';
  });

  /* Hero lead: skrátený text na mobile s „Viac“ */
  document.querySelectorAll('.sp-hero__lead').forEach(function (l) {
    if (l.textContent.length < 170) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sp-lead-viac'; b.textContent = 'Viac';
    b.addEventListener('click', function () { l.classList.add('is-open'); b.remove(); });
    l.classList.add('is-kratky'); l.insertAdjacentElement('afterend', b);
    b.addEventListener('click', function () { l.classList.add('is-open'); });
  });

  /* Cookie lišta: voľba v localStorage (sp_cookie = ano|nie), Consent Mode aktualizujeme hneď. */
  var lista = document.getElementById('sp-cookie'), uloz = function (v) { try { localStorage.setItem('sp_cookie', v); } catch (e) {} };
  var volba = null; try { volba = localStorage.getItem('sp_cookie'); } catch (e) {}
  if (lista && !volba) lista.hidden = false;
  var lep = document.getElementById('sp-lepiaca');
  function lepiaca() {
    if (!lep) return;
    var dolu = window.innerHeight + window.scrollY, kon = document.documentElement.scrollHeight - 420;
    var ukaz = window.scrollY > 480 && dolu < kon && (!lista || lista.hidden);
    lep.hidden = !ukaz; document.body.classList.toggle('ma-lepiacu', ukaz);
  }
  // cookie lišta sa po prvom posune zbalí (bez voľby sa nič neukladá), aby neprekážala pri čítaní a nezakrývala tlačidlá
  var zbal = function () { if (lista && !lista.hidden && window.scrollY > 260) { lista.hidden = true; } };
  window.addEventListener('scroll', function () { zbal(); lepiaca(); }, {passive: true});
  lepiaca();
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cookie]'), o = e.target.closest('[data-cookie-otvor]');
    if (o) { e.preventDefault(); if (lista) lista.hidden = false; return; }
    if (!b || !lista) return;
    var ano = b.getAttribute('data-cookie') === 'ano';
    uloz(ano ? 'ano' : 'nie');
    if (typeof window.gtag === 'function') window.gtag('consent', 'update', {analytics_storage: ano ? 'granted' : 'denied'});
    lista.hidden = true;
    if (typeof lepiaca === 'function') lepiaca();
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-sp-klik], a[href*="spiny.sk/eurogold"], a[href*="spiny.sk/g4g"], a[href*="spiny.sk/crs"], a[href*="spiny.sk/gameworldbet"], a[href*="spiny.sk/tipsport"], a[href*="spiny.sk/allwyn"], a[href*="spiny.sk/kajot"]');
    if (!a || typeof window.gtag !== 'function') return;
    window.gtag('event', 'affiliate_klik', {
      partner: a.getAttribute('data-sp-klik') || a.pathname.replace(/\//g, ''),
      miesto: a.getAttribute('data-sp-miesto') || 'obsah',
      stranka: location.pathname
    });
  });
  /* Rýchly prechod k partnerovi: pri dotyku/prechode myšou na tlačidlo otvoríme spojenie (TLS) k trackeru a cieľovému webu skôr, než užívateľ klikne. */
  var PRECONNECT = {
    '/tipsport': ['https://www.tipsport.sk'],
    '/eurogold': ['https://go.affilmaster.com', 'https://www.eurogold.sk'],
    '/g4g': ['https://go.affilmaster.com', 'https://www.g4g.sk'],
    '/gameworldbet': ['https://go.affilmaster.com', 'https://www.gameworldbet.sk'],
    '/crs': ['https://go.affilmaster.com', 'https://www.casinorebuystars.sk'],
    '/allwyn': ['https://record.affiliates.allwyn.sk', 'https://moje.sazkahry.sk'],
    '/kajot': ['https://record.kajotintacto.sk', 'https://www.kajotintacto.sk']
  };
  var hotove = {};
  function predpoj(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var p = a.pathname.replace(/\/+$/, '');
    var kluc = Object.keys(PRECONNECT).filter(function (k) { return p === k || p.indexOf(k + '-') === 0; })[0];
    if (!kluc || hotove[kluc] || a.hostname.replace(/^www\./, '') !== location.hostname.replace(/^www\./, '')) return;
    hotove[kluc] = 1;
    PRECONNECT[kluc].forEach(function (h) {
      var l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; l.crossOrigin = 'anonymous'; document.head.appendChild(l);
    });
  }
  document.addEventListener('touchstart', predpoj, {passive: true});
  document.addEventListener('mouseover', predpoj, {passive: true});
})();
