const ROOT_SELECTOR = '.js-table-type-1';
const LEFT_CLASS = 'is-scroll-left';
const END_CLASS = 'is-scroll-end';
const EDGE = 1;

const stateByRoot = new WeakMap();
let isInitialized = false;

function getScroller(root) {
  return root.querySelector('table');
}

function updateEdges(root) {
  const scroller = getScroller(root);
  if (!scroller) return;

  const maxScroll = scroller.scrollWidth - scroller.clientWidth;
  const hasOverflow = maxScroll > EDGE;

  root.classList.toggle(LEFT_CLASS, hasOverflow && scroller.scrollLeft > EDGE);
  root.classList.toggle(END_CLASS, !hasOverflow || scroller.scrollLeft >= maxScroll - EDGE);
}

function bind(root) {
  if (stateByRoot.has(root)) {
    updateEdges(root);
    return;
  }

  const scroller = getScroller(root);
  if (!scroller) return;

  const update = function () {
    updateEdges(root);
  };

  scroller.addEventListener('scroll', update, { passive: true });

  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    observer.observe(root);
    stateByRoot.set(root, observer);
  } else {
    stateByRoot.set(root, null);
  }

  update();
}

export function initTableScroll() {
  if (isInitialized) return;
  isInitialized = true;

  document.querySelectorAll(ROOT_SELECTOR).forEach(bind);

  window.addEventListener('resize', function () {
    document.querySelectorAll(ROOT_SELECTOR).forEach(updateEdges);
  });
}
