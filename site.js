// Language switch (ru / en) and the change list's search.
(function () {
  var KEY = 'h4forge-lang';

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function setLang(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll('.langs button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.lang === lang);
    });
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    filter();
  }

  var input = document.getElementById('cl-search');

  function filter() {
    if (!input) return;
    var lang = document.documentElement.lang;
    var q = input.value.trim().toLowerCase();
    var root = document.querySelector('.cl[lang="' + lang + '"]');
    if (!root) return;
    var shown = 0;
    root.querySelectorAll('.sec').forEach(function (sec) {
      var n = 0;
      sec.querySelectorAll('.entry').forEach(function (e) {
        var hit = !q || e.textContent.toLowerCase().indexOf(q) >= 0;
        e.hidden = !hit;
        if (hit) n++;
      });
      sec.hidden = n === 0;
      shown += n;
    });
    root.querySelectorAll('.version').forEach(function (ver) {   // a version without hits: no heading, no link
      ver.hidden = !ver.querySelector('.sec:not([hidden])');
      var link = ver.id && document.querySelector('.vers a[href="#' + ver.id + '"]');
      if (link) link.classList.toggle('none', ver.hidden);
    });
    mark();
    var empty = root.querySelector('.empty');
    if (empty) empty.style.display = shown ? 'none' : 'block';
  }

  // The version being read is lit in the list of versions.
  function mark() {
    var nav = document.querySelector('.vers[lang="' + document.documentElement.lang + '"]');
    if (!nav) return;
    var current = null, first = null;
    nav.querySelectorAll('a').forEach(function (a) {
      var ver = document.getElementById(a.getAttribute('href').slice(1));
      if (ver.hidden) return;
      first = first || a;
      if (ver.getBoundingClientRect().top < 190) current = a;
    });
    current = current || first;
    nav.querySelectorAll('a').forEach(function (a) {
      if (a.classList.contains('on') === (a === current)) return;
      a.classList.toggle('on', a === current);
      if (a === current) nav.scrollLeft = a.offsetLeft - nav.offsetLeft - nav.clientWidth / 2;
    });
  }
  window.addEventListener('scroll', mark, { passive: true });

  document.querySelectorAll('.langs button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.lang); });
  });
  if (input) input.addEventListener('input', filter);

  var nav = (navigator.language || 'en').toLowerCase();
  setLang(stored() || (/^(ru|uk|be|kk)/.test(nav) ? 'ru' : 'en'));

  // Counters. Downloads: the public repository's Releases (download_count of
  // every asset; an asset named H4Forge_RMG* is the generator, any other the
  // mod), which also gives the download buttons the newest file: of a mod
  // release the installer, data-asset="mod-zip" the archive. Visits:
  // GoatCounter's public counter. A counter that fails to load stays hidden.
  var cfg = document.body.dataset;

  function show(kind, value) {
    document.querySelectorAll('[data-count="' + kind + '"]').forEach(function (el) {
      el.textContent = value;
    });
    document.querySelectorAll('[data-count-box="' + kind + '"]').forEach(function (el) {
      el.hidden = false;
    });
  }

  function kindOf(asset) {
    return /^H4Forge_RMG/i.test(asset.name) ? 'rmg' : 'mod';
  }

  if (cfg.repo) {
    fetch('https://api.github.com/repos/' + cfg.repo + '/releases?per_page=100')
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (releases) {
        // the count starts from the downloads of releases that are no longer there (build_site.py DOWNLOADS_BEFORE)
        var sum = { mod: Number(cfg.downloadsMod) || 0, rmg: Number(cfg.downloadsRmg) || 0 }, newest = {};
        releases = releases.filter(function (rel) { return !rel.draft; });
        // newest first: GitHub orders by the tag's commit, not by the publication
        releases.sort(function (a, b) { return a.published_at < b.published_at ? 1 : -1; });
        releases.forEach(function (rel) {
          rel.assets.forEach(function (a) {
            var k = kindOf(a);
            sum[k] += a.download_count;
            var button = k === 'mod' && /\.zip$/i.test(a.name) ? 'mod-zip' : k;
            if (!newest[button]) newest[button] = a.browser_download_url;
          });
        });
        newest.mod = newest.mod || newest['mod-zip'];
        show('mod', sum.mod.toLocaleString());
        show('rmg', sum.rmg.toLocaleString());
        document.querySelectorAll('a[data-asset]').forEach(function (a) {
          if (newest[a.dataset.asset]) a.href = newest[a.dataset.asset];
        });
      })
      .catch(function () {});
  }

  if (cfg.goatcounter) {
    fetch('https://' + cfg.goatcounter + '.goatcounter.com/counter/TOTAL.json')
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (d) { show('visits', d.count); })
      .catch(function () {});
  }
})();
