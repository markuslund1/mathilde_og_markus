var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nedtelling til vielsen: teller opp hver gang den kommer inn i synet, og sekundene tikker
(function () {
  var target = new Date('2027-06-19T13:00:00+02:00');
  var el = ['days', 'hours', 'minutes', 'seconds'].map(function (id) { return document.getElementById('cd-' + id); });
  var label = document.getElementById('cd-label');
  var band = document.querySelector('.countdown');
  var counting = false, start = null, DUR = 1600;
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
    if (!counting) return;
    if (start === null) start = t;
    var k = Math.min(1, (t - start) / DUR), e = 1 - Math.pow(1 - k, 4);
    show(parts().slice(0, 4).map(function (v) { return Math.round(v * e); }), false);
    if (k < 1) requestAnimationFrame(countUp); else counting = false;
  }
  var timer = setInterval(function () {
    var p = parts();
    if (!counting) show(p, true);
    if (p[4] === 0) { label.textContent = 'Vi har sagt ja!'; clearInterval(timer); }
  }, 1000);
  show(parts(), false);
  if (REDUCED || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (en) {
    if (en[0].isIntersecting) { counting = true; start = null; requestAnimationFrame(countUp); }
    else { counting = false; show([0, 0, 0, 0], false); }
  }, { threshold: 0.3 }).observe(band);
})();

// Innhold som glir og fader inn når det scrolles inn i synet, og ut igjen når det forlater det
(function () {
  var items = document.querySelectorAll('[data-reveal]');
  if (REDUCED || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(items, function (n) { n.classList.add('is-in'); });
    return;
  }
  // Vi observerer en forelder som ikke selv animeres, så flytting og klipping ikke får
  // elementene til å blinke inn og ut. Klippede felt følger forelderen til feltet.
  var groups = new Map();
  Array.prototype.forEach.call(items, function (n) {
    var clip = n.closest('[data-reveal^="wipe"], [data-reveal="photo"]');
    var anchor = clip ? clip.parentElement : n.parentElement;
    while (anchor.hasAttribute('data-reveal')) anchor = anchor.parentElement;
    if (!groups.has(anchor)) groups.set(anchor, []);
    groups.get(anchor).push(n);
  });
  var settle = new WeakMap();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      groups.get(e.target).forEach(function (n) {
        n.classList.toggle('is-in', e.isIntersecting);
        if (n.getAttribute('data-reveal') !== 'photo') return;
        clearTimeout(settle.get(n));
        n.classList.remove('is-settled');
        if (e.isIntersecting) settle.set(n, setTimeout(function () { n.classList.add('is-settled'); }, 2300));
      });
    });
  }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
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

// Toppfelt med burgermeny når hovedmenyen er ute av synet.
// Sjekkes ved hver scroll i stedet for bare når menyen krysser kanten, så feltet
// alltid er der når man er nedover på siden (også etter hopp via lenker og ved innlasting).
(function () {
  var bar = document.getElementById('topbar'), btn = bar.querySelector('.burger');
  var menu = document.getElementById('meny'), main = document.getElementById('hovedmeny');
  function setOpen(open) {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Lukk meny' : 'Åpne meny');
    menu.classList.toggle('is-open', open);
  }
  function check() {
    var shown = main.getBoundingClientRect().bottom < 0;
    if (shown === bar.classList.contains('is-shown')) return;
    bar.classList.toggle('is-shown', shown);
    if (!shown) setOpen(false);
  }
  btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') setOpen(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false); btn.focus(); }
  });
  document.addEventListener('click', function (e) { if (!bar.contains(e.target)) setOpen(false); });
  var queued = false;
  function onScroll() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; check(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', check);
  window.addEventListener('pageshow', check);
  window.addEventListener('hashchange', check);
  check();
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

  // Strektegnede, levende værsymboler: solstrålene roterer, skyene driver, regnet drypper
  function sun(cx, cy, r, ray) {
    var s = '<g class="wx-rays" style="transform-origin:' + cx + 'px ' + cy + 'px">';
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4, c = Math.cos(a), n = Math.sin(a);
      s += '<path d="M' + (cx + (r + 4) * c).toFixed(1) + ' ' + (cy + (r + 4) * n).toFixed(1) + 'L' +
        (cx + (r + ray) * c).toFixed(1) + ' ' + (cy + (r + ray) * n).toFixed(1) + '"/>';
    }
    return s + '</g><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
  }
  function moon(cx, cy, r) {
    return '<path class="wx-moon" d="M' + (cx + r * .4) + ' ' + (cy - r) + 'a' + r + ' ' + r + ' 0 1 0 ' + r * .6 + ' ' + r * 1.6 +
      'a' + r * .85 + ' ' + r * .85 + ' 0 0 1 -' + r * .6 + ' -' + r * 1.6 + 'z"/>';
  }
  function falling(cls, shapes) {
    return shapes.map(function (d, i) {
      return '<g class="' + cls + '" style="animation-delay:' + (-i * 0.37).toFixed(2) + 's">' + d + '</g>';
    }).join('');
  }
  function icon(code) {
    var base = code.split('_')[0], night = /_night$/.test(code), g;
    if (base === 'clearsky') g = night ? moon(30, 32, 14) : sun(32, 32, 10, 9);
    else if (base === 'fog') g = '<g class="wx-fog"><path d="M12 24h40M14 40h36"/></g><g class="wx-fog wx-fog--b"><path d="M8 32h48M20 48h24"/></g>';
    else if (base === 'fair') g = (night ? moon(24, 26, 12) : sun(26, 28, 9, 7)) + '<path class="wx-cloud" d="M34 48h14a6 6 0 0 0 0-12 8 8 0 0 0-14 1 6 6 0 0 0 0 11z"/>';
    else {
      var soft = base === 'partlycloudy' || /showers/.test(base);
      g = (soft ? (night ? moon(20, 20, 9) : sun(20, 20, 6, 5)) + '<path class="wx-cloud" d="M24 44h22a8 8 0 0 0 1-16 11 11 0 0 0-21-2 9 9 0 0 0-2 18z"/>'
        : '<path class="wx-cloud" d="M20 46h26a9 9 0 0 0 1-18 13 13 0 0 0-25-2 10 10 0 0 0-2 20z"/>');
      if (/thunder/.test(base)) g += '<path class="wx-bolt" d="M33 48l-4 7h6l-4 7"/>';
      if (/sleet/.test(base)) g += falling('wx-drop', ['<path d="M24 51l-2 5"/>', '<circle cx="32" cy="53" r="1"/>', '<path d="M40 51l-2 5"/>']);
      else if (/snow/.test(base)) g += falling('wx-flake', ['<circle cx="24" cy="53" r="1.2"/>', '<circle cx="32" cy="53" r="1.2"/>', '<circle cx="40" cy="53" r="1.2"/>']);
      else if (/rain/.test(base)) g += falling('wx-drop', /heavy/.test(base)
        ? ['<path d="M22 51l-2 6"/>', '<path d="M30 51l-2 6"/>', '<path d="M38 51l-2 6"/>', '<path d="M46 51l-2 6"/>']
        : ['<path d="M26 51l-2 5"/>', '<path d="M34 51l-2 5"/>', '<path d="M42 51l-2 5"/>']);
    }
    return '<svg class="wx__icon" viewBox="0 0 64 64" aria-hidden="true">' + g + '</svg>';
  }
  // Bølgende vindstriper; jo mer vind, jo raskere bølger de
  function wind(ms) {
    var dur = Math.max(0.9, 4 - ms * 0.3).toFixed(2) + 's';
    return '<svg class="wx__wind" viewBox="0 0 64 64" aria-hidden="true" style="--wind:' + dur + '">' +
      '<path class="wx-gust" d="M6 22c8-6 14 6 22 0s14-6 22 0c4 3 8 3 10 0"/>' +
      '<path class="wx-gust wx-gust--b" d="M4 34c8-6 14 6 22 0s14-6 22 0c4 3 8 3 12 0"/>' +
      '<path class="wx-gust wx-gust--c" d="M10 46c8-6 14 6 22 0s12-5 18-1"/></svg>';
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
        var det = e.data.instant.details, code = next(e).summary.symbol_code, today = when === 'i dag';
        spot.innerHTML = icon(code) +
          '<span class="wx__text"><span class="wx__temp num">' + deg(det.air_temperature) + '</span> ' +
          (today ? 'i dag, ' : '') + describe(code.split('_')[0]).toLowerCase() + (today ? '' : ' ' + when) + '</span>' +
          '<span class="wx__windbox">' + wind(det.wind_speed) + '<span class="num">' + Math.round(det.wind_speed) + ' m/s</span></span>' +
          '<span class="wx__src">' + YR + '</span>';
        spot.title = when === 'i dag' ? 'Været nå. Varselet for 19. juni kommer omtrent ti dager før.' : 'Varsel for bryllupsdagen';
        spot.hidden = false;
      })
      .catch(function () { /* uten vær er siden like fin */ });
  });
})();
