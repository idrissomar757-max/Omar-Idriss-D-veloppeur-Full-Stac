import { DestroyRef, Directive, ElementRef, NgZone, effect, inject } from '@angular/core';
import { MotionService } from '../../core/motion/motion.service';

type LiquidController = NonNullable<
  ReturnType<(typeof import('../../core/motion/liquid-image'))['createLiquidImage']>
>;

@Directive({ selector: '[appLiquidImage]' })
export class LiquidImageDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect((onCleanup) => {
      if (!this.motion.enabled() || !this.motion.finePointer()) return;
      const dispose = this.zone.runOutsideAngular(() => this.listen());
      onCleanup(dispose);
    });
  }

  private listen(): () => void {
    const image = this.host.querySelector('img');
    if (!image) return () => {};
    const card = this.host.closest<HTMLElement>('.project-card') ?? this.host;
    const events = new AbortController();
    let controller: LiquidController | null = null;
    let pending = false;
    let failed = false;
    let inside = false;
    let latestPointer: PointerEvent | undefined;
    let generation = 0;
    const enter = async (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || failed) return;
      latestPointer = event;
      inside = true;
      if (controller) {
        controller.enter(event);
        return;
      }
      if (pending) return;
      pending = true;
      const currentGeneration = generation;
      try {
        const [graphics, runtime] = await Promise.all([
          import('../../core/motion/liquid-image'),
          this.motion.loadRuntime(),
          image.decode(),
        ]);
        if (
          events.signal.aborted ||
          this.destroyRef.destroyed ||
          currentGeneration !== generation ||
          !inside
        )
          return;
        controller = graphics.createLiquidImage(this.host, image, runtime.gsap.ticker);
        if (controller) controller.enter(latestPointer ?? event);
        else failed = true;
      } catch {
        controller?.destroy();
        controller = null;
        failed = true;
      } finally {
        pending = false;
      }
    };
    card.addEventListener(
      'pointerenter',
      (event) => {
        void enter(event);
      },
      { signal: events.signal, passive: true },
    );
    card.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse') return;
        latestPointer = event;
        if (!inside) return;
        if (controller) controller.move(event);
        else if (inside) void enter(event);
      },
      { signal: events.signal, passive: true },
    );
    card.addEventListener(
      'pointerleave',
      () => {
        inside = false;
        controller?.leave();
      },
      { signal: events.signal, passive: true },
    );
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) {
          inside = false;
          controller?.stop();
        }
      },
      { signal: events.signal },
    );
    const observer = new IntersectionObserver((entries) => {
      if (!entries[0]?.isIntersecting) {
        inside = false;
        controller?.stop();
      }
    });
    observer.observe(this.host);
    const sourceObserver = new MutationObserver(() => {
      generation++;
      controller?.destroy();
      controller = null;
      failed = false;
    });
    sourceObserver.observe(image, { attributes: true, attributeFilter: ['src'] });
    return () => {
      generation++;
      events.abort();
      observer.disconnect();
      sourceObserver.disconnect();
      controller?.destroy();
    };
  }
}
