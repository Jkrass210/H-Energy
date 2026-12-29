let isInitialized = false;

function measureScrollbarWidth() {
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.position = 'absolute';
  probe.style.top = '-9999px';
  probe.style.width = '100px';
  probe.style.height = '100px';
  probe.style.overflow = 'scroll';
  probe.style.visibility = 'hidden';
  probe.style.pointerEvents = 'none';
  probe.style.setProperty('-ms-overflow-style', 'scrollbar');

  document.documentElement.appendChild(probe);
  const width = probe.offsetWidth - probe.clientWidth;
  probe.remove();

  return width;
}

function syncScrollbarWidth() {
  const gap = window.innerWidth - document.documentElement.clientWidth;
  let width = 0;

  // На мобиле и при overlay-скролле gap равен 0 — паддинг не нужен
  if (gap > 0) {
    width = measureScrollbarWidth();
    if (width <= 0) {
      width = gap;
    }
  }

  document.documentElement.style.setProperty('--scrollbar-width', width + 'px');
}

function lockPageScroll() {
  syncScrollbarWidth();
  document.documentElement.classList.add('modal-open');
  document.body.classList.add('modal-open');
}

function unlockPageScroll() {
  document.documentElement.classList.remove('modal-open');
  document.body.classList.remove('modal-open');
  document.documentElement.style.setProperty('--scrollbar-width', '0px');
}

export function initModal() {
  if (isInitialized) return;
  isInitialized = true;

  function openModal(modalId) {
    closeModal();

    const modal = document.getElementById(modalId);
    if (!modal) return;

    lockPageScroll();
    modal.classList.add('show');
  }

  function closeModal() {
    document.querySelectorAll('.modal').forEach(function (modal) {
      modal.classList.remove('show');
    });

    unlockPageScroll();
  }

  let isPointerDownOnOverlay = false;

  document.addEventListener('mousedown', function (e) {
    const modal = e.target.closest('.modal.show');
    isPointerDownOnOverlay = Boolean(modal && e.target === modal);
  });

  document.addEventListener('touchstart', function (e) {
    const modal = e.target.closest('.modal.show');
    isPointerDownOnOverlay = Boolean(modal && e.target === modal);
  }, { passive: true });

  // Открытие / закрытие (делегирование — работает и после AJAX)
  document.addEventListener('click', function (e) {
    const openButton = e.target.closest('.js-open-modal');
    if (openButton) {
      e.preventDefault();
      const modalId = openButton.getAttribute('data-modal');
      if (modalId) {
        openModal(modalId);
      }
      return;
    }

    const closeButton = e.target.closest('.js-close-modal');
    if (closeButton) {
      closeModal();
      return;
    }

    // Закрытие только если и mousedown, и click были на оверлее
    const modal = e.target.closest('.modal');
    if (modal && e.target === modal && isPointerDownOnOverlay) {
      closeModal();
    }

    isPointerDownOnOverlay = false;
  });

  // Закрытие по Esc
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeModal();
    }
  });

  // если нужно дергать извне
  window.modal = {
    open: openModal,
    close: closeModal
  };
}
