import { DestroyRef, Directive, ElementRef, NgZone, effect, inject, input } from '@angular/core';
import { MotionService } from '../../core/motion/motion.service';

@Directive({ selector: '[appScrollScene]' })
export class ScrollSceneDirective {
  readonly appScrollScene = input.required<'portrait' | 'project' | 'contact'>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect((onCleanup) => {
      const kind = this.appScrollScene();
      if (!this.motion.enabled()) return;
      let cancelled = false;
      let dispose = () => {};
      void this.motion
        .loadRuntime()
        .then(({ gsap }) => {
          if (cancelled || this.destroyRef.destroyed) return;
          dispose = this.zone.runOutsideAngular(() => {
            const host = this.host;
            const events = new AbortController();
            const context = gsap.context(() => {
              if (kind === 'portrait') {
                const image = host.querySelector('img');
                if (!image) return;
                const media = gsap.matchMedia();
                media.add('(min-width: 769px)', () => {
                  gsap.fromTo(
                    image,
                    { y: 18, scale: 1.08 },
                    {
                      y: -18,
                      scale: 1.04,
                      ease: 'none',
                      scrollTrigger: {
                        trigger: host,
                        start: 'top bottom',
                        end: 'bottom top',
                        scrub: 0.7,
                      },
                    },
                  );
                });
                return;
              }
              if (kind === 'contact') {
                gsap.fromTo(
                  host,
                  { '--contact-line': 0 },
                  {
                    '--contact-line': 1,
                    ease: 'none',
                    scrollTrigger: { trigger: host, start: 'top 90%', end: 'top 45%', scrub: 0.5 },
                  },
                );
                return;
              }
              const reveal = gsap.fromTo(
                host,
                {
                  clipPath: 'inset(7% 3% 7% 3% round 10px)',
                },
                {
                  clipPath: 'inset(0% 0% 0% 0% round 0px)',
                  duration: 0.85,
                  ease: 'power3.out',
                  scrollTrigger: { trigger: host, start: 'top 92%', once: true },
                },
              );
              const finish = () => {
                reveal.progress(1);
                host.style.removeProperty('clip-path');
              };
              reveal.eventCallback('onComplete', finish);
              const card = host.closest('article') ?? host;
              card.addEventListener('focusin', finish, { signal: events.signal });
              if (card.contains(document.activeElement)) finish();
            }, host);
            return () => {
              events.abort();
              context.revert();
            };
          });
          this.motion.refresh();
        })
        .catch(() => {
          // Images and contact content are visible before the optional enhancement.
        });
      onCleanup(() => {
        cancelled = true;
        dispose();
      });
    });
  }
}
