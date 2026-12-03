(function () {
  'use strict';

  var doc = document.documentElement;
  var forceMotion = doc.classList.contains('motion-on') || /(?:^|[?&])motion=1(?:&|$)/.test(window.location.search);
  if (forceMotion) doc.classList.add('motion-on');
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = !forceMotion && reduceMQ.matches;
  var desktopFineMQ = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (min-width: 960px)');
  var themeMorphMQ = window.matchMedia('(min-width: 960px)');
  var hwDesktop = window.matchMedia('(min-width: 1024px) and (min-height: 400px)');
  var isDesktopFine = function () { return !reduce && desktopFineMQ.matches; };
  var hasIO = 'IntersectionObserver' in window;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var smoothstep = function (t) { return t * t * (3 - 2 * t); };

  var once = {};
  var trackOnce = function (key, fn) {
    if (!once[key]) {
      once[key] = true;
      fn();
    }
  };

  var sendEvent = function (name, params) {
    if (typeof window.gtag !== 'function') return;
    switch (name) {
      case 'scroll_90': gtag('event', 'scroll_90', params || {}); break;
      case 'hero_view': gtag('event', 'hero_view', params || {}); break;
      case 'hero_switch': gtag('event', 'hero_switch', params || {}); break;
      case 'hero_expand': gtag('event', 'hero_expand', params || {}); break;
      case 'qa_index_open': gtag('event', 'qa_index_open', params || {}); break;
      case 'hero_read_complete': gtag('event', 'hero_read_complete', params || {}); break;
      case 'specs_view': gtag('event', 'specs_view', params || {}); break;
      case 'spec_row_focus': gtag('event', 'spec_row_focus', params || {}); break;
      case 'palette_open': gtag('event', 'palette_open', params || {}); break;
      case 'palette_jump': gtag('event', 'palette_jump', params || {}); break;
    }
  };

  /* ---------- Split-Word Kinetic Headlines (preserving &nbsp; ties) ---------- */
  if (!reduce) {
    $$('[data-kinetic-words]').forEach(function (el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var textNodes = [];
      var node;
      while ((node = walker.nextNode())) textNodes.push(node);

      var wordIdx = 0;
      textNodes.forEach(function (tNode) {
        var frag = document.createDocumentFragment();
        var parts = tNode.textContent.split(/( +)/);
        parts.forEach(function (part) {
          if (!part) return;
          if (/^ +$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
            return;
          }
          var outer = document.createElement('span');
          outer.className = 'kw';
          var inner = document.createElement('span');
          inner.className = 'kw__in';
          inner.style.transitionDelay = Math.min(wordIdx * 26, 360) + 'ms';
          inner.textContent = part;
          outer.appendChild(inner);
          frag.appendChild(outer);
          wordIdx++;
        });
        tNode.parentNode.replaceChild(frag, tNode);
      });
    });

    /* Slot-Reel Numbers inside #specs-band */
    $$('[data-reel]').forEach(function (el) {
      var raw = el.getAttribute('data-reel');
      if (!raw) return;
      var stops = raw.split(',');
      if (stops.length < 2) return;
      var track = document.createElement('span');
      track.className = 'reel-track';
      var endShift = -((stops.length - 1) / stops.length) * 100;
      track.style.setProperty('--reel-end', endShift.toFixed(3) + '%');
      stops.forEach(function (val, idx) {
        var stop = document.createElement('span');
        stop.className = 'reel-stop';
        if (idx < stops.length - 1) stop.setAttribute('aria-hidden', 'true');
        stop.textContent = val;
        track.appendChild(stop);
      });
      el.textContent = '';
      el.classList.add('is-reel');
      el.appendChild(track);
    });
  }

  /* ---------- Reveal choreography (IO + tab switch) ---------- */
  var revealSel = '.reveal, .line-mask, .curtain-reveal, .rule-draw, .beige-band';
  var revealables = $$(revealSel);

  var revealNow = function (root) {
    $$(revealSel, root).forEach(function (el) { el.classList.add('is-in'); });
  };

  if (reduce || !hasIO) {
    revealNow(document);
  } else {
    var cover = $('#cover');
    if (cover) {
      window.requestAnimationFrame(function () {
        revealNow(cover);
      });
    }

    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        ro.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px 80px 0px', threshold: 0 });

    revealables.forEach(function (el) {
      if (!cover || !cover.contains(el)) {
        ro.observe(el);
      }
    });
  }

  /* ---------- Live Theme Morph (#11100E <-> #EAE3D6, Desktop >=960px only) ---------- */
  var specsBand = $('#specs-band');
  var lastBeigeTheme = false;
  var morphInBand = true;

  var setBeigeTheme = function (on) {
    if (on === lastBeigeTheme) return;
    lastBeigeTheme = on;
    doc.classList.toggle('is-beige-theme', on);
  };

  var evalThemeMorph = function () {
    if (reduce || !specsBand || !morphInBand || !themeMorphMQ.matches) {
      setBeigeTheme(false);
      return;
    }
    var vh = window.innerHeight || 900;
    var r = specsBand.getBoundingClientRect();
    var tIn = smoothstep(clamp((vh * 0.92 - r.top) / (vh * 0.24), 0, 1));
    var tOut = smoothstep(clamp(r.bottom / (vh * 0.24), 0, 1));
    var t = Math.min(tIn, tOut);
    setBeigeTheme(t > 0.52);
  };

  if (!reduce && hasIO && specsBand) {
    var morphGate = new IntersectionObserver(function (entries) {
      morphInBand = entries[0].isIntersecting;
      evalThemeMorph();
    }, { rootMargin: '80% 0px 80% 0px', threshold: 0 });
    morphGate.observe(specsBand);
  }

  if (themeMorphMQ.addEventListener) {
    themeMorphMQ.addEventListener('change', evalThemeMorph);
  }

  /* ---------- Pinned Horizontal Hardware Showcase (>= 1024px) ---------- */
  var specStage = $('[data-spec-stage]');
  var specTrack = $('[data-spec-table]');
  var specSlides = $$('.spec-slide', specTrack);
  var specFill = $('.spec-ruler__fill');
  var specIdxEl = $('[data-spec-idx]');
  var specNameEl = $('[data-spec-name]');
  var specStops = $$('[data-spec-jump]');
  var lastSpecIdx = -1;

  var clearHorizontalStyles = function () {
    if (specTrack) {
      specTrack.style.removeProperty('--hw-progress');
      specTrack.style.transform = '';
    }
    if (specFill) specFill.style.transform = '';
    specSlides.forEach(function (slide) {
      var txt = $('.spec-slide__text', slide);
      var pic = $('.spec-slide__photo', slide);
      if (txt) {
        txt.style.transform = '';
        txt.style.opacity = '';
      }
      if (pic) {
        pic.style.transform = '';
        pic.style.opacity = '';
      }
    });
  };

  var evalHorizontalHardware = function () {
    if (!specStage || !specTrack || !specSlides.length) return;
    if (reduce || !hwDesktop.matches) {
      clearHorizontalStyles();
      return;
    }
    var vh = window.innerHeight || 900;
    var rect = specStage.getBoundingClientRect();
    var travel = Math.max(1, specStage.offsetHeight - vh);
    var p = clamp(-rect.top / travel, 0, 1);
    var count = specSlides.length;

    specTrack.style.setProperty('--hw-progress', p.toFixed(6));
    if (specFill) specFill.style.transform = 'scaleX(' + p.toFixed(4) + ')';

    var activeIdx = clamp(Math.round(p * (count - 1)), 0, count - 1);
    if (activeIdx !== lastSpecIdx) {
      lastSpecIdx = activeIdx;
      var activeSlide = specSlides[activeIdx];
      var numStr = (activeIdx < 9 ? '0' : '') + (activeIdx + 1);
      if (specIdxEl) specIdxEl.textContent = numStr;
      if (specNameEl && activeSlide) specNameEl.textContent = activeSlide.getAttribute('data-spec-title') || '';
      specStops.forEach(function (btn, idx) {
        var on = idx === activeIdx;
        btn.classList.toggle('is-active', on);
        if (on) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      });
      if (rect.top <= 0 && rect.bottom >= vh * 0.5 && activeSlide) {
        var specKey = activeSlide.getAttribute('data-spec-row');
        if (specKey) {
          trackOnce('spec-focus-' + specKey, function () {
            sendEvent('spec_row_focus', { spec: specKey });
          });
        }
      }
    }

    for (var i = 0; i < count; i++) {
      var slide = specSlides[i];
      var local = p * (count - 1) - i;
      var dist = Math.min(1.5, Math.abs(local));
      var textEl = $('.spec-slide__text', slide);
      var photoEl = $('.spec-slide__photo', slide);
      if (textEl) {
        textEl.style.transform = 'translate3d(' + (local * 22).toFixed(1) + 'px,0,0)';
        textEl.style.opacity = clamp(1 - Math.abs(local) * 1.45, 0, 1).toFixed(3);
      }
      if (photoEl) {
        var sc = (1 - Math.min(0.03, dist * 0.03)).toFixed(4);
        var op = clamp(1 - dist * 0.4, 0, 1).toFixed(3);
        photoEl.style.transform = 'translate3d(' + (local * -16).toFixed(1) + 'px,0,0) scale(' + sc + ')';
        photoEl.style.opacity = op;
      }
    }
  };

  /* ---------- Portrait Galleries & Deterministic Scroll-Sync ---------- */
  var galleries = {};
  $$('.hero-panel').forEach(function (heroPanel) {
    var heroId = heroPanel.getAttribute('data-hero');
    var galleryImgs = $$('.hero__gallery-img', heroPanel);
    var thumbs = $$('.hero__thumb[data-thumb]', heroPanel);
    var scrollFrames = $$('[data-scroll-frame]', heroPanel);
    if (!heroId || !galleryImgs.length || !thumbs.length) return;

    var state = {
      panel: heroPanel,
      frames: scrollFrames,
      pinned: false,
      current: '0',
      setFrame: function (idxStr) {
        if (state.current === idxStr) return;
        state.current = idxStr;
        galleryImgs.forEach(function (img) {
          img.classList.toggle('is-active', img.getAttribute('data-gallery-idx') === idxStr);
        });
        thumbs.forEach(function (btn) {
          var on = btn.getAttribute('data-thumb') === idxStr;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      },
      reset: function () {
        state.pinned = false;
        state.setFrame('0');
      }
    };

    thumbs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.pinned = true;
        state.setFrame(btn.getAttribute('data-thumb'));
      });
    });

    galleries[heroId] = state;
  });

  var heroesSec = $('#heroes');
  var scrollSyncLockedUntil = 0;
  var evalGalleryScroll = function () {
    if (Date.now() < scrollSyncLockedUntil) return;
    var state = galleries[activeHero];
    if (!state || state.pinned || state.panel.hidden || !heroesSec) return;
    var vh = window.innerHeight || 900;
    var hRect = heroesSec.getBoundingClientRect();
    if (hRect.top > vh * 0.48 || hRect.bottom < 0) {
      if (hRect.top > vh * 0.48) state.setFrame('0');
      return;
    }
    var chosen = '0';
    var triggerY = vh * 0.48;
    for (var i = 0; i < state.frames.length; i++) {
      if (state.frames[i].getBoundingClientRect().top <= triggerY) {
        chosen = state.frames[i].getAttribute('data-scroll-frame') || '0';
      }
    }
    state.setFrame(chosen);
  };

  if (hasIO && heroesSec) {
    var heroesGate = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        evalGalleryScroll();
      } else if (heroesSec.getBoundingClientRect().top > 0 && galleries[activeHero] && !galleries[activeHero].pinned) {
        galleries[activeHero].setFrame('0');
      }
    }, { rootMargin: '200px 0px 200px 0px', threshold: 0 });
    heroesGate.observe(heroesSec);
  }

  /* ---------- Synchronized Scroll Frame (Progress, Theme Morph, Horizontal Track, Gallery Sync) ---------- */
  var progressBar = $('.progress__bar');
  var scrollTicking = false;

  var syncCursorAtPoint = null;

  var updateOnScroll = function () {
    scrollTicking = false;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    if (progressBar) {
      progressBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    if (p >= 0.9) {
      trackOnce('scroll_90', function () {
        sendEvent('scroll_90');
      });
    }
    evalThemeMorph();
    evalHorizontalHardware();
    evalGalleryScroll();
    if (syncCursorAtPoint) syncCursorAtPoint();
  };

  /* ---------- Buttery Smooth Inertial Scroll (Desktop fine pointer only) ---------- */
  var inertiaTargetY = window.scrollY;
  var inertiaCurY = window.scrollY;
  var inertiaLastSetY = window.scrollY;
  var inertiaRaf = 0;

  var syncInertia = function (y) {
    if (inertiaRaf) {
      window.cancelAnimationFrame(inertiaRaf);
      inertiaRaf = 0;
    }
    var pos = typeof y === 'number' ? y : window.scrollY;
    inertiaTargetY = pos;
    inertiaCurY = pos;
    inertiaLastSetY = pos;
  };

  var isInnerScrollable = function (el, dy) {
    while (el && el !== document.body && el !== doc) {
      if (el.scrollHeight > el.clientHeight + 1) {
        var cs = window.getComputedStyle(el);
        if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') {
          if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
          if (dy < 0 && el.scrollTop > 0) return true;
        }
      }
      el = el.parentElement;
    }
    return false;
  };

  var inertiaLastTime = 0;
  var runInertia = function (now) {
    inertiaRaf = 0;
    if (Math.abs(window.scrollY - inertiaLastSetY) > 4) {
      inertiaLastTime = 0;
      syncInertia(window.scrollY);
      return;
    }
    var dt = inertiaLastTime ? Math.min(0.05, Math.max(0.001, (now - inertiaLastTime) / 1000)) : 1 / 60;
    inertiaLastTime = now;
    var max = Math.max(0, doc.scrollHeight - window.innerHeight);
    inertiaTargetY = clamp(inertiaTargetY, 0, max);
    var diff = inertiaTargetY - inertiaCurY;
    if (Math.abs(diff) < 0.45) {
      inertiaCurY = inertiaTargetY;
      inertiaLastSetY = Math.round(inertiaCurY);
      inertiaLastTime = 0;
      window.scrollTo(0, inertiaLastSetY);
      updateOnScroll();
      return;
    }
    inertiaCurY += diff * (1 - Math.exp(-6.0 * dt));
    inertiaLastSetY = Math.round(inertiaCurY);
    window.scrollTo(0, inertiaLastSetY);
    updateOnScroll();
    inertiaRaf = window.requestAnimationFrame(runInertia);
  };

  var scrollToY = function (y, instant) {
    var max = Math.max(0, doc.scrollHeight - window.innerHeight);
    var dest = clamp(y, 0, max);
    if (reduce || instant || !isDesktopFine()) {
      inertiaLastTime = 0;
      syncInertia(dest);
      window.scrollTo({ top: dest, behavior: (reduce || instant) ? 'auto' : 'smooth' });
      return;
    }
    if (Math.abs(window.scrollY - inertiaLastSetY) > 4 || !inertiaRaf) {
      inertiaCurY = window.scrollY;
      inertiaLastSetY = window.scrollY;
      inertiaLastTime = 0;
    }
    inertiaTargetY = dest;
    if (!inertiaRaf) inertiaRaf = window.requestAnimationFrame(runInertia);
  };

  if (!reduce) {
    window.addEventListener('wheel', function (e) {
      if (pal && pal.open) {
        if (!e.target || !e.target.closest || !e.target.closest('.palette__list')) e.preventDefault();
        return;
      }
      if (!isDesktopFine() || e.ctrlKey || e.metaKey || e.shiftKey) {
        if (inertiaRaf) syncInertia(window.scrollY);
        return;
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      var dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 36;
      else if (e.deltaMode === 2) dy *= (window.innerHeight || 900);
      if (!dy || isInnerScrollable(e.target, dy)) return;

      e.preventDefault();
      if (Math.abs(window.scrollY - inertiaLastSetY) > 4 || !inertiaRaf) {
        inertiaCurY = window.scrollY;
        inertiaTargetY = window.scrollY;
        inertiaLastSetY = window.scrollY;
        inertiaLastTime = 0;
      }
      var max = Math.max(0, doc.scrollHeight - window.innerHeight);
      inertiaTargetY = clamp(inertiaTargetY + dy, 0, max);
      if (!inertiaRaf) inertiaRaf = window.requestAnimationFrame(runInertia);
    }, { passive: false });

    window.addEventListener('pointerdown', function () {
      if (inertiaRaf) { inertiaLastTime = 0; syncInertia(window.scrollY); }
    }, { passive: true });
    window.addEventListener('touchstart', function () {
      if (inertiaRaf) { inertiaLastTime = 0; syncInertia(window.scrollY); }
    }, { passive: true });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'PageUp' ||
          e.key === 'PageDown' || e.key === 'Home' || e.key === 'End' || e.key === ' ') {
        if (inertiaRaf) { inertiaLastTime = 0; syncInertia(window.scrollY); }
      }
    }, { passive: true });
  }

  specStops.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!specStage || !hwDesktop.matches) return;
      var idx = +btn.getAttribute('data-spec-jump');
      var vh = window.innerHeight || 900;
      var travel = Math.max(1, specStage.offsetHeight - vh);
      var stageTop = specStage.getBoundingClientRect().top + window.scrollY;
      var dest = stageTop + (idx / Math.max(1, specSlides.length - 1)) * travel;
      scrollToY(dest, reduce);
    });
  });

  var onScroll = function () {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateOnScroll);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    syncInertia(window.scrollY);
    onScroll();
  }, { passive: true });

  /* ---------- Hero Switcher (all 3 heroes live with hidden="until-found") ---------- */
  var tablist = $('.hero-tabs');
  var tabBar = $('.hero-tabs__bar');
  var heroTabs = $$('[data-hero-tab]');
  var heroPanels = $$('.hero-panel');
  var rosterLinks = $$('.roster__item[data-hero-jump]');
  var activeHero = 'vadym';

  var focusTarget = function (el) {
    if (!el) return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  };

  var moveTabBar = function () {
    if (!tablist || !tabBar) return;
    var activeTab = $('.hero-tab.is-active', tablist);
    if (!activeTab) return;
    var x = activeTab.offsetLeft;
    var w = activeTab.offsetWidth;
    if (w <= 0) return;
    tabBar.style.transform = 'translate3d(' + x + 'px, 0, 0) scaleX(' + (w / 100).toFixed(4) + ')';
  };

  var setActiveHero = function (heroId, opts) {
    opts = opts || {};
    var targetPanel = $('#panel-' + heroId);
    if (!targetPanel) return;

    var changed = activeHero !== heroId;
    activeHero = heroId;

    heroTabs.forEach(function (tab) {
      var match = tab.getAttribute('data-hero-tab') === heroId;
      tab.classList.toggle('is-active', match);
      tab.setAttribute('aria-selected', match ? 'true' : 'false');
      tab.setAttribute('tabindex', match ? '0' : '-1');
    });

    rosterLinks.forEach(function (link) {
      var match = link.getAttribute('data-hero-jump') === heroId;
      link.classList.toggle('is-active', match);
      if (match) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });

    heroPanels.forEach(function (panel) {
      var match = panel.getAttribute('data-hero') === heroId;
      panel.classList.remove('is-entering');
      if (match) {
        panel.removeAttribute('hidden');
        panel.classList.add('is-active');
        if (!reduce && changed) {
          void panel.offsetWidth;
          panel.classList.add('is-entering');
        }
        revealNow(panel);
      } else {
        panel.setAttribute('hidden', 'until-found');
        panel.classList.remove('is-active');
      }
    });

    if (opts.scrollToHeroes) {
      scrollSyncLockedUntil = Date.now() + 800;
    }

    if (galleries[heroId]) {
      galleries[heroId].reset();
      if (!opts.scrollToHeroes) evalGalleryScroll();
    }

    moveTabBar();

    if (changed && opts.trackSwitch !== false) {
      sendEvent('hero_switch', { hero: heroId, via: opts.via || 'tab' });
    }
    if (opts.trackView) {
      trackOnce('view-' + heroId, function () {
        sendEvent('hero_view', { hero: heroId });
      });
    }
    if (opts.scrollToHeroes && heroesSec) {
      syncInertia(window.scrollY);
      heroesSec.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    }
    if (opts.focusTab) {
      var activeTab = $('.hero-tab.is-active', tablist);
      if (activeTab) activeTab.focus({ preventScroll: true });
    } else if (opts.focusHeading) {
      focusTarget($('.hero__name', targetPanel));
    }
  };

  heroTabs.forEach(function (tab, idx) {
    var isInit = tab.getAttribute('data-hero-tab') === activeHero;
    tab.setAttribute('tabindex', isInit ? '0' : '-1');

    tab.addEventListener('click', function (e) {
      e.preventDefault();
      setActiveHero(tab.getAttribute('data-hero-tab'), { via: 'tab', trackView: true });
    });

    tab.addEventListener('keydown', function (e) {
      if (e.key === ' ') {
        e.preventDefault();
        setActiveHero(tab.getAttribute('data-hero-tab'), { via: 'keyboard', trackView: true });
        return;
      }
      var nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % heroTabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + heroTabs.length) % heroTabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = heroTabs.length - 1;
      if (nextIdx > -1) {
        e.preventDefault();
        var nextTab = heroTabs[nextIdx];
        setActiveHero(nextTab.getAttribute('data-hero-tab'), {
          via: 'keyboard',
          trackView: true,
          focusTab: true
        });
      }
    });
  });

  $$('[data-hero-jump]').forEach(function (link) {
    if (link.closest('.palette')) return;
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var heroId = link.getAttribute('data-hero-jump');
      var via = link.classList.contains('roster__item') ? 'roster' : 'next_link';
      setActiveHero(heroId, {
        via: via,
        scrollToHeroes: true,
        trackView: true,
        focusHeading: true
      });
    });
  });

  heroPanels.forEach(function (panel) {
    panel.addEventListener('beforematch', function () {
      setActiveHero(panel.getAttribute('data-hero'), { via: 'find_in_page', trackView: true });
    });
  });

  window.addEventListener('resize', moveTabBar, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(moveTabBar);
  }
  moveTabBar();
  updateOnScroll();

  /* ---------- Interactive Ruled Q&A Ledger ([01]-[05]) ---------- */
  var syncLedgerAllBtn = function (ledger) {
    var btn = $('[data-ledger-all]', ledger);
    if (!btn) return;
    var items = $$('.ledger__item', ledger);
    var allOpen = items.every(function (it) { return it.classList.contains('is-open'); });
    btn.setAttribute('aria-expanded', allOpen ? 'true' : 'false');
  };

  var setLedgerItem = function (item, open) {
    var trigger = $('.ledger__trigger', item);
    item.classList.toggle('is-open', open);
    if (trigger) trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  $$('.ledger').forEach(function (ledger) {
    var heroId = ledger.getAttribute('data-ledger');
    var items = $$('.ledger__item', ledger);

    items.forEach(function (item) {
      var trigger = $('.ledger__trigger', item);
      if (!trigger) return;

      trigger.addEventListener('click', function () {
        var willOpen = !item.classList.contains('is-open');
        setLedgerItem(item, willOpen);
        syncLedgerAllBtn(ledger);
        if (willOpen) {
          var qIdx = trigger.getAttribute('data-q-index') || '1';
          sendEvent('qa_index_open', { hero: heroId, question: qIdx });
          sendEvent('hero_expand', { hero: heroId, via: 'question' });
        }
      });
    });

    var allBtn = $('[data-ledger-all]', ledger);
    if (allBtn) {
      allBtn.addEventListener('click', function () {
        var isAllOpen = allBtn.getAttribute('aria-expanded') === 'true';
        var targetState = !isAllOpen;
        items.forEach(function (item, idx) {
          setLedgerItem(item, targetState || idx === 0);
        });
        syncLedgerAllBtn(ledger);
        if (targetState) {
          sendEvent('hero_expand', { hero: heroId, via: 'all' });
        }
      });
    }

    syncLedgerAllBtn(ledger);
  });

  /* ---------- Stylized Swiss Crosshair / Magnetic Cursor + Non-overlapping Floating Roster Preview ---------- */
  if (!reduce) {
    var cursorDot = null;
    var cursorRing = null;
    var cursorTag = null;
    var preview = null;
    var previewImgs = {};
    var cursorInit = false;

    var mx = -100, my = -100;
    var rx = -100, ry = -100;
    var px = -100, py = -100, prevPy = -100;
    var cursorActive = false;
    var cursorHover = false;
    var cursorVisible = false;
    var previewVisible = false;
    var cursorLoop = 0;

    var magneticEls = $$('.hero-tab, .header__index-btn, .signoff__link, .hero__next, .spec-ruler__stop');

    var ensureCursorNodes = function () {
      if (cursorInit) return;
      cursorInit = true;

      cursorDot = document.createElement('span');
      cursorDot.className = 'cursor-dot';
      cursorDot.setAttribute('aria-hidden', 'true');

      cursorRing = document.createElement('span');
      cursorRing.className = 'cursor-ring';
      cursorRing.setAttribute('aria-hidden', 'true');

      cursorTag = document.createElement('span');
      cursorTag.className = 'cursor-tag';
      cursorTag.setAttribute('aria-hidden', 'true');

      preview = document.createElement('div');
      preview.className = 'roster-preview';
      preview.setAttribute('aria-hidden', 'true');
      var previewSrcs = {
        vadym: 'images/vadym-1-900.jpg',
        oksana: 'images/oksana-1-900.jpg',
        serhiy: 'images/serhiy-1-900.jpg'
      };
      Object.keys(previewSrcs).forEach(function (key) {
        var im = document.createElement('img');
        im.src = previewSrcs[key];
        im.alt = '';
        im.width = 900;
        im.height = 600;
        im.decoding = 'async';
        preview.appendChild(im);
        previewImgs[key] = im;
      });

      document.body.appendChild(cursorDot);
      document.body.appendChild(cursorRing);
      document.body.appendChild(cursorTag);
      document.body.appendChild(preview);
    };

    var getRosterPreviewX = function () {
      var vw = window.innerWidth || 1440;
      var previewW = (preview && preview.offsetWidth) || 248;
      var rosterEl = $('.roster__list') || $('.roster');
      if (rosterEl) {
        var rr = rosterEl.getBoundingClientRect();
        return clamp(rr.right + 28, 16, vw - previewW - 24);
      }
      return clamp(mx + 44, 16, vw - previewW - 24);
    };

    var deactivateCursor = function () {
      cursorActive = false;
      cursorVisible = false;
      previewVisible = false;
      cursorHover = false;
      doc.classList.remove('has-custom-cursor');
      if (cursorDot) cursorDot.style.opacity = '0';
      if (cursorRing) {
        cursorRing.style.opacity = '0';
        cursorRing.classList.remove('is-hover');
      }
      if (cursorTag) cursorTag.style.opacity = '0';
      if (preview) preview.classList.remove('is-visible');
      if (cursorLoop) {
        window.cancelAnimationFrame(cursorLoop);
        cursorLoop = 0;
      }
      magneticEls.forEach(function (el) { el.style.transform = ''; });
    };

    var setCursorTag = function (txt) {
      if (!cursorTag) return;
      if (txt) {
        cursorTag.textContent = txt;
        cursorTag.style.opacity = cursorVisible ? '1' : '0';
      } else {
        cursorTag.style.opacity = '0';
      }
    };

    var cursorLastTime = 0;
    var tickCursor = function (now) {
      cursorLoop = 0;
      if (!isDesktopFine() || !cursorInit) {
        cursorLastTime = 0;
        deactivateCursor();
        return;
      }
      var dt = cursorLastTime ? Math.min(0.05, Math.max(0.001, (now - cursorLastTime) / 1000)) : 1 / 60;
      cursorLastTime = now;
      var aR = 1 - Math.exp(-11.5 * dt);
      var aPX = 1 - Math.exp(-16.0 * dt);
      var aPY = 1 - Math.exp(-10.5 * dt);
      rx += (mx - rx) * aR;
      ry += (my - ry) * aR;

      var targetPx = getRosterPreviewX();
      var targetPy = clamp(my - 83, 72, (window.innerHeight || 900) - 186);
      prevPy = py;
      px += (targetPx - px) * aPX;
      py += (targetPy - py) * aPY;
      var tilt = clamp((py - prevPy) * 0.45, -7, 7);

      cursorDot.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px,0)';
      cursorRing.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      cursorTag.style.transform = 'translate3d(' + (mx + 16).toFixed(1) + 'px,' + (my + 16).toFixed(1) + 'px,0)';
      if (previewVisible) {
        preview.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0) rotate(' + tilt.toFixed(2) + 'deg)';
      }

      if (cursorVisible && (Math.abs(mx - rx) > 0.3 || Math.abs(my - ry) > 0.3 || (previewVisible && (Math.abs(targetPy - py) > 0.4 || Math.abs(targetPx - px) > 0.4 || Math.abs(tilt) > 0.1)))) {
        cursorLoop = window.requestAnimationFrame(tickCursor);
      }
    };

    var ensureCursorTick = function () {
      if (!cursorLoop && isDesktopFine()) cursorLoop = window.requestAnimationFrame(tickCursor);
    };

    var updateCursorContext = function (tgt) {
      if (!cursorInit || !isDesktopFine()) return;
      var el = (tgt && tgt.closest) ? tgt : null;
      var rosterItem = el ? el.closest('.roster__item[data-hero-jump]') : null;
      var ledgerTrig = el ? el.closest('.ledger__trigger') : null;
      var ledgerAll = el ? el.closest('.ledger__all') : null;
      var nextLink = el ? el.closest('.hero__next') : null;
      var extLink = el ? el.closest('a[target="_blank"]') : null;
      var rulerStop = el ? el.closest('.spec-ruler__stop') : null;
      var specsZone = (!rulerStop && el) ? el.closest('#specs-band, .spec-stage') : null;
      var interactive = el ? el.closest('a, button, [role="option"]') : null;

      if (rosterItem) {
        var hId = rosterItem.getAttribute('data-hero-jump');
        Object.keys(previewImgs).forEach(function (k) {
          previewImgs[k].classList.toggle('is-active', k === hId);
        });
        if (!previewVisible) {
          px = getRosterPreviewX();
          py = clamp(my - 83, 72, (window.innerHeight || 900) - 186);
          prevPy = py;
          previewVisible = true;
          preview.classList.add('is-visible');
        }
        setCursorTag('Читати');
      } else {
        if (previewVisible) {
          previewVisible = false;
          preview.classList.remove('is-visible');
        }
        if (extLink) setCursorTag('Відкрити ↗');
        else if (nextLink) setCursorTag('Далі →');
        else if (ledgerTrig) {
          var item = ledgerTrig.closest('.ledger__item');
          setCursorTag(item && item.classList.contains('is-open') ? 'Згорнути' : 'Розгорнути');
        } else if (ledgerAll) {
          setCursorTag(ledgerAll.getAttribute('aria-expanded') === 'true' ? 'Згорнути' : 'Розгорнути');
        } else if (specsZone) {
          setCursorTag('Гортай ↓');
        } else {
          setCursorTag('');
        }
      }

      var hoverNow = !!interactive;
      if (hoverNow !== cursorHover) {
        cursorHover = hoverNow;
        cursorRing.classList.toggle('is-hover', hoverNow);
      }
    };

    syncCursorAtPoint = function () {
      if (!isDesktopFine()) {
        deactivateCursor();
        return;
      }
      if (!cursorVisible || !cursorInit) return;
      if (mx < 0 || my < 0) return;
      updateCursorContext(document.elementFromPoint(mx, my));
    };

    if (isDesktopFine()) {
      ensureCursorNodes();
    }

    var onCursorMQChange = function () {
      if (isDesktopFine()) {
        ensureCursorNodes();
      } else {
        deactivateCursor();
        syncInertia(window.scrollY);
      }
    };

    if (desktopFineMQ.addEventListener) desktopFineMQ.addEventListener('change', onCursorMQChange);
    else if (desktopFineMQ.addListener) desktopFineMQ.addListener(onCursorMQChange);

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !isDesktopFine()) {
        if (!isDesktopFine() && cursorActive) deactivateCursor();
        return;
      }
      ensureCursorNodes();
      if (!cursorActive) {
        cursorActive = true;
        doc.classList.add('has-custom-cursor');
        rx = e.clientX; ry = e.clientY;
        px = getRosterPreviewX(); py = clamp(e.clientY - 83, 72, (window.innerHeight || 900) - 186); prevPy = py;
      }
      mx = e.clientX;
      my = e.clientY;
      if (!cursorVisible) {
        cursorVisible = true;
        cursorDot.style.opacity = '1';
        cursorRing.style.opacity = '1';
      }

      updateCursorContext(e.target);
      ensureCursorTick();
    }, { passive: true });

    doc.addEventListener('mouseleave', function () {
      cursorVisible = false;
      previewVisible = false;
      if (cursorDot) cursorDot.style.opacity = '0';
      if (cursorRing) cursorRing.style.opacity = '0';
      if (cursorTag) cursorTag.style.opacity = '0';
      if (preview) preview.classList.remove('is-visible');
    });

    window.addEventListener('touchstart', deactivateCursor, { passive: true });

    /* Subtle magnetic pull (±5px) on tabs, index button, stops & partner links */
    magneticEls.forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        if (!isDesktopFine()) return;
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
        var ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
        el.style.transform = 'translate3d(' + (nx * 5).toFixed(1) + 'px,' + (ny * 4).toFixed(1) + 'px,0)';
      });
      el.addEventListener('mouseleave', function () {
        el.style.transform = '';
      });
    });
  }

  /* ---------- ⌘K Index Palette Modal ---------- */
  var bPlat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || '';
  if (!/Mac|iPhone|iPad|iPod/i.test(bPlat)) {
    $$('.header__index-btn .kbd, .palette__foot span:last-child').forEach(function (k) { k.textContent = k.textContent.replace(/⌘K/g, 'Ctrl K'); });
  }

  var pal = $('#palette');
  var palInput = $('.palette__input', pal);
  var palOpts = $$('[role="option"]', pal);
  var palSections = $$('.palette__section', pal);
  var palActive = -1;
  var lastFocused = null;

  var visibleOpts = function () {
    return palOpts.filter(function (o) { return !o.hidden; });
  };

  var setPalActive = function (i) {
    var vis = visibleOpts();
    palOpts.forEach(function (o) {
      o.classList.remove('is-active');
      o.setAttribute('aria-selected', 'false');
    });
    if (!vis.length) {
      palActive = -1;
      if (palInput) palInput.removeAttribute('aria-activedescendant');
      return;
    }
    palActive = (i + vis.length) % vis.length;
    var activeOpt = vis[palActive];
    activeOpt.classList.add('is-active');
    activeOpt.setAttribute('aria-selected', 'true');
    if (palInput && activeOpt.id) {
      palInput.setAttribute('aria-activedescendant', activeOpt.id);
    }
    activeOpt.scrollIntoView({ block: 'nearest' });
  };

  var filterPal = function (q) {
    var query = q.trim().toLowerCase();
    palOpts.forEach(function (o) {
      o.hidden = !!query && o.textContent.toLowerCase().indexOf(query) === -1;
    });
    palSections.forEach(function (sec) {
      var any = $$('[role="option"]', sec).some(function (o) { return !o.hidden; });
      sec.hidden = !any;
    });
    setPalActive(0);
  };

  var openPal = function () {
    if (!pal || pal.open) return;
    lastFocused = document.activeElement;
    if (typeof pal.showModal === 'function') pal.showModal();
    else pal.setAttribute('open', '');
    palInput.value = '';
    filterPal('');
    palInput.focus();
    sendEvent('palette_open');
  };

  var closePal = function (opts) {
    if (!pal || !pal.open) return;
    opts = opts || {};
    if (typeof pal.close === 'function') pal.close();
    else pal.removeAttribute('open');
    if (opts.restoreFocus !== false && lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
  };

  var choosePal = function (opt) {
    if (!opt) return;
    var sel = opt.getAttribute('data-target');
    var heroJump = opt.getAttribute('data-hero-jump');
    var qTarget = opt.getAttribute('data-q-target');

    closePal({ restoreFocus: false });
    sendEvent('palette_jump', { target: sel || '' });

    if (heroJump) {
      setActiveHero(heroJump, { via: 'palette', trackView: true });
    }

    if (qTarget) {
      var item = $('#' + qTarget);
      if (item) {
        setLedgerItem(item, true);
        var ledger = item.closest('.ledger');
        if (ledger) syncLedgerAllBtn(ledger);
        void item.offsetHeight;
        syncInertia(window.scrollY);
        item.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
        var trig = $('.ledger__trigger', item);
        if (trig) trig.focus({ preventScroll: true });
        return;
      }
    }

    var targetEl = $(sel);
    if (targetEl) {
      syncInertia(window.scrollY);
      targetEl.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
      var heading = $('h1, h2, .hero__name, .sec-label', targetEl) || targetEl;
      focusTarget(heading);
    }
  };

  $$('[data-palette-open]').forEach(function (btn) {
    btn.addEventListener('click', openPal);
  });

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.code === 'KeyK' || e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л')) {
      e.preventDefault();
      if (pal && pal.open) closePal({ restoreFocus: true });
      else openPal();
    }
  });

  if (typeof reduceMQ.addEventListener === 'function') {
    reduceMQ.addEventListener('change', function (e) {
      reduce = !forceMotion && e.matches;
      if (reduce) {
        doc.classList.remove('has-custom-cursor');
        inertiaLastTime = 0;
        syncInertia(window.scrollY);
      }
    });
  }

  if (pal) {
    pal.addEventListener('cancel', function (e) {
      e.preventDefault();
      closePal({ restoreFocus: true });
    });

    palInput.addEventListener('input', function () {
      filterPal(palInput.value);
    });

    palInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setPalActive(palActive + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setPalActive(palActive - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); choosePal(visibleOpts()[palActive]); }
      else if (e.key === 'Escape') { e.preventDefault(); closePal({ restoreFocus: true }); }
    });

    palOpts.forEach(function (opt) {
      opt.addEventListener('click', function () { choosePal(opt); });
      opt.addEventListener('mousemove', function () {
        var vis = visibleOpts();
        var idx = vis.indexOf(opt);
        if (idx > -1 && idx !== palActive) setPalActive(idx);
      });
    });

    pal.addEventListener('click', function (e) {
      if (e.target === pal) closePal({ restoreFocus: true });
    });
  }

  /* ---------- Analytics Observers: hero_view, hero_read_complete, specs_view ---------- */
  if (hasIO) {
    var heroObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var panel = entry.target;
        if (panel.hidden) return;
        var heroId = panel.getAttribute('data-hero');
        if (heroId) {
          trackOnce('view-' + heroId, function () {
            sendEvent('hero_view', { hero: heroId });
          });
        }
      });
    }, { threshold: 0.15 });

    heroPanels.forEach(function (p) { heroObs.observe(p); });

    var endObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var panel = entry.target.closest('.hero-panel');
        if (panel && panel.hidden) return;
        var heroId = entry.target.getAttribute('data-hero');
        if (heroId) {
          trackOnce('done-' + heroId, function () {
            sendEvent('hero_read_complete', { hero: heroId });
          });
        }
        endObs.unobserve(entry.target);
      });
    }, { threshold: 0.5 });

    $$('.read-end').forEach(function (el) { endObs.observe(el); });

    var specObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        trackOnce('specs_view', function () {
          sendEvent('specs_view');
        });
        specObs.disconnect();
      });
    }, { threshold: 0.35 });

    $$('[data-track="specs_view"]').forEach(function (el) { specObs.observe(el); });
  }

  /* ---------- Deep-link hash support (#oksana-q5, #panel-serhiy, etc.) ---------- */
  var handleHashNavigation = function (behavior) {
    var hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    var target = null;
    try { target = $(hash); } catch (err) { return; }
    if (!target) return;

    var panel = target.closest('.hero-panel');
    if (panel) {
      var heroId = panel.getAttribute('data-hero');
      if (heroId && heroId !== activeHero) {
        setActiveHero(heroId, { trackSwitch: false, trackView: true });
      }
      var item = target.classList.contains('ledger__item') ? target : target.closest('.ledger__item');
      if (item) {
        setLedgerItem(item, true);
        var ledger = item.closest('.ledger');
        if (ledger) syncLedgerAllBtn(ledger);
      }
      void target.offsetHeight;
      syncInertia(window.scrollY);
      target.scrollIntoView({ block: 'start', behavior: behavior });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      handleHashNavigation('auto');
    });
  } else {
    handleHashNavigation('auto');
  }
  window.addEventListener('hashchange', function () {
    handleHashNavigation(reduce ? 'auto' : 'smooth');
  });

  /* ---------- Outbound Partner Clicks ---------- */
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('[data-ga-event]');
    if (!a || typeof window.gtag !== 'function') return;
    var name = a.getAttribute('data-ga-event');
    if (name === 'click_devua_logo') gtag('event', 'click_devua_logo', { link_url: a.href || '' });
    else if (name === 'click_mti') gtag('event', 'click_mti', { link_url: a.href || '' });
    else if (name === 'click_amd') gtag('event', 'click_amd', { link_url: a.href || '' });
  });
})();
