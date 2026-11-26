import {
  Component,
  ElementRef,
  NgZone,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Experience } from '../../core/portfolio/portfolio.models';
import { TranslationService } from '../../core/translation/translation.service';
import { TranslationSet } from '../../core/translation/translation.models';
import { MotionService } from '../../core/motion/motion.service';
import { KineticTitleDirective } from '../motion/kinetic-title.directive';
import type { ExperienceController } from './experience-motion';

@Component({
  selector: 'app-experience-journey',
  imports: [KineticTitleDirective],
  templateUrl: './experience-journey.component.html',
  styleUrl: './experience-journey.component.css',
})
export class ExperienceJourneyComponent {
  readonly entries = input.required<Experience[]>();
  protected readonly activeIndex = signal(0);
  private readonly ready = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly translation = inject(TranslationService);
  private readonly zone = inject(NgZone);
  private controller?: ExperienceController;

  constructor() {
    afterNextRender(() => this.ready.set(true));
    effect((onCleanup) => {
      if (!this.ready()) return;
      this.entries();
      this.translation.lang();
      this.activeIndex.set(0);
      const animated = this.motion.enabled();
      let cancelled = false;
      let dispose = () => {};
      const frame = requestAnimationFrame(() => {
        if (cancelled) return;
        const root = this.host.querySelector<HTMLElement>('.experience-journey')!;
        const items = [...root.querySelectorAll<HTMLElement>('.journey-entry')];
        const events = new AbortController();
        let visible = false;
        const visibility = () =>
          root.classList.toggle('is-visible', visible && !document.hidden && animated);
        root.classList.toggle('has-motion', animated);
        const observer = new IntersectionObserver(
          (records) => {
            for (const record of records)
              if (record.target === root) visible = record.isIntersecting;
            visibility();
            if (!this.controller && items.length) {
              const closest = items
                .map((item, index) => ({
                  index,
                  distance: Math.abs(item.getBoundingClientRect().top - innerHeight * 0.4),
                }))
                .sort((a, b) => a.distance - b.distance)[0];
              this.activeIndex.set(closest.index);
            }
          },
          { threshold: [0, 0.25, 0.5, 0.75, 1] },
        );
        observer.observe(root);
        items.forEach((item) => observer.observe(item));
        document.addEventListener('visibilitychange', visibility, { signal: events.signal });
        dispose = () => {
          events.abort();
          observer.disconnect();
          this.controller?.destroy();
          this.controller = undefined;
          root.classList.remove('has-motion', 'is-visible');
        };
        if (animated && items.length) {
          void Promise.all([this.motion.loadRuntime(), import('./experience-motion')])
            .then(([runtime, module]) => {
              if (cancelled) return;
              this.controller = this.zone.runOutsideAngular(() =>
                module.mountExperienceMotion(
                  runtime,
                  root,
                  (index) => this.activeIndex.set(index),
                  () => this.motion.refresh(),
                ),
              );
            })
            .catch(() => {
              /* The entire vertical journey remains available without the enhancement. */
            });
        }
      });
      onCleanup(() => {
        cancelled = true;
        cancelAnimationFrame(frame);
        dispose();
      });
    });
  }

  protected t(key: keyof TranslationSet): string {
    return this.translation.t(key);
  }

  protected content(value: string | null | undefined): string {
    return this.translation.content(value);
  }

  protected period(entry: Experience): string {
    const format = (value: string, short = false) => {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return value;
      return date.toLocaleDateString(
        this.translation.lang(),
        short ? { year: 'numeric' } : { month: 'short', year: 'numeric' },
      );
    };
    return entry.end_date
      ? `${format(entry.start_date)} – ${format(entry.end_date)}`
      : `${format(entry.start_date, true)} – ${this.t('experiencePresent')}`;
  }
}
