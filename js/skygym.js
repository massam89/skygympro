(() => {
  const header = document.getElementById('site-header');
  const menu = document.getElementById('site-menu');
  const toggle = menu.querySelector('summary');
  // Hide the header only after scrolling has stopped for this long.
  const idleDelay = 2200;
  let idleTimer;

  function reveal() {
    header.classList.remove('is-hidden');
  }

  function hasKeyboardFocus() {
    const active = document.activeElement;
    return header.contains(active) && active.matches(':focus-visible');
  }

  function scheduleHide() {
    clearTimeout(idleTimer);
    if (window.scrollY <= 16 || menu.open || hasKeyboardFocus()) return;
    idleTimer = setTimeout(() => {
      if (window.scrollY > 16 && !menu.open && !hasKeyboardFocus()) {
        header.classList.add('is-hidden');
      }
    }, idleDelay);
  }

  function onScroll() {
    reveal();
    scheduleHide();
  }

  // Scrolling in either direction immediately reveals the header.
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('wheel', onScroll, { passive: true });
  window.addEventListener('touchmove', onScroll, { passive: true });
  window.addEventListener('pageshow', onScroll);
  header.addEventListener('focusin', () => {
    reveal();
    scheduleHide();
  });
  header.addEventListener('focusout', () => setTimeout(scheduleHide, 0));
  // Keep the header open while users interact with navigation.
  menu.addEventListener('toggle', () => {
    reveal();
    scheduleHide();
  });
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  menu.querySelectorAll('a').forEach(link => {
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
      scheduleHide();
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      toggle.focus();
    }
  });
  onScroll();
})();
