var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nedtelling til vielsen: hvert siffer står på et hjul, som på en kodelås.
// Første gang feltet vises snurrer hjulene frem til riktig tall; deretter ruller de ett hakk om gangen.
(function () {
  var target = new Date('2027-06-19T13:00:00+02:00');
  var label = document.getElementById('cd-label');
  var band = document.querySelector('.countdown');
  // Hver enhet: hvor mange sifre, og hvor mange tall hvert hjul har (minutter og sekunder har 0–5 på tierhjulet)
  var units = [
    { id: 'days', bases: null },
    { id: 'hours', bases: [3, 10] },
    { id: 'minutes', bases: [6, 10] },
    { id: 'seconds', bases: [6, 10] }
  ].map(function (u) { u.el = document.getElementById('cd-' + u.id); u.wheels = []; return u; });

  function parts() {
    var ms = Math.max(0, target - new Date());
    return [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60, ms];
  }

  // Et hjul har tallene sine tre ganger etter hverandre; i ro står det i den midterste runden,
  // så det alltid finnes et tall over og under å rulle til.
  function makeWheel(base) {
    var w = document.createElement('span'), strip = document.createElement('span');
    w.className = 'wheel'; strip.className = 'wheel__strip';
    for (var r = 0; r < 3; r++) for (var d = 0; d < base; d++) {
      var c = document.createElement('span'); c.className = 'wheel__cell'; c.textContent = d; strip.appendChild(c);
    }
    w.appendChild(strip);
    return { el: w, strip: strip, base: base, value: 0, pos: base };
  }
  function place(wh, pos, animate, dur) {
    wh.strip.style.transition = animate && !REDUCED ? 'transform ' + (dur || 600) + 'ms var(--wheel-ease)' : 'none';
    wh.strip.style.transform = 'translateY(' + (-pos * 1.4) + 'em)'; // 1.4em per siffer: 1em tall + luft (se .wheel__cell)
    wh.pos = pos;
  }
  // Etter en rulling til en av ytterrundene hopper hjulet stille tilbake til samme tall i midten
  function settle(wh) {
    if (wh.pos === wh.value + wh.base) return;
    place(wh, wh.value + wh.base, false);
  }
  function setWheel(wh, v, mode) {
    if (mode === 'jump') { wh.value = v; place(wh, v + wh.base, false); return; }
    if (mode === 'spin') {
      // Åpningssnurr: fra 0 i øverste runde, en hel runde rundt og inn på tallet
      place(wh, 0, false); void wh.strip.offsetWidth;
      wh.value = v; place(wh, v + wh.base, true, 1500 + wh.delay);
      return;
    }
    if (v === wh.value) return;
    var old = wh.value; wh.value = v;
    // Nedtelling: tallet kommer ovenfra. Går hjulet rundt (0 → 9), rulles det inn i øverste runde.
    var pos = v < old ? v + wh.base : v;
    place(wh, pos, true);
  }

  function build(u, digits) {
    var bases = u.bases || Array.apply(null, Array(digits)).map(function () { return 10; });
    var sr = document.createElement('span'); sr.className = 'sr-only';
    var box = document.createElement('span'); box.className = 'wheels'; box.setAttribute('aria-hidden', 'true');
    u.wheels = bases.map(function (b) {
      var wh = makeWheel(b); box.appendChild(wh.el);
      wh.strip.addEventListener('transitionend', function () { settle(wh); });
      return wh;
    });
    u.wheels.forEach(function (wh, i) { wh.delay = (u.order * 4 + i) * 90; });
    u.el.textContent = ''; u.el.appendChild(box); u.el.appendChild(sr); u.sr = sr;
  }
  function digitsOf(u, v) {
    var n = u.wheels.length, out = [];
    for (var i = n - 1; i >= 0; i--) { out[i] = v % 10; v = Math.floor(v / 10); }
    return out;
  }
  function show(vals, mode) {
    units.forEach(function (u, i) {
      var v = vals[i];
      if (u.id === 'days') {
        var need = Math.max(2, String(v).length);
        if (u.wheels.length !== need) { build(u, need); if (mode === 'roll') mode = 'jump'; }
      }
      u.sr.textContent = v;
      digitsOf(u, v).forEach(function (d, k) { setWheel(u.wheels[k], d, mode); });
    });
  }

  units.forEach(function (u, i) { u.order = i; build(u, u.bases ? u.bases.length : Math.max(2, String(parts()[0]).length)); });

  function run() {
    var timer;
    function tick() {
      var p = parts();
      show(p, 'roll');
      if (p[4] === 0) { label.textContent = 'Vi har sagt ja!'; clearInterval(timer); }
    }
    // Synkroniser med hele sekunder, så sifrene skifter samtidig med klokka
    setTimeout(function () { tick(); timer = setInterval(tick, 1000); }, (target - new Date()) % 1000);
  }
  if (REDUCED || !('IntersectionObserver' in window)) { show(parts(), 'jump'); run(); return; }
  show([0, 0, 0, 0], 'jump');
  var io = new IntersectionObserver(function (en) {
    if (!en[0].isIntersecting) return;
    io.disconnect();
    show(parts(), 'spin');
    setTimeout(run, 1900);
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

// Burgermenyen i toppfeltet, som alltid er synlig
(function () {
  var bar = document.getElementById('topbar'), btn = bar.querySelector('.burger');
  var menu = document.getElementById('meny');
  function setOpen(open) {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Lukk meny' : 'Åpne meny');
    menu.classList.toggle('is-open', open);
  }
  btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') setOpen(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false); btn.focus(); }
  });
  document.addEventListener('click', function (e) { if (!bar.contains(e.target)) setOpen(false); });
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

// Kjøretid: hvor lenge det tar å kjøre til kirken og bedehuset fra der gjesten er nå.
// Posisjonen spørres om først når gjesten trykker (eller med en gang, hvis de allerede har sagt ja før).
// Med en Google-nøkkel beregnes ruten av Google Routes API med trafikken akkurat nå (kø, stengte veier).
// Uten nøkkel, eller hvis Google svikter, brukes OSRM (OpenStreetMap), som ikke tar hensyn til trafikk.
// Posisjonen lagres ikke noe sted.
(function () {
  // Google Maps Platform-nøkkel med kun «Routes API» aktivert, begrenset til nettstedets adresse.
  // Nøkkelen er synlig for alle som åpner siden, så begrensningene i Google Cloud er det som beskytter den.
  var GOOGLE_KEY = '';
  var spots = document.querySelectorAll('.drive');
  if (!spots.length || !('geolocation' in navigator)) {
    Array.prototype.forEach.call(spots, function (s) { s.hidden = true; });
    return;
  }
  var position = null; // ett felles løfte, så begge stedene bruker samme posisjon

  function here() {
    if (!position) {
      position = new Promise(function (resolve, reject) {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
      });
      position.catch(function () { position = null; }); // la gjesten prøve igjen
    }
    return position;
  }

  function duration(sec) {
    var min = Math.round(sec / 60);
    if (min >= 30) min = Math.round(min / 5) * 5;
    var h = Math.floor(min / 60), m = min % 60, parts = [];
    if (h) parts.push(h + (h === 1 ? ' time' : ' timer'));
    if (m) parts.push(m + (m === 1 ? ' minutt' : ' minutter'));
    return 'ca. ' + parts.join(' og ');
  }

  function km(m) {
    var k = m / 1000;
    return (k < 10 ? k.toFixed(1).replace('.', ',') : Math.round(k)) + ' km';
  }

  // Google Routes API: kjøretid med trafikken nå. Gir { duration, distance, traffic } eller null (ingen rute).
  function viaGoogle(from, to) {
    function point(p) { return { location: { latLng: { latitude: p.lat, longitude: p.lon } } }; }
    return fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_KEY,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters'
      },
      body: JSON.stringify({ origin: point(from), destination: point(to), travelMode: 'DRIVE', routingPreference: 'TRAFFIC_AWARE', languageCode: 'nb' })
    })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var r = j.routes && j.routes[0];
        return r ? { duration: parseInt(r.duration, 10), distance: r.distanceMeters, traffic: true } : null;
      });
  }

  // OSRM (OpenStreetMap): reserve uten nøkkel, uten trafikk.
  function viaOsrm(from, to) {
    return fetch('https://router.project-osrm.org/route/v1/driving/' + from.lon.toFixed(5) + ',' + from.lat.toFixed(5) + ';' +
        to.lon + ',' + to.lat + '?overview=false')
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var r = j.code === 'Ok' && j.routes && j.routes[0];
        return r ? { duration: r.duration, distance: r.distance, traffic: false } : null;
      });
  }

  function retry(spot, text) {
    spot.classList.remove('drive--busy');
    spot.innerHTML = text + ' <button type="button" class="drive__btn">Prøv igjen</button>';
  }

  function run(spot) {
    var name = spot.getAttribute('data-name');
    var lat = spot.getAttribute('data-lat'), lon = spot.getAttribute('data-lon');
    spot.classList.add('drive--busy');
    spot.textContent = 'Finner ut hvor du er …';
    here()
      .then(function (pos) {
        spot.textContent = 'Regner ut kjøretiden …';
        var from = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        var to = { lat: +lat, lon: +lon };
        var google = GOOGLE_KEY ? viaGoogle(from, to) : Promise.reject();
        return google
          .catch(function () { return viaOsrm(from, to); })
          .then(function (route) {
            spot.classList.remove('drive--busy');
            if (!route) {
              spot.textContent = 'Vi fant ingen kjørerute til ' + name + ' fra der du er nå.';
              return;
            }
            if (route.duration < 120) {
              spot.innerHTML = 'Du er nesten fremme ved ' + name + '!';
              return;
            }
            spot.innerHTML = 'Det vil ta <strong class="num">' + duration(route.duration) + '</strong> å kjøre til ' + name +
              ' fra din posisjon <span class="num">(' + km(route.distance) + ')</span>' +
              (route.traffic ? ', med trafikken akkurat nå.' : '.');
          }, function () {
            retry(spot, 'Vi klarte ikke å regne ut kjøretiden akkurat nå.');
          });
      }, function (err) {
        retry(spot, err && err.code === 1
          ? 'Du må gi siden lov til å se posisjonen din for å få kjøretiden.'
          : 'Vi fant ikke posisjonen din.');
      });
  }

  function runAll() { Array.prototype.forEach.call(spots, run); }

  // Ett trykk regner ut kjøretiden til begge stedene
  Array.prototype.forEach.call(spots, function (spot) {
    spot.addEventListener('click', function (e) {
      if (e.target.closest('.drive__btn')) runAll();
    });
  });

  // Har gjesten allerede gitt tillatelse før, vis kjøretiden med en gang
  if (navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: 'geolocation' }).then(function (p) {
      if (p.state === 'granted') runAll();
    }, function () {});
  }
})();
