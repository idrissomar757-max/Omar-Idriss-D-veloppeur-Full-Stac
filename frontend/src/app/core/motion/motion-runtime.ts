import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

export { gsap, ScrollTrigger, SplitText };

export function createSmoothScroller() {
  const events = new AbortController();
  let destroyed = false;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  const lenis = new Lenis({
    lerp: 0.085,
    autoRaf: false,
    smoothWheel: true,
    syncTouch: false,
    // Automatic inertia is requested independently of decorative motion effects.
    respectReducedMotion: false,
    anchors: false,
    prevent: (node) => !!node.closest('dialog, textarea, [data-lenis-prevent]'),
  });
  const tick = (time: number) => {
    if (!document.hidden) lenis.raf(time * 1000);
  };
  lenis.on('scroll', ScrollTrigger.update);
  // Advance scroll before GSAP renders scroll-linked tweens on this same frame.
  gsap.ticker.add(tick, false, true);
  gsap.ticker.lagSmoothing(0);

  const cancel = () => {
    lenis.scrollTo(lenis.actualScroll, { immediate: true, force: true });
  };
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key))
        return;
      const target = event.target instanceof Element ? event.target : null;
      if (
        target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')
      )
        return;
      if (
        event.key === ' ' &&
        target?.closest('button, a, summary, [role="button"], [role="switch"]')
      )
        return;
      // Native keyboard scrolling must take over from pending wheel momentum.
      if (lenis.isScrolling === 'smooth') cancel();
    },
    { signal: events.signal },
  );

  const scrollTo = (target: number | HTMLElement, immediate = false) => {
    lenis.resize();
    const header = document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 0;
    // Numeric coordinates avoid applying CSS scroll-padding a second time.
    const position =
      typeof target === 'number'
        ? target
        : target.getBoundingClientRect().top + lenis.actualScroll - header - 24;
    lenis.scrollTo(position, { immediate });
  };
  const refresh = () => {
    if (destroyed) return;
    lenis.resize();
    ScrollTrigger.refresh();
  };
  const resizeObserver = new ResizeObserver(() => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refresh, 100);
  });
  resizeObserver.observe(document.body);

  return {
    lenis,
    scrollTo,
    cancel,
    refresh,
    destroy() {
      destroyed = true;
      events.abort();
      resizeObserver.disconnect();
      clearTimeout(refreshTimer);
      gsap.ticker.remove(tick);
      lenis.destroy();
    },
  };
}
