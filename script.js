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
