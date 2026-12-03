/* Variant C — «Кіногалерея / Спліт» (Dark Widescreen Cinema Gallery + 2026 Motion Physics).
   dev.ua × AMD × MTI — ASUS Zenbook S 16. Pure Vanilla JS, zero dependencies. */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.add('js');

  var forceMotion = doc.classList.contains('motion-on') || /(?:^|[?&])motion=1(?:&|$)/.test(window.location.search);
  if (forceMotion) doc.classList.add('motion-on');
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktopQuery = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (min-width: 960px)');
  var reduce = !forceMotion && reduceQuery.matches;
  var desktopEnhanced = desktopQuery.matches && !reduce;
  var hasIO = 'IntersectionObserver' in window;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var clamp = function (min, max, val) { return Math.max(min, Math.min(max, val)); };

  var onceFlags = {};
  var trackOnce = function (key, fn) {
    if (!onceFlags[key]) {
      onceFlags[key] = true;
      fn();
    }
  };

  /* ---------- Shortcut hint (⌘K on Apple, Ctrl K elsewhere) */
  var cPlat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || '';
  if (!/Mac|iPhone|iPad|iPod/i.test(cPlat)) {
    $$('.bar__index .bar__kbd, .palette__foot span:last-child').forEach(function (kbd) {
      kbd.textContent = kbd.textContent.replace(/⌘K/g, 'Ctrl K');
    });
  }

  /* ---------- Reveal on scroll (.reveal, .hw__title .line, .hw-metric, [data-signoff-plate]) */
  var revealTargets = $$('.reveal, .hw__title .line, .hw-metric, [data-signoff-plate]');
  if (reduce || !hasIO) {
    revealTargets.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    revealTargets.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- Cover entrance -> scroll-scrubbed depth handoff */
  var coverEl = $('#cover');
  var coverPhoto = $('.cover__photo');
  if (coverPhoto && !reduce) {
    window.setTimeout(function () {
      coverPhoto.classList.add('is-depth');
    }, 1150);
  }

  /* ---------- Hero Frame State + Scroll-Scrubbed Liquid Wipe-Mask Portrait Stage */
  var heroes = $$('.hero[data-hero]');
  var rosterLinks = $$('[data-hero-jump]');
  var heroOrder = ['vadym', 'oksana', 'serhiy'];
  var activeHeroId = 'vadym';

  var updateHeroBarUI = function (heroEl, frameIdx, total) {
    var clamped = clamp(0, total - 1, frameIdx);
    if (heroEl._currentFrame === clamped) return;
    heroEl._currentFrame = clamped;

    $$('.hero__frame[data-frame]', heroEl).forEach(function (f) {
      f.classList.toggle('is-active', Number(f.getAttribute('data-frame')) === clamped);
    });

    var bar = $('[data-frame-bar]', heroEl);
    if (bar) {
      var counter = $('[data-frame-counter]', bar);
      if (counter) {
        counter.textContent = '0' + (clamped + 1) + ' / 0' + total;
      }
      $$('[data-frame-pick]', bar).forEach(function (btn) {
        var on = Number(btn.getAttribute('data-frame-pick')) === clamped;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    }
  };

  var setHeroFrame = function (heroEl, frameIdx, manual) {
    var frames = $$('.hero__frame[data-frame]', heroEl);
    if (!frames.length) return;
    var clamped = clamp(0, frames.length - 1, frameIdx);
    var stage = $('.hero__stage', heroEl);

    if (manual) {
      heroEl._userPinned = true;
      if (stage) stage.classList.add('is-manual-pin');
    } else if (stage && !heroEl._userPinned) {
      stage.classList.remove('is-manual-pin');
    }

    if (stage && (manual || reduce || window.innerWidth < 960)) {
      stage.style.setProperty('--wipe-1', clamped >= 1 ? '1' : '0');
      stage.style.setProperty('--wipe-2', clamped >= 2 ? '1' : '0');
    }

    updateHeroBarUI(heroEl, clamped, frames.length);
  };

  heroes.forEach(function (heroEl) {
    heroEl._currentFrame = 0;
    heroEl._userPinned = false;
    $$('[data-frame-pick]', heroEl).forEach(function (btn) {
      btn.addEventListener('click', function () {
        setHeroFrame(heroEl, Number(btn.getAttribute('data-frame-pick')), true);
      });
    });
  });

  var syncLiquidPortraitWipe = function () {
    if (!activeHeroId || window.innerWidth < 960 || reduce) return;
    var heroEl = $('#hero-' + activeHeroId);
    if (!heroEl || heroEl._userPinned) return;

    var stage = $('.hero__stage', heroEl);
    var frames = $$('.hero__frame[data-frame]', heroEl);
    if (!stage || frames.length < 2) return;

    stage.classList.remove('is-manual-pin');
    var vh = window.innerHeight || 900;
    var t1 = $('[data-frame-trigger="1"]', heroEl);
    var t2 = $('[data-frame-trigger="2"]', heroEl);

    var w1 = 0;
    if (t1) {
      var r1 = t1.getBoundingClientRect();
      w1 = clamp(0, 1, (vh * 0.88 - r1.top) / (vh * 0.52));
    }
    var w2 = 0;
    if (t2 && frames.length >= 3) {
      var r2 = t2.getBoundingClientRect();
      w2 = clamp(0, 1, (vh * 0.88 - r2.top) / (vh * 0.52));
    }

    stage.style.setProperty('--wipe-1', w1.toFixed(4));
    stage.style.setProperty('--wipe-2', w2.toFixed(4));

    var activeIdx = 0;
    if (frames.length >= 3 && w2 >= 0.5) activeIdx = 2;
    else if (w1 >= 0.5) activeIdx = 1;

    updateHeroBarUI(heroEl, activeIdx, frames.length);
  };

  /* ---------- Unified 2026 Inertial Scroll + Velocity Skew + Cover Depth + Kinetic Marquee */
  var progressBar = $('.progress__bar');
  var marqueeEl = $('#marquee');
  var marqueeTracks = [];
  var marqueeVisible = false;

  var measureMarquee = function () {
    marqueeTracks = $$('[data-marquee-track]').map(function (track) {
      var first = track.firstElementChild;
      var row = track.parentElement;
      var dir = row ? Number(row.getAttribute('data-marquee-dir') || 1) : 1;
      var halfW = first ? first.getBoundingClientRect().width : 0;
      return {
        el: track,
        dir: dir,
        halfW: halfW,
        offset: track._mqOffset || 0
      };
    });
  };
  measureMarquee();

  var palette = $('#palette');
  var lightbox = $('#lightbox');

  var targetScrollY = window.scrollY;
  var currentScrollY = window.scrollY;
  var lastScrollY = window.scrollY;
  var lastProgrammaticY = Math.round(window.scrollY);
  var scrollVelocity = 0;
  var currentSkewDeg = 0;
  var isInertialScrolling = false;
  var physicsRaf = 0;
  var physicsLastTime = 0;
  var skewEls = $$('.intro__hook, .hero__stage, .signoff__photo');
  var applySkew = function (degStr) {
    for (var i = 0; i < skewEls.length; i++) {
      skewEls[i].style.setProperty('--v-skew', degStr);
    }
  };

  var updateCoverDepth = function (y) {
    if (!coverEl || reduce) return;
    var h = Math.max(360, coverEl.offsetHeight);
    var p = clamp(0, 1, y / h);
    doc.style.setProperty('--cover-scale', (1 + p * 0.07).toFixed(4));
    doc.style.setProperty('--cover-title-y', (-p * 22).toFixed(1) + 'px');
    doc.style.setProperty('--cover-roster-y', (-p * 12).toFixed(1) + 'px');
  };

  var updateProgressBar = function (y) {
    var maxScroll = doc.scrollHeight - window.innerHeight;
    var ratio = maxScroll > 0 ? clamp(0, 1, y / maxScroll) : 0;
    if (progressBar) {
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
    if (ratio >= 0.9) {
      trackOnce('scroll_90', function () {
        if (typeof window.gtag === 'function') {
          gtag('event', 'scroll_90');
        }
      });
    }
  };

  var stepMarquee = function (dt, frameScale) {
    if (!marqueeVisible || reduce || !marqueeTracks.length) return;
    marqueeTracks.forEach(function (item) {
      if (!item.halfW) {
        var first = item.el.firstElementChild;
        item.halfW = first ? first.getBoundingClientRect().width : 0;
      }
      if (!item.halfW) return;
      var step = (-33 * dt * item.dir) + (-scrollVelocity * 0.28 * frameScale * item.dir);
      item.offset += step;
      while (item.offset <= -item.halfW) item.offset += item.halfW;
      while (item.offset > 0) item.offset -= item.halfW;
      item.el._mqOffset = item.offset;
      item.el.style.transform = 'translate3d(' + item.offset.toFixed(2) + 'px,0,0)';
    });
  };

  var syncCursorUnderPointer = function () {};
  var physicsTick = function (now) {
    physicsRaf = 0;
    var dt = physicsLastTime ? Math.min(0.05, Math.max(0.001, (now - physicsLastTime) / 1000)) : 1 / 60;
    var frameScale = Math.max(0.25, dt * 60);
    physicsLastTime = now;

    if (isInertialScrolling && desktopEnhanced && !reduce) {
      var maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      targetScrollY = clamp(0, maxScroll, targetScrollY);
      var diff = targetScrollY - currentScrollY;
      currentScrollY += diff * (1 - Math.exp(-5.8 * dt));
      if (Math.abs(diff) < 0.45) {
        currentScrollY = targetScrollY;
        isInertialScrolling = false;
      }
      currentScrollY = clamp(0, maxScroll, currentScrollY);
      lastProgrammaticY = Math.round(currentScrollY);
      window.scrollTo(0, currentScrollY);
    }

    var nowY = window.scrollY;
    var rawVel = (nowY - lastScrollY) / frameScale;
    lastScrollY = nowY;
    scrollVelocity += (rawVel - scrollVelocity) * (1 - Math.exp(-10.5 * dt));
    if (Math.abs(scrollVelocity) < 0.02 && Math.abs(rawVel) < 0.02) {
      scrollVelocity = 0;
    }

    var targetSkew = (desktopEnhanced && !reduce) ? clamp(-2.4, 2.4, scrollVelocity * 0.045) : 0;
    currentSkewDeg += (targetSkew - currentSkewDeg) * (1 - Math.exp(-13.4 * dt));
    if (Math.abs(currentSkewDeg) < 0.005 && targetSkew === 0) {
      currentSkewDeg = 0;
    }
    applySkew(currentSkewDeg.toFixed(3) + 'deg');

    updateProgressBar(nowY);
    updateCoverDepth(nowY);
    syncLiquidPortraitWipe();
    stepMarquee(dt, frameScale);
    syncCursorUnderPointer(nowY, false);

    var keepRunning = (isInertialScrolling && desktopEnhanced && !reduce)
      || Math.abs(scrollVelocity) > 0.02
      || Math.abs(currentSkewDeg) > 0.005
      || (marqueeVisible && !reduce);

    if (keepRunning) {
      physicsRaf = window.requestAnimationFrame(physicsTick);
    } else {
      physicsLastTime = 0;
    }
  };

  var startPhysicsLoop = function () {
    if (!physicsRaf) {
      physicsRaf = window.requestAnimationFrame(physicsTick);
    }
  };

  if (marqueeEl && hasIO && !reduce) {
    var mqObserver = new IntersectionObserver(function (entries) {
      marqueeVisible = !!(entries[0] && entries[0].isIntersecting);
      if (marqueeVisible) {
        measureMarquee();
        startPhysicsLoop();
      }
    }, { rootMargin: '120px 0px 120px 0px' });
    mqObserver.observe(marqueeEl);
  }

  var canChildScrollY = function (target, dy) {
    var node = target;
    while (node && node !== document.body && node !== doc) {
      if (node.nodeType === 1) {
        var st = getComputedStyle(node);
        if ((st.overflowY === 'auto' || st.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
          if (dy > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
          if (dy < 0 && node.scrollTop > 1) return true;
        }
      }
      node = node.parentNode;
    }
    return false;
  };

  var cancelInertiaOnUserScroll = function () {
    if (isInertialScrolling) {
      isInertialScrolling = false;
      targetScrollY = window.scrollY;
      currentScrollY = window.scrollY;
    }
  };

  window.addEventListener('touchstart', cancelInertiaOnUserScroll, { passive: true });
  window.addEventListener('mousedown', function (e) {
    if (e.target === doc || e.clientX >= doc.clientWidth || e.clientY >= doc.clientHeight) {
      cancelInertiaOnUserScroll();
    }
  }, { passive: true });
  window.addEventListener('keydown', function (e) {
    if ((palette && palette.open) || (lightbox && lightbox.open)) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.key === ' ' || e.key === 'PageDown' || e.key === 'PageUp' || e.key === 'Home' || e.key === 'End' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      cancelInertiaOnUserScroll();
    }
  }, { passive: true });

  window.addEventListener('wheel', function (e) {
    if ((palette && palette.open) || (lightbox && lightbox.open)) {
      if (!e.target || !e.target.closest || !e.target.closest('.palette__list')) e.preventDefault();
      return;
    }
    if (!desktopEnhanced || reduce) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (canChildScrollY(e.target, e.deltaY)) return;

    e.preventDefault();
    var dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 32;
    else if (e.deltaMode === 2) dy *= window.innerHeight;

    if (!isInertialScrolling) {
      currentScrollY = window.scrollY;
      targetScrollY = window.scrollY;
      lastProgrammaticY = Math.round(currentScrollY);
    }
    var maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    targetScrollY = clamp(0, maxScroll, targetScrollY + dy);
    isInertialScrolling = true;
    startPhysicsLoop();
  }, { passive: false });

  window.addEventListener('scroll', function () {
    var sy = window.scrollY;
    if (isInertialScrolling && Math.abs(sy - lastProgrammaticY) <= 5) {
      return;
    }
    targetScrollY = sy;
    currentScrollY = sy;
    isInertialScrolling = false;
    startPhysicsLoop();
  }, { passive: true });

  window.addEventListener('resize', function () {
    measureMarquee();
    var activeEl = $('#hero-' + activeHeroId);
    if (activeEl) positionTabIndicator(activeEl, null);
    startPhysicsLoop();
  }, { passive: true });

  var smoothScrollTo = function (target, instant) {
    if (!target) return;
    var isNum = typeof target === 'number';
    var padTop = parseFloat(getComputedStyle(doc).scrollPaddingTop) || 80;
    var maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    var dest = isNum
      ? clamp(0, maxScroll, target)
      : clamp(0, maxScroll, target.getBoundingClientRect().top + window.scrollY - padTop);

    if (instant || reduce) {
      isInertialScrolling = false;
      if (!isNum && target.scrollIntoView) {
        target.scrollIntoView({ block: 'start', behavior: 'auto' });
      } else {
        window.scrollTo({ top: dest, behavior: 'auto' });
      }
      currentScrollY = targetScrollY = lastProgrammaticY = window.scrollY;
      startPhysicsLoop();
      return;
    }

    if (desktopEnhanced) {
      currentScrollY = window.scrollY;
      targetScrollY = dest;
      lastProgrammaticY = Math.round(currentScrollY);
      isInertialScrolling = true;
      startPhysicsLoop();
    } else {
      isInertialScrolling = false;
      if (!isNum && target.scrollIntoView) {
        target.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else {
        window.scrollTo({ top: dest, behavior: 'smooth' });
      }
    }
  };

  /* Initial sync */
  updateProgressBar(window.scrollY);
  updateCoverDepth(window.scrollY);

  /* ---------- Stylized Optical Lens Cursor ((hover: hover) & (pointer: fine) & >= 960px) */
  var cursorEl = null;
  var cursorDot = null;
  var cursorRing = null;
  var cursorLabel = null;
  var mx = -100, my = -100, rx = -100, ry = -100;
  var cursorRaf = 0;
  var lastCursorScrollY = -1;

  var setCursorBadge = function (text, interactive) {
    if (!cursorEl || !cursorLabel) return;
    if (text) {
      if (cursorLabel.textContent !== text) cursorLabel.textContent = text;
      cursorEl.classList.add('is-badge');
      cursorEl.classList.remove('is-interactive');
    } else {
      cursorEl.classList.remove('is-badge');
      cursorEl.classList.toggle('is-interactive', !!interactive);
    }
  };

  var refreshCursorTarget = function (tgt) {
    if (!desktopEnhanced || !cursorEl) return;
    if (tgt && tgt.closest) {
      if (tgt.closest('[data-lightbox-open]')) {
        setCursorBadge('Переглянути ↗', false);
      } else if (tgt.closest('.hero__next, .signoff__text a')) {
        setCursorBadge('Далі →', false);
      } else if (tgt.closest('.frame-bar__thumb, .frame-bar__dot')) {
        setCursorBadge('Змінити кадр', false);
      } else if (tgt.closest('.filmstrip__track')) {
        setCursorBadge('Тягни ↔', false);
      } else if (tgt.closest('a, button, [role="tab"], [role="option"]')) {
        setCursorBadge('', true);
      } else {
        setCursorBadge('', false);
      }
    } else {
      setCursorBadge('', false);
    }
  };

  syncCursorUnderPointer = function (scrollYNow, force) {
    if (!desktopEnhanced || !cursorEl || mx < 0 || my < 0 || !cursorEl.classList.contains('is-visible')) return;
    if (!force && Math.abs(scrollYNow - lastCursorScrollY) < 6) return;
    lastCursorScrollY = scrollYNow;
    refreshCursorTarget(document.elementFromPoint(mx, my));
  };

  var cursorLastTime = 0;
  var tickCursor = function (now) {
    cursorRaf = 0;
    if (!desktopEnhanced || !cursorEl) { cursorLastTime = 0; return; }
    var modalOpen = (palette && palette.open) || (lightbox && lightbox.open);
    cursorEl.classList.toggle('is-hidden-modal', !!modalOpen);

    var dt = cursorLastTime ? Math.min(0.05, Math.max(0.001, (now - cursorLastTime) / 1000)) : 1 / 60;
    cursorLastTime = now;
    var alpha = 1 - Math.exp(-11.5 * dt);
    rx += (mx - rx) * alpha;
    ry += (my - ry) * alpha;

    cursorDot.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px,0)';
    cursorRing.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';

    if (Math.hypot(mx - rx, my - ry) > 0.25) {
      cursorRaf = window.requestAnimationFrame(tickCursor);
    } else {
      cursorLastTime = 0;
    }
  };

  var ensureLensCursor = function () {
    if (cursorEl) return;
    cursorEl = document.createElement('div');
    cursorEl.className = 'lens-cursor';
    cursorEl.setAttribute('aria-hidden', 'true');
    cursorEl.innerHTML = '<span class="lens-cursor__dot"></span><span class="lens-cursor__ring"><span class="lens-cursor__label mono"></span></span>';
    document.body.appendChild(cursorEl);
    cursorDot = $('.lens-cursor__dot', cursorEl);
    cursorRing = $('.lens-cursor__ring', cursorEl);
    cursorLabel = $('.lens-cursor__label', cursorEl);

    document.addEventListener('pointermove', function (e) {
      if (!desktopEnhanced || e.pointerType !== 'mouse') return;
      document.body.classList.add('has-lens-cursor');
      mx = e.clientX;
      my = e.clientY;
      if (!cursorEl.classList.contains('is-visible')) {
        rx = mx;
        ry = my;
        cursorEl.classList.add('is-visible');
      }

      refreshCursorTarget(e.target);

      if (!cursorRaf) {
        cursorRaf = window.requestAnimationFrame(tickCursor);
      }
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      document.body.classList.remove('has-lens-cursor');
      if (cursorEl) cursorEl.classList.remove('is-visible');
    });

    window.addEventListener('touchstart', function () {
      document.body.classList.remove('has-lens-cursor');
      if (cursorEl) cursorEl.classList.remove('is-visible');
    }, { passive: true });
  };

  var syncDesktopEffects = function () {
    reduce = !forceMotion && reduceQuery.matches;
    desktopEnhanced = desktopQuery.matches && !reduce;

    if (desktopEnhanced) {
      ensureLensCursor();
    } else {
      document.body.classList.remove('has-lens-cursor');
      if (cursorEl) cursorEl.classList.remove('is-visible');
      isInertialScrolling = false;
      scrollVelocity = 0;
      currentSkewDeg = 0;
      applySkew('0.000deg');
      $$('[data-magnetic]').forEach(function (el) {
        el.style.transform = '';
      });
    }
  };

  syncDesktopEffects();
  if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', syncDesktopEffects);
  else if (desktopQuery.addListener) desktopQuery.addListener(syncDesktopEffects);
  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', syncDesktopEffects);
  else if (reduceQuery.addListener) reduceQuery.addListener(syncDesktopEffects);

  /* ---------- Subtle Magnetic Pull (±5px) */
  $$('[data-magnetic]').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      if (!desktopEnhanced || e.pointerType !== 'mouse') return;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var dx = clamp(-5, 5, ((e.clientX - r.left) / r.width - 0.5) * 10);
      var dy = clamp(-5, 5, ((e.clientY - r.top) / r.height - 0.5) * 10);
      el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
    }, { passive: true });

    el.addEventListener('pointerleave', function () {
      el.style.transform = '';
    });
  });

  /* ---------- All 3 Heroes Live: hidden="until-found" + sliding indicator + curtain wipe */
  var positionTabIndicator = function (heroEl, fromIndex) {
    var tabs = $('.hero-tabs', heroEl);
    if (!tabs) return;
    var indicator = $('.hero-tabs__indicator', tabs);
    var btns = $$('.hero-tabs__btn', tabs);
    var activeBtn = $('.hero-tabs__btn.is-active', tabs);
    if (!indicator || !activeBtn) return;

    var targetX = activeBtn.offsetLeft;
    if (typeof fromIndex === 'number' && btns[fromIndex] && !reduce) {
      var startX = btns[fromIndex].offsetLeft;
      indicator.style.transition = 'none';
      indicator.style.transform = 'translateX(' + startX + 'px)';
      void indicator.offsetWidth;
      indicator.style.transition = '';
      indicator.style.transform = 'translateX(' + targetX + 'px)';
    } else {
      indicator.style.transition = 'none';
      indicator.style.transform = 'translateX(' + targetX + 'px)';
      void indicator.offsetWidth;
      indicator.style.transition = '';
    }
  };

  var syncHeroTabsRoving = function (activeId) {
    $$('.hero-tabs__btn').forEach(function (tab) {
      var on = tab.getAttribute('data-switch-hero') === activeId;
      tab.setAttribute('tabindex', on ? '0' : '-1');
      tab.setAttribute('aria-selected', String(on));
      tab.classList.toggle('is-active', on);
    });
  };

  var switchHero = function (nextId, opts) {
    opts = opts || {};
    var targetHero = $('#hero-' + nextId);
    if (!targetHero) return;

    var prevIndex = heroOrder.indexOf(activeHeroId);
    var changed = nextId !== activeHeroId;
    activeHeroId = nextId;

    heroes.forEach(function (heroEl) {
      var id = heroEl.getAttribute('data-hero');
      if (id === nextId) {
        heroEl.removeAttribute('hidden');
        heroEl.classList.add('is-active');
      } else {
        heroEl.classList.remove('is-active');
        heroEl.setAttribute('hidden', 'until-found');
      }
    });

    syncHeroTabsRoving(nextId);

    rosterLinks.forEach(function (link) {
      var on = link.getAttribute('data-hero-jump') === nextId;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });

    if (changed) {
      targetHero._userPinned = false;
      var stage = $('.hero__stage', targetHero);
      if (stage) {
        stage.classList.remove('is-manual-pin');
        stage.style.setProperty('--wipe-1', '0');
        stage.style.setProperty('--wipe-2', '0');
      }
      setHeroFrame(targetHero, 0, false);
      if (stage && !reduce) {
        stage.classList.remove('is-wiping');
        void stage.offsetWidth;
        stage.classList.add('is-wiping');
      }
      if (typeof window.gtag === 'function') {
        gtag('event', 'hero_switch', { hero: nextId, via: opts.via || 'tabs' });
      }
    }

    positionTabIndicator(targetHero, changed ? prevIndex : null);

    trackOnce('hero_view_' + nextId, function () {
      if (typeof window.gtag === 'function') {
        gtag('event', 'hero_view', { hero: nextId });
      }
    });

    if (opts.scroll) {
      smoothScrollTo(opts.scrollEl || targetHero, false);
    } else {
      syncLiquidPortraitWipe();
    }

    if (opts.focusHeading) {
      var heading = $('.hero__name', targetHero);
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    }
  };

  /* Initial state: 01 Vadym active first, others hidden="until-found" */
  (function initHeroes() {
    var startId = 'vadym';
    var hash = window.location.hash;
    var hashTarget = null;
    if (hash) {
      hashTarget = $(hash);
      if (hashTarget) {
        var closestHero = hashTarget.closest ? hashTarget.closest('.hero[data-hero]') : null;
        if (closestHero) {
          startId = closestHero.getAttribute('data-hero');
        }
      }
    }
    heroes.forEach(function (heroEl) {
      var id = heroEl.getAttribute('data-hero');
      if (id === startId) {
        heroEl.removeAttribute('hidden');
        heroEl.classList.add('is-active');
        positionTabIndicator(heroEl, null);
      } else {
        heroEl.classList.remove('is-active');
        heroEl.setAttribute('hidden', 'until-found');
      }
      heroEl.addEventListener('beforematch', function () {
        switchHero(id, { scroll: false, via: 'search' });
      });
    });
    activeHeroId = startId;
    syncHeroTabsRoving(startId);
    rosterLinks.forEach(function (link) {
      var on = link.getAttribute('data-hero-jump') === startId;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });

    if (hashTarget) {
      var qaTarget = hashTarget.classList.contains('qa-item')
        ? hashTarget
        : (hashTarget.closest ? hashTarget.closest('.qa-item') : null);
      if (qaTarget) {
        qaTarget.classList.add('is-open');
        var qTrig = $('.qa-item__trigger', qaTarget);
        if (qTrig) qTrig.setAttribute('aria-expanded', 'true');
        var qReader = qaTarget.closest ? qaTarget.closest('.qa-reader') : null;
        if (qReader) {
          var qItems = $$('.qa-item', qReader);
          var qAllBtn = $('[data-qa-all]', qReader);
          if (qAllBtn && qItems.length) {
            qAllBtn.setAttribute('aria-expanded', String(qItems.every(function (i) { return i.classList.contains('is-open'); })));
          }
        }
      }
      window.requestAnimationFrame(function () {
        smoothScrollTo(hashTarget, true);
        syncLiquidPortraitWipe();
      });
    } else {
      syncLiquidPortraitWipe();
    }
  })();

  rosterLinks.forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var id = link.getAttribute('data-hero-jump');
      switchHero(id, { scroll: true, focusHeading: true, via: 'roster' });
    });
  });

  var heroesSection = $('#heroes');
  $$('[data-switch-hero]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-switch-hero');
      var isNext = btn.classList.contains('hero__next');
      var isMobile = window.matchMedia('(max-width: 959px)').matches;
      var scrolledPastTop = heroesSection && heroesSection.getBoundingClientRect().top < 0;
      var shouldScroll = isNext || isMobile || scrolledPastTop;
      switchHero(id, {
        scroll: shouldScroll,
        scrollEl: (!isNext && shouldScroll) ? heroesSection : null,
        focusHeading: isNext,
        via: isNext ? 'next' : 'tabs'
      });
      if (!isNext) {
        var newHero = $('#hero-' + id);
        var activeTab = newHero ? $('.hero-tabs__btn.is-active', newHero) : null;
        if (activeTab) activeTab.focus({ preventScroll: true });
      }
    });

    if (btn.getAttribute('role') === 'tab') {
      btn.addEventListener('keydown', function (e) {
        var tabs = $$('.hero-tabs__btn', btn.parentNode);
        var idx = tabs.indexOf(btn);
        var nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        if (nextIdx > -1) {
          e.preventDefault();
          var targetId = tabs[nextIdx].getAttribute('data-switch-hero');
          switchHero(targetId, { scroll: false, via: 'tabs' });
          var newHero = $('#hero-' + targetId);
          var newTab = newHero ? $('.hero-tabs__btn.is-active', newHero) : null;
          if (newTab) newTab.focus({ preventScroll: true });
        }
      });
    }
  });

  /* ---------- Interactive Q&A Chapter Reader */
  var syncReaderAllButton = function (readerEl) {
    var items = $$('.qa-item', readerEl);
    var allBtn = $('[data-qa-all]', readerEl);
    if (!allBtn || !items.length) return;
    var allOpen = items.every(function (item) { return item.classList.contains('is-open'); });
    allBtn.setAttribute('aria-expanded', String(allOpen));
  };

  var setQaItemOpen = function (item, open) {
    item.classList.toggle('is-open', open);
    var trigger = $('.qa-item__trigger', item);
    if (trigger) trigger.setAttribute('aria-expanded', String(open));
  };

  $$('.qa-reader').forEach(function (readerEl) {
    var heroId = readerEl.getAttribute('data-qa-reader');
    var items = $$('.qa-item', readerEl);
    var allBtn = $('[data-qa-all]', readerEl);

    items.forEach(function (item) {
      var trigger = $('.qa-item__trigger', item);
      if (!trigger) return;
      trigger.addEventListener('click', function () {
        var nextOpen = !item.classList.contains('is-open');
        setQaItemOpen(item, nextOpen);
        syncReaderAllButton(readerEl);
        if (nextOpen && typeof window.gtag === 'function') {
          gtag('event', 'hero_expand', { hero: heroId, via: 'question' });
        }
      });
    });

    if (allBtn) {
      allBtn.addEventListener('click', function () {
        var allOpen = items.every(function (item) { return item.classList.contains('is-open'); });
        var targetState = !allOpen;
        items.forEach(function (item, idx) {
          setQaItemOpen(item, targetState || idx === 0);
        });
        syncReaderAllButton(readerEl);
        if (targetState && typeof window.gtag === 'function') {
          gtag('event', 'hero_expand', { hero: heroId, via: 'button' });
        }
      });
    }

    syncReaderAllButton(readerEl);
  });

  /* ---------- Hardware Horizontal Filmstrip Gallery + Velocity Skew + Drag-to-Scrub */
  var slidesData = [
    {
      src: 'images/detail-stickers-1200.jpg',
      title: '01 · Процесор',
      alt: 'Наліпки AMD біля клавіатури ноутбука'
    },
    {
      src: 'images/specs-1600.jpg',
      title: '02 · ШІ на рівні платформи',
      alt: 'Відкритий ноутбук на круглому столику, вигляд згори на клавіатуру й екран'
    },
    {
      src: 'images/detail-ports-1200.jpg',
      title: '03 · Памʼять і накопичувач',
      alt: 'Торець ноутбука з портами'
    },
    {
      src: 'images/detail-display-1200.jpg',
      title: '04 · Дисплей',
      alt: 'Відкритий 16-дюймовий OLED-дисплей ноутбука у тричвертному ракурсі на темному столі'
    },
    {
      src: 'images/detail-profile-1200.jpg',
      title: '05 · Боковий профіль',
      alt: 'Ультратонкий боковий профіль відкритого ноутбука на чорному столику біля теплого торшера'
    },
    {
      src: 'images/detail-silhouette-1200.jpg',
      title: '06 · Силует корпусу',
      alt: 'Силует напіввідкритої кришки тонкого ноутбука на чорному столику'
    },
    {
      src: 'images/detail-lid-1200.jpg',
      title: '07 · Кришка Ceraluminum',
      alt: 'Фрезерований край кришки корпусу ноутбука на темному столі'
    }
  ];

  var filmstrip = $('[data-filmstrip]');
  var suppressMediaClick = false;
  if (filmstrip) {
    var track = $('.filmstrip__track', filmstrip);
    var cards = $$('.filmstrip__card', filmstrip);
    var dots = $$('[data-filmstrip-dot]', filmstrip);
    var prevBtn = $('[data-filmstrip-prev]', filmstrip);
    var nextBtn = $('[data-filmstrip-next]', filmstrip);
    var counterEl = $('[data-filmstrip-counter]', filmstrip);
    var currentSlide = 0;
    var manualTargetIdx = null;
    var manualTargetUntil = 0;

    var updateFilmstripUI = function (idx) {
      var clamped = clamp(0, cards.length - 1, idx);
      if (clamped === currentSlide && filmstrip._initialized) return;
      filmstrip._initialized = true;
      currentSlide = clamped;
      cards.forEach(function (card, i) {
        card.classList.toggle('is-spotlight', i === currentSlide);
      });
      dots.forEach(function (dot, i) {
        var on = i === currentSlide;
        dot.classList.toggle('is-active', on);
        dot.setAttribute('aria-pressed', String(on));
      });
      if (counterEl) {
        counterEl.textContent = '0' + (currentSlide + 1) + ' / 0' + cards.length;
      }
      if (prevBtn) prevBtn.disabled = currentSlide === 0;
      if (nextBtn) nextBtn.disabled = currentSlide === cards.length - 1;
    };

    var targetLeftForCard = function (card) {
      if (!track || !card) return 0;
      if (window.innerWidth <= 599) {
        return Math.max(0, card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2);
      }
      return Math.max(0, card.offsetLeft - cards[0].offsetLeft);
    };

    var goToSlide = function (idx) {
      var targetIdx = clamp(0, cards.length - 1, idx);
      var targetCard = cards[targetIdx];
      if (!targetCard || !track) return;
      manualTargetIdx = targetIdx;
      manualTargetUntil = performance.now() + 750;
      track.scrollTo({
        left: targetLeftForCard(targetCard),
        behavior: reduce ? 'auto' : 'smooth'
      });
      updateFilmstripUI(targetIdx);
    };

    if (prevBtn) prevBtn.addEventListener('click', function () { goToSlide(currentSlide - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goToSlide(currentSlide + 1); });
    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        goToSlide(Number(dot.getAttribute('data-filmstrip-dot')));
      });
    });

    if (track) {
      var clearManual = function () { manualTargetIdx = null; };
      track.addEventListener('wheel', clearManual, { passive: true });
      track.addEventListener('touchstart', clearManual, { passive: true });

      var prevTrackLeft = track.scrollLeft;
      var hVel = 0;
      var hSkew = 0;
      var stripRafId = 0;

      var stripLastTime = 0;
      var tickFilmstrip = function (now) {
        stripRafId = 0;
        var dt = stripLastTime ? Math.min(0.05, Math.max(0.001, (now - stripLastTime) / 1000)) : 1 / 60;
        var frameScale = Math.max(0.25, dt * 60);
        stripLastTime = now;
        var x = track.scrollLeft;

        if (manualTargetIdx !== null) {
          var targetX = targetLeftForCard(cards[manualTargetIdx]);
          if (Math.abs(x - targetX) <= 4 || performance.now() >= manualTargetUntil) {
            manualTargetIdx = null;
          }
        }
        if (manualTargetIdx === null) {
          var best = 0;
          var bestDist = Infinity;
          cards.forEach(function (c, i) {
            var dist = Math.abs(targetLeftForCard(c) - x);
            if (dist < bestDist) {
              bestDist = dist;
              best = i;
            }
          });
          updateFilmstripUI(best);
        }

        var dx = (x - prevTrackLeft) / frameScale;
        prevTrackLeft = x;
        hVel += (dx - hVel) * (1 - Math.exp(-14.5 * dt));
        if (Math.abs(hVel) < 0.03 && Math.abs(dx) < 0.03) hVel = 0;

        var targetHSkew = (desktopEnhanced && !reduce) ? clamp(-3.5, 3.5, -hVel * 0.09) : 0;
        hSkew += (targetHSkew - hSkew) * (1 - Math.exp(-16.0 * dt));
        if (Math.abs(hSkew) < 0.01 && targetHSkew === 0) hSkew = 0;

        track.style.setProperty('--strip-skew', hSkew.toFixed(3) + 'deg');

        if (Math.abs(hVel) > 0.03 || Math.abs(hSkew) > 0.01) {
          stripRafId = window.requestAnimationFrame(tickFilmstrip);
        } else {
          stripLastTime = 0;
        }
      };

      track.addEventListener('scroll', function () {
        if (!stripRafId) {
          stripRafId = window.requestAnimationFrame(tickFilmstrip);
        }
      }, { passive: true });

      /* Dynamic pointer drag-to-scrub on desktop mouse with rAF batching */
      var startX = 0;
      var startScroll = 0;
      var pendingX = 0;
      var hasDragged = false;
      var dragRafId = 0;

      var applyDrag = function () {
        dragRafId = 0;
        var dx = pendingX - startX;
        if (Math.abs(dx) > 6) hasDragged = true;
        if (hasDragged) {
          track.scrollLeft = startScroll - dx;
        }
      };

      var onDragMove = function (e) {
        pendingX = e.clientX;
        if (!dragRafId) {
          dragRafId = window.requestAnimationFrame(applyDrag);
        }
      };

      var endDrag = function () {
        window.removeEventListener('pointermove', onDragMove);
        window.removeEventListener('pointerup', endDrag);
        window.removeEventListener('pointercancel', endDrag);
        if (dragRafId) {
          window.cancelAnimationFrame(dragRafId);
          dragRafId = 0;
        }
        track.classList.remove('is-dragging');
        if (hasDragged) {
          suppressMediaClick = true;
          window.setTimeout(function () { suppressMediaClick = false; }, 120);
        }
      };

      track.addEventListener('dragstart', function (e) { e.preventDefault(); });

      track.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        clearManual();
        hasDragged = false;
        startX = e.clientX;
        pendingX = e.clientX;
        startScroll = track.scrollLeft;
        track.classList.add('is-dragging');
        window.addEventListener('pointermove', onDragMove, { passive: true });
        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
      });
    }

    updateFilmstripUI(0);
  }

  /* ---------- Native <dialog> Darkroom Lightbox with Scale-In Entrance */
  var lbImg = $('[data-lb-img]', lightbox);
  var lbCounter = $('[data-lb-counter]', lightbox);
  var lbTitle = $('[data-lb-title]', lightbox);
  var lbCaption = $('[data-lb-caption]', lightbox);
  var lbPrev = $('[data-lb-prev]', lightbox);
  var lbNext = $('[data-lb-next]', lightbox);
  var lbClose = $('[data-lb-close]', lightbox);
  var lbIndex = 0;
  var lbLastFocus = null;

  var renderLightboxSlide = function (idx, animateSwap) {
    lbIndex = (idx + slidesData.length) % slidesData.length;
    var slide = slidesData[lbIndex];
    if (lbImg) {
      if (animateSwap && !reduce) {
        lbImg.classList.remove('is-swapping');
        void lbImg.offsetWidth;
        lbImg.classList.add('is-swapping');
      }
      lbImg.src = slide.src;
      lbImg.alt = slide.alt;
    }
    if (lbCounter) lbCounter.textContent = '0' + (lbIndex + 1) + ' / 0' + slidesData.length;
    if (lbTitle) lbTitle.textContent = slide.title;
    if (lbCaption) lbCaption.textContent = slide.alt;
  };

  var openLightbox = function (idx, triggerEl) {
    if (!lightbox) return;
    lbLastFocus = triggerEl || document.activeElement;
    if (cursorEl) cursorEl.classList.add('is-hidden-modal');
    renderLightboxSlide(idx, false);
    if (typeof lightbox.showModal === 'function') {
      if (!lightbox.open) lightbox.showModal();
    } else {
      lightbox.setAttribute('open', '');
    }
    var slide = slidesData[lbIndex];
    if (typeof window.gtag === 'function') {
      gtag('event', 'gallery_open', { index: lbIndex + 1, label: slide.title });
    }
    if (lbClose) lbClose.focus({ preventScroll: true });
  };

  var closeLightbox = function () {
    if (!lightbox || !lightbox.open) return;
    if (typeof lightbox.close === 'function') lightbox.close();
    else lightbox.removeAttribute('open');
    if (cursorEl) cursorEl.classList.remove('is-hidden-modal');
    if (lbLastFocus && typeof lbLastFocus.focus === 'function') {
      lbLastFocus.focus({ preventScroll: true });
    }
  };

  $$('[data-lightbox-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (suppressMediaClick) return;
      openLightbox(Number(btn.getAttribute('data-lightbox-open')), btn);
    });
  });

  if (lightbox) {
    if (lbPrev) lbPrev.addEventListener('click', function () { renderLightboxSlide(lbIndex - 1, true); });
    if (lbNext) lbNext.addEventListener('click', function () { renderLightboxSlide(lbIndex + 1, true); });
    if (lbClose) lbClose.addEventListener('click', closeLightbox);

    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); renderLightboxSlide(lbIndex - 1, true); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); renderLightboxSlide(lbIndex + 1, true); }
      else if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
    });
  }

  /* ---------- ⌘K Command Palette */
  var palInput = $('.palette__input', palette);
  var palOptions = $$('[role="option"]', palette);
  var palActiveIdx = -1;
  var palLastFocus = null;

  var visiblePalOptions = function () {
    return palOptions.filter(function (opt) { return !opt.hidden; });
  };

  var setPalActive = function (idx) {
    var list = visiblePalOptions();
    palOptions.forEach(function (o) {
      o.classList.remove('is-active');
      o.setAttribute('aria-selected', 'false');
    });
    if (!list.length) {
      palActiveIdx = -1;
      if (palInput) palInput.removeAttribute('aria-activedescendant');
      return;
    }
    palActiveIdx = (idx + list.length) % list.length;
    var activeOpt = list[palActiveIdx];
    activeOpt.classList.add('is-active');
    activeOpt.setAttribute('aria-selected', 'true');
    if (palInput && activeOpt.id) {
      palInput.setAttribute('aria-activedescendant', activeOpt.id);
    }
    activeOpt.scrollIntoView({ block: 'nearest' });
  };

  var filterPalette = function (query) {
    var q = query.trim().toLowerCase();
    palOptions.forEach(function (opt) {
      opt.hidden = !!q && opt.textContent.toLowerCase().indexOf(q) === -1;
    });
    $$('.palette__grp', palette).forEach(function (grp) {
      var anyVisible = $$('[role="option"]', grp).some(function (opt) { return !opt.hidden; });
      grp.hidden = !anyVisible;
    });
    setPalActive(0);
  };

  var openPalette = function () {
    if (!palette || palette.open) return;
    palLastFocus = document.activeElement;
    if (cursorEl) cursorEl.classList.add('is-hidden-modal');
    if (typeof palette.showModal === 'function') palette.showModal();
    else palette.setAttribute('open', '');
    if (palInput) {
      palInput.value = '';
      filterPalette('');
      palInput.focus();
    }
    if (typeof window.gtag === 'function') {
      gtag('event', 'palette_open');
    }
  };

  var closePalette = function () {
    if (!palette || !palette.open) return;
    if (typeof palette.close === 'function') palette.close();
    else {
      palette.removeAttribute('open');
      if (cursorEl) cursorEl.classList.remove('is-hidden-modal');
      if (palLastFocus && typeof palLastFocus.focus === 'function') {
        palLastFocus.focus({ preventScroll: true });
      }
      palLastFocus = null;
    }
  };

  var choosePalOption = function (opt) {
    if (!opt) return;
    var targetSel = opt.getAttribute('data-target');
    var heroId = opt.getAttribute('data-hero-id');
    var qAttr = opt.getAttribute('data-q');
    palLastFocus = null;
    closePalette();

    if (typeof window.gtag === 'function') {
      gtag('event', 'palette_jump', { target: targetSel });
    }

    var focusEl = null;
    if (heroId) {
      switchHero(heroId, { scroll: false, via: 'palette' });
      var heroEl = $('#hero-' + heroId);
      if (qAttr !== null && heroEl) {
        var qaItems = $$('.qa-item', heroEl);
        var qaTarget = qaItems[Number(qAttr)];
        if (qaTarget) {
          setQaItemOpen(qaTarget, true);
          var reader = $('.qa-reader', heroEl);
          if (reader) syncReaderAllButton(reader);
          focusEl = $('.qa-item__trigger', qaTarget);
        }
      } else if (heroEl) {
        focusEl = $('.hero__name', heroEl);
      }
    }

    var el = $(targetSel);
    if (el) {
      smoothScrollTo(el, false);
      if (!focusEl) focusEl = el;
      if (!focusEl.hasAttribute('tabindex') && focusEl.tagName !== 'BUTTON' && focusEl.tagName !== 'A') {
        focusEl.setAttribute('tabindex', '-1');
      }
      focusEl.focus({ preventScroll: true });
    }
  };

  $$('[data-palette-open]').forEach(function (btn) {
    btn.addEventListener('click', openPalette);
  });

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.code === 'KeyK' || e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л')) {
      e.preventDefault();
      if (palette && palette.open) closePalette();
      else openPalette();
    }
  });

  if (palette) {
    palette.addEventListener('cancel', function (e) {
      e.preventDefault();
      closePalette();
    });
    palette.addEventListener('close', function () {
      if (cursorEl) cursorEl.classList.remove('is-hidden-modal');
      if (palLastFocus && typeof palLastFocus.focus === 'function') {
        palLastFocus.focus({ preventScroll: true });
      }
      palLastFocus = null;
    });
    if (palInput) {
      palInput.addEventListener('input', function () { filterPalette(palInput.value); });
      palInput.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setPalActive(palActiveIdx + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setPalActive(palActiveIdx - 1); }
        else if (e.key === 'Enter') { e.preventDefault(); choosePalOption(visiblePalOptions()[palActiveIdx]); }
        else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
      });
    }
    palOptions.forEach(function (opt) {
      opt.addEventListener('click', function () { choosePalOption(opt); });
      opt.addEventListener('mousemove', function () {
        var list = visiblePalOptions();
        var idx = list.indexOf(opt);
        if (idx > -1 && idx !== palActiveIdx) setPalActive(idx);
      });
    });
    palette.addEventListener('click', function (e) {
      if (e.target === palette) closePalette();
    });
  }

  /* ---------- Analytics Observers (hero_view, hero_read_complete, specs_view, outbound clicks) */
  if (hasIO) {
    var heroViewObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var heroId = entry.target.getAttribute('data-hero');
        if (heroId && entry.target.classList.contains('is-active')) {
          trackOnce('hero_view_' + heroId, function () {
            if (typeof window.gtag === 'function') {
              gtag('event', 'hero_view', { hero: heroId });
            }
          });
        }
      });
    }, { threshold: 0.2 });
    heroes.forEach(function (h) { heroViewObserver.observe(h); });

    var readEndObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var heroId = entry.target.getAttribute('data-hero');
        if (heroId && $('#hero-' + heroId).classList.contains('is-active')) {
          trackOnce('done_' + heroId, function () {
            if (typeof window.gtag === 'function') {
              gtag('event', 'hero_read_complete', { hero: heroId });
            }
          });
          readEndObserver.unobserve(entry.target);
        }
      });
    });
    $$('.read-end').forEach(function (el) { readEndObserver.observe(el); });

    var specsEl = $('[data-track="specs_view"]');
    if (specsEl) {
      var specsObserver = new IntersectionObserver(function (entries) {
        if (entries[0] && entries[0].isIntersecting) {
          trackOnce('specs_view', function () {
            if (typeof window.gtag === 'function') {
              gtag('event', 'specs_view');
            }
          });
          specsObserver.disconnect();
        }
      }, { threshold: 0.35 });
      specsObserver.observe(specsEl);
    }
  }

  document.addEventListener('click', function (ev) {
    var link = ev.target.closest && ev.target.closest('[data-ga-event]');
    if (link && typeof window.gtag === 'function') {
      window.gtag('event', link.getAttribute('data-ga-event'), { link_url: link.href || '' });
    }
  });
})();
