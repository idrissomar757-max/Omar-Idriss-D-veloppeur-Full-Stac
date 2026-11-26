import { DestroyRef, Directive, ElementRef, NgZone, effect, inject, input } from '@angular/core';
import { MotionService } from '../../core/motion/motion.service';

type Runtime = typeof import('../../core/motion/motion-runtime');

@Directive({ selector: '[appServiceReveal]' })
export class ServiceRevealDirective {
  readonly appServiceReveal = input(0);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect((onCleanup) => {
      if (!this.motion.enabled()) return;
      const delay = Math.min(0.2, this.appServiceReveal() * 0.1);
      let cancelled = false;
      let dispose = () => {};
      void this.motion
        .loadRuntime()
        .then((runtime) => {
          if (cancelled || this.destroyRef.destroyed) return;
          dispose = this.zone.runOutsideAngular(() => this.mount(runtime, delay));
        })
        .catch(() => {
          /* The original offer and contact link remain visible. */
        });
      onCleanup(() => {
        cancelled = true;
        dispose();
      });
    });
  }

  private mount({ gsap }: Runtime, delay: number): () => void {
    const host = this.host;
    const shapes = [...host.querySelectorAll<SVGGeometryElement>('.service-icon > *')];
    const contents = [...host.querySelectorAll('.service-content > *')];
    if (!shapes.length || !contents.length) return () => {};
    const lengths = shapes.map((shape) => shape.getTotalLength());
    const events = new AbortController();
    const context = gsap.context(() => {
      gsap.fromTo(
        host,
        { '--service-progress': 0 },
        {
          '--service-progress': 1,
          ease: 'none',
          scrollTrigger: {
            trigger: host,
            start: 'top 88%',
            end: 'top 42%',
            scrub: 0.35,
          },
        },
      );
      shapes.forEach((shape, index) =>
        gsap.set(shape, {
          strokeDasharray: lengths[index],
          strokeDashoffset: lengths[index],
        }),
      );
      gsap.set(contents, { opacity: 0, y: 16 });
      const timeline = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: {
          trigger: host,
          start: 'top 90%',
          end: 'bottom top',
          toggleActions: 'restart complete restart complete',
          onToggle: (trigger) => {
            if (trigger.isActive && host.contains(document.activeElement)) {
              trigger.animation?.progress(1).pause();
            }
          },
        },
      });
      shapes.forEach((shape, index) => {
        timeline.fromTo(
          shape,
          { strokeDashoffset: lengths[index] },
          {
            strokeDashoffset: 0,
            duration: 0.65,
            autoRound: false,
          },
          delay + index * 0.06,
        );
      });
      timeline.fromTo(
        contents,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.07,
          duration: 0.52,
        },
        delay + 0.12,
      );
      host.addEventListener('focusin', () => timeline.progress(1).pause(), {
        signal: events.signal,
      });
      if (host.contains(document.activeElement)) timeline.progress(1).pause();
    }, host);
    this.motion.refresh();
    return () => {
      events.abort();
      context.revert();
    };
  }
}
