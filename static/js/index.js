document.addEventListener('DOMContentLoaded', function () {
  var burger = document.querySelector('.navbar-burger');
  var menu = document.querySelector('.navbar-menu');

  function setMenu(open) {
    if (!burger || !menu) return;
    burger.classList.toggle('is-active', open);
    menu.classList.toggle('is-active', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }

  if (burger && menu) {
    burger.addEventListener('click', function () {
      setMenu(!burger.classList.contains('is-active'));
    });

    menu.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenu(false);
      });
    });
  }

  var pageVideos = Array.from(document.querySelectorAll('video:not([data-manual-video])'));
  var manualVideos = Array.from(document.querySelectorAll('video[data-manual-video]'));
  var autoplayRegions = [];
  var autoplayObserver = null;

  function playMuted(video) {
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');

    var playback = video.play();
    if (playback && typeof playback.catch === 'function') {
      playback.catch(function () {});
    }
  }

  function syncAutoplay() {
    if (manualVideos.some(function (video) { return !video.paused && !video.ended; })) {
      pageVideos.forEach(function (video) {
        video.pause();
      });
      return;
    }
    if (document.hidden) {
      pageVideos.forEach(function (video) {
        video.pause();
      });
      return;
    }

    var candidates = autoplayRegions.filter(function (region) {
      return region.ratio >= 0.3;
    });

    candidates.sort(function (left, right) {
      if (right.ratio !== left.ratio) return right.ratio - left.ratio;

      var viewportCenter = window.innerHeight / 2;
      var leftRect = left.element.getBoundingClientRect();
      var rightRect = right.element.getBoundingClientRect();
      var leftDistance = Math.abs(leftRect.top + leftRect.height / 2 - viewportCenter);
      var rightDistance = Math.abs(rightRect.top + rightRect.height / 2 - viewportCenter);
      return leftDistance - rightDistance;
    });

    var target = candidates.length ? candidates[0].getVideo() : null;
    pageVideos.forEach(function (video) {
      if (video !== target) video.pause();
    });

    if (target) playMuted(target);
  }

  if ('IntersectionObserver' in window) {
    autoplayObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var region = autoplayRegions.find(function (item) {
          return item.element === entry.target;
        });
        if (region) region.ratio = entry.intersectionRatio;
      });
      syncAutoplay();
    }, { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1] });
  }

  function registerAutoplayRegion(element, getVideo) {
    var region = {
      element: element,
      getVideo: getVideo,
      ratio: autoplayObserver ? 0 : 1
    };

    autoplayRegions.push(region);
    if (autoplayObserver) autoplayObserver.observe(element);
  }

  pageVideos.forEach(function (video) {
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');

    video.addEventListener('play', function () {
      pageVideos.forEach(function (otherVideo) {
        if (otherVideo !== video) otherVideo.pause();
      });
    });
  });

  manualVideos.forEach(function (video) {
    video.addEventListener('play', function () {
      pageVideos.forEach(function (other) {
        other.pause();
      });
    });
    video.addEventListener('pause', function () { syncAutoplay(); });
    video.addEventListener('ended', function () { syncAutoplay(); });
  });

  document.querySelectorAll('[data-carousel]').forEach(function (carousel) {
    var videos = Array.from(carousel.querySelectorAll('.carousel-video'));
    var tabs = Array.from(carousel.querySelectorAll('[data-carousel-index]'));
    var previous = carousel.querySelector('[data-carousel-prev]');
    var next = carousel.querySelector('[data-carousel-next]');
    var count = carousel.querySelector('[data-carousel-count]');
    var title = carousel.querySelector('[data-carousel-title]');
    var context = carousel.querySelector('[data-carousel-context]');
    var current = 0;

    function show(index, focusTab) {
      var nextIndex = (index + videos.length) % videos.length;

      videos.forEach(function (video, videoIndex) {
        var active = videoIndex === nextIndex;
        if (!active) video.pause();
        video.hidden = !active;
      });

      tabs.forEach(function (tab, tabIndex) {
        var active = tabIndex === nextIndex;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.setAttribute('tabindex', active ? '0' : '-1');
      });

      current = nextIndex;
      count.textContent = (current + 1) + ' / ' + videos.length;
      title.textContent = videos[current].dataset.title;
      context.textContent = videos[current].dataset.context;

      if (focusTab) tabs[current].focus();
      syncAutoplay();
    }

    previous.addEventListener('click', function () {
      show(current - 1, false);
    });

    next.addEventListener('click', function () {
      show(current + 1, false);
    });

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        show(Number(tab.dataset.carouselIndex), false);
      });

      tab.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          show(current - 1, true);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          show(current + 1, true);
        } else if (event.key === 'Home') {
          event.preventDefault();
          show(0, true);
        } else if (event.key === 'End') {
          event.preventDefault();
          show(videos.length - 1, true);
        }
      });
    });

    show(0, false);
    registerAutoplayRegion(carousel.querySelector('.carousel-stage') || carousel, function () {
      return videos[current];
    });
  });

  var heroVideo = document.querySelector('#hero-video');

  if (heroVideo) {
    registerAutoplayRegion(heroVideo, function () {
      return heroVideo;
    });
  }

  document.addEventListener('visibilitychange', function () {
    syncAutoplay();
  });

  if (!autoplayObserver) syncAutoplay();
});

document.querySelectorAll('[data-copy-target]').forEach((button) => {
  button.addEventListener('click', async () => {
    const target = document.getElementById(button.dataset.copyTarget);
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target.textContent);
      button.textContent = 'Copied';
    } catch (error) {
      button.textContent = 'Copy failed';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 1600);
  });
});
