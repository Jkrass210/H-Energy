import { initCustomScroll } from './scroll.js';

let isInitialized = false;

export function initBurger() {
  if (isInitialized) return;
  isInitialized = true;

  function getMenu() {
    return document.querySelector('.header__line-bottom');
  }

  function openMenu() {
    const menu = getMenu();
    if (!menu) return;

    menu.classList.add('is-open');
    document.body.classList.add('overflow-hidden');
    initCustomScroll(menu);
  }

  function closeMenu() {
    const menu = getMenu();
    if (!menu) return;

    menu.classList.remove('is-open');
    document.body.classList.remove('overflow-hidden');
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('.js-burger-btn')) {
      openMenu();
      return;
    }

    if (e.target.closest('.js-close-btn')) {
      closeMenu();
      return;
    }

    const menu = getMenu();
    if (!menu || !menu.classList.contains('is-open')) return;

    const link = e.target.closest('a');
    const contactBtn = e.target.closest('.btn-type-1');
    const isMenuLink = link && menu.contains(link) && !link.classList.contains('drop-down-1__main-link');
    const isContactBtn = contactBtn && menu.contains(contactBtn);

    if (isMenuLink || isContactBtn) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeMenu();
    }
  });
}
