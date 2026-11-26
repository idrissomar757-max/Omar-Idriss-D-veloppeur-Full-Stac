type Runtime = typeof import('../../core/motion/motion-runtime');
export interface ExperienceController {
  destroy(): void;
}

export function mountExperienceMotion(
  { gsap }: Runtime,
  root: HTMLElement,
  active: (index: number) => void,
  refresh: () => void,
): ExperienceController {
  const track = root.querySelector<HTMLElement>('.journey-track')!;
  const viewport = root.querySelector<HTMLElement>('.journey-viewport')!;
  const entries = [...root.querySelectorAll<HTMLElement>('.journey-entry')];
  const articles = entries.map((entry) => entry.querySelector<HTMLElement>('.journey-details')!);
  const events = new AbortController();
  let finishFocus = (_index: number) => {};
  const header = () =>
    (document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 88) + 20;
  const updateHeader = () => root.style.setProperty('--journey-header', `${header()}px`);
  window.addEventListener('resize', updateHeader, { signal: events.signal, passive: true });
  updateHeader();
  const media = gsap.matchMedia();
  media.add({ desktop: '(min-width: 1101px) and (min-height: 700px)', all: 'all' }, (context) => {
    const horizontal = context.conditions?.['desktop'] && entries.length > 1;
    const rtl = getComputedStyle(root).direction === 'rtl';
    let disposePlayback = () => {};
    if (horizontal) {
      root.classList.add('is-horizontal');
      const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
      const scope = new AbortController();
      let index = 0;
      let inView = false;
      let hovering = false;
      let focused = false;
      let waiting: ReturnType<typeof gsap.to> | undefined;
      let moving: ReturnType<typeof gsap.timeline> | undefined;
      const progress = () => index / (entries.length - 1);
      const position = () => (rtl ? 1 : -1) * distance() * progress();
      const canPlay = () => inView && !document.hidden && !hovering && !focused;
      const syncPlayback = () => {
        const playing = canPlay();
        waiting?.paused(!playing);
        moving?.paused(!playing);
        root.dataset['playback'] = playing ? 'playing' : 'paused';
      };
      const waitForNext = () => {
        waiting = gsap.delayedCall(4, advance).paused(!canPlay());
      };
      function advance() {
        waiting = undefined;
        index = (index + 1) % entries.length;
        active(index);
        moving = gsap.timeline({
          paused: !canPlay(),
          onComplete: () => {
            moving = undefined;
            waitForNext();
          },
        });
        moving.to(track, { x: position(), duration: 0.8, ease: 'power3.inOut' });
        moving.to(
          root,
          { '--journey-progress': progress(), duration: 0.8, ease: 'power3.inOut' },
          0,
        );
      }
      const resetPosition = () => {
        waiting?.kill();
        moving?.kill();
        moving = undefined;
        gsap.set(track, { x: position() });
        gsap.set(root, { '--journey-progress': progress() });
        waitForNext();
      };
      const visibility = new IntersectionObserver(
        ([record]) => {
          inView = record.intersectionRatio >= 0.6;
          syncPlayback();
        },
        { threshold: [0, 0.6, 1] },
      );
      visibility.observe(root);
      document.addEventListener('visibilitychange', syncPlayback, { signal: scope.signal });
      for (const article of articles) {
        article.addEventListener(
          'pointerenter',
          () => {
            hovering = true;
            syncPlayback();
          },
          { signal: scope.signal },
        );
        article.addEventListener(
          'pointerleave',
          () => {
            hovering = false;
            syncPlayback();
          },
          { signal: scope.signal },
        );
      }
      root.addEventListener(
        'focusout',
        () => {
          queueMicrotask(() => {
            if (scope.signal.aborted) return;
            focused = !!root.querySelector('.journey-details:focus-within');
            syncPlayback();
          });
        },
        { signal: scope.signal },
      );
      const resize = new ResizeObserver(resetPosition);
      resize.observe(viewport);
      active(index);
      resetPosition();
      const entrance = gsap.fromTo(
        articles,
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: root,
            start: 'top 92%',
            toggleActions: 'restart complete restart complete',
            end: 'bottom top',
          },
        },
      );
      finishFocus = (index) => {
        entrance.progress(1).pause();
        focused = true;
        setFocusedIndex(index);
      };
      function setFocusedIndex(next: number) {
        index = next;
        active(index);
        resetPosition();
        syncPlayback();
      }
      disposePlayback = () => {
        scope.abort();
        visibility.disconnect();
        resize.disconnect();
        waiting?.kill();
        moving?.kill();
        delete root.dataset['playback'];
      };
    } else {
      gsap.fromTo(
        root,
        { '--journey-progress': 0 },
        {
          '--journey-progress': 1,
          ease: 'none',
          scrollTrigger: {
            trigger: track,
            start: 'top 45%',
            end: 'bottom 60%',
            scrub: 0.3,
            onUpdate: () => {
              const nearest = entries
                .map((entry, index) => ({
                  index,
                  distance: Math.abs(entry.getBoundingClientRect().top - innerHeight * 0.4),
                }))
                .sort((a, b) => a.distance - b.distance)[0];
              if (nearest) active(nearest.index);
            },
          },
        },
      );
      const reveals = articles.map((article, index) =>
        gsap.fromTo(
          article,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: entries[index],
              start: 'top 92%',
              end: 'bottom top',
              toggleActions: 'restart complete restart complete',
              onToggle: (trigger) => {
                if (trigger.isActive && article.contains(document.activeElement))
                  trigger.animation?.progress(1).pause();
              },
            },
          },
        ),
      );
      finishFocus = (index) => {
        reveals[index]?.progress(1).pause();
      };
    }
    gsap.fromTo(
      root.querySelector('.journey-constellation'),
      { y: 24 },
      {
        y: -24,
        ease: 'none',
        scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: 1 },
      },
    );
    refresh();
    return () => {
      disposePlayback();
      root.classList.remove('is-horizontal');
      root.style.removeProperty('--journey-progress');
      finishFocus = () => {};
    };
  });
  root.addEventListener(
    'focusin',
    (event) => {
      const entry = (event.target as Element).closest<HTMLElement>('.journey-entry');
      if (entry) finishFocus(entries.indexOf(entry));
    },
    { signal: events.signal },
  );
  return {
    destroy() {
      events.abort();
      media.revert();
      root.classList.remove('is-horizontal');
      root.style.removeProperty('--journey-progress');
      root.style.removeProperty('--journey-header');
    },
  };
}
