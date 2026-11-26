import { DestroyRef, Directive, ElementRef, NgZone, effect, inject, input } from '@angular/core';
import { MotionService } from '../../core/motion/motion.service';

type Runtime = typeof import('../../core/motion/motion-runtime');

@Directive({ selector: '[appKineticTitle]' })
export class KineticTitleDirective {
  readonly appKineticTitle = input<'hero' | 'section'>('section');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect((onCleanup) => {
      if (!this.motion.enabled()) return;
      const kind = this.appKineticTitle();
      let cancelled = false;
      let dispose = () => {};
      void this.motion
        .loadRuntime()
        .then((runtime) => {
          if (cancelled || this.destroyRef.destroyed) return;
          dispose = this.zone.runOutsideAngular(() => this.mount(runtime, kind));
        })
        .catch(() => {
          /* The original heading remains visible and readable. */
        });
      onCleanup(() => {
        cancelled = true;
        dispose();
      });
    });
  }

  private mount(runtime: Runtime, kind: 'hero' | 'section'): () => void {
    const host = this.host;
    const source = document.createElement('span');
    source.className = 'kinetic-source';
    // Move, never replace, Angular's original nodes: translations keep updating.
    while (host.firstChild) source.appendChild(host.firstChild);
    host.appendChild(source);
    host.classList.add('kinetic-title');
    let visual: HTMLElement | undefined;
    let split: InstanceType<Runtime['SplitText']> | undefined;
    let context: ReturnType<Runtime['gsap']['context']> | undefined;
    let frame = 0;
    let disposed = false;
    let width = host.getBoundingClientRect().width;

    const clearVisual = () => {
      context?.revert();
      split?.revert();
      visual?.remove();
      context = undefined;
      split = undefined;
      visual = undefined;
      host.classList.remove('kinetic-ready');
    };
    const build = () => {
      if (disposed) return;
      clearVisual();
      try {
        visual = source.cloneNode(true) as HTMLElement;
        visual.className = 'kinetic-visual';
        visual.setAttribute('aria-hidden', 'true');
        visual.inert = true;
        host.appendChild(visual);
        // Preserve Arabic joining, while Latin names still animate by character in RTL UIs.
        const joinedScript = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/u.test(
          source.textContent ?? '',
        );
        split = runtime.SplitText.create(visual, {
          type: joinedScript ? 'words' : 'words,chars',
          wordsClass: 'kinetic-word',
          charsClass: 'kinetic-char',
          aria: 'none',
        });
        const letters = joinedScript ? split.words : split.chars;
        const stagger = {
          amount: Math.min(0.28, Math.max(0, letters.length - 1) * 0.028),
          from: joinedScript ? ('end' as const) : ('start' as const),
        };
        context = runtime.gsap.context(() => {
          // Staggered fromTo start states must restore hidden letters on every replay.
          runtime.gsap.set(letters, { opacity: 0 });
          const releaseLayers = () => runtime.gsap.set(letters, { clearProps: 'willChange' });
          const timeline = runtime.gsap.timeline({
            onStart: () => runtime.gsap.set(letters, { willChange: 'transform, opacity' }),
            onComplete: releaseLayers,
            onReverseComplete: releaseLayers,
            scrollTrigger: {
              trigger: host,
              start: kind === 'hero' ? 'top 95%' : 'top 92%',
              end: () =>
                `bottom ${(document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 0) + 24}px`,
              toggleActions: 'restart none restart reset',
            },
          });
          timeline.fromTo(
            letters,
            {
              rotationX: 90,
              yPercent: 55,
              scaleX: 0.96,
              scaleY: 1.16,
              skewX: -3,
              transformOrigin: '50% 100%',
            },
            {
              rotationX: 0,
              yPercent: 0,
              scaleX: 1,
              scaleY: 1,
              skewX: 0,
              duration: kind === 'hero' ? 1.05 : 0.95,
              stagger,
              ease: 'elastic.out(1, 0.7)',
            },
            0,
          );
          // Keep opacity monotonic while geometry overshoots and settles.
          timeline.fromTo(
            letters,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.32,
              stagger,
              ease: 'power2.out',
            },
            0,
          );
        }, host);
        host.classList.add('kinetic-ready');
        this.motion.refresh();
      } catch {
        clearVisual();
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(build);
    };
    const textObserver = new MutationObserver(schedule);
    textObserver.observe(source, { subtree: true, characterData: true, childList: true });
    const directionObserver = new MutationObserver(schedule);
    directionObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['dir'],
    });
    const resizeObserver = new ResizeObserver(() => {
      const nextWidth = host.getBoundingClientRect().width;
      if (Math.abs(nextWidth - width) < 1) return;
      width = nextWidth;
      schedule();
    });
    resizeObserver.observe(host);
    build();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      textObserver.disconnect();
      directionObserver.disconnect();
      resizeObserver.disconnect();
      clearVisual();
      host.classList.remove('kinetic-title');
      while (source.firstChild) host.insertBefore(source.firstChild, source);
      source.remove();
    };
  }
}
