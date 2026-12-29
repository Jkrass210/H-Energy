const initCustomScroll = (function () {
  'use strict';

  const MIN_THUMB = 24;

  const SELECTOR = {
    root: '.js-custom-scroll',
    viewport: '.custom-scroll__viewport',
    track: '.custom-scroll__track',
    thumb: '.custom-scroll__thumb',
  };

  const CLASS = {
    visible: 'is-visible',
    dragging: 'is-dragging',
  };

  const instances = new WeakMap();
  let pageObserverStarted = false;

  function getParts(root) {
    return {
      viewport: root.querySelector(SELECTOR.viewport),
      track: root.querySelector(SELECTOR.track),
      thumb: root.querySelector(SELECTOR.thumb),
    };
  }

  function isValid(root) {
    const { viewport, track, thumb } = getParts(root);
    return !!(viewport && track && thumb);
  }

  function getMedia(root) {
    const query = root.dataset.customScrollMedia;
    if (!query) return null;

    return window.matchMedia(query);
  }

  function isActive(root) {
    const media = getMedia(root);
    return !media || media.matches;
  }

  function createInstance(root) {
    let dragging = false;
    let dragStartY = 0;
    let dragStartScrollTop = 0;
    let boundViewport = null;
    let rafId = 0;
    const media = getMedia(root);

    const resizeObserver = new ResizeObserver(() => scheduleUpdate());
    const mutationObserver = new MutationObserver(onInternalMutation);

    function getMetrics() {
      const { viewport, track } = getParts(root);
      if (!viewport || !track) {
        return { overflow: 0, thumbHeight: 0, maxOffset: 0 };
      }

      const overflow = viewport.scrollHeight - viewport.clientHeight;
      const trackHeight = track.clientHeight;
      const thumbHeight = Math.max(
        MIN_THUMB,
        (viewport.clientHeight / Math.max(viewport.scrollHeight, 1)) * trackHeight,
      );
      const maxOffset = Math.max(trackHeight - thumbHeight, 0);

      return { overflow, thumbHeight, maxOffset };
    }

    function resetThumb() {
      const { track, thumb } = getParts(root);
      if (track) track.classList.remove(CLASS.visible);
      if (thumb) {
        thumb.style.height = '0px';
        thumb.style.transform = 'translateY(0)';
      }
    }

    function syncTabindex() {
      const { viewport } = getParts(root);
      if (!viewport) return;

      if (isActive(root)) {
        if (!viewport.hasAttribute('tabindex')) {
          viewport.setAttribute('tabindex', '0');
        }
        return;
      }

      if (viewport.getAttribute('tabindex') === '0') {
        viewport.removeAttribute('tabindex');
      }
    }

    function onMediaChange() {
      const { viewport } = getParts(root);

      dragging = false;
      root.classList.remove(CLASS.dragging);

      if (!isActive(root) && viewport) {
        viewport.scrollTop = 0;
      }

      syncTabindex();
      scheduleUpdate();
    }

    function updateThumb() {
      const { viewport, track, thumb } = getParts(root);
      if (!viewport || !track || !thumb) return;

      if (!isActive(root)) {
        resetThumb();
        return;
      }

      const { overflow, thumbHeight, maxOffset } = getMetrics();

      if (overflow <= 0) {
        track.classList.remove(CLASS.visible);
        thumb.style.height = '0px';
        thumb.style.transform = 'translateY(0)';
        return;
      }

      const offset = (viewport.scrollTop / overflow) * maxOffset;

      track.classList.add(CLASS.visible);
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translateY(${offset}px)`;
    }

    function scheduleUpdate() {
      if (rafId) return;

      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateThumb();
      });
    }

    function setScrollRatio(ratio) {
      const { viewport } = getParts(root);
      const { overflow } = getMetrics();
      if (!viewport || overflow <= 0) return;

      viewport.scrollTop = Math.min(1, Math.max(0, ratio)) * overflow;
    }

    function syncSizeObservers() {
      resizeObserver.disconnect();

      const { viewport, track } = getParts(root);
      if (!viewport) return;

      resizeObserver.observe(root);
      resizeObserver.observe(viewport);
      if (track) resizeObserver.observe(track);

      viewport.querySelectorAll('*').forEach((node) => {
        resizeObserver.observe(node);
      });
    }

    function bindViewport() {
      const { viewport } = getParts(root);
      if (boundViewport === viewport) return;

      if (boundViewport) {
        boundViewport.removeEventListener('scroll', scheduleUpdate);
        boundViewport.removeEventListener('load', scheduleUpdate, true);
      }

      boundViewport = viewport;
      if (!boundViewport) return;

      syncTabindex();

      boundViewport.addEventListener('scroll', scheduleUpdate, { passive: true });
      boundViewport.addEventListener('load', scheduleUpdate, true);
    }

    function syncMutations() {
      mutationObserver.disconnect();
      mutationObserver.observe(root, { childList: true });

      const { viewport } = getParts(root);
      if (viewport) {
        mutationObserver.observe(viewport, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['class'],
        });
      }
    }

    function onInternalMutation(mutations) {
      const structureChanged = mutations.some((mutation) => mutation.type === 'childList');

      if (structureChanged) {
        bindViewport();
        syncSizeObservers();
        syncMutations();
      }

      scheduleUpdate();
    }

    function onPointerDown(event) {
      if (!isActive(root)) return;

      const { viewport, track, thumb } = getParts(root);
      if (!viewport || !track || !thumb) return;

      const isThumb = event.target === thumb || thumb.contains(event.target);
      const isTrack = event.target === track;

      if (!isThumb && !isTrack) return;

      event.preventDefault();

      if (isTrack && !isThumb) {
        const { thumbHeight, maxOffset } = getMetrics();
        if (maxOffset <= 0) return;

        const y = event.clientY - track.getBoundingClientRect().top;
        setScrollRatio((y - thumbHeight / 2) / maxOffset);
        return;
      }

      dragging = true;
      dragStartY = event.clientY;
      dragStartScrollTop = viewport.scrollTop;
      root.classList.add(CLASS.dragging);
      thumb.setPointerCapture(event.pointerId);
    }

    function onPointerMove(event) {
      if (!dragging) return;

      const { viewport } = getParts(root);
      const { overflow, maxOffset } = getMetrics();
      if (!viewport || maxOffset <= 0) return;

      const delta = event.clientY - dragStartY;
      viewport.scrollTop = dragStartScrollTop + (delta / maxOffset) * overflow;
    }

    function onPointerUp() {
      dragging = false;
      root.classList.remove(CLASS.dragging);
    }

    function onPointerMoveCaptured(event) {
      if (!dragging) return;
      onPointerMove(event);
    }

    root.addEventListener('pointerdown', onPointerDown);
    root.addEventListener('pointermove', onPointerMoveCaptured);
    root.addEventListener('pointerup', onPointerUp);
    root.addEventListener('pointercancel', onPointerUp);

    if (media) {
      media.addEventListener('change', onMediaChange);
    }

    bindViewport();
    syncSizeObservers();
    syncMutations();
    updateThumb();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleUpdate).catch(() => {});
    }

    return {
      update: scheduleUpdate,
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        if (media) media.removeEventListener('change', onMediaChange);

        resizeObserver.disconnect();
        mutationObserver.disconnect();

        root.removeEventListener('pointerdown', onPointerDown);
        root.removeEventListener('pointermove', onPointerMoveCaptured);
        root.removeEventListener('pointerup', onPointerUp);
        root.removeEventListener('pointercancel', onPointerUp);
        root.classList.remove(CLASS.dragging);

        if (boundViewport) {
          boundViewport.removeEventListener('scroll', scheduleUpdate);
          boundViewport.removeEventListener('load', scheduleUpdate, true);
        }
      },
    };
  }

  function initRoot(root) {
    if (!(root instanceof HTMLElement)) return;
    if (!root.matches(SELECTOR.root)) return;
    if (!isValid(root)) return;

    const current = instances.get(root);
    if (current) {
      current.update();
      return;
    }

    instances.set(root, createInstance(root));
  }

  function destroyRoot(root) {
    const current = instances.get(root);
    if (!current) return;

    current.destroy();
    instances.delete(root);
  }

  function initIn(scope) {
    const host = scope instanceof Element || scope instanceof Document
      ? scope
      : document;

    if (host instanceof Element && host.matches(SELECTOR.root)) {
      initRoot(host);
    }

    host.querySelectorAll(SELECTOR.root).forEach(initRoot);
  }

  function startPageObserver() {
    if (pageObserverStarted) return;
    pageObserverStarted = true;

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;

          if (node.matches(SELECTOR.root)) initRoot(node);
          node.querySelectorAll(SELECTOR.root).forEach(initRoot);

          const parentRoot = node.closest(SELECTOR.root);
          if (parentRoot) initRoot(parentRoot);
        });

        mutation.removedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;

          if (node.matches(SELECTOR.root)) destroyRoot(node);
          node.querySelectorAll(SELECTOR.root).forEach(destroyRoot);
        });
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  return function initCustomScroll(scope) {
    initIn(scope);
    startPageObserver();
  };
})();

export { initCustomScroll };
