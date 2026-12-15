/* ====================================================================
   ELE.CODES — Progressive Enhancement Script (~105 lines, zero deps)
   1. Two-state Paper / CRT scheme toggle (follows OS by default)
   2. CLI-flag filtering for EXPERIMENTS
   3. Subtle less-style pager bar & keyboard navigation (j/k/g/G/t/?)
   ==================================================================== */

(() => {
  const STORAGE_KEY = 'ele-codes-scheme';
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  const schemeBtn = document.getElementById('scheme-toggle');

  function getSystemScheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function getRenderedScheme() {
    if (metaScheme?.content === 'light' || metaScheme?.content === 'dark') {
      return metaScheme.content;
    }
    return getSystemScheme();
  }

  function updateSchemeLabel() {
    if (!schemeBtn) return;
    const current = getRenderedScheme();
    schemeBtn.textContent = current === 'dark' ? 'Paper (Light)' : 'CRT (Dark)';
  }

  function toggleScheme() {
    if (!metaScheme) return;
    const target = getRenderedScheme() === 'dark' ? 'light' : 'dark';
    const system = getSystemScheme();
    try {
      if (target === system) {
        localStorage.removeItem(STORAGE_KEY);
        metaScheme.content = 'light dark';
      } else {
        localStorage.setItem(STORAGE_KEY, target);
        metaScheme.content = target;
      }
    } catch (_) {
      metaScheme.content = target === system ? 'light dark' : target;
    }
    updateSchemeLabel();
  }

  schemeBtn?.addEventListener('click', toggleScheme);

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && metaScheme) {
      metaScheme.content = (e.newValue === 'light' || e.newValue === 'dark') ? e.newValue : 'light dark';
      updateSchemeLabel();
    }
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateSchemeLabel);
  updateSchemeLabel();

  /* --- 2. CLI-Flag Experiment Filtering --- */
  const flagButtons = document.querySelectorAll('[data-flag-filter]');
  const expItems = document.querySelectorAll('.exp-item[data-status]');
  const emptyMsg = document.getElementById('exp-empty');
  const filterStatus = document.getElementById('filter-status');

  if (flagButtons.length && expItems.length) {
    for (const btn of flagButtons) {
      btn.addEventListener('click', () => {
        const chosen = btn.dataset.flagFilter;
        let visibleCount = 0;

        for (const b of flagButtons) {
          b.setAttribute('aria-pressed', String(b === btn));
        }

        for (const item of expItems) {
          const match = chosen === 'all' || item.dataset.status === chosen;
          item.hidden = !match;
          if (match) visibleCount++;
        }

        if (emptyMsg) {
          emptyMsg.hidden = visibleCount > 0;
          if (visibleCount === 0) {
            emptyMsg.textContent = `No experiments tagged --${chosen} yet.`;
          }
        }

        if (filterStatus) {
          filterStatus.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? 'experiment' : 'experiments'} for flag --${chosen}.`;
        }
      });
    }
  }

  /* --- 3. less-Style Pager Bar & Keyboard Navigation --- */
  const pagerStatus = document.getElementById('pager-status');
  const keysDialog = document.getElementById('keys-dialog');
  const openKeysBtn = document.getElementById('open-keys-btn');
  const pageName = document.body.dataset.manpage || 'ele(7)';

  openKeysBtn?.addEventListener('click', () => keysDialog?.showModal());

  let rafPending = false;
  function updatePager() {
    rafPending = false;
    if (!pagerStatus) return;
    const scrollTop = window.scrollY;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const approxLine = Math.max(1, Math.round(scrollTop / 24) + 1);
    let posLabel = 'TOP';
    if (maxScroll <= 10 || scrollTop >= maxScroll - 6) {
      posLabel = 'END';
    } else if (scrollTop > 10) {
      posLabel = `${Math.round((scrollTop / maxScroll) * 100)}%`;
    }
    pagerStatus.textContent = `Manual page ${pageName}  line ${approxLine}  (${posLabel})`;
  }

  window.addEventListener('scroll', () => {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(updatePager);
    }
  }, { passive: true });
  window.addEventListener('resize', updatePager, { passive: true });
  updatePager();

  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.matches('input, textarea, select, [contenteditable]')) return;
    if (keysDialog?.open) return;

    const behavior = prefersReduced() ? 'auto' : 'smooth';

    if (e.key === 'j') {
      window.scrollBy({ top: 160, behavior });
    } else if (e.key === 'k') {
      window.scrollBy({ top: -160, behavior });
    } else if (e.key === 'g') {
      window.scrollTo({ top: 0, behavior });
    } else if (e.key === 'G') {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
    } else if (e.key === 't') {
      toggleScheme();
    } else if (e.key === '?') {
      e.preventDefault();
      keysDialog?.showModal();
    }
  });
})();
