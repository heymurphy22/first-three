/* FIRST THREE — universal vector icon system
   Icons are inline SVG, so appearance does not depend on platform emoji fonts. */
(function () {
  const paths = {
    sparkle: '<path d="M12 2.5 14.5 9.5 21.5 12 14.5 14.5 12 21.5 9.5 14.5 2.5 12 9.5 9.5 12 2.5Z"/>',
    snowflake: '<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M12 2l-2 2m2-2 2 2M12 22l-2-2m2 2 2-2M3.34 7l2.73.2M3.34 7l.73 2.53M20.66 17l-2.73-.2m2.73.2-.73-2.53M3.34 17l.73-2.53m-.73 2.53 2.73-.2M20.66 7l-.73 2.53M20.66 7l-2.73.2"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    snowman: '<circle cx="12" cy="7" r="4"/><circle cx="12" cy="16" r="6"/><path d="M12 6h.01M12 7l4 1-4 1M8 13h8M12 10v1m0 8v.01"/>',
    droplet: '<path d="M12 2.8S5.5 10 5.5 14.8a6.5 6.5 0 0 0 13 0C18.5 10 12 2.8 12 2.8Z"/><path d="M9 15.5a3 3 0 0 0 3 3"/>',
    arrow: '<path d="M7 17 17 7M8 7h9v9"/>'
  };
  function svg(name, className) {
    const body = paths[name] || paths.sparkle;
    const cls = className ? ' class="' + className.replace(/[^a-z0-9 _-]/gi, '') + '"' : '';
    return '<svg' + cls + ' viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  window.FTIcon = Object.freeze({ svg });
  function mount() {
    document.querySelectorAll('[data-ft-icon]').forEach(function (node) {
      if (node.dataset.ftIconReady) return;
      node.innerHTML = svg(node.dataset.ftIcon, 'ft-icon-svg');
      node.dataset.ftIconReady = 'true';
      if (!node.hasAttribute('aria-hidden') && !node.hasAttribute('aria-label')) node.setAttribute('aria-hidden', 'true');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();