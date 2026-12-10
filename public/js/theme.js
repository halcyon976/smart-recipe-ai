(() => {
  const storageKey = 'smart-recipe-ai-theme';
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem(storageKey);
  } catch {
    // Theme switching still works for this page if storage is unavailable.
  }

  const systemPrefersDark = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-color-scheme: dark)').matches;
  let currentTheme = savedTheme === 'light' || savedTheme === 'dark'
    ? savedTheme
    : systemPrefersDark ? 'dark' : 'light';

  const applyTheme = theme => {
    currentTheme = theme;
    document.documentElement.setAttribute('data-bs-theme', theme);
    const button = document.querySelector('#theme-toggle');
    if (!button) return;
    const isDark = theme === 'dark';
    button.setAttribute('aria-pressed', String(isDark));
    button.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} mode`);
    button.querySelector('.theme-label').textContent = isDark ? 'Light mode' : 'Dark mode';
    button.querySelector('.theme-icon').textContent = isDark ? '☀' : '☾';
  };

  applyTheme(currentTheme);
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(currentTheme);
    document.querySelector('#theme-toggle')?.addEventListener('click', () => {
      const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      try {
        localStorage.setItem(storageKey, nextTheme);
      } catch {
        // The selected theme remains active until this page is closed.
      }
    });
  }, { once: true });
})();
