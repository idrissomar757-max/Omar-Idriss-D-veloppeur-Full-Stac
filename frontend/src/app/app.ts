import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslationService } from './core/translation/translation.service';
import { MotionService } from './core/motion/motion.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly translation = inject(TranslationService);

  constructor() {
    inject(MotionService);
  }
}
