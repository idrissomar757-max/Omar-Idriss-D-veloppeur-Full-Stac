import {
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { MotionService } from '../../core/motion/motion.service';

@Component({
  selector: 'app-portfolio-atmosphere',
  templateUrl: './portfolio-atmosphere.component.html',
  styleUrl: './portfolio-atmosphere.component.css',
  host: { 'aria-hidden': 'true' },
})
export class PortfolioAtmosphereComponent {
  private readonly artwork = viewChild<ElementRef<SVGSVGElement>>('artwork');
  private readonly motion = inject(MotionService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect((onCleanup) => {
      const svg = this.artwork()?.nativeElement;
      if (!svg || !this.motion.enabled()) return;
      let cancelled = false;
      let dispose = () => {};
      void this.motion
        .loadRuntime()
        .then(({ gsap, ScrollTrigger }) => {
          if (cancelled || this.destroyRef.destroyed) return;
          dispose = this.zone.runOutsideAngular(() => {
            const events = new AbortController();
            const context = gsap.context(() => {
              const drift = gsap.timeline({ repeat: -1, yoyo: true });
              drift.to(
                '.atmosphere-orbit',
                {
                  x: -24,
                  y: 18,
                  rotation: -5,
                  transformOrigin: '75% 45%',
                  duration: 22,
                  ease: 'sine.inOut',
                },
                0,
              );
              drift.to(
                '.atmosphere-echo',
                {
                  x: 18,
                  y: -22,
                  rotation: 4,
                  transformOrigin: '70% 50%',
                  duration: 26,
                  ease: 'sine.inOut',
                },
                0,
              );
              drift.to(
                '.atmosphere-grain',
                {
                  y: -32,
                  x: 10,
                  opacity: 0.12,
                  stagger: 0.9,
                  duration: 10,
                  ease: 'sine.inOut',
                },
                0,
              );
              const highlight = gsap.to('.atmosphere-trace', {
                strokeDashoffset: -1600,
                duration: 24,
                ease: 'none',
                repeat: -1,
              });
              const scroll = gsap.to('.atmosphere-depth', {
                y: -100,
                rotation: 6,
                transformOrigin: '75% 50%',
                ease: 'none',
                scrollTrigger: {
                  trigger: document.documentElement,
                  start: 0,
                  end: 'max',
                  scrub: 1,
                },
              });
              const sync = () => {
                const playing = !document.hidden;
                drift.paused(!playing);
                highlight.paused(!playing);
                scroll.scrollTrigger?.disable(false);
                if (playing) scroll.scrollTrigger?.enable(false);
                svg.dataset['playback'] = playing ? 'playing' : 'paused';
                if (playing) ScrollTrigger.update();
              };
              document.addEventListener('visibilitychange', sync, { signal: events.signal });
              sync();
            }, svg);
            return () => {
              events.abort();
              context.revert();
              delete svg.dataset['playback'];
            };
          });
          this.motion.refresh();
        })
        .catch(() => {
          // The gold contours remain as a static illustration if motion cannot load.
        });
      onCleanup(() => {
        cancelled = true;
        dispose();
      });
    });
  }
}
