import { Component, HostListener, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected cursorX = signal(0);
  protected cursorY = signal(0);
  protected isHovering = signal(false);

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    this.cursorX.set(e.clientX);
    this.cursorY.set(e.clientY);
    
    // Check if hovering a clickable element
    const target = e.target as HTMLElement;
    const isClickable = !!target.closest('a, button, [role="button"]');
    this.isHovering.set(isClickable);
  }
}
