// Nedtelling til vielsen
(function () {
  var target = new Date('2027-06-19T13:00:00+02:00');
  var d = document.getElementById('cd-days');
  var h = document.getElementById('cd-hours');
  var m = document.getElementById('cd-minutes');
  function tick() {
    var ms = Math.max(0, target - new Date());
    d.textContent = Math.floor(ms / 864e5);
    h.textContent = Math.floor(ms / 36e5) % 24;
    m.textContent = Math.floor(ms / 6e4) % 60;
  }
  tick();
  setInterval(tick, 30000);
})();

// Mobilmeny
(function () {
  var btn = document.querySelector('.nav__toggle');
  var links = document.getElementById('meny');
  function set(open) {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Lukk meny' : 'Åpne meny');
    links.classList.toggle('is-open', open);
  }
  btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
  links.addEventListener('click', function (e) { if (e.target.tagName === 'A') set(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
  });
})();

// Været fra Yr (MET Norway Locationforecast 2.0, complete)
(function () {
  var cards = document.querySelectorAll('.wx');
  var status = document.getElementById('vaer-status');
  if (!cards.length || !window.fetch) return;
  // Etter bryllupshelgen trengs ikke værmeldingen lenger
  if (new Date() > new Date('2027-06-21T00:00:00+02:00')) {
    document.getElementById('vaer').hidden = true;
    document.querySelector('a[href="#vaer"]').hidden = true;
    return;
  }

  var DAY = '2027-06-19';
  // Ett tidspunkt per sted (UTC; sommertid er UTC+2), og vinduet vi godtar rundt det
  var SLOTS = {
    vielse: { label: 'Vielsen', at: '11:00', from: '09:00', to: '13:00' }, // kl. 13
    fest: { label: 'Festen', at: '15:00', from: '14:00', to: '19:00' }     // kl. 17
  };
  var fmtHour = new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', timeZone: 'Europe/Oslo' });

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
  function next(e) { return e.data.next_1_hours || e.data.next_6_hours || null; }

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
    return '<svg class="wx__icon" viewBox="0 0 64 64" role="img" aria-label="' + describe(base) + '">' + g + '</svg>';
  }

  function deg(t) { return String(Math.round(t)).replace('-', '−') + '°'; }
  function num(x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); }

  function render(card, e, label) {
    var det = e.data.instant.details, nx = next(e);
    var code = nx.summary.symbol_code, base = code.split('_')[0];
    var rain = nx.details && nx.details.precipitation_amount;
    var sunny = /^(clearsky|fair|partlycloudy)$/.test(base) && !/_night$/.test(code);
    var uv = det.ultraviolet_index_clear_sky;
    var extra = '';
    if (rain > 0) extra = '<div><dt>Nedbør</dt><dd>' + num(rain) + ' mm</dd></div>';
    else if (sunny && uv != null && uv >= 1) extra = '<div><dt>UV</dt><dd>' + Math.round(uv) + '</dd></div>';
    var feels = det.apparent_air_temperature;
    card.querySelector('.wx__body').innerHTML =
      '<p class="wx__label">' + label + '</p>' +
      '<div class="wx__main">' + icon(code) + '<span class="wx__temp">' + deg(det.air_temperature) + '</span></div>' +
      '<dl class="wx__facts">' +
      (feels != null ? '<div><dt>Føles som</dt><dd>' + deg(feels) + '</dd></div>' : '') +
      '<div><dt>Vind</dt><dd>' + Math.round(det.wind_speed) + ' m/s</dd></div>' + extra +
      '</dl>';
  }

  var results = Array.prototype.map.call(cards, function (card) {
    var lat = (+card.getAttribute('data-lat')).toFixed(4), lon = (+card.getAttribute('data-lon')).toFixed(4);
    var slot = SLOTS[card.getAttribute('data-role')];
    return fetch('https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=' + lat + '&lon=' + lon)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var series = j.properties.timeseries, e = pick(series, slot);
        if (e) { render(card, e, slot.label + ' · kl. ' + fmtHour.format(new Date(e.time))); return true; }
        render(card, series[0], 'Nå');
        return false;
      })
      .catch(function () {
        card.querySelector('.wx__body').innerHTML = '<p class="wx__error">Fikk ikke hentet været.</p>';
        return null;
      });
  });
  Promise.all(results).then(function (r) {
    if (r.every(function (x) { return x === null; })) status.textContent = 'Se værmeldingen på Yr.';
    else if (r.some(function (x) { return x === true; })) status.textContent = 'Lørdag 19. juni';
    else status.textContent = 'Varselet for 19. juni kommer omtrent ti dager før. Til da: været nå.';
  });
})();
