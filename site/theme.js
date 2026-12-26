const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const root = document.documentElement.dataset.root || '';
const escHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const getStore = k => { try { return localStorage.getItem(k); } catch { return null; } };
const setStore = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(.22,.7,.3,1)';
// Softens a list that has just been filtered
const settle = els => {
  if (!calm.matches) els.forEach(el => el.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }));
};

// Solar icons used in dynamically injected filter bars
const SEARCH_SVG = '<svg class="fa solar" aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.75" cy="10.75" r="7.25" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="m16.25 16.25 5 5"/></svg>';
const CLEAR_SVG = '<svg class="fa solar" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".45"/><path fill="currentColor" d="M14.5 9.5a.75.75 0 0 0-1.06 0L12 10.94l-1.44-1.44a.75.75 0 1 0-1.06 1.06L10.94 12l-1.44 1.44a.75.75 0 1 0 1.06 1.06L12 13.06l1.44 1.44a.75.75 0 1 0 1.06-1.06L13.06 12l1.44-1.44a.75.75 0 0 0 0-1.06Z"/></svg>';

// Theme toggle
$('.theme')?.addEventListener('click', () => {
  const d = document.documentElement.dataset;
  const next = d.theme === 'dark' ? 'light' : 'dark';
  d.theme = next;
  setStore('theme', next);
});

// Mobile drawer
$('.menu')?.addEventListener('click', () => {
  document.body.classList.toggle('nav-open');
});

// Language tabs with cross-page persistence and scroll stability
const pickTab = name => {
  $$('.tabs').forEach(t => {
    const btns = $$('[role=tab]', t);
    const match = btns.find(b => b.dataset.tab === name);
    if (!match) return;
    btns.forEach(x => {
      const on = x === match;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(x.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
  });
};

const savedTab = getStore('tab');
if (savedTab) pickTab(savedTab);

// Copy helper
const copyText = async text => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
};

document.addEventListener('click', async e => {
  const tab = e.target.closest('[role=tab]');
  if (tab) {
    const y = tab.getBoundingClientRect().top;
    setStore('tab', tab.dataset.tab);
    pickTab(tab.dataset.tab);
    window.scrollBy(0, tab.getBoundingClientRect().top - y);
    return;
  }

  const slugBtn = e.target.closest('.ev-slug[data-copy-slug]');
  if (slugBtn) {
    try {
      await copyText(slugBtn.dataset.copySlug);
      slugBtn.classList.add('copied');
      clearTimeout(slugBtn._timer);
      slugBtn._timer = setTimeout(() => slugBtn.classList.remove('copied'), 1200);
    } catch {
      // Clipboard blocked
    }
    return;
  }

  const copyBtn = e.target.closest('.copy');
  if (copyBtn) {
    const codeEl = $('code', copyBtn.closest('.code'));
    if (!codeEl) return;
    try {
      await copyText(codeEl.textContent);
      const lbl = $('.copy-lbl', copyBtn);
      copyBtn.classList.add('done');
      copyBtn.setAttribute('aria-label', 'Copied');
      if (lbl) lbl.textContent = 'Copied';
      clearTimeout(copyBtn._timer);
      copyBtn._timer = setTimeout(() => {
        copyBtn.classList.remove('done');
        copyBtn.setAttribute('aria-label', 'Copy code');
        if (lbl) lbl.textContent = 'Copy';
      }, 1500);
    } catch {
      // Clipboard blocked
    }
    return;
  }

  if (document.body.classList.contains('nav-open') && e.target.closest('main')) {
    document.body.classList.remove('nav-open');
  }
});

document.addEventListener('keydown', e => {
  const tab = e.target.closest?.('[role=tab]');
  if (tab && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const tabs = $$('[role=tab]', tab.parentNode);
    const next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.click();
    next.focus();
  }
});

// Ctrl+K search dialog with keyboard selection
const D = $('.finder');
const I = D ? $('input', D) : null;
const U = D ? $('ul', D) : null;
let searchData = null;
let activeIdx = 0;

const setActive = idx => {
  if (!U) return;
  const links = $$('li a', U);
  if (!links.length) {
    activeIdx = -1;
    return;
  }
  activeIdx = (idx + links.length) % links.length;
  links.forEach((a, i) => {
    const on = i === activeIdx;
    a.classList.toggle('active', on);
    if (on) a.scrollIntoView({ block: 'nearest' });
  });
};

const QUICK_PAGES = [
  'index.html',
  'getting-started.html',
  'how-plugins-work.html',
  'languages/index.html',
  'guides/index.html',
  'reference/events/index.html',
  'reference/api/index.html',
  'troubleshooting.html',
];

const renderSearch = () => {
  if (!U || !searchData) return;
  const raw = (I.value || '').trim();
  const w = raw.toLowerCase();
  const q = w.split(/\s+/).filter(Boolean).join('-');
  let results;
  if (!w) {
    results = QUICK_PAGES.map(p => searchData.find(x => x[1] === p)).filter(Boolean);
    if (!results.length) results = searchData.filter(x => !x[1].includes('#')).slice(0, 8);
  } else {
    results = searchData.map(x => {
      const title = x[0].toLowerCase();
      const desc = (x[2] || '').toLowerCase();
      const sec = (x[3] || '').toLowerCase();
      const parts = title.split(' · ');
      let score = 9;
      if (parts.some(p => p === w || p === q)) score = 0;
      else if (parts.some(p => p.startsWith(q) || p.startsWith(w))) score = 1;
      else if (title.includes(q) || title.includes(w)) score = 2;
      else if (desc.includes(w) || sec.includes(w)) score = 3;
      return [score, x];
    }).filter(x => x[0] < 9)
      .sort((a, b) => a[0] - b[0] || a[1][0].length - b[1][0].length)
      .slice(0, 18)
      .map(x => x[1]);
  }
  U.innerHTML = results.length
    ? results.map((x, i) => `<li><a href="${escHtml(root + x[1])}" data-i="${i}"><b>${escHtml(x[0])}</b><small>${escHtml(x[3] || '')}</small></a></li>`).join('')
    : '<li class="none">Nothing found. Try a Lodatium name like <code>block-break</code> or a Bukkit name like <code>BlockBreakEvent</code>.</li>';
  setActive(0);
};

const openFinder = async () => {
  if (!D) return;
  if (!D.open) D.showModal();
  I?.focus();
  if (!searchData) {
    try {
      const res = await fetch(root + '_/search.json');
      searchData = await res.json();
    } catch {
      U.innerHTML = '<li class="none">Could not load search index.</li>';
      return;
    }
  }
  renderSearch();
};

$('.search')?.addEventListener('click', openFinder);
$('.finder-close')?.addEventListener('click', () => D?.close());
I?.addEventListener('input', renderSearch);
U?.addEventListener('mousemove', e => {
  const a = e.target.closest('a[data-i]');
  if (a) {
    const idx = Number(a.dataset.i);
    if (idx !== activeIdx) setActive(idx);
  }
});
D?.addEventListener('click', e => {
  if (e.target === D || e.target.closest('a')) D.close();
});

addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openFinder();
    return;
  }
  if (!D?.open) return;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    setActive(activeIdx + 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    setActive(activeIdx - 1);
  } else if (e.key === 'Enter') {
    const links = $$('li a', U);
    const target = links[activeIdx] || links[0];
    if (target) {
      e.preventDefault();
      D.close();
      location.href = target.href;
    }
  }
});

// Helper to build a live filter bar
function makeFilterBar({ placeholder, pills = [], totalLabel }) {
  const bar = document.createElement('div');
  bar.className = 'filter-bar';
  const pillsHtml = pills.length
    ? `<div class="filter-pills" role="group" aria-label="Filter options">${pills.map((p, i) => `<button type="button" class="filter-pill" data-filter="${p.id}" aria-pressed="${i === 0}">${escHtml(p.label)}</button>`).join('')}</div>`
    : '';
  bar.innerHTML = `<div class="filter-input-wrap">${SEARCH_SVG}<input type="search" class="filter-input" placeholder="${escHtml(placeholder)}" aria-label="${escHtml(placeholder)}"><button type="button" class="filter-clear" aria-label="Clear search" hidden>${CLEAR_SVG}</button></div>${pillsHtml}<span class="filter-count" aria-live="polite">${escHtml(totalLabel)}</span>`;
  const input = $('.filter-input', bar);
  const clearBtn = $('.filter-clear', bar);
  const countEl = $('.filter-count', bar);
  const pillBtns = $$('.filter-pill', bar);
  return { bar, input, clearBtn, countEl, pillBtns };
}

// Live filter toolbar by page kind
const main = $('main');
const kind = main?.dataset.kind || '';
let resetActiveFilters = null;

if (kind === 'events-index') {
  const fullHeading = document.getElementById('full-list');
  const table = fullHeading?.nextElementSibling?.matches?.('table.grid')
    ? fullHeading.nextElementSibling
    : $$('article table.grid').pop();
  if (table && table.tBodies[0]) {
    const rows = $$('tbody tr', table);
    const total = rows.length;
    rows.forEach(r => {
      const cancelCell = r.cells[2];
      const isCancel = cancelCell && cancelCell.textContent.trim().toLowerCase() === 'yes';
      r.dataset.cancellable = isCancel ? '1' : '0';
      if (cancelCell) {
        cancelCell.innerHTML = isCancel
          ? '<span class="pill-yes">yes</span>'
          : '<span class="pill-no">no</span>';
      }
      r.dataset.search = r.textContent.toLowerCase();
    });

    const emptyRow = document.createElement('tr');
    emptyRow.className = 'filter-empty';
    emptyRow.hidden = true;
    emptyRow.innerHTML = '<td colspan="4">No events match that filter. <button type="button" class="filter-reset-btn">Clear filters</button></td>';
    table.tBodies[0].appendChild(emptyRow);

    const ui = makeFilterBar({
      placeholder: 'Filter by event name, description, or Bukkit class',
      pills: [
        { id: 'all', label: 'All' },
        { id: 'cancellable', label: 'Cancellable' },
      ],
      totalLabel: `${total} events`,
    });
    table.before(ui.bar);

    let mode = 'all';
    const apply = () => {
      const q = ui.input.value.trim().toLowerCase();
      ui.clearBtn.hidden = !q;
      let shown = 0;
      rows.forEach(r => {
        const okMode = mode === 'all' || (mode === 'cancellable' && r.dataset.cancellable === '1');
        const okText = !q || r.dataset.search.includes(q);
        const vis = okMode && okText;
        r.hidden = !vis;
        if (vis) shown++;
      });
      emptyRow.hidden = shown > 0;
      ui.countEl.textContent = shown === total && !q && mode === 'all'
        ? `${total} events`
        : `Showing ${shown} of ${total}`;
    };

    const reset = () => {
      ui.input.value = '';
      mode = 'all';
      ui.pillBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === 'all')));
      apply();
    };
    resetActiveFilters = reset;

    ui.input.addEventListener('input', apply);
    ui.clearBtn.addEventListener('click', () => { ui.input.value = ''; ui.input.focus(); apply(); });
    ui.pillBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.filter;
      ui.pillBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      apply();
      settle([table.tBodies[0]]);
    }));
    $('.filter-reset-btn', emptyRow).addEventListener('click', reset);
  }
}

if (kind === 'events-cat') {
  let entries = $$('.ev-entry');
  // Fallback if entries weren't pre-wrapped
  if (!entries.length) {
    const hs = $$('article h2[id]');
    if (hs.length >= 2) {
      entries = hs.map(h => {
        const sec = document.createElement('section');
        sec.className = 'ev-entry';
        h.before(sec);
        let cur = h;
        while (cur && cur !== hs[hs.length - 1].parentNode && !cur.matches('footer')) {
          const next = cur.nextSibling;
          if (cur !== h && cur.nodeType === 1 && cur.matches('h2[id]')) break;
          sec.appendChild(cur);
          cur = next;
        }
        sec.dataset.cancellable = /\|\s*cancelled\s*\|/.test(sec.textContent) ? '1' : '0';
        sec.dataset.fired = sec.querySelector('.hint.warning') ? '0' : '1';
        return sec;
      });
    }
  }

  if (entries.length) {
    const total = entries.length;
    const cancelCount = entries.filter(e => e.dataset.cancellable === '1').length;
    const activeCount = entries.filter(e => e.dataset.fired === '1').length;
    const unfiredCount = total - activeCount;
    const groups = $$('.ev-group');
    entries.forEach(e => {
      e.dataset.search = (e.textContent + ' ' + (e.dataset.event || '') + ' ' + (e.dataset.bukkit || '')).toLowerCase();
    });

    const ui = makeFilterBar({
      placeholder: 'Filter events, slugs, or Bukkit',
      pills: [
        { id: 'all', label: `All (${total})` },
        { id: 'cancellable', label: `Cancellable (${cancelCount})` },
        { id: 'active', label: `Active (${activeCount})` },
        { id: 'unfired', label: `Not fired (${unfiredCount})` },
      ],
      totalLabel: `${total} events`,
    });

    const anchor = $('.ev-list') || entries[0];
    anchor.before(ui.bar);

    const emptyBox = document.createElement('div');
    emptyBox.className = 'filter-empty-box';
    emptyBox.hidden = true;
    emptyBox.innerHTML = '<p>No events on this page match your filter.</p><button type="button" class="filter-reset-btn">Clear filters</button>';
    anchor.after(emptyBox);

    let mode = 'all';
    const apply = () => {
      const q = ui.input.value.trim().toLowerCase();
      ui.clearBtn.hidden = !q;
      const filtering = Boolean(q || mode !== 'all');
      let shown = 0;
      entries.forEach(el => {
        const okMode = mode === 'all'
          || (mode === 'cancellable' && el.dataset.cancellable === '1')
          || (mode === 'active' && el.dataset.fired === '1')
          || (mode === 'unfired' && el.dataset.fired === '0');
        const okText = !q || el.dataset.search.includes(q);
        const vis = okMode && okText;
        el.hidden = !vis;
        if (vis) shown++;
      });
      groups.forEach(gr => {
        const anyVis = $$('.ev-entry', gr).some(el => !el.hidden);
        gr.hidden = filtering && !anyVis;
      });
      emptyBox.hidden = shown > 0;
      ui.countEl.textContent = !filtering
        ? `${total} events`
        : `Showing ${shown} of ${total}`;
    };

    const reset = () => {
      ui.input.value = '';
      mode = 'all';
      ui.pillBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === 'all')));
      apply();
    };
    resetActiveFilters = reset;

    ui.input.addEventListener('input', apply);
    ui.clearBtn.addEventListener('click', () => { ui.input.value = ''; ui.input.focus(); apply(); });
    ui.pillBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.filter;
      ui.pillBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      apply();
      settle(entries.filter(el => !el.hidden).slice(0, 12));
    }));
    $('.filter-reset-btn', emptyBox).addEventListener('click', reset);
  }
}

if (kind === 'api-page') {
  const article = $('article');
  const calls = $$('.api-call', article);
  if (article && calls.length) {
    const total = calls.length;
    const asyncCount = calls.filter(c => c.dataset.async === '1').length;
    const retCount = calls.filter(c => c.dataset.returns === '1').length;
    calls.forEach(c => {
      const sum = $('.api-call-summary', c);
      c.dataset.search = ((sum ? sum.textContent : c.textContent) + ' ' + (c.dataset.call || '')).toLowerCase();
    });

    const pills = [{ id: 'all', label: `All (${total})` }];
    if (asyncCount > 0) pills.push({ id: 'async', label: `Async (${asyncCount})` });
    if (retCount > 0 && retCount < total) pills.push({ id: 'returns', label: `Returns value (${retCount})` });

    const ui = makeFilterBar({
      placeholder: 'Filter calls, params, or description',
      pills,
      totalLabel: `${total} calls`,
    });

    const expandable = calls.filter(c => c.tagName === 'DETAILS');
    if (expandable.length) {
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'api-toggle-all';
      toggleBtn.textContent = 'Expand examples';
      toggleBtn.addEventListener('click', () => {
        const visible = expandable.filter(c => !c.hidden);
        const anyClosed = visible.some(c => !c.open);
        visible.forEach(c => { c.open = anyClosed; });
        toggleBtn.textContent = anyClosed ? 'Collapse all' : 'Expand examples';
      });
      ui.countEl.before(toggleBtn);
    }

    const anchor = $('.api-jump', article) || $('h2', article) || calls[0];
    if (anchor.matches('.api-jump')) anchor.after(ui.bar);
    else anchor.before(ui.bar);

    const emptyBox = document.createElement('div');
    emptyBox.className = 'filter-empty-box';
    emptyBox.hidden = true;
    emptyBox.innerHTML = '<p>No calls on this page match your filter.</p><button type="button" class="filter-reset-btn">Clear filter</button>';
    $('footer', article).before(emptyBox);

    // Build h2/category hierarchy blocks so empty sections hide cleanly while filtering
    const h2Blocks = [];
    let curH2 = null, curCat = null;
    for (const el of [...article.children]) {
      if (el.matches('h2')) {
        curH2 = { h2: el, intro: [], cats: [], calls: [] };
        curCat = null;
        h2Blocks.push(curH2);
      } else if (el.matches('footer, .filter-empty-box')) {
        curH2 = null; curCat = null;
      } else if (curH2) {
        if (el.matches('.api-cat-head, h3')) {
          curCat = { head: el, desc: [], calls: [] };
          curH2.cats.push(curCat);
        } else if (el.matches('.api-cat-desc') && curCat) {
          curCat.desc.push(el);
        } else if (el.matches('.api-call')) {
          curH2.calls.push(el);
          if (curCat) curCat.calls.push(el);
        } else if (!curCat && !curH2.calls.length) {
          curH2.intro.push(el);
        }
      }
    }

    let mode = 'all';
    const apply = () => {
      const q = ui.input.value.trim().toLowerCase();
      ui.clearBtn.hidden = !q;
      const filtering = Boolean(q || mode !== 'all');
      let shown = 0;
      calls.forEach(c => {
        const okMode = mode === 'all'
          || (mode === 'async' && c.dataset.async === '1')
          || (mode === 'returns' && c.dataset.returns === '1');
        const okText = !q || c.dataset.search.includes(q);
        const vis = okMode && okText;
        c.hidden = !vis;
        if (vis) shown++;
      });
      h2Blocks.forEach(b => {
        b.cats.forEach(sub => {
          const hideSub = filtering && !sub.calls.some(c => !c.hidden);
          sub.head.hidden = hideSub;
          sub.desc.forEach(d => { d.hidden = hideSub; });
        });
        const anyVisible = b.calls.some(c => !c.hidden);
        const hide = filtering && !anyVisible;
        b.h2.hidden = hide;
        b.intro.forEach(el => { el.hidden = hide; });
      });
      emptyBox.hidden = shown > 0;
      ui.countEl.textContent = !filtering ? `${total} calls` : `Showing ${shown} of ${total}`;
    };

    const reset = () => {
      ui.input.value = '';
      mode = 'all';
      ui.pillBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === 'all')));
      apply();
    };
    resetActiveFilters = reset;

    ui.input.addEventListener('input', apply);
    ui.clearBtn.addEventListener('click', () => { ui.input.value = ''; ui.input.focus(); apply(); });
    ui.pillBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.filter;
      ui.pillBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      apply();
      settle(calls.filter(c => !c.hidden).slice(0, 20));
    }));
    $('.filter-reset-btn', emptyBox).addEventListener('click', reset);

    // Open target card automatically when navigated via URL hash
    const openHashTarget = () => {
      const id = location.hash.slice(1);
      if (!id) return;
      const t = document.getElementById(id);
      if (t && t.matches('details.api-call')) t.open = true;
    };
    openHashTarget();
    addEventListener('hashchange', openHashTarget);
  }
}

// Right TOC scrollspy + auto-clear filter if jumping to a hidden anchor
const asideLinks = $$('aside a');
if (asideLinks.length) {
  const linkMap = new Map(asideLinks.map(a => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        asideLinks.forEach(a => a.classList.remove('on'));
        linkMap.get(e.target.id)?.classList.add('on');
      }
    });
  }, { rootMargin: '-80px 0px -74% 0px' });
  for (const id of linkMap.keys()) {
    const h = document.getElementById(id);
    if (h) io.observe(h);
  }

  asideLinks.forEach(a => a.addEventListener('click', () => {
    const target = document.getElementById(a.hash.slice(1));
    if (target && (target.hidden || target.closest('[hidden]')) && resetActiveFilters) {
      resetActiveFilters();
    }
  }));
}

// The sidebar stays where it was between pages, and its highlight slides to the new page.
// An inline script after <nav> has already restored the scroll before the first paint.
const navEl = $('nav');
const curNav = $('a[aria-current]', navEl || document);
if (navEl && curNav) {
  let last = null;
  try { last = JSON.parse(sessionStorage.getItem('nav')); } catch { /* ignore */ }
  const top = curNav.offsetTop - navEl.scrollTop;
  if (!last) {
    navEl.scrollTop = Math.max(0, curNav.offsetTop - navEl.clientHeight / 2 + curNav.offsetHeight / 2);
  } else if (top < 0 || top + curNav.offsetHeight > navEl.clientHeight) {
    curNav.scrollIntoView({ block: 'nearest' });
  }
  if (last && last.top !== curNav.offsetTop && !calm.matches && navEl.clientHeight) {
    const pill = document.createElement('span');
    pill.className = 'nav-pill';
    pill.style.cssText = `top:${curNav.offsetTop}px;left:${curNav.offsetLeft}px;width:${curNav.offsetWidth}px;height:${curNav.offsetHeight}px`;
    navEl.classList.add('sliding');
    navEl.append(pill);
    // A long way off, it only covers the last stretch: a pill crossing the whole menu is noise.
    const from = Math.max(-240, Math.min(240, last.top - curNav.offsetTop));
    const done = () => { navEl.classList.remove('sliding'); pill.remove(); };
    pill.animate([{ transform: `translateY(${from}px)` }, { transform: 'none' }], { duration: 360, easing: EASE }).finished.then(done, done);
  }
  addEventListener('pagehide', () => {
    try { sessionStorage.setItem('nav', JSON.stringify({ scroll: navEl.scrollTop, top: curNav.offsetTop })); } catch { /* ignore */ }
  });
}

// In-page links glide when the target is near. Far targets jump, and the target lights up.
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  const target = a && document.getElementById(decodeURIComponent(a.hash.slice(1)));
  if (!target || calm.matches) return;
  if (Math.abs(target.getBoundingClientRect().top) > innerHeight * 3) return;
  const d = document.documentElement;
  d.style.scrollBehavior = 'smooth';
  setTimeout(() => { d.style.scrollBehavior = ''; }, 700);
});
