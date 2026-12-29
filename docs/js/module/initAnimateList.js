const LIST_SELECTOR = '.js-animate-list';
const ITEM_SELECTOR = '.js-animate-item';
const AWAIT_CLASS = 'is-animate-await';
const PLAY_CLASS = 'is-animate-in';
const DONE_ATTR = 'data-animate-list';
const ANIMATION_NAME = 'section-text-img-list-rise';
const RISE_MS = 700;
const ROW_DELAY_MS = 400;
const MIN_VISIBLE = 80;

const desktopQuery = window.matchMedia('(min-width: 1021px)');
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let isInitialized = false;
let observer = null;

function canAnimate() {
  return desktopQuery.matches && !motionQuery.matches && 'IntersectionObserver' in window;
}

function isDone(list) {
  return list.getAttribute(DONE_ATTR) === 'done';
}

function releaseList(list) {
  list.classList.remove(AWAIT_CLASS, PLAY_CLASS);

  if (observer) observer.unobserve(list);
}

function isListVisible(entry) {
  if (!entry.isIntersecting) return false;
  if (entry.intersectionRatio >= 0.2) return true;

  return entry.intersectionRect.height >= MIN_VISIBLE;
}

function playList(list) {
  if (isDone(list)) return;
  if (!list.querySelector(ITEM_SELECTOR)) return;

  if (!canAnimate()) {
    releaseList(list);
    return;
  }

  list.setAttribute(DONE_ATTR, 'done');

  if (observer) observer.unobserve(list);

  window.requestAnimationFrame(function () {
    if (!list.isConnected || !canAnimate()) {
      releaseList(list);
      return;
    }

    list.classList.add(PLAY_CLASS);

    const items = list.querySelectorAll(ITEM_SELECTOR);
    const lastItem = items[items.length - 1];
    let settled = false;
    let timer = 0;

    function settle() {
      if (settled) return;
      settled = true;
      list.removeEventListener('animationend', onEnd);
      window.clearTimeout(timer);
      list.classList.remove(AWAIT_CLASS, PLAY_CLASS);
    }

    function onEnd(event) {
      if (event.target !== lastItem) return;
      if (event.animationName !== ANIMATION_NAME) return;
      settle();
    }

    list.addEventListener('animationend', onEnd);
    timer = window.setTimeout(settle, RISE_MS + ROW_DELAY_MS + 80);
  });
}

function onIntersect(entries) {
  entries.forEach(function (entry) {
    if (!isListVisible(entry)) return;
    playList(entry.target);
  });
}

function ensureObserver() {
  if (observer || !('IntersectionObserver' in window)) return;

  observer = new IntersectionObserver(onIntersect, {
    threshold: [0, 0.1, 0.2, 0.5],
  });
}

function armList(list) {
  if (!(list instanceof Element) || !list.matches(LIST_SELECTOR)) return;
  if (!list.isConnected || !list.querySelector(ITEM_SELECTOR)) return;

  if (!canAnimate()) {
    releaseList(list);
    return;
  }

  if (isDone(list) || list.classList.contains(PLAY_CLASS)) return;

  list.classList.add(AWAIT_CLASS);
  ensureObserver();
  observer.observe(list);
}

function collectLists(node, lists) {
  if (!(node instanceof Element)) return;

  if (node.matches(LIST_SELECTOR)) lists.add(node);

  node.querySelectorAll(LIST_SELECTOR).forEach(function (list) {
    lists.add(list);
  });
}

function listItemsChanged(mutation) {
  if (!(mutation.target instanceof Element) || !mutation.target.matches(LIST_SELECTOR)) {
    return false;
  }

  const nodes = Array.prototype.slice.call(mutation.addedNodes).concat(
    Array.prototype.slice.call(mutation.removedNodes)
  );

  return nodes.some(function (node) {
    return node.nodeType === 1;
  });
}

function syncAll() {
  document.querySelectorAll(LIST_SELECTOR).forEach(armList);
}

function bindMedia(query, handler) {
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', handler);
  } else if (typeof query.addListener === 'function') {
    query.addListener(handler);
  }
}

// Новый список после подмены разметки ставится в очередь сам,
// карточки внутри ещё не сыгравшего списка подхватываются без повторного запуска
function watchAjax() {
  if (watchAjax.started || !('MutationObserver' in window)) return;
  watchAjax.started = true;

  const mutationObserver = new MutationObserver(function (mutations) {
    const lists = new Set();
    const removed = new Set();

    mutations.forEach(function (mutation) {
      if (mutation.type !== 'childList') return;

      mutation.addedNodes.forEach(function (node) {
        collectLists(node, lists);
      });

      mutation.removedNodes.forEach(function (node) {
        collectLists(node, removed);
      });

      if (listItemsChanged(mutation)) lists.add(mutation.target);
    });

    removed.forEach(function (list) {
      if (lists.has(list) || !observer) return;
      observer.unobserve(list);
    });

    lists.forEach(armList);
  });

  mutationObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

export function initAnimateList() {
  if (isInitialized) return;
  isInitialized = true;

  bindMedia(desktopQuery, syncAll);
  bindMedia(motionQuery, syncAll);
  watchAjax();
  syncAll();
}
