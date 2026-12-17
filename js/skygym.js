(() => {
  const header = document.getElementById('site-header');
  const menu = document.getElementById('site-menu');
  const toggle = menu.querySelector('summary');
  const desktop = window.matchMedia('(min-width: 768px), (min-width: 600px) and (hover: hover) and (pointer: fine)');
  // Reveal the header after scrolling has stopped for this long.
  const idleDelay = 300;
  let idleTimer;

  function reveal() {
    header.classList.remove('is-hidden');
  }

  function hasKeyboardFocus() {
    const active = document.activeElement;
    return header.contains(active) && active.matches(':focus-visible');
  }

  function keepHeaderVisible() {
    clearTimeout(idleTimer);
    reveal();
  }

  // Hide while scrolling in either direction, then reveal after a short pause.
  function onScroll() {
    clearTimeout(idleTimer);

    // Keep navigation accessible at the top and during menu interaction.
    if (window.scrollY <= 16 || menu.open || hasKeyboardFocus()) {
      reveal();
      return;
    }

    header.classList.add('is-hidden');
    idleTimer = setTimeout(reveal, idleDelay);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pageshow', keepHeaderVisible);
  header.addEventListener('focusin', keepHeaderVisible);

  // Keep the header open while users interact with navigation.
  menu.addEventListener('toggle', keepHeaderVisible);
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  desktop.addEventListener('change', event => {
    if (event.matches) menu.open = false;
    keepHeaderVisible();
  });
  header.querySelectorAll('nav a').forEach(link => {
    link.addEventListener('click', () => {
      const target = document.getElementById(link.hash.slice(1));
      const keyboard = link.matches(':focus-visible');
      menu.open = false;
      if (keyboard && target) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      } else {
        link.blur();
      }
      keepHeaderVisible();
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      toggle.focus();
    }
  });
  keepHeaderVisible();
})();
