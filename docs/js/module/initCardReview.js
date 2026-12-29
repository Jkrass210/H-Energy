const CARD_SELECTOR = '.js-card-review';
const BUTTON_CLASS = 'js-card-review-more';
const MODAL_CLASS = 'card-review-modal';
const LINE_LIMIT = 7;

const mobileQuery = window.matchMedia('(max-width: 1000px)');

const stateByCard = new WeakMap();
const observedCards = new WeakSet();

let isInitialized = false;
let modalSeq = 0;
let resizeObserver = null;

function getState(card) {
  let state = stateByCard.get(card);

  if (!state) {
    state = {
      width: -1,
      signature: '',
      mobile: null,
      syncing: false,
      modalId: '',
    };
    stateByCard.set(card, state);
  }

  return state;
}

function invalidate(card) {
  const state = getState(card);
  state.width = -1;
  state.signature = '';
  state.mobile = null;
}

function getSignature(card) {
  const middle = card.querySelector('.card-review__middle');
  const bottom = card.querySelector('.card-review__bottom');

  return (middle ? middle.textContent : '') + '\n' + (bottom ? bottom.textContent : '');
}

function countLines(element) {
  const range = document.createRange();
  range.selectNodeContents(element);

  const rects = range.getClientRects();
  let lines = 0;
  let lastTop = null;

  for (let i = 0; i < rects.length; i += 1) {
    const rect = rects[i];
    if (rect.width < 1 || rect.height < 1) continue;

    const top = Math.round(rect.top);
    if (lastTop === null || Math.abs(top - lastTop) > 1) {
      lines += 1;
      lastTop = top;
    }
  }

  return lines;
}

function ensureButton(card) {
  const current = card.querySelector('.' + BUTTON_CLASS);
  if (current) return current;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'card-review__more btn-reset ' + BUTTON_CLASS;
  button.textContent = 'Подробнее';
  button.setAttribute('aria-haspopup', 'dialog');

  const middle = card.querySelector('.card-review__middle');
  if (middle) {
    middle.insertAdjacentElement('afterend', button);
  } else {
    card.appendChild(button);
  }

  return button;
}

function removeButton(card) {
  const button = card.querySelector('.' + BUTTON_CLASS);
  if (button) button.remove();
}

function createModal(id) {
  const modal = document.createElement('div');
  modal.className = 'modal ' + MODAL_CLASS;
  modal.id = id;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Отзыв сотрудника');

  modal.innerHTML = ''
    + '<div class="modal__body">'
    + '<div class="card-review-modal__window">'
    + '<button class="card-review-modal__close modal__close btn-reset js-close-modal" type="button" aria-label="Закрыть">'
    + '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    + '<use href="img/sprite.svg#closeModal"></use>'
    + '</svg>'
    + '</button>'
    + '<div class="card-review-modal__content"></div>'
    + '</div>'
    + '</div>';

  document.body.appendChild(modal);
  return modal;
}

function ensureModal(card) {
  const state = getState(card);
  const currentId = state.modalId || card.getAttribute('data-review-modal');

  if (currentId) {
    const existing = document.getElementById(currentId);
    if (existing) {
      state.modalId = currentId;
      card.setAttribute('data-review-modal', currentId);
      return existing;
    }
  }

  modalSeq += 1;
  const id = 'card-review-modal-' + modalSeq;
  state.modalId = id;
  card.setAttribute('data-review-modal', id);
  return createModal(id);
}

function removeModal(card) {
  const state = getState(card);
  const id = state.modalId || card.getAttribute('data-review-modal');
  state.modalId = '';
  card.removeAttribute('data-review-modal');

  if (!id) return;

  const modal = document.getElementById(id);
  if (!modal) return;

  if (modal.classList.contains('show') && window.modal && typeof window.modal.close === 'function') {
    window.modal.close();
  }

  modal.remove();
}

function prepareClone(node) {
  const clone = node.cloneNode(true);

  clone.querySelectorAll('img').forEach(function (img) {
    const source = img.getAttribute('data-src') || img.currentSrc || img.getAttribute('src');

    if (source) {
      img.setAttribute('src', source);
    }

    img.removeAttribute('data-src');
    img.removeAttribute('img-lazy');
    img.removeAttribute('data-img-lazy-init');
    img.classList.remove('Load');
    img.classList.remove('Load--error');
  });

  return clone;
}

function fillModal(card, modal) {
  const content = modal.querySelector('.card-review-modal__content');
  if (!content) return;

  const middle = card.querySelector('.card-review__middle');
  const bottom = card.querySelector('.card-review__bottom');
  const fragment = document.createDocumentFragment();

  if (middle) fragment.appendChild(prepareClone(middle));
  if (bottom) fragment.appendChild(prepareClone(bottom));

  content.replaceChildren(fragment);
}

function openReviewModal(modal) {
  if (window.modal && typeof window.modal.open === 'function') {
    window.modal.open(modal.id);
    return;
  }

  modal.classList.add('show');
}

function syncCard(card) {
  if (!(card instanceof Element) || !card.isConnected) return;

  const state = getState(card);
  if (state.syncing) return;

  const width = card.clientWidth;

  // Пока слайдер пересчитывает ширину, измерение врёт и сносит кнопку.
  if (width <= 0) return;

  const signature = getSignature(card);
  const mobile = mobileQuery.matches;

  if (state.width === width && state.signature === signature && state.mobile === mobile) {
    return;
  }

  state.syncing = true;
  state.width = width;
  state.signature = signature;
  state.mobile = mobile;

  try {
    const middle = card.querySelector('.card-review__middle');
    let needsMore = false;

    card.classList.remove('is-clamped');

    if (mobile && middle && width > 0) {
      needsMore = countLines(middle) > LINE_LIMIT;
    }

    card.classList.toggle('is-clamped', needsMore);

    if (needsMore) {
      const modal = ensureModal(card);
      const button = ensureButton(card);
      button.hidden = false;
      button.setAttribute('aria-controls', modal.id);
    } else {
      removeButton(card);
      removeModal(card);
    }
  } finally {
    state.syncing = false;
  }
}

function observeCard(card) {
  if (!resizeObserver || observedCards.has(card)) return;

  observedCards.add(card);
  resizeObserver.observe(card);
}

function syncAll() {
  document.querySelectorAll(CARD_SELECTOR).forEach(function (card) {
    invalidate(card);
    observeCard(card);
    syncCard(card);
  });
}

function onDocumentClick(event) {
  const button = event.target.closest('.' + BUTTON_CLASS);
  if (!button) return;

  const card = button.closest(CARD_SELECTOR);
  if (!card) return;

  const modal = ensureModal(card);
  fillModal(card, modal);
  event.preventDefault();
  openReviewModal(modal);
}

function isOwnNode(node) {
  return node instanceof Element && (
    node.classList.contains(BUTTON_CLASS) ||
    node.classList.contains(MODAL_CLASS)
  );
}

function isOwnMutation(mutation) {
  const nodes = Array.prototype.slice.call(mutation.addedNodes).concat(
    Array.prototype.slice.call(mutation.removedNodes)
  );

  if (!nodes.length) return false;

  return nodes.every(isOwnNode);
}

function collectCards(node, cards) {
  if (!(node instanceof Element)) return;

  if (node.matches(CARD_SELECTOR)) cards.add(node);

  node.querySelectorAll(CARD_SELECTOR).forEach(function (card) {
    cards.add(card);
  });
}

function unobserveCard(node) {
  if (!(node instanceof Element) || !resizeObserver) return;

  if (node.matches(CARD_SELECTOR)) {
    resizeObserver.unobserve(node);
  }

  node.querySelectorAll(CARD_SELECTOR).forEach(function (card) {
    resizeObserver.unobserve(card);
  });
}

// Новая карточка после AJAX инициализируется сама,
// смена текста внутри уже существующей — пересчитывается.
function watchAjax() {
  if (watchAjax.started || !('MutationObserver' in window)) return;
  watchAjax.started = true;

  const observer = new MutationObserver(function (mutations) {
    const cards = new Set();
    let removed = false;

    mutations.forEach(function (mutation) {
      if (mutation.target instanceof Element && mutation.target.closest('.' + MODAL_CLASS)) {
        return;
      }

      if (mutation.type === 'characterData') {
        const parent = mutation.target.parentElement;
        const card = parent && parent.closest(CARD_SELECTOR);
        if (card) cards.add(card);
        return;
      }

      if (mutation.type !== 'childList') return;
      if (isOwnMutation(mutation)) return;

      mutation.addedNodes.forEach(function (node) {
        collectCards(node, cards);

        if (node instanceof Element) {
          const host = node.closest(CARD_SELECTOR);
          if (host) cards.add(host);
        }
      });

      mutation.removedNodes.forEach(function (node) {
        unobserveCard(node);
      });

      if (mutation.removedNodes.length) removed = true;

      if (mutation.target instanceof Element) {
        const host = mutation.target.closest(CARD_SELECTOR);
        if (host) cards.add(host);
      }
    });

    cards.forEach(function (card) {
      if (!card.isConnected) return;
      invalidate(card);
      observeCard(card);
      syncCard(card);
    });

    if (removed) cleanupOrphans();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}

function cleanupOrphans() {
  document.querySelectorAll('.' + MODAL_CLASS).forEach(function (modal) {
    const owner = document.querySelector(CARD_SELECTOR + '[data-review-modal="' + modal.id + '"]');
    if (owner) return;

    if (modal.classList.contains('show') && window.modal && typeof window.modal.close === 'function') {
      window.modal.close();
    }

    modal.remove();
  });
}

function onMobileChange() {
  syncAll();
}

export function initCardReview() {
  if (isInitialized) return;
  isInitialized = true;

  document.addEventListener('click', onDocumentClick);

  if (typeof mobileQuery.addEventListener === 'function') {
    mobileQuery.addEventListener('change', onMobileChange);
  } else if (typeof mobileQuery.addListener === 'function') {
    mobileQuery.addListener(onMobileChange);
  }

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(function (entries) {
      entries.forEach(function (entry) {
        syncCard(entry.target);
      });
    });
  } else {
    window.addEventListener('resize', syncAll);
  }

  watchAjax();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncAll);
  }

  syncAll();
}
