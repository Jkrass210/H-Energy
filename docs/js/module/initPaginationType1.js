/**
 * Клиентская пагинация любого списка.
 *
 * Нужны все три узла и все три лимита, иначе контейнер пропускается:
 * .js-pagination-type-1-container
 *   .js-pagination-type-1-list
 *   .js-pagination-type-1
 *   data-pagination-type-1-count
 *   data-pagination-type-1-count-tablet
 *   data-pagination-type-1-count-mobile
 *
 * Пагинация рисуется только когда элементов больше лимита текущего
 * брейкпоинта. Страница не перезагружается: в списке остаётся текущая порция.
 * Высота списка не опускается ниже первого пакета и растёт, если следующий выше.
 * На мобильном при числе страниц больше трёх третий пункт — многоточие:
 * оно сдвигает видимые номера на следующие.
 */

const CONTAINER_SELECTOR = '.js-pagination-type-1-container';
const LIST_SELECTOR = '.js-pagination-type-1-list';
const PAGINATION_SELECTOR = '.js-pagination-type-1';
const LOCK_CLASS = 'is-pagination-type-1-animating';
const DISABLED_CLASS = 'is-disabled';

const COUNT_DESKTOP = 'data-pagination-type-1-count';
const COUNT_TABLET = 'data-pagination-type-1-count-tablet';
const COUNT_MOBILE = 'data-pagination-type-1-count-mobile';

const FADE_MS = 200;
const HEIGHT_MS = 400;
const MOBILE_VISIBLE_PAGES = 3;
const SCROLL_GAP = 12;

const mobileQuery = window.matchMedia('(max-width: 1020px)');
const tabletQuery = window.matchMedia('(max-width: 1250px)');
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const stateByContainer = new WeakMap();

let isInitialized = false;
let resizeFrame = 0;

function parseCount(value) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value.trim())) return 0;
  return Number(value.trim());
}

function getCounts(container) {
  const desktop = parseCount(container.getAttribute(COUNT_DESKTOP));
  const tablet = parseCount(container.getAttribute(COUNT_TABLET));
  const mobile = parseCount(container.getAttribute(COUNT_MOBILE));

  if (!desktop || !tablet || !mobile) return null;

  return { desktop: desktop, tablet: tablet, mobile: mobile };
}

function getPerPage(container) {
  const counts = getCounts(container);
  if (!counts) return 0;
  if (mobileQuery.matches) return counts.mobile;
  if (tabletQuery.matches) return counts.tablet;
  return counts.desktop;
}

function findOwned(container, selector) {
  const nodes = container.querySelectorAll(selector);

  for (let index = 0; index < nodes.length; index += 1) {
    if (nodes[index].closest(CONTAINER_SELECTOR) === container) return nodes[index];
  }

  return null;
}

function getItems(list, pagination) {
  return Array.prototype.filter.call(list.children, function (node) {
    if (node.nodeType !== 1 || node === pagination) return false;
    return !pagination || !node.contains(pagination);
  });
}

function getState(container) {
  let state = stateByContainer.get(container);

  if (!state) {
    state = {
      page: 1,
      perPage: 0,
      windowStart: 1,
      floorHeight: 0,
      token: 0,
      timer: 0,
      onEnd: null,
    };
    stateByContainer.set(container, state);
  }

  return state;
}

function pageCount(total, perPage) {
  if (!perPage || total <= perPage) return 1;
  return Math.ceil(total / perPage);
}

function allSlots(pages) {
  const numbers = [];

  for (let number = 1; number <= pages; number += 1) numbers.push(number);

  return { start: 1, numbers: numbers, ellipsis: false };
}

// Окно на мобильном: пары 1 2 …, 3 4 …, а у хвоста — последние три номера без многоточия.
function mobileWindow(pages, start) {
  const lastStart = Math.max(1, pages - 2);
  let normalized = start < 1 ? 1 : start;

  if (pages <= MOBILE_VISIBLE_PAGES || normalized >= lastStart) {
    const from = pages <= MOBILE_VISIBLE_PAGES ? 1 : lastStart;
    const numbers = [];

    for (let number = from; number <= pages; number += 1) numbers.push(number);

    return { start: from, numbers: numbers, ellipsis: false };
  }

  if ((normalized - 1) % 2 !== 0) normalized -= 1;
  if (normalized < 1) normalized = 1;

  if (normalized >= lastStart) {
    const numbers = [];

    for (let number = lastStart; number <= pages; number += 1) numbers.push(number);

    return { start: lastStart, numbers: numbers, ellipsis: false };
  }

  return {
    start: normalized,
    numbers: [normalized, normalized + 1],
    ellipsis: true,
  };
}

function windowContaining(pages, page) {
  const lastStart = Math.max(1, pages - 2);
  let start = 1;

  while (start < lastStart) {
    const slots = mobileWindow(pages, start);
    if (slots.numbers.indexOf(page) !== -1) return slots.start;
    start += 2;
  }

  return lastStart;
}

function resolveSlots(state, pages, page) {
  if (!mobileQuery.matches || pages <= MOBILE_VISIBLE_PAGES) {
    state.windowStart = 1;
    return allSlots(pages);
  }

  let slots = mobileWindow(pages, state.windowStart || 1);

  if (slots.numbers.indexOf(page) === -1) {
    slots = mobileWindow(pages, windowContaining(pages, page));
  }

  state.windowStart = slots.start;
  return slots;
}

function scrollToFirstItem(list) {
  // Клик по кнопке внизу сам доскролливает её в экран. Свой скролл ставим следом,
  // иначе первая карточка снова уедет вверх.
  window.setTimeout(function () {
    if (!list.isConnected) return;

    const header = document.querySelector('.header');
    const offset = header ? header.getBoundingClientRect().height : 0;
    const top = window.scrollY + list.getBoundingClientRect().top - offset - SCROLL_GAP;

    window.scrollTo({
      top: Math.max(0, top),
      behavior: motionQuery.matches ? 'auto' : 'smooth',
    });
  }, 0);
}

function setRange(items, start, end) {
  items.forEach(function (item, index) {
    item.hidden = index < start || index >= end;
  });
}

function showAll(items) {
  items.forEach(function (item) {
    item.hidden = false;
  });
}

function clearListLayout(list) {
  list.classList.remove(LOCK_CLASS);
  list.style.height = '';
  list.style.minHeight = '';
  list.style.opacity = '';
  list.style.transition = '';
}

function cancelMotion(list, state) {
  state.token += 1;

  if (state.timer) {
    window.clearTimeout(state.timer);
    state.timer = 0;
  }

  if (state.onEnd) {
    list.removeEventListener('transitionend', state.onEnd);
    state.onEnd = null;
  }
}

function settleList(list, state) {
  list.classList.remove(LOCK_CLASS);
  list.style.transition = 'none';
  list.style.height = '';
  list.style.opacity = '';
  list.style.minHeight = state.floorHeight > 0 ? state.floorHeight + 'px' : '';
  list.getBoundingClientRect();
  list.style.transition = '';
}

function finishMotion(list, state, token) {
  if (state.token !== token) return;

  state.token += 1;

  if (state.timer) {
    window.clearTimeout(state.timer);
    state.timer = 0;
  }

  if (state.onEnd) {
    list.removeEventListener('transitionend', state.onEnd);
    state.onEnd = null;
  }

  if (!list.isConnected) return;

  settleList(list, state);
}

function measureRange(list, items, start, end) {
  const hidden = items.map(function (item) {
    return item.hidden;
  });
  const snapshot = {
    height: list.style.height,
    minHeight: list.style.minHeight,
    transition: list.style.transition,
  };

  let height = 0;

  try {
    list.style.transition = 'none';
    list.style.height = 'auto';
    list.style.minHeight = '0px';
    setRange(items, start, end);
    height = Math.ceil(list.getBoundingClientRect().height);
  } finally {
    items.forEach(function (item, index) {
      item.hidden = hidden[index];
    });
    list.style.height = snapshot.height;
    list.style.minHeight = snapshot.minHeight;
    list.style.transition = snapshot.transition;
  }

  return height;
}

function icon(id) {
  return '<svg width="26" height="12" viewBox="0 0 26 12" fill="none" aria-hidden="true" focusable="false">'
    + '<use href="img/sprite.svg#' + id + '"></use></svg>';
}

function setControlDisabled(button, disabled) {
  button.classList.toggle(DISABLED_CLASS, disabled);
  button.disabled = disabled;
  button.setAttribute('aria-disabled', disabled ? 'true' : 'false');
}

function buildPagination(page, pages, slots) {
  let links = '';

  slots.numbers.forEach(function (number) {
    const active = number === page;
    links += '<button type="button" class="btn-reset pagination-type-1__link'
      + (active ? ' active' : '')
      + '" data-pagination-type-1-page="' + number + '"'
      + (active ? ' aria-current="page"' : '')
      + ' aria-label="Страница ' + number + '">' + number + '</button>';
  });

  if (slots.ellipsis) {
    links += '<button type="button" class="btn-reset pagination-type-1__link pagination-type-1__link--ellipsis"'
      + ' data-pagination-type-1-ellipsis aria-label="Следующие страницы">…</button>';
  }

  const prevDisabled = page <= 1;
  const nextDisabled = page >= pages;

  return '<button type="button" class="btn-reset pagination-type-1__main-link'
    + (prevDisabled ? ' is-disabled' : '')
    + '" data-pagination-type-1-prev aria-label="Предыдущая страница"'
    + (prevDisabled ? ' disabled aria-disabled="true"' : ' aria-disabled="false"')
    + '>' + icon('arrowPaginPrev') + '</button>'
    + '<div class="pagination-type-1__group">' + links + '</div>'
    + '<button type="button" class="btn-reset pagination-type-1__main-link'
    + (nextDisabled ? ' is-disabled' : '')
    + '" data-pagination-type-1-next aria-label="Следующая страница"'
    + (nextDisabled ? ' disabled aria-disabled="true"' : ' aria-disabled="false"')
    + '>' + icon('arrowPaginNext') + '</button>';
}

function sameSlots(pageButtons, ellipsisButton, slots) {
  if (pageButtons.length !== slots.numbers.length) return false;
  if (Boolean(ellipsisButton) !== slots.ellipsis) return false;

  return slots.numbers.every(function (number, index) {
    return Number(pageButtons[index].getAttribute('data-pagination-type-1-page')) === number;
  });
}

function paintPagination(pagination, page, pages, slots) {
  const pageButtons = pagination.querySelectorAll('[data-pagination-type-1-page]');
  const ellipsisButton = pagination.querySelector('[data-pagination-type-1-ellipsis]');
  const prev = pagination.querySelector('[data-pagination-type-1-prev]');
  const next = pagination.querySelector('[data-pagination-type-1-next]');

  pagination.classList.toggle(
    'is-pagination-type-1-collapsed',
    mobileQuery.matches && pages > MOBILE_VISIBLE_PAGES
  );

  if (!prev || !next || !sameSlots(pageButtons, ellipsisButton, slots)) {
    pagination.innerHTML = buildPagination(page, pages, slots);
    return;
  }

  pageButtons.forEach(function (button) {
    const number = Number(button.getAttribute('data-pagination-type-1-page'));
    const active = number === page;
    button.classList.toggle('active', active);

    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  setControlDisabled(prev, page <= 1);
  setControlDisabled(next, page >= pages);
}

function ensurePaginationA11y(pagination) {
  pagination.setAttribute('role', 'navigation');
  if (!pagination.getAttribute('aria-label')) {
    pagination.setAttribute('aria-label', 'Пагинация');
  }
}

function animateTo(list, items, start, end, target, state) {
  const startHeight = Math.ceil(list.getBoundingClientRect().height);

  cancelMotion(list, state);
  const token = state.token;

  list.classList.add(LOCK_CLASS);
  list.style.transition = 'none';
  list.style.height = startHeight + 'px';
  list.style.opacity = '1';
  list.getBoundingClientRect();

  list.style.transition = 'opacity ' + (FADE_MS / 1000) + 's ease';
  list.style.opacity = '0';

  state.timer = window.setTimeout(function () {
    if (state.token !== token || !list.isConnected) return;

    setRange(items, start, end);

    list.style.transition = 'none';
    list.style.height = startHeight + 'px';
    list.getBoundingClientRect();

    list.style.transition = 'height ' + (HEIGHT_MS / 1000) + 's ease, opacity ' + (HEIGHT_MS / 1000) + 's ease';
    list.style.height = target + 'px';
    list.style.opacity = '1';

    state.onEnd = function (event) {
      if (event.target !== list || event.propertyName !== 'height') return;
      finishMotion(list, state, token);
    };

    list.addEventListener('transitionend', state.onEnd);
    state.timer = window.setTimeout(function () {
      finishMotion(list, state, token);
    }, HEIGHT_MS + 80);
  }, FADE_MS);
}

function showPage(container, page, animate) {
  if (!(container instanceof Element) || !container.isConnected) return;
  if (!getCounts(container)) return;

  const list = findOwned(container, LIST_SELECTOR);
  const pagination = findOwned(container, PAGINATION_SELECTOR);
  const perPage = getPerPage(container);
  if (!list || !pagination || !perPage) return;

  const state = getState(container);
  const items = getItems(list, pagination);
  const pages = pageCount(items.length, perPage);

  if (state.perPage !== perPage) {
    state.floorHeight = 0;
    state.perPage = perPage;
    state.windowStart = 1;
  }

  if (pages <= 1) {
    cancelMotion(list, state);
    showAll(items);
    state.page = 1;
    state.windowStart = 1;
    state.floorHeight = 0;
    clearListLayout(list);
    pagination.hidden = true;
    return;
  }

  const nextPage = Math.min(Math.max(page, 1), pages);

  if (animate && nextPage === state.page && state.floorHeight > 0 && !list.classList.contains(LOCK_CLASS)) {
    return;
  }

  const start = (nextPage - 1) * perPage;
  const end = start + perPage;
  const firstHeight = measureRange(list, items, 0, perPage);
  const natural = nextPage === 1 ? firstHeight : measureRange(list, items, start, end);
  const hadFloor = state.floorHeight > 0;

  let floor = state.floorHeight;
  if (firstHeight > floor) floor = firstHeight;
  if (natural > floor) floor = natural;

  // Уже открытый список не сжимаем, даже если карточки дорисовались после замера.
  // На первом показе визуальная высота — это ещё весь список, её брать нельзя.
  if (hadFloor) {
    const visual = Math.ceil(list.getBoundingClientRect().height);
    if (visual > floor) floor = visual;
  }

  state.floorHeight = floor;
  state.page = nextPage;

  const slots = resolveSlots(state, pages, nextPage);

  ensurePaginationA11y(pagination);
  pagination.hidden = false;
  paintPagination(pagination, nextPage, pages, slots);

  if (animate) scrollToFirstItem(list);

  if (!animate || motionQuery.matches) {
    cancelMotion(list, state);
    setRange(items, start, end);
    settleList(list, state);
    return;
  }

  animateTo(list, items, start, end, floor, state);
}

function setupContainer(container) {
  if (!(container instanceof Element) || !container.isConnected) return;
  if (!getCounts(container)) return;
  if (!findOwned(container, LIST_SELECTOR) || !findOwned(container, PAGINATION_SELECTOR)) return;

  showPage(container, getState(container).page || 1, false);
}

function setupAll() {
  document.querySelectorAll(CONTAINER_SELECTOR).forEach(setupContainer);
}

function onResize() {
  if (resizeFrame) return;

  resizeFrame = window.requestAnimationFrame(function () {
    resizeFrame = 0;

    document.querySelectorAll(CONTAINER_SELECTOR).forEach(function (container) {
      if (!stateByContainer.has(container)) {
        setupContainer(container);
        return;
      }

      showPage(container, getState(container).page, false);
    });
  });
}

function shiftWindow(container) {
  const state = getState(container);
  const list = findOwned(container, LIST_SELECTOR);
  const pagination = findOwned(container, PAGINATION_SELECTOR);
  const perPage = getPerPage(container);
  if (!list || !pagination || !perPage || !mobileQuery.matches) return;

  const pages = pageCount(getItems(list, pagination).length, perPage);
  if (pages <= MOBILE_VISIBLE_PAGES) return;

  const slots = mobileWindow(pages, (state.windowStart || 1) + 2);
  state.windowStart = slots.start;

  if (slots.numbers.indexOf(state.page) === -1) {
    showPage(container, slots.numbers[0], true);
    return;
  }

  ensurePaginationA11y(pagination);
  paintPagination(pagination, state.page, pages, slots);
}

function onDocumentClick(event) {
  const control = event.target.closest(
    '[data-pagination-type-1-page], [data-pagination-type-1-prev], [data-pagination-type-1-next], [data-pagination-type-1-ellipsis]'
  );
  if (!control) return;

  const pagination = control.closest(PAGINATION_SELECTOR);
  const container = pagination && pagination.closest(CONTAINER_SELECTOR);
  if (!container || !stateByContainer.has(container)) return;

  event.preventDefault();
  if (control.disabled || control.classList.contains(DISABLED_CLASS)) return;

  if (control.hasAttribute('data-pagination-type-1-ellipsis')) {
    shiftWindow(container);
    return;
  }

  const state = getState(container);
  let page = state.page;

  if (control.hasAttribute('data-pagination-type-1-prev')) page -= 1;
  else if (control.hasAttribute('data-pagination-type-1-next')) page += 1;
  else page = Number(control.getAttribute('data-pagination-type-1-page'));

  if (!page || page === state.page) return;

  showPage(container, page, true);
}

function collectContainers(node, containers) {
  if (!(node instanceof Element)) return;

  if (node.matches(CONTAINER_SELECTOR)) containers.add(node);

  if (node.matches(LIST_SELECTOR) || node.matches(PAGINATION_SELECTOR)) {
    const owner = node.closest(CONTAINER_SELECTOR);
    if (owner) containers.add(owner);
  }

  node.querySelectorAll(CONTAINER_SELECTOR).forEach(function (container) {
    containers.add(container);
  });
}

function listItemsChanged(mutation) {
  if (!(mutation.target instanceof Element) || !mutation.target.matches(LIST_SELECTOR)) return false;
  if (mutation.target.closest(PAGINATION_SELECTOR)) return false;

  const nodes = Array.prototype.slice.call(mutation.addedNodes).concat(
    Array.prototype.slice.call(mutation.removedNodes)
  );

  return nodes.some(function (node) {
    return node.nodeType === 1;
  });
}

function watchAjax() {
  if (watchAjax.started || !('MutationObserver' in window)) return;
  watchAjax.started = true;

  const observer = new MutationObserver(function (mutations) {
    const containers = new Set();
    const resetContainers = new Set();

    mutations.forEach(function (mutation) {
      if (mutation.type !== 'childList') return;
      if (mutation.target instanceof Element && mutation.target.closest(PAGINATION_SELECTOR)) return;

      mutation.addedNodes.forEach(function (node) {
        collectContainers(node, containers);
      });

      if (listItemsChanged(mutation)) {
        const container = mutation.target.closest(CONTAINER_SELECTOR);
        if (!container) return;
        containers.add(container);
        resetContainers.add(container);
      }
    });

    containers.forEach(function (container) {
      if (!container.isConnected) return;

      if (!stateByContainer.has(container)) {
        setupContainer(container);
        return;
      }

      if (!resetContainers.has(container)) return;

      const state = getState(container);
      const list = findOwned(container, LIST_SELECTOR);
      if (list) cancelMotion(list, state);
      state.page = 1;
      state.windowStart = 1;
      state.floorHeight = 0;
      showPage(container, 1, false);
    });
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

export function initPaginationType1() {
  if (isInitialized) return;
  isInitialized = true;

  document.addEventListener('click', onDocumentClick);
  window.addEventListener('resize', onResize);
  bindMedia(mobileQuery, onResize);
  bindMedia(tabletQuery, onResize);
  watchAjax();
  setupAll();
}
