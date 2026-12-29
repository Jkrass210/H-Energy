function initSwiperPreviewPair(root, {
  mainSelector = '.swiper-preview-top',
  thumbsSelector = '.swiper-preview-bottom',
  slidesPerView = {
    0: 4.2,
    1024: 3.6,
    1250: 6,
  },
  spaceBetween = 12,
} = {}) {
  const mainEl = root.querySelector(mainSelector);
  const thumbsEl = root.querySelector(thumbsSelector);
  const nextBtn = root.querySelector('.swiper-btn-type-2.--next');
  const prevBtn = root.querySelector('.swiper-btn-type-2.--prev');

  const thumbs = thumbsEl instanceof HTMLElement
    ? thumbsEl.swiper || new Swiper(thumbsEl, {
      speed: 600,
      watchSlidesProgress: true,
      watchOverflow: true,
      breakpoints: {
        0: {
          slidesPerView: slidesPerView[0],
          spaceBetween,
        },
        1024: {
          slidesPerView: slidesPerView[1024],
          spaceBetween,
        },
        1250: {
          slidesPerView: slidesPerView[1250],
          spaceBetween,
        },
      },
      navigation: {
        nextEl: nextBtn,
        prevEl: prevBtn,
      },
      on: {
        init() {
          this.el.classList.remove('load');
        },
      },
    })
    : null;

  const mainOptions = {
    slidesPerView: 1,
    effect: 'fade',
    fadeEffect: {
      crossFade: true,
    },
    speed: 600,
    on: {
      init() {
        this.el.classList.remove('load');
      },
    },
  };

  if (thumbs) {
    mainOptions.thumbs = {
      swiper: thumbs,
    };
  }

  const main = mainEl instanceof HTMLElement
    ? mainEl.swiper || new Swiper(mainEl, mainOptions)
    : null;

  return { main, thumbs };
}

export function initSwiperElement(slider) {
  if (!(slider instanceof HTMLElement)) return null;
  if (slider.swiper) return slider.swiper;

  const commonOptions = {};
  const uniqueOptions = { ...commonOptions };

  if (slider.classList.contains('swiper-preview-top') || slider.classList.contains('swiper-preview-bottom')) {
    const root = slider.closest('.swiper-preview');

    if (root instanceof HTMLElement) {
      const pair = initSwiperPreviewPair(root);
      return slider.classList.contains('swiper-preview-bottom') ? pair.thumbs : pair.main;
    }
  }

  if (slider.classList.contains('swiper-preview-type-1-top') || slider.classList.contains('swiper-preview-type-1-bottom')) {
    const root = slider.closest('.swiper-preview-type-1');

    if (root instanceof HTMLElement) {
      const pair = initSwiperPreviewPair(root, {
        mainSelector: '.swiper-preview-type-1-top',
        thumbsSelector: '.swiper-preview-type-1-bottom',
        slidesPerView: {
          0: 4.1,
          1024: 3.8,
          1250: 5,
        },
      });
      return slider.classList.contains('swiper-preview-type-1-bottom') ? pair.thumbs : pair.main;
    }
  }

  if (slider.classList.contains('swiper-preview-type-2-top') || slider.classList.contains('swiper-preview-type-2-bottom')) {
    const root = slider.closest('.swiper-preview-type-2');

    if (root instanceof HTMLElement) {
      const pair = initSwiperPreviewPair(root, {
        mainSelector: '.swiper-preview-type-2-top',
        thumbsSelector: '.swiper-preview-type-2-bottom',
        slidesPerView: {
          0: 3.4,
          1024: 5,
          1250: 7,
        },
        spaceBetween: 8,
      });
      return slider.classList.contains('swiper-preview-type-2-bottom') ? pair.thumbs : pair.main;
    }
  }

  if (slider.classList.contains('swiper-type-1')) {
    const nextBtn = slider.querySelector('.btn-swiper-type-1.--next');
    const prevBtn = slider.querySelector('.btn-swiper-type-1.--prev');

    return new Swiper(slider, {
      ...uniqueOptions,
      slidesPerView: 1,
      spaceBetween: 16,
      speed: 600,
      breakpoints: {
        560: {
          slidesPerView: 2,
          spaceBetween: 16,
        },
        1024: {
          slidesPerView: 2.7,
          spaceBetween: 20,
        },
        1250: {
          slidesPerView: 3,
          spaceBetween: 24,
        },
      },
      navigation: {
        nextEl: nextBtn,
        prevEl: prevBtn,
      },
      on: {
        init() {
          this.el.classList.remove('load');
        },
      },
    });
  }

  if (slider.classList.contains('swiper-type-2')) {
    const nextBtn = slider.querySelector('.btn-swiper-type-1.--next');
    const prevBtn = slider.querySelector('.btn-swiper-type-1.--prev');

    return new Swiper(slider, {
      ...uniqueOptions,
      slidesPerView: 'auto',
      spaceBetween: 56,
      speed: 600,
      navigation: {
        nextEl: nextBtn,
        prevEl: prevBtn,
      },
      on: {
        init() {
          this.el.classList.remove('load');
        },
      },
    });
  }

  if (slider.classList.contains('swiper-type-3')) {
    const nextBtn = slider.querySelector('.btn-swiper-type-1.--next');
    const prevBtn = slider.querySelector('.btn-swiper-type-1.--prev');

    return new Swiper(slider, {
      ...uniqueOptions,
      slidesPerView: 1.1,
      spaceBetween: 16,
      speed: 600,
      breakpoints: {
        560: {
          slidesPerView: 2,
          spaceBetween: 16,
        },
        1024: {
          slidesPerView: 3,
          spaceBetween: 16,
        },
        1250: {
          slidesPerView: 3,
          spaceBetween: 24,
        },
      },
      navigation: {
        nextEl: nextBtn,
        prevEl: prevBtn,
      },
      on: {
        init() {
          this.el.classList.remove('load');
        },
      },
    });
  }

  if (slider.classList.contains('swiper-type-4')) {
    const nextBtn = slider.querySelector('.btn-swiper-type-1.--next');
    const prevBtn = slider.querySelector('.btn-swiper-type-1.--prev');

    return new Swiper(slider, {
      ...uniqueOptions,
      slidesPerView: 1,
      effect: 'fade',
      fadeEffect: {
        crossFade: true,
      },
      speed: 600,
      watchOverflow: true,
      navigation: {
        nextEl: nextBtn,
        prevEl: prevBtn,
      },
      on: {
        init() {
          this.el.classList.remove('load');
        },
      },
    });
  }

  if (slider.classList.contains('swiper-table-price')) {
    return new Swiper(slider, {
      ...uniqueOptions,
      slidesPerView: 'auto',
      freeMode: true,
      watchOverflow: true,
      scrollbar: {
        el: slider.querySelector('.swiper-scrollbar'),
        draggable: true,
        hide: false,
      },
      on: {
        init: function () {
          slider.classList.remove('load');
        },
      },
    });
  }

  return new Swiper(slider, uniqueOptions);
}

export function initSwiper() {
  const sliders = document.querySelectorAll('.swiper-container');

  sliders.forEach((slider) => {
    if (!(slider instanceof HTMLElement)) return;
    // Вкладки .js-swip-tabs сами запускают слайдер в момент показа.
    if (slider.closest('.js-swip-tabs')) return;

    initSwiperElement(slider);
  });
}
