import { Component, computed, inject, input } from '@angular/core';
import { TranslationService } from '../../core/translation/translation.service';

@Component({
  selector: 'app-cv-download',
  standalone: true,
  template: `
    <a
      class="cv-download"
      [class.is-outline]="variant() === 'outline'"
      [class.is-header]="variant() === 'header'"
      href="assets/cv/omar_idriss_cv.pdf"
      download="Omar_Idriss_CV.pdf"
      type="application/pdf"
      [attr.aria-label]="accessibleLabel()"
      [title]="accessibleLabel()"
    >
      <span class="cv-short" aria-hidden="true">CV</span>
      <img class="cv-monogram" src="assets/brand/monogram-512.png" width="48" height="48" alt="" />
      <span class="cv-copy" aria-hidden="true">
        <strong>Download CV</strong>
        <span>{{ subtitle() }}</span>
      </span>
      <svg
        class="cv-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
      </svg>
    </a>
  `,
  styleUrl: './cv-download.component.css',
})
export class CvDownloadComponent {
  private readonly translation = inject(TranslationService);
  readonly variant = input<'primary' | 'outline' | 'header'>('primary');

  protected readonly subtitle = computed(() =>
    this.translation.lang() === 'en'
      ? this.translation.t('cvPdfDocument')
      : this.translation.t('downloadCV'),
  );
  protected readonly accessibleLabel = computed(
    () => `Download CV · ${this.translation.t('downloadCV')} (PDF)`,
  );
}
