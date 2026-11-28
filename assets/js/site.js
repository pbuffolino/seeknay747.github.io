// Side switch: Pat / seeknay / both. A side chosen by a click or a ?side= link is
// kept for the tab's session. A post's own tag only colours that one page.
(function () {
  var root = document.documentElement, order = { pat: 0, both: 1, seeknay: 2 }, tidy;
  // Analytics events (Google tag is loaded in production only).
  function track(name, params) { if (window.gtag) window.gtag('event', name, params); }
  function remember(side) { try { sessionStorage.setItem('side', side); } catch (e) {} }
  function show(side) {
    root.dataset.side = side;
    document.querySelectorAll('.pick').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pick === side)); });
    if (tidy) tidy();
  }
  function choose(side) {
    show(side);
    remember(side);
    var url = new URL(location.href);
    if (side === 'both') url.searchParams.delete('side'); else url.searchParams.set('side', side);
    history.replaceState(null, '', url);
  }
  var linked = new URLSearchParams(location.search).get('side');
  if (order[linked] !== undefined) remember(linked);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick]'); if (!b) return;
    var side = b.dataset.pick === root.dataset.side ? 'both' : b.dataset.pick;
    root.dataset.dir = order[side] < order[root.dataset.side] ? 'back' : 'fwd';
    if (document.startViewTransition) document.startViewTransition(function () { choose(side); }); else choose(side);
    track('side_switch', { side: side });
  });

  // Posts page: /posts/#careers opens with that topic chosen.
  var pick = location.hash && document.getElementById('f-' + location.hash.slice(1));
  if (pick && pick.type === 'radio') pick.checked = true;

  // Posts page: the list is narrowed by the side, the topic and the search at once.
  // After any of them changes, hide year headings left with no rows and say so when
  // nothing is left at all.
  var form = document.querySelector('[data-search]');
  if (form) {
    var q = form.querySelector('input'), years = document.querySelectorAll('.year'), rows = document.querySelectorAll('.year li');
    var none = document.querySelector('.empty--none'), index, loading;
    tidy = function () {
      var shown = 0;
      years.forEach(function (y) {
        y.hidden = false;
        var n = 0;
        y.querySelectorAll('li').forEach(function (li) { if (li.offsetParent) n++; });
        y.hidden = !n;
        shown += n;
      });
      var topicNote = [].some.call(document.querySelectorAll('.empty[data-topic]'), function (el) { return el.offsetParent; });
      none.hidden = shown > 0 || topicNote;
      return shown;
    };
    // Search. The index is fetched the first time something is typed.
    var run = function () {
      var words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      rows.forEach(function (li) {
        var text = index[li.dataset.u] || '';
        li.hidden = !words.every(function (w) { return text.indexOf(w) > -1; });
      });
      return tidy();
    };
    var search = function () {
      if (index) return run();
      if (loading || !q.value.trim()) return;
      loading = true;
      fetch(form.dataset.search).then(function (r) { return r.json(); }).then(function (list) {
        index = {}; list.forEach(function (p) { index[p.u] = p.t; }); run();
      }).catch(function () { loading = false; });
    };
    form.hidden = false;
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    // Analytics: a typed term is sent only when it matched a post, so it is made of
    // words already on this site. Anything else is counted without its text.
    var told;
    q.addEventListener('input', function () {
      search();
      clearTimeout(told);
      told = setTimeout(function () {
        var term = q.value.trim();
        if (term.length < 3 || !index) return;
        if (run() > 0) track('search', { search_term: term.toLowerCase().slice(0, 60) }); else track('search_no_results', {});
      }, 1500);
    });
    document.addEventListener('change', function (e) { if (e.target.name === 'lane') tidy(); });
    var asked = new URLSearchParams(location.search).get('q');
    if (asked) { q.value = asked; search(); }
  }
  show(root.dataset.side || 'both');

  // Cookie choice: analytics loads only after "Accept" (head.html defines loadAnalytics
  // in production). The choice is kept in this browser and can be changed from the footer.
  var banner = document.querySelector('[data-consent]'), reopen = document.querySelector('[data-consent-open]');
  if (banner && reopen) {
    var fromFooter = false;
    var saved = function () { try { return localStorage.getItem('analytics_consent'); } catch (e) { return null; } };
    // Not accepted: stop any running tag and remove its cookies from this host and its parents.
    var stop = function () {
      if (window.analyticsId) window['ga-disable-' + window.analyticsId] = true;
      window.gtag = undefined;
      var host = location.hostname.split('.');
      document.cookie.split(';').forEach(function (c) {
        var name = c.trim().split('=')[0]; if (!/^_ga(_|$)/.test(name)) return;
        document.cookie = name + '=; Max-Age=0; path=/';
        for (var i = 0; i < host.length - 1; i++) document.cookie = name + '=; Max-Age=0; path=/; domain=' + host.slice(i).join('.');
      });
    };
    var act = function (value) { if (value === 'granted') { if (window.loadAnalytics) window.loadAnalytics(); } else stop(); };
    // Also runs when the choice changes in another tab or the page returns from the back/forward cache.
    var sync = function () { var v = saved(); banner.hidden = v === 'granted' || v === 'denied'; act(v); };
    sync();
    window.addEventListener('pageshow', function (e) { if (e.persisted) sync(); });
    window.addEventListener('storage', function (e) { if (e.key === 'analytics_consent') sync(); });
    reopen.hidden = false;
    reopen.addEventListener('click', function () { fromFooter = true; banner.hidden = false; banner.querySelector('button').focus(); });
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-consent-set]'); if (!b) return;
      try { localStorage.setItem('analytics_consent', b.dataset.consentSet); } catch (err) {}
      banner.hidden = true;
      act(b.dataset.consentSet);
      if (fromFooter) reopen.focus();
    });
  }
  // Home page: follower counts. The page carries the last-known numbers; they count up
  // once, and the links page's live file replaces them when it answers in time.
  var reach = document.querySelector('[data-reach]');
  if (reach) {
    var cells = [].slice.call(reach.querySelectorAll('[data-count]')), sum = reach.querySelector('[data-reach-total]');
    var fmt = new Intl.NumberFormat('en-US'), started = performance.now(), settled;
    var paint = function (share) {
      var total = 0;
      cells.forEach(function (el) { total += +el.dataset.value; el.textContent = fmt.format(Math.round(el.dataset.value * share)); });
      sum.textContent = fmt.format(Math.round(total * share));
    };
    var tick = function (now) {
      var t = Math.min(1, (now - started) / 1100);
      paint(1 - Math.pow(1 - t, 4));
      if (t < 1) requestAnimationFrame(tick); else settled = true;
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) settled = true; else requestAnimationFrame(tick);
    if (window.AbortController) {
      var cut = new AbortController(), giveUp = setTimeout(function () { cut.abort(); }, 3000);
      fetch(reach.dataset.reach, { credentials: 'omit', signal: cut.signal }).then(function (r) {
        if (!r.ok) throw new Error('unavailable');
        return r.json();
      }).then(function (data) {
        clearTimeout(giveUp);
        var stamp = reach.querySelector('[data-reach-date]'), when = new Date(typeof data.updatedAt === 'string' ? data.updatedAt : NaN);
        if (isNaN(when)) return;
        cells.forEach(function (el) {
          var c = data[el.dataset.count] && data[el.dataset.count].count;
          if (Number.isSafeInteger(c) && c >= 0) el.dataset.value = c;
        });
        if (when > new Date(stamp.dateTime)) {
          stamp.dateTime = when.toISOString().slice(0, 10);
          stamp.textContent = when.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
        }
        if (settled) paint(1);
      }).catch(function () {});
    }
  }

  // Looping videos: visitors who ask for reduced motion get controls instead of autoplay.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('video[data-loop]').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });
  }

  // Long posts: build the contents list from the h2 headings.
  var toc = document.querySelector('[data-toc]'), heads = document.querySelectorAll('.prose h2[id]');
  if (toc && heads.length > 2) {
    var ol = toc.querySelector('ol');
    heads.forEach(function (h) { var li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + h.id; a.textContent = h.textContent; li.appendChild(a); ol.appendChild(li); });
    toc.hidden = false;
    if (window.matchMedia('(max-width: 60rem)').matches) toc.removeAttribute('open');  /* the tablet breakpoint in site.css */
  }
})();
