const LIST_SELECTOR = '.js-cards-list-hide-mobile';
const BUTTON_CLASS = 'js-cards-list-hide-toggle';
const BUTTON_SELECTOR = '.' + BUTTON_CLASS;
const ANIMATING_CLASS = 'is-cards-list-animating';
const VISIBLE_COUNT = 2;
const TRANSITION_MS = 400;

const mobileQuery = window.matchMedia('(max-width: 1020px)');
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const stateByList = new WeakMap();
let isInitialized = false;
let listId = 0;

function getItems(list) {
  return Array.prototype.filter.call(list.children, function (node) {
    return node.nodeType === 1 && !node.classList.contains(BUTTON_CLASS);
  });
}

function getState(list) {
  let state = stateByList.get(list);

  if (!state) {
    state = {
      expanded: false,
      token: 0,
      timer: 0,
      onEnd: null,
      anchorTop: null,
      scrollFrame: 0,
    };
    stateByList.set(list, state);
  }

  return state;
}

function getButton(list) {
  const button = list.nextElementSibling;

  if (!button || !button.classList || !button.classList.contains(BUTTON_CLASS)) {
    return null;
  }

  return button;
}

function ensureId(list) {
  if (list.id) return list.id;

  listId += 1;
  list.id = 'cards-list-hide-' + listId;
  return list.id;
}

function ensureButton(list) {
  const current = getButton(list);
  if (current) return current;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn-reset section-cards-list__toggle ' + BUTTON_CLASS;
  button.hidden = true;
  button.setAttribute('aria-controls', ensureId(list));
  list.insertAdjacentElement('afterend', button);
  return button;
}

function setExtrasHidden(extras, hidden) {
  extras.forEach(function (item) {
    item.hidden = hidden;
  });
}

function updateButton(list, visible, expanded) {
  if (!visible) {
    const button = getButton(list);
    if (button) button.hidden = true;
    return;
  }

  const button = ensureButton(list);
  button.hidden = false;
  button.textContent = expanded ? 'Скрыть' : 'Показать ещё';
  button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
}

function clearTimer(state) {
  if (!state.timer) return;

  window.clearTimeout(state.timer);
  state.timer = 0;
}

function stopAnchor(state) {
  if (state.scrollFrame) {
    window.cancelAnimationFrame(state.scrollFrame);
    state.scrollFrame = 0;
  }

  state.anchorTop = null;
}

function alignButton(button, anchorTop) {
  if (!button || !button.isConnected || anchorTop == null) return;

  const shift = button.getBoundingClientRect().top - anchorTop;
  if (Math.abs(shift) <= 0.5) return;

  window.scrollTo({
    top: Math.max(window.scrollY + shift, 0),
    behavior: 'auto',
  });
}

// Пока список схлопывается, кнопка этого блока остаётся на том же месте в окне.
// Иначе прокрутка не двигается и после закрытия на экране оказывается футер.
function beginAnchor(list, token) {
  const state = getState(list);
  const button = getButton(list);
  if (!button || !button.isConnected) return;

  stopAnchor(state);
  state.anchorTop = button.getBoundingClientRect().top;

  function step() {
    if (state.token !== token || state.anchorTop == null) {
      state.scrollFrame = 0;
      return;
    }

    if (!list.isConnected || !button.isConnected) {
      stopAnchor(state);
      return;
    }

    alignButton(button, state.anchorTop);

    if (!list.classList.contains(ANIMATING_CLASS)) {
      state.scrollFrame = 0;
      return;
    }

    state.scrollFrame = window.requestAnimationFrame(step);
  }

  state.scrollFrame = window.requestAnimationFrame(step);
}

function stopAnimation(list) {
  const state = getState(list);

  state.token += 1;
  clearTimer(state);
  stopAnchor(state);

  if (state.onEnd) {
    list.removeEventListener('transitionend', state.onEnd);
    state.onEnd = null;
  }

  list.style.height = '';
  list.style.transition = '';
  list.classList.remove(ANIMATING_CLASS);
}

function measureHeight(list, extras, hidden) {
  const lockedHeight = list.style.height;
  const prevHidden = extras.map(function (item) {
    return item.hidden;
  });

  list.style.height = '';
  setExtrasHidden(extras, hidden);
  const height = list.getBoundingClientRect().height;

  extras.forEach(function (item, index) {
    item.hidden = prevHidden[index];
  });
  list.style.height = lockedHeight;

  return height;
}

function finishAnimation(list, extras, expanded, token) {
  const state = getState(list);
  if (state.token !== token) return;

  state.token += 1;
  clearTimer(state);

  if (state.onEnd) {
    list.removeEventListener('transitionend', state.onEnd);
    state.onEnd = null;
  }

  const anchorTop = state.anchorTop;

  if (state.scrollFrame) {
    window.cancelAnimationFrame(state.scrollFrame);
    state.scrollFrame = 0;
  }

  if (!expanded) {
    setExtrasHidden(extras, true);
  }

  list.style.height = '';
  list.style.transition = '';
  list.classList.remove(ANIMATING_CLASS);

  if (!expanded && list.isConnected) {
    alignButton(getButton(list), anchorTop);
  }

  state.anchorTop = null;
}

function runAnimation(list, extras, expanded) {
  const state = getState(list);
  const startHeight = list.getBoundingClientRect().height;
  const endHeight = measureHeight(list, extras, !expanded);

  state.token += 1;
  const token = state.token;
  clearTimer(state);
  stopAnchor(state);

  if (state.onEnd) {
    list.removeEventListener('transitionend', state.onEnd);
    state.onEnd = null;
  }

  if (Math.abs(startHeight - endHeight) < 1) {
    setExtrasHidden(extras, !expanded);
    list.style.height = '';
    list.style.transition = '';
    list.classList.remove(ANIMATING_CLASS);
    return;
  }

  list.classList.add(ANIMATING_CLASS);
  list.style.transition = 'none';
  list.style.height = startHeight + 'px';

  if (expanded) {
    setExtrasHidden(extras, false);
  }

  // Фиксируем стартовую высоту до смены цели, иначе переход не стартует
  list.getBoundingClientRect();
  list.style.transition = '';
  list.style.height = endHeight + 'px';

  state.onEnd = function (event) {
    if (event.target !== list || event.propertyName !== 'height') return;
    finishAnimation(list, extras, expanded, token);
  };

  list.addEventListener('transitionend', state.onEnd);
  state.timer = window.setTimeout(function () {
    finishAnimation(list, extras, expanded, token);
  }, TRANSITION_MS + 50);

  if (!expanded) beginAnchor(list, token);
}

function syncList(list, animate) {
  if (!(list instanceof Element) || !list.isConnected) return;

  const items = getItems(list);
  if (!items.length) return;

  const extras = items.slice(VISIBLE_COUNT);
  const state = getState(list);
  const canCollapse = mobileQuery.matches && extras.length > 0;

  if (!canCollapse) {
    stopAnimation(list);
    items.forEach(function (item) {
      item.hidden = false;
    });
    updateButton(list, false, state.expanded);
    return;
  }

  updateButton(list, true, state.expanded);

  if (!animate || motionQuery.matches) {
    stopAnimation(list);

    const button = animate && !state.expanded ? getButton(list) : null;
    const beforeTop = button && button.isConnected ? button.getBoundingClientRect().top : null;

    setExtrasHidden(extras, !state.expanded);

    if (beforeTop != null && list.isConnected) {
      alignButton(button, beforeTop);
    }
    return;
  }

  runAnimation(list, extras, state.expanded);
}

function collectLists(node, lists) {
  if (!(node instanceof Element)) return;

  if (node.matches(LIST_SELECTOR)) lists.add(node);
  node.querySelectorAll(LIST_SELECTOR).forEach(function (list) {
    lists.add(list);
  });
}

function cleanupOrphanButtons() {
  document.querySelectorAll(BUTTON_SELECTOR).forEach(function (button) {
    const list = button.previousElementSibling;

    if (!list || !list.matches || !list.matches(LIST_SELECTOR)) {
      button.remove();
    }
  });
}

function syncAll() {
  if (!document.querySelector(LIST_SELECTOR)) return;

  document.querySelectorAll(LIST_SELECTOR).forEach(function (list) {
    syncList(list, false);
  });
}

function onDocumentClick(event) {
  const button = event.target.closest(BUTTON_SELECTOR);
  if (!button || !mobileQuery.matches) return;

  const list = button.previousElementSibling;
  if (!list || !list.matches(LIST_SELECTOR)) return;

  const state = getState(list);
  state.expanded = !state.expanded;
  syncList(list, true);
}

function isOwnNode(node) {
  return node instanceof Element && node.classList.contains(BUTTON_CLASS);
}

function listChildrenChanged(mutation) {
  if (!(mutation.target instanceof Element) || !mutation.target.matches(LIST_SELECTOR)) {
    return false;
  }

  const nodes = Array.prototype.slice.call(mutation.addedNodes).concat(
    Array.prototype.slice.call(mutation.removedNodes)
  );

  return nodes.some(function (node) {
    return node.nodeType === 1 && !isOwnNode(node);
  });
}

// Новый список после подмены разметки инициализируется сам,
// изменение карточек внутри уже существующего — пересчитывается
function watchAjax() {
  if (watchAjax.started || !('MutationObserver' in window)) return;
  watchAjax.started = true;

  const observer = new MutationObserver(function (mutations) {
    const lists = new Set();
    let removed = false;

    mutations.forEach(function (mutation) {
      if (mutation.type !== 'childList') return;

      const nodes = Array.prototype.slice.call(mutation.addedNodes).concat(
        Array.prototype.slice.call(mutation.removedNodes)
      );

      if (nodes.length && nodes.every(isOwnNode)) return;

      mutation.addedNodes.forEach(function (node) {
        collectLists(node, lists);
      });

      if (mutation.removedNodes.length) removed = true;

      if (listChildrenChanged(mutation)) {
        lists.add(mutation.target);
      }
    });

    lists.forEach(function (list) {
      syncList(list, false);
    });

    if (removed) cleanupOrphanButtons();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

function bindMedia(query, handler) {
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', handler);
  } else if (typeof query.addListener === 'function') {
    query.addListener(handler);
  }
}

export function initCardListHide() {
  if (isInitialized) return;
  isInitialized = true;

  // Один обработчик на document: не конфликтует с другими модулями и не теряется после AJAX
  document.addEventListener('click', onDocumentClick);
  bindMedia(mobileQuery, syncAll);
  bindMedia(motionQuery, syncAll);
  watchAjax();

  if (!document.querySelector(LIST_SELECTOR)) return;

  syncAll();
}
