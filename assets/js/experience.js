(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fire = (originX = 0.5, originY = 0.32, count = 90) => {
    if (prefersReduced || typeof window.confetti !== 'function') return;
    const base = { origin: { x: originX, y: originY }, zIndex: 40, disableForReducedMotion: true };
    window.confetti({ ...base, particleCount: count, spread: 76, startVelocity: 42, gravity: 0.92, scalar: 0.95, ticks: 210, colors: ['#ffd98a','#ff8fb5','#f8d9ff','#ffffff','#e7a66c'] });
    window.setTimeout(() => window.confetti({ ...base, particleCount: Math.round(count * .45), spread: 115, startVelocity: 26, gravity: 1.05, scalar: .75, ticks: 170, colors: ['#ffd98a','#ff8fb5','#ffffff'] }), 180);
  };
  const animateIn = (target, vars = {}) => {
    if (!target || prefersReduced || !window.gsap) return;
    window.gsap.fromTo(target, { autoAlpha: 0, y: 24, ...vars.from }, { autoAlpha: 1, y: 0, duration: vars.duration || .85, ease: 'power3.out', delay: vars.delay || 0, clearProps: 'transform' });
  };
  const prepareStory = () => {
    const main = $('#main');
    if (!main || main.dataset.prepared === 'true') return;
    main.dataset.prepared = 'true';
    main.classList.add('story-shell');
    const content = document.createElement('div');
    content.className = 'story-content';
    while (main.firstChild) content.appendChild(main.firstChild);
    content.querySelectorAll('figure img').forEach((img, index) => {
      if (!img.getAttribute('src')?.trim()) {
        const placeholder = document.createElement('div');
        placeholder.className = 'memory-art memory-art-' + ((index % 5) + 1);
        placeholder.setAttribute('role', 'img');
        placeholder.setAttribute('aria-label', 'مساحة لصورة من ذكرياتنا');
        placeholder.innerHTML = '<span class="memory-art-symbol">♡</span><span class="memory-art-caption">A MEMORY TO KEEP</span>';
        img.replaceWith(placeholder);
      }
    });

    const topbar = document.createElement('header');
    topbar.className = 'story-topbar';
    topbar.innerHTML = '<div class="brand-lockup"><span class="brand-seal">♡</span><span><span class="brand-name">OUR LITTLE WORLD</span><span class="brand-sub">ABDALLAH × SALMA</span></span></div><span class="story-status">A PRIVATE PLACE FOR US</span>';

    const hero = document.createElement('section');
    hero.className = 'story-hero';
    hero.innerHTML = '<div class="eyebrow">26 DECEMBER 2026 · CHAPTER ONE</div><h1>كل سنة وإنتي طيبة يا سلمى</h1><p>أول سنة نبدأها سوا… واللي جاي أحلى ❤️</p><span class="story-date">✦ MADE WITH LOVE · 2027 ✦</span><span class="story-scroll-hint">الحكاية لسه في أولها <span>↓</span></span>';

    const footer = document.createElement('footer');
    footer.className = 'story-footer';
    footer.innerHTML = 'A LITTLE PLACE, MADE WITH A LOT OF LOVE<strong>من عبدالله… لسلومتي ❤️</strong>';

    main.replaceChildren(topbar, hero, content, footer);
    const book = $('#book', main);
    if (book) book.id = 'book';
    if (window.gsap && !prefersReduced) {
      window.gsap.fromTo([topbar, hero], { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 1, stagger: .13, ease: 'power3.out' });
    }
  };
  const revealSections = () => {
    const sections = [...document.querySelectorAll('#main .story-content > section')];
    if (prefersReduced || !('IntersectionObserver' in window)) {
      sections.forEach(section => section.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const section = entry.target;
        if (window.gsap) window.gsap.fromTo(section, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: .8, ease: 'power3.out', clearProps: 'transform' });
        else section.classList.add('is-visible');
        obs.unobserve(section);
      });
    }, { threshold: .08, rootMargin: '0px 0px -8% 0px' });
    sections.forEach(section => observer.observe(section));
  };
  const pulseError = () => {
    const card = $('.portal-card');
    if (card && window.gsap && !prefersReduced) window.gsap.fromTo(card, { x: -7 }, { x: 0, duration: .38, ease: 'elastic.out(1, .35)', clearProps: 'x' });
  };
  const heartAt = (x, y) => {
    const heart = document.createElement('span');
    heart.className = 'heart-float';
    heart.textContent = Math.random() > .45 ? '♥' : '✦';
    heart.style.left = (x - 8) + 'px';
    heart.style.top = (y - 10) + 'px';
    heart.style.fontSize = (14 + Math.random() * 12) + 'px';
    document.body.appendChild(heart);
    window.setTimeout(() => heart.remove(), 1400);
  };
  document.addEventListener('DOMContentLoaded', () => {
    const gate = $('#gate');
    const input = $('#pw');
    const button = $('#go');
    if (window.gsap && !prefersReduced && gate) {
      window.gsap.fromTo('.gate-topbar', { autoAlpha: 0, y: -14 }, { autoAlpha: 1, y: 0, duration: .8, ease: 'power2.out' });
      window.gsap.fromTo('.gate-copy > *', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .9, stagger: .11, delay: .12, ease: 'power3.out' });
      window.gsap.fromTo('.gate-card-wrap', { autoAlpha: 0, y: 30, rotate: -2 }, { autoAlpha: 1, y: 0, rotate: 0, duration: 1, delay: .23, ease: 'power3.out' });
      window.gsap.to('.portal-icon', { y: -6, rotate: 3, repeat: -1, yoyo: true, duration: 2.6, ease: 'sine.inOut' });
    }
    input?.addEventListener('keydown', event => {
      if (event.key === 'Enter') button?.click();
    });
    button?.addEventListener('click', () => {
      window.setTimeout(() => {
        if ($('#err')?.textContent.trim()) pulseError();
      }, 80);
    });
    document.addEventListener('pointerdown', event => {
      if (event.target.closest('button, a, input')) return;
      heartAt(event.clientX, event.clientY);
    }, { passive: true });
  });
  window.addEventListener('mygirl:authenticated', () => {
    document.body.classList.add('is-authenticated');
    const wait = $('#wait');
    if (wait && !wait.hidden) animateIn($('.wait-stage'), { duration: 1.1 });
    fire(.5, .38, 48);
  });
  window.addEventListener('mygirl:revealed', () => {
    document.body.classList.remove('is-authenticated');
    prepareStory();
    revealSections();
    window.setTimeout(() => fire(.5, .3, 150), 350);
    const music = $('#mu');
    if (music) {
      music.setAttribute('aria-label', 'تشغيل أو إيقاف الموسيقى');
      music.setAttribute('title', 'الموسيقى');
    }
  });
})();