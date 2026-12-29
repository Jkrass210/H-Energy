const SELECTOR = 'a.js-link-scroll[href*="#"]';
const GAP = 16;

let isInitialized = false;

function getHashId(link) {
  const href = link.getAttribute('href');
  if (!href) return '';

  let url;

  try {
    url = new URL(href, window.location.href);
  } catch {
    return '';
  }

  if (url.origin !== window.location.origin) return '';
  if (url.pathname !== window.location.pathname) return '';

  return decodeURIComponent(url.hash.replace(/^#/, ''));
}

function getHeaderOffset() {
  const header = document.querySelector('.js-header');
  if (!header) return 0;

  const height = header.getBoundingClientRect().height;
  if (!header.classList.contains('top')) return height;

  const paddingTop = parseFloat(window.getComputedStyle(header).paddingTop) || 0;
  return Math.max(height - paddingTop, 0);
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrollToTarget(target) {
  const top = target.getBoundingClientRect().top + window.scrollY - getHeaderOffset() - GAP;

  window.scrollTo({
    top: Math.max(top, 0),
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  });
}

function focusTarget(target) {
  if (!(target instanceof HTMLElement)) return;

  const hadTabindex = target.hasAttribute('tabindex');

  if (!hadTabindex) {
    target.setAttribute('tabindex', '-1');
  }

  target.focus({ preventScroll: true });

  if (!hadTabindex) {
    target.addEventListener('blur', function removeTabindex() {
      target.removeAttribute('tabindex');
    }, { once: true });
  }
}

function getLocationHashId() {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return '';

  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
}

function scrollToId(id) {
  if (!id) return;

  const target = document.getElementById(id);
  if (!target) return;

  scrollToTarget(target);
  focusTarget(target);
}

function scrollToLocationHash() {
  scrollToId(getLocationHashId());
}

function onDocumentClick(event) {
  if (event.defaultPrevented) return;
  if (event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  if (!(event.target instanceof Element)) return;

  const link = event.target.closest(SELECTOR);
  if (!link) return;

  const id = getHashId(link);
  if (!id) return;

  const target = document.getElementById(id);
  if (!target) return;

  event.preventDefault();
  scrollToTarget(target);
  focusTarget(target);

  const hash = `#${encodeURIComponent(id)}`;
  if (window.location.hash !== hash) {
    history.pushState(null, '', hash);
  }
}

export function initLinkSkroll() {
  if (isInitialized) return;
  isInitialized = true;

  document.addEventListener('click', onDocumentClick);
  window.addEventListener('popstate', scrollToLocationHash);

  if (document.readyState === 'complete') {
    scrollToLocationHash();
  } else {
    window.addEventListener('load', scrollToLocationHash, { once: true });
  }
}
