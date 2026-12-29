let isInitialized = false;
let isBound = false;
let frameId = 0;

function getHeader() {
  return document.querySelector('.js-header');
}

function isAtPageTop() {
  return window.scrollY <= 0;
}

function updateHeaderTop() {
  const header = getHeader();
  if (!header) return;

  header.classList.toggle('top', isAtPageTop());
}

function requestUpdate() {
  if (frameId) return;

  frameId = window.requestAnimationFrame(function () {
    frameId = 0;
    updateHeaderTop();
  });
}

function bindHeaderTop() {
  if (isBound) return;
  if (!getHeader()) return;

  isBound = true;
  updateHeaderTop();
  window.addEventListener('scroll', requestUpdate, { passive: true });
}

function hasHeaderNode(node) {
  if (!(node instanceof Element)) return false;

  return node.classList.contains('js-header') || Boolean(node.querySelector('.js-header'));
}

function watchHeader() {
  if (!('MutationObserver' in window)) return;

  const observer = new MutationObserver(function (mutations) {
    for (let i = 0; i < mutations.length; i++) {
      const addedNodes = mutations[i].addedNodes;

      for (let j = 0; j < addedNodes.length; j++) {
        if (!hasHeaderNode(addedNodes[j])) continue;

        bindHeaderTop();
        requestUpdate();
        return;
      }
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

export function initHeaderTop() {
  if (isInitialized) return;
  isInitialized = true;

  bindHeaderTop();
  watchHeader();
}
