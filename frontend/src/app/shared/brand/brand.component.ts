import { Component, inject, input } from '@angular/core';
import { BrandShineDirective } from '../motion/brand-shine.directive';
import { TranslationService } from '../../core/translation/translation.service';

/** The same supplied brand identity in header, signature and icon proportions. */
@Component({
  selector: 'app-brand',
  standalone: true,
  imports: [BrandShineDirective],
  template: `
    <span
      class="brand-lockup"
      [class.is-primary]="variant() === 'primary'"
      [class.is-mark]="variant() === 'mark'"
    >
      <span
        class="brand-symbol-frame"
        style="--brand-mask: url('assets/brand/monogram-512.png')"
        [appBrandShine]="variant() === 'primary'"
      >
        <img
          class="brand-symbol"
          src="assets/brand/monogram-512.png"
          alt=""
          width="512"
          height="512"
        />
      </span>
      <span class="brand-copy" [class.sr-only]="variant() === 'mark'">
        <strong>Omar Idriss</strong>
        <small>{{ translation.t('fullStackRole') }}</small>
        @if (variant() === 'primary') {
          <span class="brand-portfolio">{{ translation.t('portfolioLabel') }}</span>
        }
      </span>
    </span>
  `,
  styleUrl: './brand.component.css',
})
export class BrandComponent {
  protected readonly translation = inject(TranslationService);
  readonly variant = input<'horizontal' | 'primary' | 'mark'>('horizontal');
}
