import { DARK_QUERY, THEME_COLORS, THEME_STORAGE_KEY } from './theme'

/*
 * Runs inline in <head>, before the body is parsed: the right theme is on <html>
 * before the first paint, so a dark-mode user never sees a white flash.
 *
 * Plain ES5 on purpose (it is not compiled) and wrapped in try/catch: if anything
 * fails, the page simply stays in the light theme.
 *
 * It also keeps listening, on every page (404 and 500 included):
 * - OS theme changes, when the preference is "system";
 * - "storage" events, so a change made in another tab applies here too.
 */
export const themeScript = `(function () {
  try {
    var root = document.documentElement;
    var media = window.matchMedia(${JSON.stringify(DARK_QUERY)});
    var colors = ${JSON.stringify(THEME_COLORS)};
    function apply() {
      var pref = null;
      try { pref = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}); } catch (e) {}
      var theme = pref === 'light' || pref === 'dark' ? pref : (media.matches ? 'dark' : 'light');
      root.setAttribute('data-theme', theme);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', colors[theme]);
    }
    apply();
    media.addEventListener('change', apply);
    window.addEventListener('storage', function (e) {
      if (e.key === ${JSON.stringify(THEME_STORAGE_KEY)} || e.key === null) apply();
    });
  } catch (e) {}
})();`
