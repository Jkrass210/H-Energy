const MENU_SELECTOR = '.js-menu-product';
const ITEM_CLASS = 'menu-product__item';
const BUTTON_CLASS = 'js-menu-product-toggle';
const BUTTON_SELECTOR = '.' + BUTTON_CLASS;
const COLLAPSED_CLASS = 'is-collapsed';
const VISIBLE_COUNT = 3;

const mobileQuery = window.matchMedia('(max-width: 1020px)');

const stateByMenu = new WeakMap();
let isInitialized = false;
let menuId = 0;

function getItems(menu) {
  return Array.prototype.filter.call(menu.children, function (node) {
    return node.nodeType === 1 && node.classList.contains(ITEM_CLASS);
  });
}

function getState(menu) {
  let state = stateByMenu.get(menu);

  if (!state) {
    state = {
      expanded: false,
    };
    stateByMenu.set(menu, state);
  }

  return state;
}

function getButton(menu) {
  const button = Array.prototype.find.call(menu.children, function (node) {
    return node.nodeType === 1 && node.classList.contains(BUTTON_CLASS);
  });

  return button || null;
}

function ensureId(menu) {
  if (menu.id) return menu.id;

  menuId += 1;
  menu.id = 'menu-product-' + menuId;
  return menu.id;
}

function ensureButton(menu) {
  const current = getButton(menu);
  if (current) return current;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn-reset menu-product__toggle ' + BUTTON_CLASS;
  button.hidden = true;
  button.setAttribute('aria-controls', ensureId(menu));
  menu.appendChild(button);
  return button;
}

function updateButton(menu, visible, expanded) {
  if (!visible) {
    const button = getButton(menu);
    if (button) button.hidden = true;
    return;
  }

  const button = ensureButton(menu);
  button.hidden = false;
  button.textContent = expanded ? 'Скрыть' : 'Открыть все';
  button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
}

function syncMenu(menu) {
  if (!menu || !menu.classList || !menu.classList.contains('js-menu-product')) return;

  const items = getItems(menu);
  const extras = items.slice(VISIBLE_COUNT);
  const state = getState(menu);
  const canCollapse = mobileQuery.matches && extras.length > 0;

  if (!canCollapse) {
    items.forEach(function (item) {
      item.hidden = false;
    });
    menu.classList.remove(COLLAPSED_CLASS);
    updateButton(menu, false, state.expanded);
    return;
  }

  items.forEach(function (item, index) {
    item.hidden = !state.expanded && index >= VISIBLE_COUNT;
  });

  menu.classList.toggle(COLLAPSED_CLASS, !state.expanded);
  updateButton(menu, true, state.expanded);
}

function collectMenus(node, menus) {
  if (!(node instanceof Element)) return;

  if (node.matches(MENU_SELECTOR)) menus.add(node);
  node.querySelectorAll(MENU_SELECTOR).forEach(function (menu) {
    menus.add(menu);
  });
}

function cleanupOrphanButtons() {
  document.querySelectorAll(BUTTON_SELECTOR).forEach(function (button) {
    if (!button.closest(MENU_SELECTOR)) {
      button.remove();
    }
  });
}

function syncAll() {
  const menus = document.querySelectorAll(MENU_SELECTOR);
  if (!menus.length) return;

  menus.forEach(function (menu) {
    syncMenu(menu);
  });
}

function onDocumentClick(event) {
  const button = event.target.closest(BUTTON_SELECTOR);
  if (!button || !mobileQuery.matches) return;

  const menu = button.closest(MENU_SELECTOR);
  if (!menu) return;

  const state = getState(menu);
  state.expanded = !state.expanded;
  syncMenu(menu);
}

function menuChildrenChanged(mutation) {
  if (!(mutation.target instanceof Element) || !mutation.target.matches(MENU_SELECTOR)) {
    return false;
  }

  const nodes = Array.prototype.slice.call(mutation.addedNodes).concat(
    Array.prototype.slice.call(mutation.removedNodes)
  );

  return nodes.some(function (node) {
    return node.nodeType === 1 && node.classList.contains(ITEM_CLASS);
  });
}

// Новый блок после подмены разметки инициализируется сам,
// изменение пунктов внутри уже существующего — пересчитывается
function watchAjax() {
  if (watchAjax.started || !('MutationObserver' in window)) return;
  watchAjax.started = true;

  const observer = new MutationObserver(function (mutations) {
    const menus = new Set();
    let removed = false;

    mutations.forEach(function (mutation) {
      if (mutation.type !== 'childList') return;

      mutation.addedNodes.forEach(function (node) {
        collectMenus(node, menus);
      });

      if (mutation.removedNodes.length) removed = true;

      if (menuChildrenChanged(mutation)) {
        menus.add(mutation.target);
      }
    });

    menus.forEach(function (menu) {
      syncMenu(menu);
    });

    if (removed) cleanupOrphanButtons();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

export function initMenuProd() {
  if (isInitialized) return;
  isInitialized = true;

  // Один обработчик на document: не конфликтует с другими модулями и не теряется после AJAX
  document.addEventListener('click', onDocumentClick);

  if (typeof mobileQuery.addEventListener === 'function') {
    mobileQuery.addEventListener('change', syncAll);
  } else if (typeof mobileQuery.addListener === 'function') {
    mobileQuery.addListener(syncAll);
  }

  watchAjax();

  if (!document.querySelector(MENU_SELECTOR)) return;

  syncAll();
}
