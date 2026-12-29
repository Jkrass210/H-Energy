export function initLazyVideo() {
  const banners = document.querySelectorAll('.js-banner-video');

  if (!banners.length) return;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      const banner = entry.target;

      if (!entry.isIntersecting || banner.dataset.loaded) return;

      const videoLocalSrc = banner.dataset.videoLocal;
      const videoExternalSrc = banner.dataset.video;

      if (!videoLocalSrc && !videoExternalSrc) return;

      banner.dataset.loaded = 'true';
      banner.classList.add('load');

      if (videoLocalSrc) {
        const video = document.createElement('video');
        video.src = videoLocalSrc;
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        video.controls = false;
        video.setAttribute('disablepictureinpicture', '');
        video.setAttribute('controlslist', 'nodownload noplaybackrate');

        video.addEventListener('loadeddata', () => {
          banner.classList.remove('load');
        });

        video.addEventListener('error', () => {
          banner.classList.remove('load');
        });

        banner.appendChild(video);
        video.play().catch(() => {
          banner.classList.remove('load');
        });
      } else {
        const iframe = document.createElement('iframe');
        // Try to add autoplay to the URL if it is supported by the platform
        let src = videoExternalSrc;
        if (/vkvideo\.ru/.test(src)) {
          // For vkvideo, add '&autoplay=1' if not present
          if (!/[?&]autoplay=1/.test(src)) {
            src += (src.includes('?') ? '&' : '?') + 'autoplay=1';
          }
        }
        iframe.src = src;
        iframe.width = '100%';
        iframe.height = '100%';
        iframe.frameBorder = '0';
        iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture; screen-wake-lock;';
        iframe.allowFullscreen = true;

        iframe.addEventListener('load', () => {
          banner.classList.remove('load');
        });

        banner.appendChild(iframe);
      }

      obs.unobserve(banner);
    });
  }, {
    threshold: 0.3
  });

  banners.forEach(banner => observer.observe(banner));
}
