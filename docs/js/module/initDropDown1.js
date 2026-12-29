let isInitialized = false;
const mobileQuery = window.matchMedia('(max-width: 1020px)');

export function initDropDown1() {
  if (isInitialized) return;
  isInitialized = true;

  document.addEventListener('click', function (e) {
    const link = e.target.closest('.drop-down-1__main-link');
    if (!link || !mobileQuery.matches) return;

    e.preventDefault();

    const dropdown = link.closest('.drop-down-1');
    if (!dropdown) return;

    dropdown.classList.toggle('is-open');
  });
}
