import { testWebP } from './module/testWebP.js';
import { initBurger } from './module/initBurger.js';
import { initHeaderTop } from './module/initHeaderTop.js';
import { initDropDown1 } from './module/initDropDown1.js';
import { initDropDown2 } from './module/initDropDown2.js';
import { initCustomScroll } from './module/scroll.js';
import { initCustomScrollHorizontal } from './module/scroll-horizontal.js';
import { initLazyVideo } from './module/initLazyVideo.js';
import { initSwiper } from './module/swiper.js';
import { initSwipTabs } from './module/initSwipTabs.js';
import './module/initCount.js';
import { initFormValidation } from './module/initFormValidation.js';
import { initTabs1 } from './module/initTabs1.js';
import { initModal } from './module/initModal.js';
import { initCardReview } from './module/initCardReview.js';
import { initOpenFilter } from './module/initOpenFilter.js';
import { initParamsTab } from './module/initParamsTab.js';
import { initLinkSkroll } from './module/initLinkSkroll.js';
import { initServiceList } from './module/initServiceList.js';
import { initCardListHide } from './module/initCardListHide.js';
import { initMenuProd } from './module/initMenuProd.js';
import { initTableScroll } from './module/initTableScroll.js';
import { initAnimateList } from './module/initAnimateList.js';
import { initPaginationType1 } from './module/initPaginationType1.js';

testWebP(function (support) {
  if (support == true) {
    document.querySelector('body').classList.add('webp');
    console.log("выполнился webp")
  } else {
    document.querySelector('body').classList.add('no-webp');
  }
});

initBurger();
initHeaderTop();
initDropDown1();
initDropDown2();
initCustomScroll();
initCustomScrollHorizontal();
initLazyVideo();
initSwiper();
initSwipTabs();
initFormValidation();
initTabs1();
initParamsTab();
initLinkSkroll();
initModal();
initCardReview();
initOpenFilter();
initServiceList();
initCardListHide();
initMenuProd();
initTableScroll();
initAnimateList();
initPaginationType1();