/* Variant A — «Тиха сцена». dev.ua × AMD × MTI — ASUS Zenbook S 16. Pure Vanilla JS. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var forceMotion = doc.classList.contains('motion-on') || /(?:^|[?&])motion=1(?:&|$)/.test(window.location.search);
  if (forceMotion) doc.classList.add('motion-on');
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = !forceMotion && reduceMQ.matches;
  var phoneMQ = window.matchMedia('(max-width: 959px)');
  var deskMQ = window.matchMedia('(min-width: 960px)');
  var fineMQ = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  var canHoverMQ = window.matchMedia('(any-hover: hover)');
  var canHover = canHoverMQ.matches;
  var canUseCursor = function () { return !reduce && fineMQ.matches && deskMQ.matches; };
  var refreshCursor = function () {};
  var hideCursor = function () {};
  var hasIO = 'IntersectionObserver' in window;

  var platStr = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || '';
  var isAppleOS = /mac|iphone|ipad|ipod/i.test(platStr);
  if (!isAppleOS) {
    document.querySelectorAll('.bar__kbd, .palette__foot span:last-child').forEach(function (el) {
      if (el.textContent.indexOf('⌘K') !== -1) el.textContent = el.textContent.replace(/⌘K/g, 'Ctrl K');
    });
  }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };

  var once = {};
  var trackOnce = function (key, fn) {
    if (!once[key]) {
      once[key] = true;
      fn();
    }
  };

  /* ---------- Lenis-Style Smooth Inertial Wheel Scroll (desktop fine-pointer only) */
  var pal = $('#palette');
  var smoothTarget = window.scrollY;
  var smoothCurrent = window.scrollY;
  var smoothLastSetY = window.scrollY;
  var smoothActive = false;
  var smoothRaf = null;
  var smoothLastTime = 0;

  var cancelSmoothScroll = function () {
    smoothActive = false;
    smoothLastTime = 0;
    if (smoothRaf) {
      window.cancelAnimationFrame(smoothRaf);
      smoothRaf = null;
    }
    smoothCurrent = window.scrollY;
    smoothTarget = window.scrollY;
    smoothLastSetY = smoothCurrent;
  };

  var isInnerScrollable = function (el, deltaY) {
    while (el && el !== document.body && el !== doc) {
      if (el.scrollHeight > el.clientHeight + 1) {
        var cs = window.getComputedStyle(el);
        if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') {
          if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
          if (deltaY < 0 && el.scrollTop > 0) return true;
        }
      }
      el = el.parentElement;
    }
    return false;
  };

  var runSmoothLoop = function (now) {
    smoothRaf = null;
    if (!smoothActive || reduce || !fineMQ.matches || phoneMQ.matches || (pal && pal.open)) {
      smoothActive = false;
      smoothLastTime = 0;
      return;
    }
    var dt = smoothLastTime ? Math.min(0.05, Math.max(0.001, (now - smoothLastTime) / 1000)) : 1 / 60;
    smoothLastTime = now;
    var maxY = Math.max(0, doc.scrollHeight - window.innerHeight);
    smoothTarget = clamp(smoothTarget, 0, maxY);
    var diff = smoothTarget - smoothCurrent;
    var alpha = 1 - Math.exp(-6.0 * dt);
    smoothCurrent += diff * alpha;
    if (Math.abs(diff) < 0.4) {
      smoothCurrent = smoothTarget;
      smoothLastSetY = smoothCurrent;
      window.scrollTo({ top: smoothCurrent, behavior: 'auto' });
      smoothActive = false;
      smoothLastTime = 0;
      return;
    }
    smoothLastSetY = smoothCurrent;
    window.scrollTo({ top: smoothCurrent, behavior: 'auto' });
    smoothRaf = window.requestAnimationFrame(runSmoothLoop);
  };

  if (!reduce) {
    window.addEventListener('wheel', function (e) {
      if (pal && pal.open) {
        if (!e.target || !e.target.closest || !e.target.closest('.palette__list')) e.preventDefault();
        return;
      }
      if (!fineMQ.matches || phoneMQ.matches || e.ctrlKey || e.metaKey || e.shiftKey) {
        if (smoothActive) cancelSmoothScroll();
        return;
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      var delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 40;
      else if (e.deltaMode === 2) delta *= window.innerHeight;
      if (!delta || isInnerScrollable(e.target, delta)) return;

      e.preventDefault();
      if (!smoothActive) {
        smoothCurrent = window.scrollY;
        smoothTarget = window.scrollY;
        smoothLastSetY = smoothCurrent;
        smoothLastTime = 0;
        smoothActive = true;
      }
      var maxY = Math.max(0, doc.scrollHeight - window.innerHeight);
      smoothTarget = clamp(smoothTarget + delta, 0, maxY);
      if (!smoothRaf) smoothRaf = window.requestAnimationFrame(runSmoothLoop);
    }, { passive: false });

    window.addEventListener('pointerdown', function () {
      if (smoothActive) cancelSmoothScroll();
    }, { passive: true });

    window.addEventListener('touchstart', function () {
      if (smoothActive) cancelSmoothScroll();
    }, { passive: true });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'PageUp' ||
          e.key === 'PageDown' || e.key === 'Home' || e.key === 'End' || e.key === ' ') {
        if (smoothActive) cancelSmoothScroll();
      }
    }, { passive: true });
  }

  /* ---------- Mechanical Slot-Rolling Odometer Numerals (10, 50, 32, 120) */
  var initOdometers = function () {
    if (reduce || !hasIO) return;
    $$('.numeral__val').forEach(function (valEl) {
      var targetNode = null;
      for (var i = 0; i < valEl.childNodes.length; i++) {
        var n = valEl.childNodes[i];
        if (n.nodeType === 3 && /\d+/.test(n.textContent)) {
          targetNode = n;
          break;
        }
      }
      if (!targetNode) return;
      var raw = targetNode.textContent;
      var m = raw.match(/^(\s*)(\d+)(\s*)$/);
      if (!m) return;
      var lead = m[1];
      var numStr = m[2];
      var trail = m[3];

      var odo = document.createElement('span');
      odo.className = 'odo';
      odo.setAttribute('aria-label', numStr);

      for (var c = 0; c < numStr.length; c++) {
        var digit = parseInt(numStr.charAt(c), 10);
        var col = document.createElement('span');
        col.className = 'odo__col';
        col.setAttribute('aria-hidden', 'true');

        var ref = document.createElement('span');
        ref.className = 'odo__ref';
        ref.textContent = String(digit);

        var mask = document.createElement('span');
        mask.className = 'odo__mask';

        var reel = document.createElement('span');
        reel.className = 'odo__reel';
        var steps = 6;
        reel._steps = steps;
        reel.style.transitionDelay = (c * 90) + 'ms';

        for (var s = 0; s < steps; s++) {
          var d = (digit + steps - 1 - s + 10) % 10;
          if (s === steps - 1) d = digit;
          else d = (digit - (steps - 1 - s) + 10) % 10;
          var cell = document.createElement('span');
          cell.textContent = String(d);
          reel.appendChild(cell);
        }

        mask.appendChild(reel);
        col.appendChild(ref);
        col.appendChild(mask);
        odo.appendChild(col);
      }

      var frag = document.createDocumentFragment();
      if (lead) frag.appendChild(document.createTextNode(lead));
      frag.appendChild(odo);
      if (trail) frag.appendChild(document.createTextNode(trail));
      targetNode.parentNode.replaceChild(frag, targetNode);
    });
  };

  initOdometers();

  var rollNumeral = function (numeralEl) {
    if (reduce || numeralEl._rolled) return;
    numeralEl._rolled = true;
    var delayBase = 0;
    var siblings = numeralEl.parentElement ? $$('.numeral', numeralEl.parentElement) : [];
    var idx = siblings.indexOf(numeralEl);
    if (idx > 0) delayBase = idx * 75;
    $$('.odo__reel', numeralEl).forEach(function (reel, colIdx) {
      var steps = reel._steps || 6;
      reel.style.transitionDelay = (delayBase + colIdx * 90) + 'ms';
      window.requestAnimationFrame(function () {
        reel.style.transform = 'translate3d(0,' + (-(steps - 1) * 1.08).toFixed(3) + 'em,0)';
      });
    });
  };

  /* ---------- Cover kinetic slide-up & scroll reveal */
  var coverLines = $$('.cover__title .line');
  if (reduce) {
    coverLines.forEach(function (l) { l.classList.add('is-in'); });
  } else {
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        coverLines.forEach(function (l) { l.classList.add('is-in'); });
      });
    });
  }

  var revealables = $$('.reveal');
  if (reduce || !hasIO) {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          if (e.target.classList.contains('numeral')) rollNumeral(e.target);
          ro.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px 80px 0px', threshold: 0 });
    revealables.forEach(function (el) { ro.observe(el); });
  }

  /* ---------- Kinetic Buoyant Word-Wave Reading (IO-gated Set, read-then-write + cached _lastLit) */
  var readEls = $$('[data-scroll-read]');
  var activeReads = typeof Set === 'function' ? new Set() : null;
  var keyWordsRe = /^(втрачає|звичні|робочі|інструменти|цифрової|інфраструктури)/i;

  readEls.forEach(function (p) {
    var walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    var nodes = [];
    var n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      node.textContent.split(/([ \t\n\r\f]+)/).forEach(function (part) {
        if (!part) return;
        if (/^[ \t\n\r\f]+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        var span = document.createElement('span');
        span.className = keyWordsRe.test(part) ? 'w is-key' : 'w';
        span.textContent = part;
        frag.appendChild(span);
      });
      node.parentNode.replaceChild(frag, node);
    });
    p._words = $$('.w', p);
    p._lastLit = -1;
    p._prevWave = [];
    if (reduce) {
      p._words.forEach(function (w) { w.classList.add('is-lit'); });
      p._lastLit = p._words.length;
    }
  });

  var planScrollRead = function (vh) {
    if (reduce || !readEls.length) return [];
    var list = activeReads ? Array.from(activeReads) : readEls;
    var plan = [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var r = p.getBoundingClientRect();
      var span = Math.max(1, r.height + vh * 0.36);
      var prog = clamp((vh * 0.86 - r.top) / span, 0, 1);
      var litCount = Math.round(prog * p._words.length);
      if (litCount !== p._lastLit) {
        plan.push({ el: p, lit: litCount });
      }
    }
    return plan;
  };

  var applyScrollRead = function (plan) {
    for (var k = 0; k < plan.length; k++) {
      var p = plan[k].el;
      var litCount = plan[k].lit;
      var words = p._words;
      var prev = p._lastLit;

      if (p._prevWave && p._prevWave.length) {
        for (var w = 0; w < p._prevWave.length; w++) {
          p._prevWave[w].classList.remove('is-wave');
        }
        p._prevWave = [];
      }

      if (prev < 0) {
        for (var i = 0; i < words.length; i++) {
          words[i].classList.toggle('is-lit', i < litCount);
        }
      } else if (litCount > prev) {
        for (var a = prev; a < litCount; a++) words[a].classList.add('is-lit');
      } else {
        for (var b = litCount; b < prev; b++) words[b].classList.remove('is-lit');
      }

      if (litCount > 0 && litCount < words.length) {
        for (var q = Math.max(0, litCount - 2); q < litCount; q++) {
          words[q].classList.add('is-wave');
          p._prevWave.push(words[q]);
        }
      }

      p._lastLit = litCount;
    }
  };

  var updateScrollRead = function () {
    if (reduce || !readEls.length) return;
    applyScrollRead(planScrollRead(window.innerHeight || 900));
  };

  if (!reduce && hasIO && activeReads) {
    var readObserver = new IntersectionObserver(function (entries) {
      var entered = false;
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          activeReads.add(e.target);
          entered = true;
        } else {
          activeReads.delete(e.target);
        }
      });
      if (entered) updateScrollRead();
    }, { rootMargin: '80px 0px 80px 0px' });
    readEls.forEach(function (p) { readObserver.observe(p); });
  }

  /* ---------- Pinned 175svh 3D-Perspective Cover Unfold + Copper Specular Beam */
  var coverSec = $('#cover');
  var coverTrack = $('.cover__track');
  var coverTitle = $('.cover__title');
  var coverDimLine = $('.cover__title .line--dim');
  var coverImgWrap = $('.cover__img-wrap');
  var coverAura = $('.cover__aura');
  var coverVisible = true;
  var scrubTarget = 0;
  var scrubCurrent = 0;
  var scrubRaf = null;

  var clearCoverTransforms = function () {
    if (coverImgWrap) {
      coverImgWrap.style.transform = '';
      coverImgWrap.style.removeProperty('--beam-x');
    }
    if (coverTitle) coverTitle.style.transform = '';
    if (coverDimLine) {
      coverDimLine.style.transform = '';
      coverDimLine.style.opacity = '';
    }
  };

  var scrubLastTime = 0;
  var renderScrub = function (now) {
    scrubRaf = null;
    if (reduce || !coverImgWrap || !coverVisible) { scrubLastTime = 0; return; }
    if (phoneMQ.matches || window.innerHeight < 400) {
      scrubLastTime = 0;
      clearCoverTransforms();
      return;
    }

    var dt = scrubLastTime ? Math.min(0.05, Math.max(0.001, (now - scrubLastTime) / 1000)) : 1 / 60;
    scrubLastTime = now;
    var diff = scrubTarget - scrubCurrent;
    scrubCurrent += diff * (1 - Math.exp(-9.0 * dt));
    if (Math.abs(diff) < 0.0008) scrubCurrent = scrubTarget;

    var t = scrubCurrent;
    var rotX = (14 * (1 - t)).toFixed(3);
    var scale = (0.88 + 0.12 * t).toFixed(4);
    coverImgWrap.style.transform = 'perspective(1400px) rotateX(' + rotX + 'deg) scale(' + scale + ')';
    coverImgWrap.style.setProperty('--beam-x', (-75 + t * 150).toFixed(2) + '%');

    if (coverTitle) coverTitle.style.transform = 'translate3d(0,' + (-18 * t).toFixed(2) + 'px,0)';
    if (coverDimLine) {
      coverDimLine.style.transform = 'translate3d(0,' + (8 * t).toFixed(2) + 'px,0)';
      coverDimLine.style.opacity = (1 - 0.18 * t).toFixed(3);
    }
    if (coverAura) {
      var auraY = (-50 + t * 8).toFixed(2);
      coverAura.style.transform = 'translate3d(-50%,' + auraY + '%,0)';
    }

    if (Math.abs(scrubTarget - scrubCurrent) >= 0.0008) {
      scrubRaf = window.requestAnimationFrame(renderScrub);
    }
  };

  var kickScrub = function () {
    if (reduce || !coverVisible || scrubRaf) return;
    scrubRaf = window.requestAnimationFrame(renderScrub);
  };

  if (coverSec && coverImgWrap && !reduce && hasIO) {
    var coverIO = new IntersectionObserver(function (entries) {
      coverVisible = entries[0].isIntersecting;
      if (coverAura) coverAura.classList.toggle('is-paused', !coverVisible);
      if (coverVisible) kickScrub();
    }, { rootMargin: '80px 0px 80px 0px' });
    coverIO.observe(coverSec);
  }

  /* ---------- Hero Stage Switcher + Sticky Frame Evaluator + Mobile Frame Pills */
  var heroesSection = $('#heroes');
  var tabList = $('.hero-tabs');
  var tabs = $$('[data-hero-tab]');
  var panels = $$('[data-hero-panel]');
  var tabLine = $('.hero-tabs__line');
  var activeHero = 'vadym';
  var heroesVisible = true;

  var setHeroFrame = function (panel, frameId) {
    if (!panel || panel._activeFrame === frameId) return;
    panel._activeFrame = frameId;
    var frames = $$('.hero__frames img[data-frame]', panel);
    frames.forEach(function (img) {
      img.classList.toggle('is-active', img.getAttribute('data-frame') === frameId);
    });
    var frameBtns = $$('.hero__frame-btn', panel);
    frameBtns.forEach(function (btn) {
      var isOn = btn.getAttribute('data-frame-set') === frameId;
      btn.classList.toggle('is-active', isOn);
      btn.setAttribute('aria-pressed', String(isOn));
    });
  };

  var computeHeroFrame = function (panel, sy, vh, heroesTop) {
    if (!panel || phoneMQ.matches) return null;
    if (sy < heroesTop) return '0';
    var triggers = $$('[data-frame-trigger]', panel);
    var threshold = vh * 0.52;
    var chosen = '0';
    for (var i = 0; i < triggers.length; i++) {
      var tr = triggers[i];
      var qaMore = tr.closest('.qa-more');
      if (qaMore) {
        var deck = qaMore.closest('.deck');
        if (deck && !deck.classList.contains('is-open')) continue;
      }
      if (tr.getBoundingClientRect().top <= threshold) {
        chosen = tr.getAttribute('data-frame-trigger') || '0';
      }
    }
    return chosen;
  };

  var getActivePanel = function () {
    return panels.filter(function (p) { return p.getAttribute('data-hero-panel') === activeHero; })[0] || null;
  };

  var evaluateHeroFrames = function () {
    if (phoneMQ.matches || !heroesSection) return;
    var panel = getActivePanel();
    if (!panel) return;
    var nextFrame = computeHeroFrame(panel, window.scrollY, window.innerHeight || 900, heroesSection.offsetTop);
    if (nextFrame !== null) setHeroFrame(panel, nextFrame);
  };

  $$('.hero__frame-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var panel = btn.closest('[data-hero-panel]');
      var targetFrame = btn.getAttribute('data-frame-set');
      if (panel && targetFrame !== null) setHeroFrame(panel, targetFrame);
    });
  });

  var positionTabLine = function () {
    if (!tabList || !tabLine) return;
    var activeTab = tabs.filter(function (t) { return t.getAttribute('data-hero-tab') === activeHero; })[0];
    if (!activeTab) return;
    var listRect = tabList.getBoundingClientRect();
    var tabRect = activeTab.getBoundingClientRect();
    var x = tabRect.left - listRect.left;
    var w = tabRect.width;
    tabLine.style.transform = 'translate3d(' + x.toFixed(1) + 'px, 0, 0) scaleX(' + w.toFixed(1) + ')';
  };

  var shouldStackDeck = function (deck, vh) {
    if (reduce || phoneMQ.matches || !deck || (vh || window.innerHeight) < 540) return false;
    var cards = $$('.qa', deck);
    var maxH = 0;
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].offsetHeight > maxH) maxH = cards[i].offsetHeight;
    }
    return maxH <= (vh || window.innerHeight) - 104;
  };

  /* ---------- Sticky-Stacking Q&A Cards Scroll Evaluator (READ before WRITE) */
  var planCardStack = function (panel, vh) {
    if (reduce || phoneMQ.matches || !panel) return null;
    var deck = $('.deck.is-open.is-stacked', panel);
    if (!deck) return null;
    var cards = $$('.qa', deck);
    if (cards.length < 2) return null;
    var tops = [];
    for (var i = 0; i < cards.length; i++) {
      tops.push(cards[i].getBoundingClientRect().top);
    }
    var stickyBase = 56 + 24;
    var plan = [];
    for (var k = 0; k < cards.length; k++) {
      var scale = 1;
      var contentOp = 1;
      if (k < cards.length - 1) {
        var nextSticky = stickyBase + (k + 1) * 8;
        var cover = clamp((240 - (tops[k + 1] - nextSticky)) / 240, 0, 1);
        var extra = 0;
        for (var m = k + 2; m < cards.length; m++) {
          var mSticky = stickyBase + m * 8;
          extra += clamp((240 - (tops[m] - mSticky)) / 240, 0, 1) * 0.25;
        }
        scale = Math.max(0.94, 1 - 0.045 * cover - 0.015 * extra);
        /* Fade covered card content cleanly to 0 before the next card overlaps its header */
        var headerClear = clamp((tops[k + 1] - (tops[k] + 56)) / 140, 0, 1);
        contentOp = clamp(Math.min(1 - cover * 1.5, headerClear), 0, 1);
      }
      plan.push({ el: cards[k], scale: scale, contentOp: contentOp });
    }
    return plan;
  };

  var applyCardStack = function (plan) {
    if (!plan) return;
    for (var i = 0; i < plan.length; i++) {
      var item = plan[i];
      var sc = item.scale.toFixed(4);
      var op = item.contentOp.toFixed(3);
      if (item.el._lastScale !== sc) {
        item.el._lastScale = sc;
        item.el.style.transform = sc === '1.0000' ? '' : ('scale(' + sc + ')');
      }
      if (item.el._lastOp !== op) {
        item.el._lastOp = op;
        if (op === '1.000') item.el.style.removeProperty('--qa-content-op');
        else item.el.style.setProperty('--qa-content-op', op);
      }
    }
  };

  var switchHero = function (id, opts) {
    opts = opts || {};
    var nextPanel = panels.filter(function (p) { return p.getAttribute('data-hero-panel') === id; })[0];
    if (!nextPanel) return;

    var changed = activeHero !== id;
    activeHero = id;

    tabs.forEach(function (t) {
      var isOn = t.getAttribute('data-hero-tab') === id;
      t.classList.toggle('is-active', isOn);
      t.setAttribute('aria-selected', String(isOn));
      t.setAttribute('tabindex', isOn ? '0' : '-1');
    });

    panels.forEach(function (p) {
      var isOn = p.getAttribute('data-hero-panel') === id;
      if (isOn) {
        p.removeAttribute('hidden');
        p.classList.add('is-active');
        setHeroFrame(p, '0');
        if (changed && !reduce && !opts.noAnim) {
          p.classList.remove('is-entering');
          void p.offsetWidth;
          p.classList.add('is-entering');
        }
      } else {
        p.setAttribute('hidden', 'until-found');
        p.classList.remove('is-active', 'is-entering');
      }
    });

    positionTabLine();
    if (opts.scroll && heroesSection) {
      cancelSmoothScroll();
      heroesSection.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    }
    if (!phoneMQ.matches) {
      evaluateHeroFrames();
      applyCardStack(planCardStack(nextPanel, window.innerHeight || 900));
    }

    if (changed && !opts.silent) {
      if (typeof window.gtag === 'function') window.gtag('event', 'hero_switch', { hero: id });
      trackOnce('hero_view_' + id, function () {
        if (typeof window.gtag === 'function') window.gtag('event', 'hero_view', { hero: id });
      });
    }
  };

  tabs.forEach(function (tab, idx) {
    tab.addEventListener('click', function () {
      var shouldScroll = phoneMQ.matches || (heroesSection && heroesSection.getBoundingClientRect().top < 0);
      switchHero(tab.getAttribute('data-hero-tab'), { scroll: shouldScroll });
    });

    tab.addEventListener('keydown', function (e) {
      var targetIdx = null;
      if (e.key === 'ArrowRight') targetIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') targetIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') targetIdx = 0;
      else if (e.key === 'End') targetIdx = tabs.length - 1;
      if (targetIdx !== null) {
        e.preventDefault();
        tabs[targetIdx].focus();
        var shouldScroll = phoneMQ.matches || (heroesSection && heroesSection.getBoundingClientRect().top < 0);
        switchHero(tabs[targetIdx].getAttribute('data-hero-tab'), { scroll: shouldScroll });
      }
    });
  });

  panels.forEach(function (panel) {
    panel.addEventListener('beforematch', function () {
      var id = panel.getAttribute('data-hero-panel');
      switchHero(id, { silent: true });
      var deck = $('.deck', panel);
      if (deck && !deck.classList.contains('is-open')) {
        deck.classList.add('is-open', 'is-stacked');
        var btn = $('[data-expand-hero]', deck);
        if (btn) btn.setAttribute('aria-expanded', 'true');
      }
      evaluateHeroFrames();
    });
  });

  $$('[data-hero-jump]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('data-hero-jump');
      cancelSmoothScroll();
      switchHero(targetId);
      var targetPanel = panels.filter(function (p) { return p.getAttribute('data-hero-panel') === targetId; })[0];
      var targetHeading = targetPanel ? $('.hero__name', targetPanel) : null;
      if (heroesSection) {
        heroesSection.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
      }
      if (targetHeading) {
        targetHeading.setAttribute('tabindex', '-1');
        targetHeading.focus({ preventScroll: true });
      }
    });
  });

  window.addEventListener('resize', positionTabLine, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(positionTabLine);
  }
  positionTabLine();

  /* ---------- Top bar, progress bar, cover unfold, scroll-read, sticky frames & card stack (READ before WRITE) */
  var topbar = $('#topbar');
  var progressBar = $('.progress__bar');
  var scrollTick = false;

  var onScroll = function () {
    if (scrollTick) return;
    scrollTick = true;
    window.requestAnimationFrame(function () {
      scrollTick = false;

      /* 1. READ PHASE */
      var sy = window.scrollY;
      var vh = window.innerHeight || 900;
      var max = doc.scrollHeight - vh;
      if (smoothActive && Math.abs(sy - smoothLastSetY) > 4) {
        cancelSmoothScroll();
      } else if (!smoothActive) {
        smoothCurrent = sy;
        smoothTarget = sy;
        smoothLastSetY = sy;
      }

      var coverProg = null;
      if (!reduce && coverVisible && !phoneMQ.matches && vh >= 400 && coverTrack) {
        var tr = coverTrack.getBoundingClientRect();
        var span = Math.max(1, coverTrack.offsetHeight - vh);
        coverProg = clamp(-tr.top / span, 0, 1);
      }

      var readPlan = planScrollRead(vh);
      var activePanel = null;
      var nextHeroFrame = null;
      var stackPlan = null;
      if (!phoneMQ.matches && heroesSection) {
        activePanel = getActivePanel();
        if (activePanel) {
          var heroesTop = heroesSection.offsetTop;
          if (heroesVisible || sy < heroesTop) {
            nextHeroFrame = computeHeroFrame(activePanel, sy, vh, heroesTop);
          }
          if (heroesVisible) {
            stackPlan = planCardStack(activePanel, vh);
          }
        }
      }

      /* 2. WRITE PHASE */
      if (topbar) topbar.classList.toggle('is-scrolled', sy > 24);

      var p = max > 0 ? clamp(sy / max, 0, 1) : 0;
      if (progressBar) progressBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (p >= 0.9) {
        trackOnce('scroll_90', function () {
          if (typeof window.gtag === 'function') window.gtag('event', 'scroll_90');
        });
      }

      if (coverProg !== null) {
        scrubTarget = coverProg;
        kickScrub();
      } else if (phoneMQ.matches || vh < 400) {
        clearCoverTransforms();
      }

      applyScrollRead(readPlan);
      if (activePanel && nextHeroFrame !== null) {
        setHeroFrame(activePanel, nextHeroFrame);
      }
      if (stackPlan) applyCardStack(stackPlan);
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- Hero Q&A Accordion (Desktop Sticky Stack) & Swipe Deck (Mobile) */
  var decks = {};

  $$('.deck').forEach(function (deck) {
    var heroId = deck.getAttribute('data-deck-hero');
    var flow = $('.deck__flow', deck);
    var cards = $$('.qa', deck);
    var countEl = $('.deck__i', deck);
    var dots = $$('.deck__dots span', deck);
    var prevBtn = $('[data-deck="prev"]', deck);
    var nextBtn = $('[data-deck="next"]', deck);
    var expandBtn = $('[data-expand-hero]', deck);
    var qaMore = $('.qa-more', deck);
    var current = 0;

    var clearCardStyles = function () {
      cards.forEach(function (c) {
        c.style.transform = '';
        c.style.removeProperty('--qa-content-op');
        c._lastScale = null;
        c._lastOp = null;
      });
    };

    var setExpand = function (open, via, immediate) {
      if (deck._stackTimer) {
        window.clearTimeout(deck._stackTimer);
        deck._stackTimer = null;
      }
      if (!open) {
        deck.classList.remove('is-stacked');
        clearCardStyles();
      }
      deck.classList.toggle('is-open', open);
      if (expandBtn) {
        expandBtn.setAttribute('aria-expanded', String(open));
        expandBtn.setAttribute('data-cursor', open ? 'Згорнути' : 'Розгорнути');
      }

      if (open && !reduce && !phoneMQ.matches) {
        if (immediate) {
          if (shouldStackDeck(deck, window.innerHeight || 900)) deck.classList.add('is-stacked');
        } else {
          deck._stackTimer = window.setTimeout(function () {
            deck._stackTimer = null;
            if (deck.classList.contains('is-open') && shouldStackDeck(deck, window.innerHeight || 900)) {
              deck.classList.add('is-stacked');
              applyCardStack(planCardStack(deck.closest('[data-hero-panel]'), window.innerHeight || 900));
            }
          }, 620);
        }
      }

      if (open && via) {
        trackOnce('hero_expand_' + heroId, function () {
          if (typeof window.gtag === 'function') window.gtag('event', 'hero_expand', { hero: heroId, via: via });
        });
      }
    };

    if (expandBtn) {
      expandBtn.addEventListener('click', function () {
        var open = !deck.classList.contains('is-open');
        setExpand(open, open ? 'button' : null, false);
        if (!open) {
          cancelSmoothScroll();
          deck.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
        }
        evaluateHeroFrames();
        refreshCursor();
      });
    }

    if (qaMore) {
      qaMore.addEventListener('focusin', function () {
        if (!phoneMQ.matches && !deck.classList.contains('is-open')) {
          setExpand(true, 'focus', true);
          evaluateHeroFrames();
        }
      });
    }

    var setCardIndex = function (idx) {
      current = idx;
      if (countEl) countEl.textContent = String(idx + 1);
      dots.forEach(function (d, k) { d.classList.toggle('is-on', k === idx); });
      if (prevBtn) prevBtn.disabled = idx === 0;
      if (nextBtn) nextBtn.disabled = idx === cards.length - 1;
      if (idx > 0) {
        trackOnce('hero_expand_swipe_' + heroId, function () {
          if (typeof window.gtag === 'function') window.gtag('event', 'hero_expand', { hero: heroId, via: 'swipe' });
        });
      }
    };

    var cardOffsetLeft = function (card) {
      return card.offsetParent === flow ? card.offsetLeft : (card.offsetLeft - flow.offsetLeft);
    };

    var goToCard = function (idx, instant) {
      idx = clamp(idx, 0, cards.length - 1);
      if (!flow || !cards[idx]) return;
      flow.scrollTo({ left: cardOffsetLeft(cards[idx]), behavior: (reduce || instant) ? 'auto' : 'smooth' });
      setCardIndex(idx);
    };

    if (prevBtn) prevBtn.addEventListener('click', function () { goToCard(current - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goToCard(current + 1); });

    if (flow) {
      var flowTick = false;
      flow.addEventListener('scroll', function () {
        if (!phoneMQ.matches || flowTick) return;
        flowTick = true;
        window.requestAnimationFrame(function () {
          flowTick = false;
          var sl = flow.scrollLeft;
          var baseLeft = flow.offsetLeft;
          var best = 0;
          var bestDist = Infinity;
          for (var k = 0; k < cards.length; k++) {
            var c = cards[k];
            var cLeft = c.offsetParent === flow ? c.offsetLeft : (c.offsetLeft - baseLeft);
            var dist = Math.abs(cLeft - sl);
            if (dist < bestDist) {
              bestDist = dist;
              best = k;
            }
          }
          if (best !== current) setCardIndex(best);
        });
      }, { passive: true });
    }

    setCardIndex(0);

    decks[heroId] = {
      openAndGo: function (qIdx, opts) {
        opts = opts || {};
        var instant = !!opts.instant;
        var targetCard = cards[qIdx];
        cancelSmoothScroll();
        if (phoneMQ.matches) {
          void deck.offsetWidth;
          goToCard(qIdx, true);
          if (targetCard) {
            deck.scrollIntoView({ block: 'start', behavior: (reduce || instant) ? 'auto' : 'smooth' });
          }
        } else {
          deck.classList.add('is-instant');
          setExpand(true, 'palette', true);
          void deck.offsetHeight;
          if (targetCard) {
            targetCard.scrollIntoView({ block: 'start', behavior: (reduce || instant) ? 'auto' : 'smooth' });
          }
          evaluateHeroFrames();
          applyCardStack(planCardStack(deck.closest('[data-hero-panel]'), window.innerHeight || 900));
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
              deck.classList.remove('is-instant');
            });
          });
        }
        if (targetCard) {
          var heading = $('.qa__q', targetCard) || targetCard;
          heading.setAttribute('tabindex', '-1');
          heading.focus({ preventScroll: true });
        }
      }
    };
  });

  /* ---------- Compact Laptop Review Toggle on Mobile */
  $$('.review__toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var rev = btn.closest('.review');
      if (!rev) return;
      var open = rev.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('data-cursor', open ? 'Згорнути' : 'Розгорнути');
      if (!open) {
        cancelSmoothScroll();
        rev.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      }
      refreshCursor();
    });
  });

  /* ---------- IO Gates: Heroes Visibility, Read Analytics & Hardware Offscreen Pause */
  if (hasIO) {
    if (heroesSection) {
      var heroesFrameIO = new IntersectionObserver(function (entries) {
        heroesVisible = entries[0].isIntersecting;
        if (heroesVisible) {
          evaluateHeroFrames();
        } else if (!phoneMQ.matches && window.scrollY < heroesSection.offsetTop) {
          setHeroFrame(getActivePanel(), '0');
        }
      }, { rootMargin: '120px 0px 120px 0px', threshold: 0 });
      heroesFrameIO.observe(heroesSection);

      var heroViewIO = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          trackOnce('hero_view_' + activeHero, function () {
            if (typeof window.gtag === 'function') window.gtag('event', 'hero_view', { hero: activeHero });
          });
        }
      }, { threshold: 0.15 });
      heroViewIO.observe(heroesSection);
    }

    var endObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var panel = e.target.closest('[data-hero-panel]');
        if (panel && panel.hidden) return;
        var id = e.target.getAttribute('data-hero');
        trackOnce('read_done_' + id, function () {
          if (typeof window.gtag === 'function') window.gtag('event', 'hero_read_complete', { hero: id });
        });
        endObserver.unobserve(e.target);
      });
    }, { threshold: 0.1 });
    $$('.read-end').forEach(function (el) { endObserver.observe(el); });

    var specsEl = $('[data-track="specs_view"]');
    if (specsEl) {
      var specsIO = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          trackOnce('specs_view', function () {
            if (typeof window.gtag === 'function') window.gtag('event', 'specs_view');
          });
          specsIO.disconnect();
        }
      }, { threshold: 0.4 });
      specsIO.observe(specsEl);
    }

    var hwSec = $('#hardware');
    if (hwSec && !reduce) {
      var hwIO = new IntersectionObserver(function (entries) {
        hwSec.classList.toggle('is-offscreen', !entries[0].isIntersecting);
      }, { rootMargin: '120px 0px 120px 0px' });
      hwIO.observe(hwSec);
    }
  }

  /* ---------- Hardware Numerals Cursor-Tracking Aura (Cached Rects, GPU Only) */
  var numeralsRow = $('.numerals');
  if (numeralsRow && !reduce && canHover) {
    var numeralCells = $$('.numeral', numeralsRow);
    var cachedRects = [];
    var auraTick = false;
    var lastX = 0;
    var lastY = 0;

    var cacheNumeralRects = function () {
      cachedRects = numeralCells.map(function (c) {
        var r = c.getBoundingClientRect();
        return { el: c, left: r.left, top: r.top };
      });
    };

    var invalidateCache = function () { cachedRects = []; };
    window.addEventListener('scroll', invalidateCache, { passive: true });
    window.addEventListener('resize', invalidateCache, { passive: true });

    numeralsRow.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      cacheNumeralRects();
      numeralsRow.classList.add('is-hot');
    });

    numeralsRow.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (auraTick) return;
      auraTick = true;
      window.requestAnimationFrame(function () {
        auraTick = false;
        if (!cachedRects.length) cacheNumeralRects();
        for (var i = 0; i < cachedRects.length; i++) {
          var item = cachedRects[i];
          item.el.style.setProperty('--mx', (lastX - item.left).toFixed(1) + 'px');
          item.el.style.setProperty('--my', (lastY - item.top).toFixed(1) + 'px');
        }
      });
    }, { passive: true });

    numeralsRow.addEventListener('pointerleave', function () {
      numeralsRow.classList.remove('is-hot');
    });
  }

  /* ---------- Interactive 3D Studio Tilt + Moving Copper Sheen (specs-1600.jpg) */
  var inspectWrap = $('.stage-inspect');
  var inspectFrame = $('.stage-inspect__frame');
  if (inspectFrame && !reduce && fineMQ.matches) {
    var tiltRect = null;
    var tiltTX = 0;
    var tiltTY = 0;
    var tiltCX = 0;
    var tiltCY = 0;
    var tiltSX = 0;
    var tiltSY = 0;
    var tiltCSX = 0;
    var tiltCSY = 0;
    var tiltRaf = null;
    var tiltActive = false;

    var renderTilt = function () {
      tiltRaf = null;
      tiltCX += (tiltTX - tiltCX) * 0.14;
      tiltCY += (tiltTY - tiltCY) * 0.14;
      tiltCSX += (tiltSX - tiltCSX) * 0.14;
      tiltCSY += (tiltSY - tiltCSY) * 0.14;

      var settled = !tiltActive && Math.abs(tiltCX) < 0.02 && Math.abs(tiltCY) < 0.02;
      if (settled) {
        inspectFrame.style.transform = '';
        return;
      }

      inspectFrame.style.transform =
        'perspective(1400px) rotateX(' + tiltCX.toFixed(3) + 'deg) rotateY(' + tiltCY.toFixed(3) + 'deg)';
      inspectFrame.style.setProperty('--sheen-x', tiltCSX.toFixed(2) + '%');
      inspectFrame.style.setProperty('--sheen-y', tiltCSY.toFixed(2) + '%');

      if (tiltActive || Math.abs(tiltTX - tiltCX) >= 0.02 || Math.abs(tiltTY - tiltCY) >= 0.02) {
        tiltRaf = window.requestAnimationFrame(renderTilt);
      }
    };

    var kickTilt = function () {
      if (!tiltRaf) tiltRaf = window.requestAnimationFrame(renderTilt);
    };

    var invalidateTiltRect = function () { tiltRect = null; };
    window.addEventListener('scroll', invalidateTiltRect, { passive: true });
    window.addEventListener('resize', invalidateTiltRect, { passive: true });

    inspectFrame.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || phoneMQ.matches) return;
      tiltRect = inspectFrame.getBoundingClientRect();
      tiltActive = true;
      inspectFrame.classList.add('is-tilting');
      kickTilt();
    });

    inspectFrame.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || phoneMQ.matches) return;
      if (!tiltRect) tiltRect = inspectFrame.getBoundingClientRect();
      var nx = clamp(((e.clientX - tiltRect.left) / Math.max(1, tiltRect.width)) * 2 - 1, -1, 1);
      var ny = clamp(((e.clientY - tiltRect.top) / Math.max(1, tiltRect.height)) * 2 - 1, -1, 1);
      tiltTX = -ny * 3.5;
      tiltTY = nx * 3.5;
      tiltSX = nx * 38;
      tiltSY = ny * 38;
      tiltActive = true;
      kickTilt();
    }, { passive: true });

    inspectFrame.addEventListener('pointerleave', function () {
      tiltActive = false;
      tiltTX = 0;
      tiltTY = 0;
      inspectFrame.classList.remove('is-tilting');
      kickTilt();
    });
  }

  /* ---------- Interactive Hardware Hotspots (specs-1600.jpg) */
  var hotspotBtns = $$('.hotspot');
  var popover = $('#hotspot-popover');
  var popTitle = $('.hotspot-popover__k', popover);
  var popText = $('.hotspot-popover__text', popover);
  var popClose = $('.hotspot-popover__close', popover);
  var popLive = $('[data-hotspot-live]', inspectWrap);
  var activeHotspot = null;
  var pinnedHotspot = false;

  var positionPopover = function (btn) {
    if (!popover || !inspectWrap) return;
    if (phoneMQ.matches) {
      popover.style.left = '';
      popover.style.top = '';
      return;
    }

    /* READ PHASE */
    var wrapRect = inspectWrap.getBoundingClientRect();
    var wrapW = inspectWrap.clientWidth;
    var wrapH = inspectWrap.clientHeight;
    var popW = popover.offsetWidth || 340;
    var popH = popover.offsetHeight || 160;
    var vh = window.innerHeight || 900;
    var headerH = topbar ? topbar.getBoundingClientRect().height : 56;

    var pinBoxes = hotspotBtns.map(function (b) {
      var cx = ((parseFloat(b.style.left) || 50) / 100) * wrapW;
      var cy = ((parseFloat(b.style.top) || 50) / 100) * wrapH;
      return {
        el: b,
        left: cx - 22,
        top: cy - 22,
        right: cx + 22,
        bottom: cy + 22,
        cx: cx,
        cy: cy
      };
    });

    var activeBox = pinBoxes.filter(function (pb) { return pb.el === btn; })[0];
    var anchorX = activeBox ? activeBox.cx : wrapW * 0.5;
    var anchorY = activeBox ? activeBox.cy : wrapH * 0.5;

    var margin = 16;
    var gap = 40; /* must exceed pin half-size (22) + pad (12) so the card clears the pin */
    var pad = 12;
    var maxX = Math.max(margin, wrapW - popW - margin);
    var boxMinY = margin;
    var boxMaxY = Math.max(margin, wrapH - popH - margin);

    /* Keep popover 100% inside both .stage-inspect__frame and visible viewport [headerH + 16, vh - 20] */
    var vpMinY = (headerH + 16) - wrapRect.top;
    var vpMaxY = (vh - 20) - popH - wrapRect.top;
    var minY = Math.max(boxMinY, vpMinY);
    var maxY = Math.min(boxMaxY, vpMaxY);
    if (minY > maxY) {
      /* Frame is only partly on screen: the viewport wins (popover may sit slightly
         above the frame edge on the dark stage rather than fall off-screen). */
      if (vpMaxY >= vpMinY) {
        minY = maxY = Math.min(vpMaxY, boxMaxY);
      } else {
        minY = boxMinY;
        maxY = boxMaxY;
      }
    }

    var candidates = [
      [anchorX - popW * 0.5, anchorY - popH - gap],
      [anchorX + gap, anchorY - popH * 0.45],
      [anchorX - popW - gap, anchorY - popH * 0.45],
      [anchorX - popW * 0.5, anchorY + gap],
      [anchorX + gap, anchorY - popH - 18],
      [anchorX - popW - gap, anchorY - popH - 18],
      [anchorX + gap, anchorY + 18],
      [anchorX - popW - gap, anchorY + 18]
    ];

    var bestX = clamp(candidates[0][0], margin, maxX);
    var bestY = clamp(candidates[0][1], minY, maxY);
    var bestScore = Infinity;

    for (var i = 0; i < candidates.length; i++) {
      var cx = clamp(candidates[i][0], margin, maxX);
      var cy = clamp(candidates[i][1], minY, maxY);
      var activeOverlap = 0;
      var otherOverlap = 0;
      for (var j = 0; j < pinBoxes.length; j++) {
        var pb = pinBoxes[j];
        var ox = Math.max(0, Math.min(cx + popW, pb.right + pad) - Math.max(cx, pb.left - pad));
        var oy = Math.max(0, Math.min(cy + popH, pb.bottom + pad) - Math.max(cy, pb.top - pad));
        var area = ox * oy;
        if (pb.el === btn) activeOverlap += area;
        else otherOverlap += area;
      }
      var dist = Math.hypot((cx + popW * 0.5) - anchorX, (cy + popH * 0.5) - anchorY);
      var score = activeOverlap * 100000 + otherOverlap * 50 + dist + i * 6;
      if (score < bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }

    /* WRITE PHASE */
    popover.style.left = bestX.toFixed(0) + 'px';
    popover.style.top = bestY.toFixed(0) + 'px';
  };

  /* On click / keyboard: if the pin + popover pair is not fully on screen,
     glide the page just enough to reveal both, then re-place the popover. */
  var ensurePopoverVisible = function (btn) {
    if (!popover || popover.hidden || phoneMQ.matches) return;
    var pr = popover.getBoundingClientRect();
    var br = btn.getBoundingClientRect();
    var headerH = topbar ? topbar.getBoundingClientRect().height : 56;
    var safeTop = headerH + 16;
    var safeBottom = window.innerHeight - 20;
    var top = Math.min(pr.top, br.top);
    var bottom = Math.max(pr.bottom, br.bottom);
    var pinCy = br.top + br.height / 2;
    var overlapsPin = !(pr.right <= br.left || pr.left >= br.right || pr.bottom <= br.top || pr.top >= br.bottom);
    var delta = 0;
    if (overlapsPin || pinCy > window.innerHeight * 0.74 || pinCy < safeTop + 40) {
      /* Pin sits at an edge: bring it to the optical centre so the card has room beside it. */
      delta = pinCy - window.innerHeight * 0.52;
    } else {
      if (bottom > safeBottom) delta = bottom - safeBottom;
      if (top - delta < safeTop) delta = top - safeTop;
    }
    var maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    delta = clamp(window.scrollY + delta, 0, maxScroll) - window.scrollY;
    if (Math.abs(delta) < 3) return;
    if (typeof cancelSmoothScroll === 'function' && smoothActive) cancelSmoothScroll();
    window.scrollBy({ top: delta, behavior: reduce ? 'auto' : 'smooth' });
    var settle = function () {
      if (activeHotspot === btn && !popover.hidden) positionPopover(btn);
    };
    window.setTimeout(settle, reduce ? 30 : 520);
  };

  var closeHotspot = function (restoreFocus) {
    if (!popover || popover.hidden) return;
    var prevBtn = activeHotspot;
    popover.hidden = true;
    hotspotBtns.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    activeHotspot = null;
    pinnedHotspot = false;
    if (restoreFocus && prevBtn) prevBtn.focus();
  };

  var openHotspot = function (btn, pin, focusPopover) {
    if (!popover) return;
    var id = btn.getAttribute('data-hotspot');
    var src = $('[data-hotspot-copy="' + id + '"]');
    if (!src) return;

    if (pin && activeHotspot === btn && pinnedHotspot && !popover.hidden) {
      closeHotspot(false);
      return;
    }

    var title = src.getAttribute('data-title') || '';
    var text = src.textContent;
    pinnedHotspot = !!pin;
    hotspotBtns.forEach(function (b) { b.setAttribute('aria-expanded', b === btn ? 'true' : 'false'); });
    if (popTitle) popTitle.textContent = title;
    if (popText) popText.textContent = text;
    if (popLive && pin) popLive.textContent = (title ? title + '. ' : '') + text;

    popover.hidden = false;
    activeHotspot = btn;
    positionPopover(btn);
    if (pin) ensurePopoverVisible(btn);
    if (focusPopover) popover.focus({ preventScroll: true });

    if (typeof window.gtag === 'function') window.gtag('event', 'hotspot_inspect', { spec: id });
  };

  hotspotBtns.forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      openHotspot(btn, true, e.detail === 0);
    });
    if (canHover) {
      btn.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse' && activeHotspot !== btn) openHotspot(btn, false, false);
      });
    }
  });

  if (popClose) {
    popClose.addEventListener('click', function () { closeHotspot(true); });
  }

  document.addEventListener('click', function (e) {
    if (popover && !popover.hidden && inspectWrap && !inspectWrap.contains(e.target)) {
      closeHotspot(false);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && popover && !popover.hidden) {
      closeHotspot(true);
    }
  });

  window.addEventListener('resize', function () {
    if (activeHotspot && popover && !popover.hidden) positionPopover(activeHotspot);
  }, { passive: true });

  var popScrollRaf = null;
  window.addEventListener('scroll', function () {
    if (popScrollRaf || !activeHotspot || !popover || popover.hidden) return;
    popScrollRaf = window.requestAnimationFrame(function () {
      popScrollRaf = null;
      if (activeHotspot && !popover.hidden) positionPopover(activeHotspot);
    });
  }, { passive: true });

  /* ---------- Stylized Magnetic Custom Cursor & Pull Physics (fine-pointer desktop >=960px only) */
  if (!reduce && fineMQ.matches) {
    var cursorEl = null;
    var cDot = null;
    var cRing = null;
    var cLabel = null;

    var curTX = -100;
    var curTY = -100;
    var curRX = -100;
    var curRY = -100;
    var curVisible = false;
    var curRaf = null;
    var lastCursorLabel = '';
    var lastCursorMedia = false;
    var lastPointerTarget = null;
    var magEls = $$('.hero-tab, .bar__toc, .partner-link');

    var ensureCursorEl = function () {
      if (cursorEl) return;
      cursorEl = document.createElement('div');
      cursorEl.className = 'cursor';
      cursorEl.setAttribute('aria-hidden', 'true');
      cursorEl.innerHTML =
        '<span class="cursor__dot"></span>' +
        '<span class="cursor__ring"><span class="cursor__label mono"></span></span>';
      document.body.appendChild(cursorEl);
      cDot = $('.cursor__dot', cursorEl);
      cRing = $('.cursor__ring', cursorEl);
      cLabel = $('.cursor__label', cursorEl);
    };

    var hideCursorImpl = function () {
      curVisible = false;
      doc.classList.remove('has-cursor');
      if (cursorEl) cursorEl.classList.remove('is-visible', 'is-pill', 'is-media');
      lastCursorLabel = '';
      lastCursorMedia = false;
      for (var i = 0; i < magEls.length; i++) {
        if (magEls[i]._magRaf) {
          window.cancelAnimationFrame(magEls[i]._magRaf);
          magEls[i]._magRaf = null;
        }
        magEls[i]._magHover = false;
        magEls[i]._magTX = 0;
        magEls[i]._magTY = 0;
        magEls[i].style.transform = '';
      }
    };
    hideCursor = hideCursorImpl;

    var curLastTime = 0;
    var renderCursor = function (now) {
      curRaf = null;
      if (!cursorEl || !curVisible) { curLastTime = 0; return; }
      var dt = curLastTime ? Math.min(0.05, Math.max(0.001, (now - curLastTime) / 1000)) : 1 / 60;
      curLastTime = now;
      var alpha = 1 - Math.exp(-10.5 * dt);
      curRX += (curTX - curRX) * alpha;
      curRY += (curTY - curRY) * alpha;

      cDot.style.transform =
        'translate3d(' + curTX.toFixed(1) + 'px,' + curTY.toFixed(1) + 'px,0) translate(-50%,-50%)';
      cRing.style.transform =
        'translate3d(' + curRX.toFixed(1) + 'px,' + curRY.toFixed(1) + 'px,0) translate(-50%,-50%)';

      if (curVisible && (Math.abs(curTX - curRX) >= 0.15 || Math.abs(curTY - curRY) >= 0.15)) {
        curRaf = window.requestAnimationFrame(renderCursor);
      }
    };

    var kickCursor = function () {
      if (!curRaf) curRaf = window.requestAnimationFrame(renderCursor);
    };

    var updateCursorLabel = function (target) {
      if (!cursorEl) return;
      if (pal && pal.open) {
        cursorEl.classList.remove('is-pill', 'is-media', 'is-visible');
        doc.classList.remove('has-cursor');
        return;
      }
      var hit = target && target.closest ? target.closest('[data-cursor]') : null;
      var mediaHit = !hit && target && target.closest ? target.closest('[data-cursor-mode="media"]') : null;
      var label = '';
      if (hit) {
        if (hit.classList.contains('expand-btn') && hit.getAttribute('aria-expanded') === 'true') {
          label = 'Згорнути';
        } else {
          label = hit.getAttribute('data-cursor') || '';
        }
      }
      if (label !== lastCursorLabel) {
        lastCursorLabel = label;
        cLabel.textContent = label;
        cursorEl.classList.toggle('is-pill', !!label);
      }
      var isMedia = !!mediaHit;
      if (isMedia !== lastCursorMedia) {
        lastCursorMedia = isMedia;
        cursorEl.classList.toggle('is-media', isMedia);
      }
    };

    refreshCursor = function () {
      if (!curVisible || !canUseCursor()) return;
      var hitEl = (curTX >= 0 && curTY >= 0 && document.elementFromPoint)
        ? document.elementFromPoint(curTX, curTY)
        : lastPointerTarget;
      updateCursorLabel(hitEl || lastPointerTarget);
    };

    var onCursorEnvChange = function () {
      if (!canUseCursor()) hideCursor();
    };
    if (deskMQ.addEventListener) deskMQ.addEventListener('change', onCursorEnvChange);
    else if (deskMQ.addListener) deskMQ.addListener(onCursorEnvChange);
    if (fineMQ.addEventListener) fineMQ.addEventListener('change', onCursorEnvChange);
    else if (fineMQ.addListener) fineMQ.addListener(onCursorEnvChange);

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !canUseCursor()) {
        if (curVisible) hideCursor();
        return;
      }
      ensureCursorEl();
      curTX = e.clientX;
      curTY = e.clientY;
      lastPointerTarget = e.target;
      if (!curVisible) {
        curRX = curTX;
        curRY = curTY;
        curVisible = true;
        cursorEl.classList.add('is-visible');
        doc.classList.add('has-cursor');
      }
      updateCursorLabel(e.target);
      kickCursor();
    }, { passive: true });

    doc.addEventListener('pointerleave', hideCursor);

    /* Magnetic pull physics (±6px damped translate3d) */
    var cursorScrollRaf = null;
    var invalidateMagRects = function () {
      for (var i = 0; i < magEls.length; i++) magEls[i]._magRect = null;
      if (curVisible && !cursorScrollRaf) {
        cursorScrollRaf = window.requestAnimationFrame(function () {
          cursorScrollRaf = null;
          refreshCursor();
        });
      }
    };
    window.addEventListener('scroll', invalidateMagRects, { passive: true });
    window.addEventListener('resize', invalidateMagRects, { passive: true });

    magEls.forEach(function (el) {
      el._magTX = 0;
      el._magTY = 0;
      el._magCX = 0;
      el._magCY = 0;
      el._magRaf = null;
      el._magHover = false;

      var stepMag = function () {
        el._magRaf = null;
        if (!canUseCursor()) {
          el._magCX = 0;
          el._magCY = 0;
          el.style.transform = '';
          return;
        }
        el._magCX += (el._magTX - el._magCX) * 0.22;
        el._magCY += (el._magTY - el._magCY) * 0.22;
        if (!el._magHover && Math.abs(el._magCX) < 0.05 && Math.abs(el._magCY) < 0.05) {
          el._magCX = 0;
          el._magCY = 0;
          el.style.transform = '';
          return;
        }
        el.style.transform =
          'translate3d(' + el._magCX.toFixed(2) + 'px,' + el._magCY.toFixed(2) + 'px,0)';
        if (el._magHover || Math.abs(el._magTX - el._magCX) >= 0.05 || Math.abs(el._magTY - el._magCY) >= 0.05) {
          el._magRaf = window.requestAnimationFrame(stepMag);
        }
      };

      el.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || !canUseCursor()) return;
        el._magRect = el.getBoundingClientRect();
        el._magHover = true;
      });

      el.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || !canUseCursor()) return;
        if (!el._magRect) el._magRect = el.getBoundingClientRect();
        var r = el._magRect;
        var dx = clamp((e.clientX - (r.left + r.width * 0.5)) / Math.max(1, r.width * 0.5), -1, 1);
        var dy = clamp((e.clientY - (r.top + r.height * 0.5)) / Math.max(1, r.height * 0.5), -1, 1);
        el._magTX = dx * 6;
        el._magTY = dy * 6;
        if (!el._magRaf) el._magRaf = window.requestAnimationFrame(stepMag);
      }, { passive: true });

      el.addEventListener('pointerleave', function () {
        el._magHover = false;
        el._magTX = 0;
        el._magTY = 0;
        if (!el._magRaf) el._magRaf = window.requestAnimationFrame(stepMag);
      });
    });
  }

  /* ---------- ⌘K Obsidian-Glass Command Palette */
  var palInput = $('.palette__input', pal);
  var palOpts = $$('[role="option"]', pal);
  var palGroups = $$('.palette__grp', pal);
  var palActive = -1;
  var lastPalTrigger = null;
  var palRestoringFocus = true;

  var visibleOpts = function () {
    return palOpts.filter(function (o) { return !o.hidden; });
  };

  var setPalActive = function (idx) {
    var list = visibleOpts();
    palOpts.forEach(function (o) {
      o.classList.remove('is-active');
      o.setAttribute('aria-selected', 'false');
    });
    if (!list.length) {
      palActive = -1;
      if (palInput) palInput.removeAttribute('aria-activedescendant');
      return;
    }
    palActive = (idx + list.length) % list.length;
    var activeOpt = list[palActive];
    activeOpt.classList.add('is-active');
    activeOpt.setAttribute('aria-selected', 'true');
    if (palInput && activeOpt.id) palInput.setAttribute('aria-activedescendant', activeOpt.id);
    activeOpt.scrollIntoView({ block: 'nearest' });
  };

  var filterPal = function (q) {
    q = q.trim().toLowerCase();
    palOpts.forEach(function (o) {
      o.hidden = !!q && o.textContent.toLowerCase().indexOf(q) === -1;
    });
    palGroups.forEach(function (grp) {
      var hasVisible = $$('[role="option"]', grp).some(function (o) { return !o.hidden; });
      grp.hidden = !hasVisible;
    });
    setPalActive(0);
  };

  var openPal = function () {
    if (!pal || pal.open) return;
    cancelSmoothScroll();
    lastPalTrigger = document.activeElement;
    palRestoringFocus = true;
    hideCursor();
    if (typeof pal.showModal === 'function') pal.showModal();
    else pal.setAttribute('open', '');
    if (palInput) {
      palInput.value = '';
      filterPal('');
      palInput.focus();
    }
    if (typeof window.gtag === 'function') window.gtag('event', 'palette_open');
  };

  var closePal = function (restoreFocus) {
    if (!pal || !pal.open) return;
    palRestoringFocus = restoreFocus !== false;
    if (typeof pal.close === 'function') pal.close();
    else {
      pal.removeAttribute('open');
      if (palRestoringFocus && lastPalTrigger && typeof lastPalTrigger.focus === 'function') {
        lastPalTrigger.focus();
      }
      lastPalTrigger = null;
    }
  };

  if (pal) {
    pal.addEventListener('close', function () {
      if (palRestoringFocus && lastPalTrigger && typeof lastPalTrigger.focus === 'function') {
        lastPalTrigger.focus();
      }
      lastPalTrigger = null;
      palRestoringFocus = true;
    });
  }

  var focusTargetHeading = function (container) {
    if (!container) return;
    var heading = $('h1, h2, h3, .eyebrow', container) || container;
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  };

  var choosePal = function (opt) {
    if (!opt) return;
    var sel = opt.getAttribute('data-target');
    var heroTarget = opt.getAttribute('data-hero-target');
    var qIdx = opt.getAttribute('data-q');
    closePal(false);
    cancelSmoothScroll();

    if (typeof window.gtag === 'function') window.gtag('event', 'palette_jump', { target: sel });

    if (heroTarget) {
      switchHero(heroTarget, { silent: false });
      if (qIdx !== null && decks[heroTarget]) {
        decks[heroTarget].openAndGo(+qIdx);
        return;
      }
      var heroPanel = panels.filter(function (p) { return p.getAttribute('data-hero-panel') === heroTarget; })[0];
      if (heroesSection) {
        heroesSection.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
      }
      focusTargetHeading(heroPanel || heroesSection);
      return;
    }

    var targetEl = $(sel);
    if (targetEl) {
      targetEl.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
      focusTargetHeading(targetEl);
    }
  };

  $$('[data-palette-open]').forEach(function (b) {
    b.addEventListener('click', openPal);
  });

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.code === 'KeyK' || e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л')) {
      e.preventDefault();
      if (pal && pal.open) closePal(true);
      else openPal();
    }
  });

  if (typeof reduceMQ.addEventListener === 'function') {
    reduceMQ.addEventListener('change', function (e) {
      reduce = !forceMotion && e.matches;
      if (reduce) {
        cancelSmoothScroll();
        hideCursor();
        clearCoverTransforms();
      }
    });
  }
  if (typeof fineMQ.addEventListener === 'function') {
    fineMQ.addEventListener('change', function () {
      if (!canUseCursor()) hideCursor();
      else refreshCursor();
    });
  }

  if (pal && palInput) {
    palInput.addEventListener('input', function () { filterPal(palInput.value); });
    palInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setPalActive(palActive + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setPalActive(palActive - 1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var list = visibleOpts();
        if (list[palActive]) choosePal(list[palActive]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closePal(true);
      }
    });

    palOpts.forEach(function (o) {
      o.addEventListener('click', function () { choosePal(o); });
      o.addEventListener('mousemove', function () {
        var list = visibleOpts();
        var k = list.indexOf(o);
        if (k > -1 && k !== palActive) setPalActive(k);
      });
    });

    pal.addEventListener('click', function (e) {
      if (e.target === pal) closePal(true);
    });
  }

  /* ---------- Deep-link Hash Support (e.g. #oksana-q5, #serhiy-q2, #panel-serhiy) */
  var handleHash = function (isInit) {
    var raw = window.location.hash;
    if (!raw || raw.length < 2) return;
    var id;
    try { id = decodeURIComponent(raw.slice(1)); } catch (e) { id = raw.slice(1); }
    var target = document.getElementById(id);
    if (!target) {
      if (/^(vadym|oksana|serhiy)$/.test(id)) {
        switchHero(id, { silent: true, scroll: true, noAnim: !!isInit });
      }
      return;
    }
    var panel = target.closest('[data-hero-panel]');
    if (panel) {
      var heroId = panel.getAttribute('data-hero-panel');
      switchHero(heroId, { silent: true, noAnim: !!isInit });
      var qaCard = target.classList && target.classList.contains('qa') ? target : target.closest('.qa');
      if (qaCard && decks[heroId]) {
        var deckEl = qaCard.closest('.deck');
        var deckCards = deckEl ? $$('.qa', deckEl) : [];
        var qIdx = deckCards.indexOf(qaCard);
        if (qIdx > -1) {
          decks[heroId].openAndGo(qIdx, { instant: !!isInit });
          return;
        }
      }
      var revRest = target.closest('.review__rest');
      if (revRest) {
        var rev = revRest.closest('.review');
        if (rev) {
          rev.classList.add('is-open');
          var revBtn = $('.review__toggle', rev);
          if (revBtn) revBtn.setAttribute('aria-expanded', 'true');
        }
      }
      cancelSmoothScroll();
      target.scrollIntoView({ block: 'start', behavior: (isInit || reduce) ? 'auto' : 'smooth' });
      focusTargetHeading(target);
    }
  };

  handleHash(true);
  if (window.location.hash) {
    window.requestAnimationFrame(function () { handleHash(true); });
  }
  window.addEventListener('hashchange', function () { handleHash(false); });

  /* ---------- Outbound link clicks: dev.ua logo, MTI, AMD */
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('[data-ga-event]');
    if (a && typeof window.gtag === 'function') {
      window.gtag('event', a.getAttribute('data-ga-event'), { link_url: a.href || '' });
    }
  });
})();
