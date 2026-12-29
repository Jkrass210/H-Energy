let isInitialized = false;
const SELECTED_CLASS = 'selected';

function closeDropDowns() {
  document.querySelectorAll('.drop-down-2.active').forEach(function (dropdown) {
    dropdown.classList.remove('active');
  });
}

function syncSelected(dropdown) {
  const text = dropdown.querySelector('.drop-down-2__btn .text');
  if (!text) return;

  const current = text.textContent.trim();

  dropdown.querySelectorAll('.drop-down-2__link').forEach(function (item) {
    item.classList.toggle(SELECTED_CLASS, item.textContent.trim() === current);
  });
}

export function initDropDown2() {
  if (isInitialized) return;
  isInitialized = true;

  // Делегирование на document — работает и после AJAX-замены разметки
  document.addEventListener('click', function (e) {
    const link = e.target.closest('.drop-down-2__link');
    if (link) {
      e.preventDefault();

      const dropdown = link.closest('.drop-down-2');
      if (!dropdown) return;

      const text = dropdown.querySelector('.drop-down-2__btn .text');
      if (text) {
        text.textContent = link.textContent.trim();
      }

      syncSelected(dropdown);
      closeDropDowns();
      return;
    }

    const btn = e.target.closest('.drop-down-2__btn');
    if (btn) {
      const dropdown = btn.closest('.drop-down-2');
      if (!dropdown) return;

      const isOpen = dropdown.classList.contains('active');
      closeDropDowns();

      if (!isOpen) {
        syncSelected(dropdown);
        dropdown.classList.add('active');
      }
      return;
    }

    if (!e.target.closest('.drop-down-2')) {
      closeDropDowns();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeDropDowns();
    }
  });

  document.querySelectorAll('.drop-down-2').forEach(syncSelected);
}
