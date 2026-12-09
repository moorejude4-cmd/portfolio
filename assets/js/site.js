/* Jude Moore portfolio: small, dependency-free behaviours.
   Every feature checks that its markup exists, so one file serves every page. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Old single-page links keep working ---------- */
  var base = doc.getAttribute('data-base') || '';
  var legacy = {
    '#sapphire-library': '/work/sapphire-library/', '#kcfoj': '/work/kcfoj/', '#kcfoj-strategy': '/work/kcfoj/#strategy',
    '#inkshopguard': '/work/inkshopguard/', '#operations': '/work/operations/', '#creative-systems': '/work/archive/',
    '#work': '/work/', '#writing': '/writing/', '#manifesto': '/about/', '#person': '/about/'
  };
  if (document.body.classList.contains('home') && legacy[location.hash]) {
    location.replace(base + legacy[location.hash]);
    return;
  }

  /* ---------- Navigation ---------- */
  var nav = $('#nav');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 40); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  var burger = $('#hamburger'), menu = $('#mobileMenu'), closeBtn = $('#mobileClose');
  if (burger && menu) {
    var openMenu = function () {
      menu.hidden = false; burger.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden'; closeBtn.focus();
    };
    var closeMenu = function (returnFocus) {
      menu.hidden = true; burger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = ''; if (returnFocus) burger.focus();
    };
    burger.addEventListener('click', openMenu);
    closeBtn.addEventListener('click', function () { closeMenu(true); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { closeMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) closeMenu(true); });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = $$('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Lightbox: images and videos, single or gallery ---------- */
  var lb = $('#lightbox');
  if (lb) {
    var lbImg = $('#lbImg'), lbVideo = $('#lbVideo'), lbCap = $('#lbCaption');
    var lbPrev = $('#lbPrev'), lbNext = $('#lbNext'), lbClose = $('#lbClose');
    var items = [], index = 0, opener = null;
    var show = function () {
      var it = items[index];
      var isVideo = /\.mp4$/i.test(it.src);
      lbVideo.pause();
      lbImg.hidden = isVideo; lbVideo.hidden = !isVideo;
      if (isVideo) { lbVideo.src = it.src; lbVideo.play().catch(function () {}); }
      else { lbImg.src = it.src; lbImg.alt = it.alt || ''; }
      lbCap.textContent = it.caption + (items.length > 1 ? '  ·  ' + (index + 1) + ' of ' + items.length : '');
      lbPrev.hidden = lbNext.hidden = items.length < 2;
    };
    var open = function (trigger) {
      opener = trigger;
      var gallery = trigger.getAttribute('data-gallery');
      var caption = trigger.getAttribute('data-caption') || '';
      if (gallery) {
        items = $$('[data-gallery="' + gallery + '"]').map(function (el) {
          return { src: el.getAttribute('data-full'), caption: el.getAttribute('data-caption') || caption, alt: (el.querySelector('img') || {}).alt };
        });
        index = $$('[data-gallery="' + gallery + '"]').indexOf(trigger);
      } else {
        items = [{ src: trigger.getAttribute('data-full'), caption: caption, alt: (trigger.querySelector('img') || {}).alt }];
        index = 0;
      }
      show(); lb.hidden = false; document.body.style.overflow = 'hidden'; lbClose.focus();
    };
    var close = function () {
      lb.hidden = true; lbVideo.pause(); lbVideo.removeAttribute('src'); document.body.style.overflow = '';
      if (opener) opener.focus();
    };
    var step = function (d) { index = (index + d + items.length) % items.length; show(); };
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-full]');
      if (t) { e.preventDefault(); open(t); }
    });
    lbClose.addEventListener('click', close);
    lbPrev.addEventListener('click', function () { step(-1); });
    lbNext.addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft' && items.length > 1) step(-1);
      else if (e.key === 'ArrowRight' && items.length > 1) step(1);
      else if (e.key === 'Tab') {
        var f = [lbClose, lbPrev, lbNext, lbVideo].filter(function (x) { return !x.hidden; });
        var i = f.indexOf(document.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    // Swipe between gallery items on touch screens
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx === null || items.length < 2) return;
      var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); sx = null;
    });
  }

  /* ---------- Carousels ---------- */
  $$('.carousel').forEach(function (c) {
    var track = $('.carousel-track', c), slides = Array.prototype.slice.call(track.children);
    var prev = $('.carousel-prev', c), next = $('.carousel-next', c), count = $('.carousel-count', c);
    var current = function () {
      var x = track.scrollLeft, best = 0, bestD = Infinity;
      slides.forEach(function (s, i) { var d = Math.abs(s.offsetLeft - track.offsetLeft - x); if (d < bestD) { bestD = d; best = i; } });
      return best;
    };
    var update = function () {
      var i = current();
      if (count) count.textContent = (i + 1) + ' / ' + slides.length;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };
    var go = function (d) {
      var i = Math.max(0, Math.min(slides.length - 1, current() + d));
      track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Before and after slider ---------- */
  $$('.compare').forEach(function (c) {
    var input = $('input[type="range"]', c);
    var set = function () { c.style.setProperty('--pos', input.value + '%'); };
    input.addEventListener('input', set); set();
  });

  /* ---------- Dream map: a line of the dream lights part of the room ---------- */
  $$('.dream-map').forEach(function (m) {
    var lines = $$('.dream-line', m), spots = $$('.hotspot', m);
    var select = function (btn) {
      var key = btn && btn.getAttribute('aria-pressed') !== 'true' ? btn.getAttribute('data-spot') : null;
      lines.forEach(function (l) { l.setAttribute('aria-pressed', String(l === btn && !!key)); });
      spots.forEach(function (s) { s.classList.toggle('on', !!key && s.getAttribute('data-spot') === key); });
    };
    lines.forEach(function (l) { l.addEventListener('click', function () { select(l); }); });
  });

  /* ---------- Connection map (KCFOJ) ---------- */
  $$('.node-map').forEach(function (map) {
    var nodes = $$('.node', map), lines = $$('.d-line', map);
    var activate = function (node) {
      var id = node ? node.getAttribute('data-node') : null;
      map.classList.toggle('has-active', !!id);
      nodes.forEach(function (n) { n.classList.toggle('active', n === node); n.classList.remove('linked'); n.setAttribute('aria-pressed', String(n === node)); });
      lines.forEach(function (l) {
        var on = !!id && (l.getAttribute('data-a') === id || l.getAttribute('data-b') === id);
        l.classList.toggle('linked', on);
        if (on) nodes.forEach(function (n) { var nid = n.getAttribute('data-node'); if (nid === l.getAttribute('data-a') || nid === l.getAttribute('data-b')) n.classList.add('linked'); });
      });
      var out = $('[data-node-detail]', map.closest('section') || document);
      if (out) out.textContent = node ? node.getAttribute('data-detail') : out.getAttribute('data-default');
    };
    nodes.forEach(function (n) {
      n.addEventListener('click', function () { activate(n.classList.contains('active') ? null : n); });
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(n.classList.contains('active') ? null : n); } });
    });
  });

  /* ---------- Videos load only when someone asks for them ---------- */
  $$('.video-card').forEach(function (card) {
    var btn = $('button', card);
    btn.addEventListener('click', function () {
      var v = document.createElement('video');
      v.src = card.getAttribute('data-video'); v.controls = true; v.playsInline = true; v.autoplay = true;
      v.setAttribute('aria-label', btn.getAttribute('aria-label') || 'Video');
      card.innerHTML = ''; card.appendChild(v); v.focus();
    });
  });

  /* ---------- Index filters (shareable through the URL) ---------- */
  var filterBar = $('.filters');
  if (filterBar) {
    var rows = $$('.toc-row[data-collection]'), status = $('.index-status');
    var apply = function (kind, value, push) {
      $$('.filter').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-kind') === kind && b.getAttribute('data-value') === value || (!value && b.getAttribute('data-value') === '')));
      });
      var shown = 0;
      rows.forEach(function (r) {
        var ok = !value || (kind === 'collection' ? r.getAttribute('data-collection') === value : (' ' + r.getAttribute('data-themes') + ' ').indexOf(' ' + value + ' ') > -1);
        r.hidden = !ok; if (ok) shown++;
      });
      if (status) status.textContent = value ? 'Showing ' + shown + ' of ' + rows.length + ' entries' : '';
      if (push !== false) {
        var url = new URL(location.href); url.searchParams.delete('collection'); url.searchParams.delete('theme');
        if (value) url.searchParams.set(kind, value);
        history.replaceState(null, '', url);
      }
    };
    $$('.filter').forEach(function (b) {
      b.addEventListener('click', function () {
        apply(b.getAttribute('data-kind'), b.getAttribute('data-value'));
        if (!filterBar.contains(b)) filterBar.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      });
    });
    var params = new URLSearchParams(location.search);
    if (params.get('collection')) apply('collection', params.get('collection'), false);
    else if (params.get('theme')) apply('theme', params.get('theme'), false);
  }

  /* ---------- Soundtrack: only ever plays when asked ---------- */
  var toggle = $('#soundtrackToggle'), audio = $('#soundtrackAudio'), label = $('#soundtrackLabel');
  if (toggle && audio) {
    var fade = null;
    var fadeTo = function (target, done) {
      clearInterval(fade);
      fade = setInterval(function () {
        var v = audio.volume + (target > audio.volume ? 0.05 : -0.05);
        if ((target > audio.volume && v >= target) || (target <= audio.volume && v <= target)) { audio.volume = target; clearInterval(fade); if (done) done(); }
        else audio.volume = Math.max(0, Math.min(1, v));
      }, 40);
    };
    toggle.addEventListener('click', function () {
      if (audio.paused) {
        audio.volume = 0;
        audio.play().then(function () { fadeTo(0.5); toggle.setAttribute('aria-pressed', 'true'); label.textContent = 'Pause'; })
          .catch(function () { label.textContent = 'Soundtrack'; });
      } else {
        fadeTo(0, function () { audio.pause(); });
        toggle.setAttribute('aria-pressed', 'false'); label.textContent = 'Soundtrack';
      }
    });
  }
})();
