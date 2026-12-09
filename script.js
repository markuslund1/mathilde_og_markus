var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nedtelling til vielsen: teller opp første gang den vises, og sekundene tikker
(function () {
  var target = new Date('2027-06-19T13:00:00+02:00');
  var ids = ['days', 'hours', 'minutes', 'seconds'];
  var el = ids.map(function (id) { return document.getElementById('cd-' + id); });
  var label = document.getElementById('cd-label');
  var band = document.querySelector('.countdown');
  var start = null, DUR = 1600;
  function pad(n) { return String(n).padStart(2, '0'); }
  function parts() {
    var ms = Math.max(0, target - new Date());
    return [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60, ms];
  }
  function show(vals, animateChange) {
    vals.slice(0, 4).forEach(function (v, i) {
      var txt = i ? pad(v) : String(v);
      if (el[i].textContent === txt) return;
      el[i].textContent = txt;
      if (animateChange && !REDUCED) { el[i].classList.remove('tick'); void el[i].offsetWidth; el[i].classList.add('tick'); }
    });
  }
  function countUp(t) {
    if (start === null) start = t;
    var k = Math.min(1, (t - start) / DUR), e = 1 - Math.pow(1 - k, 4), p = parts();
    show(p.slice(0, 4).map(function (v) { return Math.round(v * e); }), false);
    if (k < 1) requestAnimationFrame(countUp); else run();
  }
  function run() {
    function tick() {
      var p = parts();
      show(p, true);
      if (p[4] === 0) { label.textContent = 'Vi har sagt ja!'; clearInterval(timer); }
    }
    var timer = setInterval(tick, 1000);
    tick();
  }
  if (REDUCED || !('IntersectionObserver' in window)) { run(); return; }
  show([0, 0, 0, 0], false);
  var io = new IntersectionObserver(function (en) {
    if (en[0].isIntersecting) { io.disconnect(); requestAnimationFrame(countUp); }
  }, { threshold: 0.4 });
  io.observe(band);
})();

// Innhold som glir og fader inn når det scrolles inn i synet
(function () {
  var items = document.querySelectorAll('[data-reveal]');
  if (REDUCED || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(items, function (n) { n.classList.add('is-in'); });
    return;
  }
  // Elementer som er klippet bort (eller ligger inni noe som er det) blir aldri «synlige» for
  // IntersectionObserver, så de følger forelderen til det klippede feltet i stedet.
  var groups = new Map();
  Array.prototype.forEach.call(items, function (n) {
    var clip = n.closest('[data-reveal^="wipe"], [data-reveal="photo"]');
    var anchor = clip ? clip.parentElement : n;
    if (!groups.has(anchor)) groups.set(anchor, []);
    groups.get(anchor).push(n);
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      groups.get(e.target).forEach(function (n) {
        n.classList.add('is-in');
        if (n.getAttribute('data-reveal') === 'photo') setTimeout(function () { n.classList.add('is-settled'); }, 2300);
      });
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
  groups.forEach(function (_, anchor) { io.observe(anchor); });
})();

// Tidslinjen tegnes nedover mens man scroller, og prikkene tennes
(function () {
  var list = document.getElementById('timeline'), fill = document.getElementById('timeline-fill');
  if (!list || !fill) return;
  var dots = list.querySelectorAll('.tl__dot');
  function update() {
    var r = list.getBoundingClientRect(), mid = window.innerHeight * 0.6;
    var p = REDUCED ? 1 : Math.min(1, Math.max(0, (mid - r.top - 70) / (r.height - 140)));
    fill.style.setProperty('--p', p.toFixed(3));
    Array.prototype.forEach.call(dots, function (d) {
      d.classList.toggle('is-lit', REDUCED || d.getBoundingClientRect().top < mid);
    });
  }
  var queued = false;
  window.addEventListener('scroll', function () {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; update(); });
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

// Rolig parallakse på toppbildet
(function () {
  var photo = document.querySelector('.hero__photo');
  if (!photo || REDUCED) return;
  var queued = false;
  window.addEventListener('scroll', function () {
    if (queued) return; queued = true;
    requestAnimationFrame(function () {
      queued = false;
      var y = window.scrollY;
      if (y < window.innerHeight * 1.2) photo.style.setProperty('--parallax', (y * 0.12).toFixed(1) + 'px');
    });
  }, { passive: true });
})();

// Toppfelt med burgermeny når hovedmenyen er ute av synet
(function () {
  var bar = document.getElementById('topbar'), btn = bar.querySelector('.burger');
  var menu = document.getElementById('meny'), main = document.getElementById('hovedmeny');
  function setOpen(open) {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Lukk meny' : 'Åpne meny');
    menu.classList.toggle('is-open', open);
  }
  function setShown(shown) {
    bar.classList.toggle('is-shown', shown);
    if (!shown) setOpen(false);
  }
  btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') setOpen(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false); btn.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (!bar.contains(e.target)) setOpen(false);
  });
  if (!('IntersectionObserver' in window)) { setShown(true); return; }
  new IntersectionObserver(function (en) {
    setShown(!en[0].isIntersecting && en[0].boundingClientRect.top < 0);
  }).observe(main);
})();

// Været fra Yr (MET Norway Locationforecast 2.0) som en liten linje ved hvert sted
(function () {
  var spots = document.querySelectorAll('.wx');
  if (!spots.length || !window.fetch) return;
  // Etter bryllupshelgen trengs ikke værmeldingen lenger
  if (new Date() > new Date('2027-06-21T00:00:00+02:00')) return;

  var DAY = '2027-06-19';
  // Ett tidspunkt per sted (UTC; sommertid er UTC+2), og vinduet vi godtar rundt det
  var SLOTS = {
    vielse: { at: '11:00', from: '09:00', to: '13:00' }, // kl. 13
    fest: { at: '15:00', from: '14:00', to: '19:00' }    // kl. 17
  };
  var fmtHour = new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', timeZone: 'Europe/Oslo' });
  var YR = '<a href="https://www.yr.no/nb" target="_blank" rel="noopener">Yr</a>';

  function next(e) { return e.data.next_1_hours || e.data.next_6_hours || null; }
  function pick(series, slot) {
    var from = new Date(DAY + 'T' + slot.from + 'Z'), to = new Date(DAY + 'T' + slot.to + 'Z');
    var at = new Date(DAY + 'T' + slot.at + 'Z'), best = null;
    series.forEach(function (e) {
      var d = new Date(e.time);
      if (d < from || d > to || !next(e)) return;
      if (!best || Math.abs(d - at) < Math.abs(new Date(best.time) - at)) best = e;
    });
    return best;
  }

  var WORDS = {
    clearsky: 'Klarvær', fair: 'Lettskyet', partlycloudy: 'Delvis skyet', cloudy: 'Skyet', fog: 'Tåke',
    rain: 'Regn', rainshowers: 'Regnbyger', sleet: 'Sludd', sleetshowers: 'Sluddbyger', snow: 'Snø', snowshowers: 'Snøbyger'
  };
  function describe(base) {
    var thunder = /andthunder$/.test(base), b = base.replace(/andthunder$/, '');
    var w = WORDS[b] || WORDS[b.replace(/^(light|heavy)/, '')] || 'Skiftende';
    if (/^light/.test(b)) w = 'Lett ' + w.toLowerCase();
    if (/^heavy/.test(b)) w = 'Kraftig ' + w.toLowerCase();
    return thunder ? w + ' og torden' : w;
  }

  // Strektegnede værsymboler i samme stil som programikonene
  function sun(cx, cy, r, ray) {
    var s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4, c = Math.cos(a), n = Math.sin(a);
      s += '<path d="M' + (cx + (r + 4) * c).toFixed(1) + ' ' + (cy + (r + 4) * n).toFixed(1) + 'L' +
        (cx + (r + ray) * c).toFixed(1) + ' ' + (cy + (r + ray) * n).toFixed(1) + '"/>';
    }
    return s;
  }
  function moon(cx, cy, r) {
    return '<path d="M' + (cx + r * .4) + ' ' + (cy - r) + 'a' + r + ' ' + r + ' 0 1 0 ' + r * .6 + ' ' + r * 1.6 +
      'a' + r * .85 + ' ' + r * .85 + ' 0 0 1 -' + r * .6 + ' -' + r * 1.6 + 'z"/>';
  }
  function icon(code) {
    var base = code.split('_')[0], night = /_night$/.test(code), g;
    if (base === 'clearsky') g = night ? moon(30, 32, 14) : sun(32, 32, 10, 9);
    else if (base === 'fog') g = '<path d="M12 24h40M8 32h48M14 40h36M20 48h24"/>';
    else if (base === 'fair') g = (night ? moon(24, 26, 12) : sun(26, 28, 9, 7)) + '<path d="M34 48h14a6 6 0 0 0 0-12 8 8 0 0 0-14 1 6 6 0 0 0 0 11z"/>';
    else {
      var soft = base === 'partlycloudy' || /showers/.test(base);
      g = (soft ? (night ? moon(20, 20, 9) : sun(20, 20, 6, 5)) + '<path d="M24 44h22a8 8 0 0 0 1-16 11 11 0 0 0-21-2 9 9 0 0 0-2 18z"/>'
        : '<path d="M20 46h26a9 9 0 0 0 1-18 13 13 0 0 0-25-2 10 10 0 0 0-2 20z"/>');
      if (/thunder/.test(base)) g += '<path d="M33 48l-4 7h6l-4 7"/>';
      else if (/sleet/.test(base)) g += '<path d="M24 51l-2 5M40 51l-2 5"/><circle cx="32" cy="55" r=".8"/>';
      else if (/snow/.test(base)) g += '<circle cx="24" cy="54" r=".8"/><circle cx="32" cy="57" r=".8"/><circle cx="40" cy="54" r=".8"/>';
      else if (/rain/.test(base)) g += /heavy/.test(base) ? '<path d="M22 51l-2 6M30 51l-2 6M38 51l-2 6M46 51l-2 6"/>' : '<path d="M26 51l-2 5M34 51l-2 5M42 51l-2 5"/>';
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + g + '</svg>';
  }

  function deg(t) { return String(Math.round(t)).replace('-', '−') + '°'; }

  Array.prototype.forEach.call(spots, function (spot) {
    var lat = (+spot.getAttribute('data-lat')).toFixed(4), lon = (+spot.getAttribute('data-lon')).toFixed(4);
    var slot = SLOTS[spot.getAttribute('data-role')];
    fetch('https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=' + lat + '&lon=' + lon)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var series = j.properties.timeseries, e = pick(series, slot), when;
        if (e) {
          when = 'kl. ' + fmtHour.format(new Date(e.time));
        } else {
          // Varselet for bryllupsdagen finnes ennå ikke: vis været akkurat nå
          var now = Date.now();
          e = series.filter(next).reduce(function (a, b) {
            return Math.abs(new Date(b.time) - now) < Math.abs(new Date(a.time) - now) ? b : a;
          });
          when = 'i dag';
        }
        var det = e.data.instant.details, code = next(e).summary.symbol_code;
        spot.innerHTML = icon(code) + '<span>' + (when === 'i dag' ? 'I dag: ' : '') + deg(det.air_temperature) + ' ' +
          describe(code.split('_')[0]).toLowerCase() + ' · ' + Math.round(det.wind_speed) + ' m/s' +
          (when === 'i dag' ? '' : ' · ' + when) + ' · ' + YR + '</span>';
        spot.title = when === 'i dag' ? 'Været nå. Varselet for 19. juni kommer omtrent ti dager før.' : 'Varsel for bryllupsdagen';
        spot.hidden = false;
      })
      .catch(function () { /* uten vær er siden like fin */ });
  });
})();
