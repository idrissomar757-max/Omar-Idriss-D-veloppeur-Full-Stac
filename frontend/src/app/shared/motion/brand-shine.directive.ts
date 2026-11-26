import { Directive, ElementRef, NgZone, effect, inject, input } from '@angular/core';
import { MotionService } from '../../core/motion/motion.service';

/** Run the logo's CSS reflection only while the artwork can be seen. */
@Directive({ selector: '[appBrandShine]' })
export class BrandShineDirective {
  readonly appBrandShine = input(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly zone = inject(NgZone);

  constructor() {
    effect((onCleanup) => {
      if (!this.appBrandShine() || !this.motion.enabled()) return;
      const events = new AbortController();
      let visible = false;
      const update = () => this.host.classList.toggle('is-shining', visible && !document.hidden);
      const observer = this.zone.runOutsideAngular(() => {
        const observer = new IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
            update();
          },
          { threshold: 0.1 },
        );
        observer.observe(this.host);
        document.addEventListener('visibilitychange', update, { signal: events.signal });
        return observer;
      });
      onCleanup(() => {
        events.abort();
        observer.disconnect();
        this.host.classList.remove('is-shining');
      });
    });
  }
}
