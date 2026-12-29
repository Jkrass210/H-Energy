const SELECTOR = {
  tab: '.js-parameters-tabs',
  btn: '.js-parameters-tabs-btn',
  content: '.js-parameters-tabs-content',
};

const ATTR = {
  id: 'data-parameters-tabs-id',
};

const CLASS = {
  active: 'active',
};

function getTabId(element) {
  return element.getAttribute(ATTR.id);
}

function getItems(tab) {
  const content = tab.querySelector(SELECTOR.content) || tab;
  return content.querySelectorAll(`[${ATTR.id}]`);
}

function setActive(tab, id) {
  if (!id) return;

  tab.querySelectorAll(SELECTOR.btn).forEach((btn) => {
    btn.classList.toggle(CLASS.active, getTabId(btn) === id);
  });

  getItems(tab).forEach((item) => {
    item.classList.toggle(CLASS.active, getTabId(item) === id);
  });
}

function getActiveButton(tab) {
  return Array.from(tab.querySelectorAll(SELECTOR.btn)).find((btn) => (
    btn.classList.contains(CLASS.active)
  ));
}

// Выставляем активную категорию: сохраняем текущую кнопку, иначе первую
function syncInitialActive(tab) {
  const buttons = tab.querySelectorAll(SELECTOR.btn);
  if (!buttons.length) return;

  const id = getTabId(getActiveButton(tab) || buttons[0]);

  setActive(tab, id);
}

// Для разметки из AJAX активная кнопка уже размечена классом active —
// переносим его на элементы с тем же data-parameters-tabs-id
function syncMarkedActive(tab) {
  const activeBtn = getActiveButton(tab);
  if (!activeBtn) return;

  setActive(tab, getTabId(activeBtn));
}

function collectTabs(node, tabs) {
  if (!(node instanceof Element)) return;

  if (node.matches(SELECTOR.tab)) tabs.add(node);
  node.querySelectorAll(SELECTOR.tab).forEach((tab) => tabs.add(tab));

  const parentTab = node.closest(SELECTOR.tab);
  if (parentTab) tabs.add(parentTab);
}

function observeAjaxTabs() {
  if (observeAjaxTabs._started || !('MutationObserver' in window)) return;
  observeAjaxTabs._started = true;

  const observer = new MutationObserver((mutations) => {
    const tabs = new Set();

    mutations.forEach((mutation) => {
      if (mutation.type !== 'childList') return;
      mutation.addedNodes.forEach((node) => collectTabs(node, tabs));
    });

    tabs.forEach(syncMarkedActive);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

export function initParamsTab() {
  // Делегирование навешиваем один раз на document — переживает любые
  // AJAX-замены разметки и не плодит дубли обработчиков при повторных вызовах
  if (!initParamsTab._bound) {
    initParamsTab._bound = true;

    document.addEventListener('click', (event) => {
      const btn = event.target.closest(SELECTOR.btn);
      if (!btn) return;

      const tab = btn.closest(SELECTOR.tab);
      if (!tab) return;

      const id = getTabId(btn);
      if (!id) return;

      event.preventDefault();
      setActive(tab, id);
    });

    observeAjaxTabs();
  }

  document.querySelectorAll(SELECTOR.tab).forEach(syncInitialActive);
}
