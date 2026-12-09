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

// Været fra Yr (MET Norway Locationforecast 2.0)
(function () {
  var cards = document.querySelectorAll('.wx');
  var status = document.getElementById('vaer-status');
  if (!cards.length || !window.fetch) return;
  // Etter bryllupshelgen trengs ikke værmeldingen lenger
  if (new Date() > new Date('2027-06-21T00:00:00+02:00')) { document.getElementById('vaer').hidden = true; document.querySelector('a[href="#vaer"]').hidden = true; return; }

  var DAY = '2027-06-19';
  // Tidspunktene vi vil vise på bryllupsdagen (UTC; sommertid er UTC+2)
  var SLOTS = {
    vielse: { times: ['11:00'], from: '09:00', to: '13:00' },                 // kl. 13 (vindu kl. 11–15)
    fest: { times: ['15:00', '18:00', '21:00'], from: '14:00', to: '22:00' }  // kl. 17, 20 og 23 (vindu fra kl. 16)
  };

  var TZ = 'Europe/Oslo';
  var fmtHour = new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', timeZone: TZ });
  var fmtDay = new Intl.DateTimeFormat('nb-NO', { weekday: 'long', timeZone: TZ });
  var fmtDate = new Intl.DateTimeFormat('nb-NO', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: TZ });

  function localDate(d) { // YYYY-MM-DD i norsk tid
    var p = fmtDate.formatToParts(d), o = {};
    p.forEach(function (x) { o[x.type] = x.value; });
    return o.year + '-' + o.month + '-' + o.day;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // Nærmeste tidspunkt i varselet, innenfor maks avstand
  function nearest(series, target, maxH) {
    var best = null, bestD = Infinity;
    series.forEach(function (e) {
      var dt = Math.abs(new Date(e.time) - target);
      if (dt < bestD) { bestD = dt; best = e; }
    });
    return bestD <= maxH * 36e5 ? best : null;
  }

  function period(e) {
    var d = e.data;
    return d.next_1_hours ? { h: 1, p: d.next_1_hours } : d.next_6_hours ? { h: 6, p: d.next_6_hours } : d.next_12_hours ? { h: 12, p: d.next_12_hours } : null;
  }

  // Norsk tekst for Yr sine symbolkoder
  var WORDS = {
    clearsky: 'Klarvær', fair: 'Lettskyet', partlycloudy: 'Delvis skyet', cloudy: 'Skyet', fog: 'Tåke',
    lightrain: 'Lett regn', rain: 'Regn', heavyrain: 'Kraftig regn',
    lightrainshowers: 'Lette regnbyger', rainshowers: 'Regnbyger', heavyrainshowers: 'Kraftige regnbyger',
    lightsleet: 'Lett sludd', sleet: 'Sludd', heavysleet: 'Kraftig sludd',
    lightsleetshowers: 'Lette sluddbyger', sleetshowers: 'Sluddbyger', heavysleetshowers: 'Kraftige sluddbyger',
    lightsnow: 'Lett snø', snow: 'Snø', heavysnow: 'Kraftig snø',
    lightsnowshowers: 'Lette snøbyger', snowshowers: 'Snøbyger', heavysnowshowers: 'Kraftige snøbyger'
  };
  function describe(code) {
    var base = code.split('_')[0], thunder = /andthunder$/.test(base);
    base = base.replace(/andthunder$/, '');
    var w = WORDS[base] || WORDS[base.replace(/^light|^heavy/, '')] || 'Skiftende';
    return thunder ? w + ' og torden' : w;
  }

  // Strektegnede værikoner i samme stil som programikonene
  var CLOUD = '<path d="M20 46h26a9 9 0 0 0 1-18 13 13 0 0 0-25-2 10 10 0 0 0-2 20z"/>';
  var CLOUD_SMALL = '<path d="M24 44h22a8 8 0 0 0 1-16 11 11 0 0 0-21-2 9 9 0 0 0-2 18z"/>';
  function sun(cx, cy, r, rays) {
    var s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4, r1 = r + 4, r2 = r + rays;
      s += '<path d="M' + (cx + r1 * Math.cos(a)).toFixed(1) + ' ' + (cy + r1 * Math.sin(a)).toFixed(1) +
        'L' + (cx + r2 * Math.cos(a)).toFixed(1) + ' ' + (cy + r2 * Math.sin(a)).toFixed(1) + '"/>';
    }
    return s;
  }
  function moon(cx, cy, r) {
    return '<path d="M' + (cx + r * 0.4) + ' ' + (cy - r) + 'a' + r + ' ' + r + ' 0 1 0 ' + (r * 0.6) + ' ' + (r * 1.6) +
      'a' + (r * 0.85) + ' ' + (r * 0.85) + ' 0 0 1 -' + (r * 0.6) + ' -' + (r * 1.6) + 'z"/>';
  }
  function icon(code) {
    var base = code.split('_')[0], night = /_night$/.test(code);
    var g = '';
    if (base === 'clearsky') g = night ? moon(30, 32, 14) : sun(32, 32, 10, 9);
    else if (base === 'fog') g = '<path d="M12 24h40M8 32h48M14 40h36M20 48h24"/>';
    else {
      var soft = base === 'fair' || base === 'partlycloudy' || /showers/.test(base);
      if (soft) g += night ? moon(20, 20, 9) : sun(20, 20, 6, 5);
      g += soft ? CLOUD_SMALL : CLOUD;
      if (/thunder/.test(base)) g += '<path d="M33 48l-4 7h6l-4 7"/>';
      else if (/sleet/.test(base)) g += '<path d="M24 51l-2 5M40 51l-2 5"/><circle cx="32" cy="55" r=".8"/>';
      else if (/snow/.test(base)) g += '<circle cx="24" cy="54" r=".8"/><circle cx="32" cy="57" r=".8"/><circle cx="40" cy="54" r=".8"/>';
      else if (/rain/.test(base)) g += /heavy/.test(base) ? '<path d="M22 51l-2 6M30 51l-2 6M38 51l-2 6M46 51l-2 6"/>' : '<path d="M26 51l-2 5M34 51l-2 5M42 51l-2 5"/>';
      if (base === 'fair') g = (night ? moon(24, 26, 12) : sun(26, 28, 9, 7)) + '<path d="M34 48h14a6 6 0 0 0 0-12 8 8 0 0 0-14 1 6 6 0 0 0 0 11z"/>';
    }
    return '<svg class="wx__icon" viewBox="0 0 64 64" aria-hidden="true">' + g + '</svg>';
  }

  function deg(t) { return String(Math.round(t)).replace("-", "\u2212") + "°"; }
  function mm(x) { return (Math.round(x * 10) / 10).toString().replace('.', ',') + ' mm'; }

  function main(e, label) {
    var det = e.data.instant.details, per = period(e);
    var code = per && per.p.summary ? per.p.summary.symbol_code : 'cloudy';
    var rain = per && per.p.details && per.p.details.precipitation_amount != null ? per.p.details.precipitation_amount : null;
    return '<div class="wx__now">' +
      '<p class="wx__label">' + label + '</p>' +
      '<div class="wx__main">' + icon(code) + '<span class="wx__temp">' + deg(det.air_temperature) + '</span></div>' +
      '<p class="wx__desc">' + describe(code) + '</p>' +
      '<dl class="wx__facts">' +
      (rain != null ? '<div><dt>Nedbør</dt><dd>' + mm(rain) + (per.h > 1 ? ' <small>neste ' + per.h + ' t</small>' : '') + '</dd></div>' : '') +
      '<div><dt>Vind</dt><dd>' + Math.round(det.wind_speed) + ' m/s</dd></div>' +
      '</dl></div>';
  }
  function row(e, label) {
    var per = period(e);
    var code = per && per.p.summary ? per.p.summary.symbol_code : 'cloudy';
    var rain = per && per.p.details ? per.p.details.precipitation_amount : null;
    return '<li><span class="wx__when">' + label + '</span>' + icon(code) +
      '<span class="wx__rtemp">' + deg(e.data.instant.details.air_temperature) + '</span>' +
      '<span class="wx__rrain">' + (rain != null ? mm(rain) : '') + '</span>' +
      '<span class="sr-only">' + describe(code) + '</span></li>';
  }

  function render(card, series) {
    var role = card.getAttribute('data-role');
    var body = card.querySelector('.wx__body');
    var seen = {}, picks = [];
    var slot = SLOTS[role];
    var from = new Date(DAY + 'T' + slot.from + 'Z'), to = new Date(DAY + 'T' + slot.to + 'Z');
    var inDay = series.filter(function (e) { var d = new Date(e.time); return d >= from && d <= to; });
    slot.times.forEach(function (t) {
      var e = nearest(inDay, new Date(DAY + 'T' + t + 'Z'), 3);
      if (e && e.data.instant && !seen[e.time] && period(e)) { seen[e.time] = 1; picks.push(e); }
    });
    var who = role === 'vielse' ? 'Vielsen' : 'Festen';
    if (picks.length) {
      body.innerHTML = main(picks[0], who + ' · kl. ' + fmtHour.format(new Date(picks[0].time))) +
        (picks.length > 1 ? '<ul class="wx__rows">' + picks.slice(1).map(function (e) {
          return row(e, 'kl. ' + fmtHour.format(new Date(e.time)));
        }).join('') + '</ul>' : '');
      return true;
    }
    // Før varselet for dagen finnes: været nå og de neste tre dagene
    var now = series[0], today = localDate(new Date()), days = [], used = {};
    series.forEach(function (e) {
      var d = new Date(e.time), ld = localDate(d);
      if (ld === today || used[ld] || days.length >= 3) return;
      var mid = nearest(series, new Date(ld + 'T12:00:00Z'), 3);
      if (mid && period(mid)) { used[ld] = 1; days.push(mid); }
    });
    body.innerHTML = main(now, 'Nå') + '<ul class="wx__rows">' + days.map(function (e) {
      return row(e, cap(fmtDay.format(new Date(e.time))));
    }).join('') + '</ul>';
    return false;
  }

  var results = Array.prototype.map.call(cards, function (card) {
    var lat = (+card.getAttribute('data-lat')).toFixed(4), lon = (+card.getAttribute('data-lon')).toFixed(4);
    return fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' + lat + '&lon=' + lon)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { return render(card, j.properties.timeseries); })
      .catch(function () {
        card.querySelector('.wx__body').innerHTML = '<p class="wx__error">Fikk ikke hentet været akkurat nå.</p>';
        return null;
      });
  });
  Promise.all(results).then(function (r) {
    if (r.every(function (x) { return x === null; })) {
      status.textContent = 'Fikk ikke hentet værmeldingen. Prøv igjen senere, eller se varselet på Yr.';
    } else if (r.some(function (x) { return x === true; })) {
      status.textContent = 'Værmeldingen for lørdag 19. juni. Den oppdateres hver gang du åpner siden.';
    } else {
      status.textContent = 'Varselet for 19. juni kommer på Yr omtrent ti dager før bryllupet. Fram til da ser du været slik det er nå.';
    }
  });
})();
