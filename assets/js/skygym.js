/* Native details stay usable without JavaScript; one controller handles reversals. */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controllers = [];

  function disclosure(item, content, floating = false) {
    const summary = item.querySelector('summary');
    if (!summary || !content) return null;
    let animation = null;
    let expanded = item.open;
    let contentWidth = 0;
    let contentHeight = 0;

    function sync() {
      summary.setAttribute('aria-expanded', String(expanded));
      item.dataset.expanded = String(expanded);
      // Native closed details handle focus themselves and remain find-in-page searchable.
      content.inert = !expanded && item.open;
    }

    function finish() {
      const current = animation;
      animation = null;
      if (current) current.cancel();
      item.open = expanded;
      item.style.height = '';
      item.style.overflow = '';
      sync();
    }

    function setOpen(next, immediate = false) {
      if (next === expanded && !animation && item.open === next) return;
      const wasOpen = item.open;
      // Read the displayed frame before cancelling, so rapid clicks reverse smoothly.
      const startHeight = item.getBoundingClientRect().height;
      const startStyle = floating && wasOpen ? getComputedStyle(content) : null;
      const startOpacity = startStyle ? startStyle.opacity : '0';
      const startTransform = startStyle ? startStyle.transform : 'translateY(-8px) scale(.98)';
      const previous = animation;
      animation = null;
      if (previous) previous.cancel();
      expanded = next;
      if (!next && content.contains(document.activeElement)) {
        summary.focus({ preventScroll: true });
      }
      sync();
      if (immediate || reducedMotion.matches || typeof item.animate !== 'function') {
        finish();
        return;
      }

      // Keep native content rendered until the closing animation actually ends.
      item.open = true;
      item.style.height = '';
      item.style.overflow = '';
      let frames;
      let element;
      if (floating) {
        element = content;
        frames = [
          { opacity: startOpacity, transform: startTransform },
          { opacity: next ? 1 : 0, transform: next ? 'translateY(0) scale(1)' : 'translateY(-8px) scale(.98)' }
        ];
      } else {
        const style = getComputedStyle(item);
        const closedHeight = summary.getBoundingClientRect().height +
          parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth) +
          parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        const endHeight = next ? item.getBoundingClientRect().height : closedHeight;
        item.style.height = startHeight + 'px';
        item.style.overflow = 'hidden';
        element = item;
        frames = [{ height: startHeight + 'px' }, { height: endHeight + 'px' }];
      }
      const contentRect = content.getBoundingClientRect();
      contentWidth = contentRect.width;
      contentHeight = contentRect.height;
      const current = element.animate(frames, {
        duration: floating ? 200 : 240,
        easing: 'cubic-bezier(.2,.7,.2,1)',
        fill: 'both'
      });
      animation = current;
      current.onfinish = () => {
        if (animation === current) finish();
      };
    }

    summary.addEventListener('click', event => {
      event.preventDefault();
      setOpen(!expanded);
    });
    // Browser find-in-page can open a disclosure without clicking its summary.
    item.addEventListener('toggle', () => {
      if (animation) return;
      expanded = item.open;
      sync();
    });
    if (!floating && typeof ResizeObserver === 'function') {
      new ResizeObserver(() => {
        const rect = content.getBoundingClientRect();
        if (animation && (Math.abs(rect.width - contentWidth) > 1 ||
            Math.abs(rect.height - contentHeight) > 1)) finish();
      }).observe(content);
    }
    sync();
    const controller = { setOpen, finish };
    controllers.push(controller);
    return controller;
  }

  const header = document.getElementById('site-header');
  const menu = document.getElementById('site-menu');
  const menuPanel = menu && menu.querySelector('.site-nav');
  const menuController = menu && disclosure(menu, menuPanel, true);
  document.querySelectorAll('.faq-item').forEach(item => {
    disclosure(item, item.querySelector('.faq-answer'));
  });
  const finishAnimations = () => controllers.forEach(controller => controller.finish());
  window.addEventListener('resize', finishAnimations, { passive: true });
  reducedMotion.addEventListener('change', finishAnimations);
  window.addEventListener('pageshow', finishAnimations);

  if (!header || !menu || !menuController) return;
  const toggle = menu.querySelector('summary');
  const desktop = window.matchMedia('(min-width: 768px), (min-width: 600px) and (hover: hover) and (pointer: fine)');
  const idleDelay = 300;
  let idleTimer;

  function reveal() {
    header.classList.remove('is-hidden');
  }
  function keepHeaderVisible() {
    clearTimeout(idleTimer);
    reveal();
  }
  function hasKeyboardFocus() {
    const active = document.activeElement;
    return header.contains(active) && active.matches(':focus-visible');
  }
  function onScroll() {
    clearTimeout(idleTimer);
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
  menu.addEventListener('toggle', keepHeaderVisible);
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menuController.setOpen(false);
  });
  desktop.addEventListener('change', event => {
    if (event.matches) menuController.setOpen(false, true);
    keepHeaderVisible();
  });
  header.querySelectorAll('nav a').forEach(link => {
    link.addEventListener('click', () => {
      const target = document.getElementById(link.hash.slice(1));
      const keyboard = link.matches(':focus-visible');
      menuController.setOpen(false);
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
      menuController.setOpen(false);
      toggle.focus({ preventScroll: true });
    }
  });
  keepHeaderVisible();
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
