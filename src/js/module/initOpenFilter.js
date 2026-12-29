let isInitialized = false;

const mobileMedia = window.matchMedia('(max-width: 1020px)');

function getFilter() {
  return document.querySelector('.js-filter');
}

function getOverlay() {
  let overlay = document.querySelector('.js-filter-overlay');

  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'filter-overlay js-filter-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);
  }

  return overlay;
}

function isMenuOpen() {
  const menu = document.querySelector('.header__line-bottom');
  return Boolean(menu && menu.classList.contains('is-open'));
}

function openFilter() {
  if (!mobileMedia.matches) return;

  const filter = getFilter();
  if (!filter) return;

  const overlay = getOverlay();

  filter.classList.add('is-open');
  overlay.classList.add('is-open');
  document.body.classList.add('overflow-hidden');
}

function closeFilter() {
  const filter = getFilter();
  const overlay = document.querySelector('.js-filter-overlay');

  if (filter) {
    filter.classList.remove('is-open');
  }

  if (overlay) {
    overlay.classList.remove('is-open');
  }

  if (!isMenuOpen()) {
    document.body.classList.remove('overflow-hidden');
  }
}

export function initOpenFilter() {
  if (isInitialized) return;
  isInitialized = true;

  document.addEventListener('click', function (e) {
    const filter = getFilter();
    if (!filter) return;

    if (e.target.closest('.js-open-filter')) {
      openFilter();
      return;
    }

    if (!filter.classList.contains('is-open')) return;

    if (e.target.closest('.js-close-filter')) {
      closeFilter();
      return;
    }

    const choice = e.target.closest('.btn-swiper-choice');
    const yearLink = e.target.closest('.drop-down-2__link');
    const isFilterChoice = choice && filter.contains(choice);
    const isFilterYear = yearLink && filter.contains(yearLink);

    if (isFilterChoice || isFilterYear) {
      closeFilter();
      return;
    }

    if (!e.target.closest('.js-filter')) {
      closeFilter();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;

    const filter = getFilter();
    if (!filter || !filter.classList.contains('is-open')) return;

    closeFilter();
  });

  mobileMedia.addEventListener('change', function (event) {
    if (!event.matches) {
      closeFilter();
    }
  });
}
