(function () {
  // Analytics events (Google tag is loaded in production only).
  function track(name, params) { if (window.gtag) window.gtag('event', name, params); }

  // Light or dark: the button switches to the other one. Choosing what the system
  // already asks for clears the saved choice, so the page follows the system again.
  var themeBtn = document.querySelector('[data-theme-toggle]');
  if (themeBtn) {
    var root = document.documentElement, system = window.matchMedia('(prefers-color-scheme: dark)');
    var shown = function () { return root.dataset.theme || (system.matches ? 'dark' : 'light'); };
    var label = function () { themeBtn.firstChild.textContent = themeBtn.title = 'Switch to ' + (shown() === 'dark' ? 'light' : 'dark') + ' mode'; };
    themeBtn.addEventListener('click', function () {
      var next = shown() === 'dark' ? 'light' : 'dark', follows = next === (system.matches ? 'dark' : 'light');
      if (follows) delete root.dataset.theme; else root.dataset.theme = next;
      try { if (follows) localStorage.removeItem('theme'); else localStorage.setItem('theme', next); } catch (e) {}
      label();
    });
    system.addEventListener('change', label);
    themeBtn.hidden = false;
    label();
  }

  // Posts page: /posts/#careers opens with that topic chosen.
  var pick = location.hash && document.getElementById('f-' + location.hash.slice(1));
  if (pick && pick.type === 'radio') pick.checked = true;

  // Posts page: the list is narrowed by the topic and the search at once.
  // After either changes, hide year headings left with no rows and say so when
  // nothing is left at all.
  var form = document.querySelector('[data-search]');
  if (form) {
    var q = form.querySelector('input'), years = document.querySelectorAll('.year'), rows = document.querySelectorAll('.year li');
    var none = document.querySelector('.empty--none'), index, loading;
    var tidy = function () {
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

  // Looping videos: visitors who ask for reduced motion get controls instead of autoplay.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('video[data-loop]').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });
  }

  // Run fn now and after each scroll, at most once a frame.
  function onScroll(fn) {
    var queued;
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(); });
    }, { passive: true });
    fn();
  }

  // Long posts: build the contents list from the h2 headings.
  var toc = document.querySelector('[data-toc]'), heads = document.querySelectorAll('.prose h2[id]');
  if (toc && heads.length > 2) {
    var ol = toc.querySelector('ol');
    var links = [];
    heads.forEach(function (h) { var li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + h.id; a.textContent = h.textContent; li.appendChild(a); ol.appendChild(li); links.push(a); });
    toc.hidden = false;
    // Mark the section being read: the last heading that has passed the top of the window.
    var mark = function () {
      var now = -1;
      heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < 140) now = i; });
      links.forEach(function (a, i) { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    onScroll(mark);
    if (window.matchMedia('(max-width: 60rem)').matches) toc.removeAttribute('open');  /* the tablet breakpoint in site.css */
  }

  // Posts: a "Top" link once the reader is two screens down.
  var totop = document.querySelector('[data-totop]');
  if (totop) onScroll(function () { totop.hidden = window.scrollY < 2 * window.innerHeight; });

  // Posts: a link on each section heading and a copy button on each code block.
  // Both copy to the clipboard and say so for a moment, on the control and to screen readers.
  var said = document.createElement('p');
  said.className = 'vh'; said.setAttribute('role', 'status');
  document.body.appendChild(said);
  function copy(text, el, label) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(function () {
      el.textContent = said.textContent = 'Copied';
      setTimeout(function () { el.textContent = label; said.textContent = ''; }, 1500);
    }).catch(function () {});
  }
  document.querySelectorAll('.prose h2[id], .prose h3[id]').forEach(function (h) {
    var a = document.createElement('a');
    a.className = 'anchor'; a.href = '#' + h.id; a.textContent = '#';
    a.setAttribute('aria-label', 'Link to this section: ' + h.textContent);
    a.addEventListener('click', function () { copy(a.href, a, '#'); });
    h.appendChild(a);
  });
  if (navigator.clipboard) document.querySelectorAll('.prose pre').forEach(function (pre) {
    var box = document.createElement('div'), b = document.createElement('button');
    box.className = 'code'; b.type = 'button'; b.className = 'code__copy'; b.textContent = 'Copy';
    b.addEventListener('click', function () { copy(pre.textContent.replace(/\n$/, ''), b, 'Copy'); });
    pre.parentNode.insertBefore(box, pre);
    box.appendChild(pre); box.appendChild(b);
  });
})();
