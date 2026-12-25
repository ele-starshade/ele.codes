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
})();