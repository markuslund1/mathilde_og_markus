// Nedtelling til vielsen
(function () {
  var target = new Date('2027-06-19T13:00:00+02:00');
  var el = {
    d: document.getElementById('cd-days'), h: document.getElementById('cd-hours'),
    m: document.getElementById('cd-minutes'), s: document.getElementById('cd-seconds')
  };
  var label = document.getElementById('cd-label');
  function pad(n) { return String(n).padStart(2, '0'); }
  function tick() {
    var ms = Math.max(0, target - new Date());
    el.d.textContent = Math.floor(ms / 864e5);
    el.h.textContent = pad(Math.floor(ms / 36e5) % 24);
    el.m.textContent = pad(Math.floor(ms / 6e4) % 60);
    el.s.textContent = pad(Math.floor(ms / 1e3) % 60);
    if (ms === 0) { label.textContent = 'Vi har sagt ja!'; clearInterval(timer); }
  }
  var timer = setInterval(tick, 1000);
  tick();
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
        var e = pick(j.properties.timeseries, slot);
        if (e) {
          var det = e.data.instant.details, code = next(e).summary.symbol_code;
          spot.innerHTML = icon(code) + '<span>' + deg(det.air_temperature) + ' ' +
            describe(code.split('_')[0]).toLowerCase() + ' · ' + Math.round(det.wind_speed) + ' m/s · kl. ' +
            fmtHour.format(new Date(e.time)) + ' · ' + YR + '</span>';
        } else {
          spot.innerHTML = '<span>Værvarsel fra ' + YR + ' ca. ti dager før</span>';
        }
        spot.hidden = false;
      })
      .catch(function () { /* uten vær er siden like fin */ });
  });
})();
