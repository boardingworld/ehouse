/* ==========================================================================
   云宅 E-house · 房屋数字档案 — interactions
   1. Fit the giant home wordmark to the exact card width at any viewport size.
   2. Mobile hamburger menu.
   3. Expand / collapse feature hotspots (accordion, one open at a time).
   4. FAQ accordion (one open at a time).
   5. Lead form — validates locally and reveals a contact card; never uploads anything.
   6. Showcase lightboxes — demo video plays on click; screen images enlarge;
      report front 3 pages open as a swipeable / arrow-key gallery.
   ========================================================================== */
(function () {
  'use strict';

  /* ---- 1. Home wordmark fit ------------------------------------------- */
  const wordmark = document.querySelector('.wordmark');
  const wrap = document.querySelector('.wordmark-wrap');

  if (wordmark && wrap) {
    const fit = () => {
      // Reset to the CSS-defined size first so every measurement starts clean.
      wordmark.style.fontSize = '';
      const base = parseFloat(window.getComputedStyle(wordmark).fontSize);
      const natural = wordmark.getBoundingClientRect().width;
      // clientWidth includes padding; the wordmark must only fill the content box.
      const style = window.getComputedStyle(wrap);
      const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const target = wrap.clientWidth - padding;

      if (!(base > 0) || !(natural > 0) || !(target > 0)) return;

      const size = base * (target / natural);
      wordmark.style.fontSize = size.toFixed(2) + 'px';
      // The hero image overlap is derived from the real wordmark height.
      document.documentElement.style.setProperty('--wm-size', size.toFixed(2) + 'px');
    };

    fit();

    // Only react to WIDTH changes — fit() changes the element's HEIGHT, and
    // reacting to that would create a ResizeObserver feedback loop.
    if (typeof ResizeObserver === 'function') {
      let lastWidth = 0;
      const ro = new ResizeObserver((entries) => {
        const width = Math.round(entries[0].contentRect.width);
        if (width === lastWidth) return;
        lastWidth = width;
        fit();
      });
      ro.observe(wrap);
    } else {
      window.addEventListener('resize', fit);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fit).catch(() => {});
    }
  }

  /* ---- 2. Mobile menu -------------------------------------------------- */
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('mobile-menu');

  if (toggle && menu) {
    const closeMenu = () => {
      menu.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
    };

    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      if (isOpen === true) {
        closeMenu();
      } else {
        menu.hidden = false;
        toggle.setAttribute('aria-expanded', 'true');
        toggle.setAttribute('aria-label', 'Close menu');
      }
    });

    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });

    document.addEventListener('click', (event) => {
      if (menu.hidden === true) return;
      if (toggle.contains(event.target) || menu.contains(event.target)) return;
      closeMenu();
    });
  }

  /* ---- 3. Feature hotspots -------------------------------------------- */
  const hotspots = Array.from(document.querySelectorAll('.hotspot'));

  hotspots.forEach((button) => {
    button.addEventListener('click', () => {
      const willOpen = button.getAttribute('aria-expanded') !== 'true';

      hotspots.forEach((other) => {
        other.classList.remove('is-open');
        other.setAttribute('aria-expanded', 'false');
      });

      // The +/- marks are pure CSS geometry driven by .is-open, so no text
      // is written here. Keeping them out of the DOM avoids font-dependent
      // off-centre glyphs. aria-expanded already conveys the state.
      if (willOpen === true) {
        button.classList.add('is-open');
        button.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---- 4. FAQ accordion ------------------------------------------------ */
  const faqs = Array.from(document.querySelectorAll('.faq-item'));
  faqs.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (item.open) {
        faqs.forEach((other) => { if (other !== item) other.open = false; });
      }
    });
  });

  /* ---- 5. Lead / contact ------------------------------------------------
     全网联系与预约统一指向「关于我们」页 #lead 的微信二维码；
     本站不设表单、不向第三方跳转，也不收集或保存访客信息。 */

  /* ---- 6. Showcase lightboxes (video + screen images) ------------------ */
  const videoBox = document.getElementById('video-lightbox');
  const imageBox = document.getElementById('image-lightbox');
  const reportBox = document.getElementById('report-lightbox');
  const demoVideo = document.getElementById('demo-video');
  const boxImage = document.getElementById('lightbox-image');
  const reportImage = document.getElementById('report-image');
  const reportCount = document.getElementById('report-count');
  let lastFocus = null;

  const openBox = (box) => {
    if (!box) return;
    lastFocus = document.activeElement;
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    const close = box.querySelector('.lightbox__close');
    if (close) close.focus();
  };
  const closeBox = (box) => {
    if (!box || box.hidden) return;
    if (box === videoBox && demoVideo) {
      demoVideo.pause();
      demoVideo.currentTime = 0;
    }
    if (box === imageBox && boxImage) boxImage.removeAttribute('src');
    if (box === reportBox && reportImage) reportImage.removeAttribute('src');
    box.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  };

  document.querySelectorAll('[data-video-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openBox(videoBox);
      if (demoVideo) demoVideo.play().catch(() => {});
    });
  });
  document.querySelectorAll('[data-img-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!boxImage) return;
      boxImage.src = btn.getAttribute('data-img-open') || '';
      boxImage.alt = btn.getAttribute('data-img-alt') || '界面示意图';
      openBox(imageBox);
    });
  });

  /* 报告前三页：点缩略图打开，可翻页 / 左右滑动 / 方向键 */
  const reportPages = [
    'assets/report-page-1.jpg',
    'assets/report-page-2.jpg',
    'assets/report-page-3.jpg',
  ];
  let reportIndex = 0;
  const showReport = (index) => {
    if (!reportImage || !reportPages.length) return;
    reportIndex = (index + reportPages.length) % reportPages.length;
    reportImage.src = reportPages[reportIndex];
    reportImage.alt = '房屋状态报告第 ' + (reportIndex + 1) + ' 页，共 ' + reportPages.length + ' 页';
    if (reportCount) reportCount.textContent = (reportIndex + 1) + ' / ' + reportPages.length;
  };
  document.querySelectorAll('[data-report-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      showReport(parseInt(btn.getAttribute('data-report-index'), 10) || 0);
      openBox(reportBox);
    });
  });
  document.querySelectorAll('[data-report-prev]').forEach((btn) => {
    btn.addEventListener('click', () => showReport(reportIndex - 1));
  });
  document.querySelectorAll('[data-report-next]').forEach((btn) => {
    btn.addEventListener('click', () => showReport(reportIndex + 1));
  });
  let swipeGuard = false;
  if (reportBox) {
    let touchStartX = null;
    reportBox.addEventListener('touchstart', (event) => {
      touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });
    reportBox.addEventListener('touchend', (event) => {
      if (touchStartX === null) return;
      const delta = event.changedTouches[0].clientX - touchStartX;
      // 滑动后浏览器会补发一次 click；短暂屏蔽遮罩关闭，避免翻完页弹层就消失。
      if (Math.abs(delta) > 40) {
        swipeGuard = true;
        showReport(reportIndex + (delta < 0 ? 1 : -1));
        window.setTimeout(() => { swipeGuard = false; }, 350);
      }
      touchStartX = null;
    }, { passive: true });
  }

  document.querySelectorAll('[data-close-lightbox]').forEach((el) => {
    el.addEventListener('click', () => {
      const box = el.closest('.lightbox');
      if (box === reportBox && swipeGuard) return;
      closeBox(box);
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeBox(videoBox);
      closeBox(imageBox);
      closeBox(reportBox);
    }
    if (reportBox && !reportBox.hidden && event.key === 'ArrowLeft') showReport(reportIndex - 1);
    if (reportBox && !reportBox.hidden && event.key === 'ArrowRight') showReport(reportIndex + 1);
  });

  /* ---- 7. Footer year -------------------------------------------------- */
  /* 版权年份按站点口径固定为 2027，不随访客本机时间变化。 */
  const year = document.getElementById('year');
  if (year) year.textContent = '2027';
})();
