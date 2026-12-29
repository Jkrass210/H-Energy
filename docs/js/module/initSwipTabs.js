import { initSwiperElement } from './swiper.js';

const PARAM_ATTR = 'param-slide';
const PARAM_ALL = 'all';

const stateByRoot = new WeakMap();
let isInitialized = false;

function getButtons(root) {
  const nav = root.querySelector('.js-swip-line-nav');
  if (!nav) return [];

  return Array.prototype.filter.call(nav.children, function (node) {
    return node.nodeType === 1 && node.classList.contains('js-swip-choice');
  });
}

function getBoxes(root) {
  const wrap = root.querySelector('.js-swip-boxs-swipers');
  if (!wrap) return [];

  return Array.prototype.filter.call(wrap.children, function (node) {
    return node.nodeType === 1 && node.classList.contains('js-swip-box-swiper');
  });
}

function setButtonState(button, isActive) {
  button.classList.toggle('is-active', isActive);
  button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
}

function setBoxState(box, isActive) {
  box.classList.toggle('is-active', isActive);

  if (isActive) {
    box.removeAttribute('aria-hidden');
    return;
  }

  box.setAttribute('aria-hidden', 'true');
}

function mountSliders(box, updateExisting) {
  const sliders = box.querySelectorAll('.swiper-container');

  Array.prototype.forEach.call(sliders, function (slider) {
    if (!(slider instanceof HTMLElement)) return;

    if (slider.swiper) {
      if (updateExisting) slider.swiper.update();
      return;
    }

    if (slider.dataset.swipMounted === 'true') return;

    slider.dataset.swipMounted = 'true';
    const instance = initSwiperElement(slider);

    if (!instance && !slider.swiper) {
      delete slider.dataset.swipMounted;
    }
  });
}

function activate(root, index) {
  const buttons = getButtons(root);
  const boxes = getBoxes(root);
  const count = Math.min(buttons.length, boxes.length);

  if (!count || index < 0 || index >= count) return;

  buttons.forEach(function (button, buttonIndex) {
    setButtonState(button, buttonIndex === index);
  });

  boxes.forEach(function (box, boxIndex) {
    const isActive = boxIndex === index;
    setBoxState(box, isActive);

    if (isActive) mountSliders(box, true);
  });
}

function activeIndex(buttons) {
  for (let i = 0; i < buttons.length; i++) {
    if (buttons[i].classList.contains('is-active')) return i;
  }

  return -1;
}

function isParamMode(root) {
  const buttons = getButtons(root);

  for (let i = 0; i < buttons.length; i++) {
    if (buttons[i].hasAttribute(PARAM_ATTR)) return true;
  }

  return false;
}

function getSlider(root) {
  const box = root.querySelector('.js-swip-box-swiper');
  const scope = box || root;
  const slider = scope.querySelector('.swiper-container');

  return slider instanceof HTMLElement ? slider : null;
}

function getSlides(slider) {
  const wrapper = slider.querySelector('.swiper-wrapper');
  if (!wrapper) return [];

  return Array.prototype.filter.call(wrapper.children, function (node) {
    return node.nodeType === 1 && node.classList.contains('swiper-slide');
  });
}

function slidesForParam(slides, param) {
  if (!param || param === PARAM_ALL) return slides.slice();

  return slides.filter(function (slide) {
    return slide.getAttribute(PARAM_ATTR) === param;
  });
}

function initialButton(buttons) {
  for (let i = 0; i < buttons.length; i++) {
    if (buttons[i].classList.contains('is-active')) return buttons[i];
  }

  for (let i = 0; i < buttons.length; i++) {
    if (buttons[i].getAttribute(PARAM_ATTR) === PARAM_ALL) return buttons[i];
  }

  return buttons[0] || null;
}

function showFirstBox(root) {
  const boxes = getBoxes(root);

  boxes.forEach(function (box, index) {
    setBoxState(box, index === 0);
  });
}

function mountSlider(slider) {
  if (!(slider instanceof HTMLElement)) return null;
  if (slider.swiper) return slider.swiper;
  if (slider.dataset.swipMounted === 'true') return slider.swiper || null;

  slider.dataset.swipMounted = 'true';
  const instance = initSwiperElement(slider);

  if (!instance && !slider.swiper) {
    delete slider.dataset.swipMounted;
    return null;
  }

  return slider.swiper || instance;
}

function prepareSlider(slider) {
  const swiper = mountSlider(slider);
  if (!swiper) return null;

  if (!swiper.params.watchOverflow) {
    swiper.params.watchOverflow = true;
    swiper.update();
  }

  return swiper;
}

function destroySlider(slider) {
  if (!(slider instanceof HTMLElement)) return;

  if (slider.swiper && typeof slider.swiper.destroy === 'function' && !slider.swiper.destroyed) {
    slider.swiper.destroy(true, true);
  }

  delete slider.dataset.swipMounted;
}

function syncSlides(slider, slides) {
  const wrapper = slider.querySelector('.swiper-wrapper');
  if (!wrapper) return;

  const next = new Set(slides);

  Array.prototype.forEach.call(Array.prototype.slice.call(wrapper.children), function (node) {
    if (node.nodeType === 1 && node.classList.contains('swiper-slide') && !next.has(node)) {
      node.remove();
    }
  });

  slides.forEach(function (slide) {
    wrapper.appendChild(slide);
  });
}

function recreateSlider(slider, slides) {
  destroySlider(slider);
  syncSlides(slider, slides);
  slider.classList.add('load');
  return prepareSlider(slider);
}

function dropState(root) {
  const state = stateByRoot.get(root);
  if (!state) return;

  destroySlider(state.slider);
  stateByRoot.delete(root);
}

function markupReplaced(state) {
  const slider = getSlider(state.root);
  if (!state.slider || !state.slider.isConnected || slider !== state.slider) return true;

  const current = getSlides(state.slider);
  if (!current.length) return false;

  for (let i = 0; i < current.length; i++) {
    if (state.slides.indexOf(current[i]) === -1) return true;
  }

  return false;
}

function activateParam(root, button) {
  const state = stateByRoot.get(root);
  if (!state || !button) return false;

  const param = button.getAttribute(PARAM_ATTR) || PARAM_ALL;
  const nextSlides = slidesForParam(state.slides, param);
  if (!nextSlides.length) return false;

  getButtons(root).forEach(function (item) {
    setButtonState(item, item === button);
  });

  recreateSlider(state.slider, nextSlides);
  return true;
}

function ensureParamRoot(root) {
  const buttons = getButtons(root);
  const slider = getSlider(root);
  if (!buttons.length || !slider) return;

  const state = stateByRoot.get(root);
  if (state) {
    if (!markupReplaced(state)) return;
    dropState(root);
  }

  const slides = getSlides(slider);
  if (!slides.length) return;

  stateByRoot.set(root, {
    root: root,
    slides: slides.slice(),
    slider: slider,
  });

  showFirstBox(root);

  const button = initialButton(buttons);
  const param = button ? (button.getAttribute(PARAM_ATTR) || PARAM_ALL) : PARAM_ALL;
  const nextSlides = slidesForParam(slides, param);
  const visibleSlides = nextSlides.length ? nextSlides : slides;

  if (button && nextSlides.length) {
    buttons.forEach(function (item) {
      setButtonState(item, item === button);
    });
  }

  recreateSlider(slider, visibleSlides);
}

function ensureRoot(root) {
  if (!(root instanceof HTMLElement)) return;

  if (isParamMode(root)) {
    ensureParamRoot(root);
    return;
  }

  const buttons = getButtons(root);
  const boxes = getBoxes(root);
  if (!buttons.length || !boxes.length) return;

  let index = activeIndex(buttons);
  if (index < 0 || index >= boxes.length) {
    activate(root, 0);
    return;
  }

  const activeBox = boxes[index];
  if (activeBox && activeBox.classList.contains('is-active')) {
    mountSliders(activeBox, false);
    return;
  }

  activate(root, index);
}

function onClick(event) {
  const button = event.target.closest('.js-swip-choice');
  if (!button || button.classList.contains('is-active')) return;

  const root = button.closest('.js-swip-tabs');
  if (!root) return;

  if (isParamMode(root)) {
    if (!stateByRoot.has(root)) ensureParamRoot(root);
    activateParam(root, button);
    return;
  }

  const buttons = getButtons(root);
  const index = buttons.indexOf(button);
  if (index < 0) return;

  activate(root, index);
}

function onKeydown(event) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;

  const button = event.target.closest('.js-swip-choice');
  if (!button) return;

  const root = button.closest('.js-swip-tabs');
  if (!root) return;

  const buttons = getButtons(root);

  if (isParamMode(root)) {
    const current = buttons.indexOf(button);
    if (current < 0 || !buttons.length) return;

    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const next = (current + direction + buttons.length) % buttons.length;

    event.preventDefault();
    if (!stateByRoot.has(root)) ensureParamRoot(root);
    if (!activateParam(root, buttons[next])) return;

    if (buttons[next] && typeof buttons[next].focus === 'function') {
      buttons[next].focus();
    }
    return;
  }

  const boxes = getBoxes(root);
  const count = Math.min(buttons.length, boxes.length);
  const current = buttons.indexOf(button);

  if (current < 0 || !count) return;

  const direction = event.key === 'ArrowRight' ? 1 : -1;
  const next = (current + direction + count) % count;

  event.preventDefault();
  activate(root, next);

  if (buttons[next] && typeof buttons[next].focus === 'function') {
    buttons[next].focus();
  }
}

function collectRoots(node, bucket) {
  if (!(node instanceof Element)) return;

  if (node.classList.contains('js-swip-tabs')) bucket.add(node);

  if (typeof node.querySelectorAll === 'function') {
    const nested = node.querySelectorAll('.js-swip-tabs');
    Array.prototype.forEach.call(nested, function (root) {
      bucket.add(root);
    });
  }

  const parentRoot = node.closest('.js-swip-tabs');
  if (parentRoot) bucket.add(parentRoot);
}

function watchTabs() {
  if (!('MutationObserver' in window)) return;

  const observer = new MutationObserver(function (mutations) {
    const roots = new Set();

    for (let i = 0; i < mutations.length; i++) {
      const addedNodes = mutations[i].addedNodes;

      for (let j = 0; j < addedNodes.length; j++) {
        collectRoots(addedNodes[j], roots);
      }
    }

    roots.forEach(ensureRoot);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

export function initSwipTabs() {
  if (isInitialized) return;
  isInitialized = true;

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);

  const roots = document.querySelectorAll('.js-swip-tabs');
  Array.prototype.forEach.call(roots, ensureRoot);

  watchTabs();
}
