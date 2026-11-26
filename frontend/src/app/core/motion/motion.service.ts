import { ViewportScroller, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  NgZone,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, Scroll } from '@angular/router';

type MotionRuntime = typeof import('./motion-runtime');
type SmoothScroller = ReturnType<MotionRuntime['createSmoothScroller']>;

@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly router = inject(Router);
  private readonly viewport = inject(ViewportScroller);
  private readonly zone = inject(NgZone);
  private runtimePromise?: Promise<MotionRuntime>;
  private scroller?: SmoothScroller;
  private locks = 0;
  private refreshFrame = 0;
  private routeFrame = 0;
  private runtimeReady = false;
  private animateAnchor = false;
  private focusAnchor?: HTMLElement;
  private pendingScroll?: { event: Scroll; animate: boolean; focus?: HTMLElement };

  readonly reducedMotion = signal(true);
  readonly finePointer = signal(false);
  // Decorative effects keep their system preference. Scrolling starts automatically.
  readonly enabled = computed(() => !this.reducedMotion());

  constructor() {
    if (!this.browser) return;
    this.viewport.setHistoryScrollRestoration('manual');
    this.viewport.setOffset(() => [
      0,
      (document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 0) + 24,
    ]);
    const events = new AbortController();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const pointer = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    this.reducedMotion.set(reduced?.matches ?? true);
    this.finePointer.set(pointer?.matches ?? false);
    reduced?.addEventListener('change', () => this.reducedMotion.set(reduced.matches), {
      signal: events.signal,
    });
    pointer?.addEventListener('change', () => this.finePointer.set(pointer.matches), {
      signal: events.signal,
    });

    effect(() => {
      document.documentElement.dataset['motion'] = this.enabled() ? 'active' : 'reduced';
    });
    document.documentElement.dataset['scrollEngine'] = 'native';
    effect(() => {
      void this.loadRuntime()
        .then((runtime) => {
          if (this.destroyRef.destroyed) return;
          this.scroller = this.zone.runOutsideAngular(() => runtime.createSmoothScroller());
          if (this.locks) this.scroller.lenis.stop();
          document.documentElement.dataset['scrollEngine'] = 'lenis';
          this.refresh();
        })
        .catch(() => {
          /* Native scrolling remains available if the enhancement cannot load. */
        })
        .finally(() => {
          if (this.destroyRef.destroyed) return;
          this.runtimeReady = true;
          this.scheduleRouteScroll();
        });
    });

    this.zone.runOutsideAngular(() =>
      document.addEventListener('click', (event) => this.onAnchorClick(event), {
        signal: events.signal,
      }),
    );

    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.pendingScroll = undefined;
        cancelAnimationFrame(this.routeFrame);
        this.scroller?.cancel();
        if (event.navigationTrigger !== 'imperative') {
          this.animateAnchor = false;
          this.focusAnchor = undefined;
        }
      }
      if (event instanceof Scroll) {
        this.pendingScroll = {
          event,
          animate: this.animateAnchor,
          focus: this.focusAnchor,
        };
        this.animateAnchor = false;
        this.focusAnchor = undefined;
        this.scheduleRouteScroll();
      }
    });
    this.destroyRef.onDestroy(() => {
      events.abort();
      cancelAnimationFrame(this.refreshFrame);
      cancelAnimationFrame(this.routeFrame);
      this.scroller?.destroy();
      delete document.documentElement.dataset['motion'];
      delete document.documentElement.dataset['scrollEngine'];
    });
  }

  loadRuntime(): Promise<MotionRuntime> {
    return (this.runtimePromise ??= import('./motion-runtime'));
  }

  scrollTo(target: number | HTMLElement, immediate = false): void {
    if (this.scroller) this.scroller.scrollTo(target, immediate);
    else {
      const top =
        typeof target === 'number'
          ? target
          : target.getBoundingClientRect().top +
            window.scrollY -
            (document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 0) -
            24;
      window.scrollTo({ top, behavior: 'instant' });
    }
  }

  lockScroll(): () => void {
    this.locks++;
    this.scroller?.lenis.stop();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.locks = Math.max(0, this.locks - 1);
      if (!this.locks) this.scroller?.lenis.start();
    };
  }

  refresh(): void {
    if (!this.browser) return;
    cancelAnimationFrame(this.refreshFrame);
    this.refreshFrame = requestAnimationFrame(() => this.scroller?.refresh());
  }

  private onAnchorClick(event: MouseEvent): void {
    if (
      event.defaultPrevented ||
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link =
      event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (
      url.origin !== location.origin ||
      url.pathname !== location.pathname ||
      url.search !== location.search ||
      !url.hash
    )
      return;
    let target: HTMLElement | null;
    try {
      target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    } catch {
      return;
    }
    if (!target) return;
    event.preventDefault();
    const skip = link.classList.contains('skip-link');
    this.animateAnchor = !skip;
    this.focusAnchor = skip ? target : undefined;
    // Give every anchor its own router navigation ID for correct Back/Forward restoration.
    void this.zone.run(() => this.router.navigateByUrl(url.pathname + url.search + url.hash));
  }

  private scheduleRouteScroll(): void {
    cancelAnimationFrame(this.routeFrame);
    this.routeFrame = requestAnimationFrame(() => {
      if (!this.runtimeReady || !this.pendingScroll) return;
      const { event, animate, focus } = this.pendingScroll;
      this.pendingScroll = undefined;
      const target = event.position
        ? event.position[1]
        : event.anchor === 'top'
          ? 0
          : event.anchor
            ? document.getElementById(event.anchor)
            : 0;
      if (target === null) return;
      this.scrollTo(target, !!event.position || !animate);
      focus?.focus({ preventScroll: true });
      this.refresh();
    });
  }
}
