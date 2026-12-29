(function initCount() {
  const ITEM_SELECTOR = '.js-counter-item';
  const HIDE_SELECTOR = '.js-counter-hide';
  const MAIN_SELECTOR = '.js-counter-main';
  const ANIMATED_ATTR = 'data-counter-animated';
  const DURATION = 3000;
  const VISIBLE_RATIO = 0.3;

  if (document.documentElement.dataset.countInit === 'true') {
    return;
  }

  document.documentElement.dataset.countInit = 'true';

  function getParts(item) {
    const hideEl = item.querySelector(HIDE_SELECTOR);
    const mainEl = item.querySelector(MAIN_SELECTOR);

    if (!hideEl || !mainEl) return null;

    return { hideEl, mainEl };
  }

  function parseTarget(hideEl) {
    const plusEl = hideEl.querySelector('i');
    const parsed = parseInt(hideEl.textContent.replace(/[^\d-]/g, ''), 10);

    return {
      target: Number.isFinite(parsed) ? parsed : 0,
      plusEl: plusEl || null
    };
  }

  function animateCounter(mainEl, target, plusEl) {
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / DURATION, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);

      mainEl.textContent = String(current);

      if (progress < 1) {
        requestAnimationFrame(tick);
        return;
      }

      mainEl.textContent = String(target);

      if (plusEl) {
        mainEl.appendChild(plusEl.cloneNode(true));
      }
    }

    requestAnimationFrame(tick);
  }

  function startItem(item) {
    if (item.getAttribute(ANIMATED_ATTR) === 'true') return;

    const parts = getParts(item);
    if (!parts) return;

    item.setAttribute(ANIMATED_ATTR, 'true');
    parts.hideEl.setAttribute('aria-hidden', 'true');

    const parsed = parseTarget(parts.hideEl);
    animateCounter(parts.mainEl, parsed.target, parsed.plusEl);
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting || entry.intersectionRatio < VISIBLE_RATIO) return;

      startItem(entry.target);
      observer.unobserve(entry.target);
    });
  }, {
    threshold: VISIBLE_RATIO
  });

  function observeItem(item) {
    if (item.getAttribute(ANIMATED_ATTR) === 'true') return;
    if (!getParts(item)) return;

    observer.observe(item);
  }

  function observeScope(root) {
    if (!root) return;

    if (root.nodeType === 1 && root.matches(ITEM_SELECTOR)) {
      observeItem(root);
    }

    if (!root.querySelectorAll) return;

    root.querySelectorAll(ITEM_SELECTOR).forEach(observeItem);
  }

  function init() {
    observeScope(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  const mutationObserver = new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      Array.prototype.forEach.call(mutation.addedNodes, function (node) {
        if (node.nodeType !== 1) return;
        observeScope(node);
      });
    });
  });

  mutationObserver.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
})();
