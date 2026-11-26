import { DestroyRef, Directive, ElementRef, NgZone, effect, inject } from '@angular/core';
import { MotionService } from '../../core/motion/motion.service';

type Runtime = typeof import('../../core/motion/motion-runtime');

@Directive({ selector: '[appRadarReveal]' })
export class RadarRevealDirective {
  private readonly host = inject<ElementRef<SVGSVGElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect((onCleanup) => {
      if (!this.motion.enabled()) return;
      let cancelled = false;
      let dispose = () => {};
      void this.motion
        .loadRuntime()
        .then((runtime) => {
          if (cancelled || this.destroyRef.destroyed) return;
          dispose = this.zone.runOutsideAngular(() => this.mount(runtime));
        })
        .catch(() => {
          /* The complete, accessible chart remains the default without animation. */
        });
      onCleanup(() => {
        cancelled = true;
        dispose();
      });
    });
  }

  private mount({ gsap }: Runtime): () => void {
    const host = this.host;
    const polygon = host.querySelector<SVGPolygonElement>('.radar-polygon');
    const nodes = [...host.querySelectorAll('.radar-node')];
    const labels = [...host.querySelectorAll('.radar-label')];
    if (!polygon || !nodes.length || labels.length !== nodes.length) return () => {};
    const perimeter = polygon.getTotalLength();
    const points = polygon.points;

    const context = gsap.context(() => {
      // Explicit start states also apply when the sequence replays on re-entry.
      gsap.set(polygon, { strokeDasharray: 1, strokeDashoffset: 1, fillOpacity: 0 });
      gsap.set(nodes, { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' });
      gsap.set(labels, { opacity: 0 });

      const timeline = gsap.timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: {
          trigger: host,
          start: 'top 85%',
          end: 'bottom top',
          toggleActions: 'restart complete restart complete',
        },
      });

      timeline
        .fromTo(
          polygon,
          { strokeDashoffset: 1 },
          // Normalized path lengths need fractional offsets instead of CSS pixel rounding.
          { strokeDashoffset: 0, duration: 1, ease: 'none', autoRound: false },
          0,
        )
        .fromTo(polygon, { fillOpacity: 0 }, { fillOpacity: 1, duration: 0.55 }, 0.35);

      // Clockwise arrivals follow the actual edge lengths, preserving every data value.
      let travelled = 0;
      nodes.forEach((node, index) => {
        if (index > 0) {
          const previous = points.getItem(index - 1);
          const current = points.getItem(index);
          travelled += Math.hypot(current.x - previous.x, current.y - previous.y);
        }
        const arrival = perimeter > 0 ? travelled / perimeter : 0;
        timeline
          .fromTo(
            node,
            { opacity: 0, scale: 0.4 },
            { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.5)' },
            arrival,
          )
          .fromTo(labels[index], { opacity: 0 }, { opacity: 1, duration: 0.25 }, arrival + 0.05);
      });
    }, host);
    this.motion.refresh();
    return () => context.revert();
  }
}
