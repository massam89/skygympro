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

/* Animate native disclosures without losing keyboard support or no-JS fallback. */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.faq-item').forEach(item => {
    const summary = item.querySelector('summary');
    const answer = item.querySelector('.faq-answer');
    if (!summary || !answer || typeof item.animate !== 'function') return;
    let animation = null;
    let targetOpen = item.open;

    function settle() {
      item.open = targetOpen;
      item.style.height = '';
      item.style.overflow = '';
      summary.setAttribute('aria-expanded', String(targetOpen));
    }

    summary.addEventListener('click', event => {
      event.preventDefault();
      const startHeight = item.getBoundingClientRect().height;
      targetOpen = animation ? !targetOpen : !item.open;
      if (animation) {
        animation.cancel();
        animation = null;
      }
      if (reducedMotion.matches) {
        settle();
        return;
      }
      // The content remains rendered during a close animation.
      item.style.height = `${startHeight}px`;
      item.style.overflow = 'hidden';
      item.open = true;
      summary.setAttribute('aria-expanded', String(targetOpen));
      const style = getComputedStyle(item);
      const borders = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const endHeight = summary.getBoundingClientRect().height + borders +
        (targetOpen ? answer.getBoundingClientRect().height : 0);
      animation = item.animate(
        [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
        { duration: 280, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' }
      );
      const current = animation;
      current.onfinish = () => {
        if (animation !== current) return;
        settle();
        current.cancel();
        animation = null;
      };
    });

    // Resizing or changing motion preferences must never leave clipped answers.
    function finishPending() {
      if (!animation) return;
      animation.cancel();
      animation = null;
      settle();
    }
    window.addEventListener('resize', finishPending, { passive: true });
    reducedMotion.addEventListener('change', finishPending);
  });
})();


/* Show only after leaving the first screen; respect reduced-motion preferences. */
(() => {
  const button = document.querySelector('.back-to-top');
  if (!button) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pending = false;

  function updateVisibility() {
    button.hidden = window.scrollY < 500;
    pending = false;
  }

  window.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(updateVisibility);
  }, { passive: true });
  window.addEventListener('pageshow', updateVisibility);

  button.addEventListener('click', () => {
    // Move keyboard focus out of the control before it becomes hidden again.
    if (button.matches(':focus-visible')) {
      const heading = document.querySelector('main h1');
      if (heading) {
        if (!heading.hasAttribute('tabindex')) {
          heading.setAttribute('tabindex', '-1');
          heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
        }
        heading.focus({ preventScroll: true });
      }
    } else {
      button.blur();
    }
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
  updateVisibility();
})();
