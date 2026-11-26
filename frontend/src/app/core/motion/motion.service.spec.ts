import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { MotionService } from './motion.service';

type Runtime = typeof import('./motion-runtime');

class MediaQuery extends EventTarget {
  matches = false;
  change(matches: boolean): void {
    this.matches = matches;
    this.dispatchEvent(new Event('change'));
  }
}

describe('MotionService accessibility and scroll ownership', () => {
  let service: MotionService;
  let reduced: MediaQuery;
  let controller: {
    lenis: {
      stop: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      scrollTo: ReturnType<typeof vi.fn>;
      actualScroll: number;
    };
    destroy: ReturnType<typeof vi.fn>;
    refresh: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };
  let create: ReturnType<typeof vi.fn>;

  async function settle(): Promise<void> {
    TestBed.tick();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  }

  beforeEach(() => {
    reduced = new MediaQuery();
    const pointer = new MediaQuery();
    pointer.matches = true;
    vi.stubGlobal('matchMedia', (query: string) =>
      query.includes('prefers-reduced-motion') ? reduced : pointer,
    );
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    service = TestBed.inject(MotionService);
    controller = {
      lenis: { stop: vi.fn(), start: vi.fn(), scrollTo: vi.fn(), actualScroll: 0 },
      destroy: vi.fn(),
      refresh: vi.fn(),
      cancel: vi.fn(),
    };
    create = vi.fn(() => controller);
    vi.spyOn(service, 'loadRuntime').mockResolvedValue({
      createSmoothScroller: create,
    } as unknown as Runtime);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps scrolling locked until every owner releases, with idempotent release', async () => {
    await settle();
    const releaseGallery = service.lockScroll();
    const releaseOverlay = service.lockScroll();
    releaseGallery();
    releaseGallery();
    expect(controller.lenis.start).not.toHaveBeenCalled();
    releaseOverlay();
    expect(controller.lenis.start).toHaveBeenCalledTimes(1);
  });

  it('starts smooth scrolling automatically without an activation command', async () => {
    await settle();
    expect(create).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset['scrollEngine']).toBe('lenis');
  });

  it('keeps one scroller while system preferences change decorative effects', async () => {
    await settle();
    reduced.change(true);
    await settle();
    expect(service.enabled()).toBe(false);
    expect(document.documentElement.dataset['scrollEngine']).toBe('lenis');
    expect(controller.destroy).not.toHaveBeenCalled();
    reduced.change(false);
    await settle();
    expect(service.enabled()).toBe(true);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('starts automatically even when decorative motion is initially reduced', async () => {
    reduced.change(true);
    await settle();
    expect(service.enabled()).toBe(false);
    expect(document.documentElement.dataset['motion']).toBe('reduced');
    expect(document.documentElement.dataset['scrollEngine']).toBe('lenis');
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('preserves gallery scroll ownership when motion preferences change', async () => {
    await settle();
    const release = service.lockScroll();
    reduced.change(true);
    await settle();
    reduced.change(false);
    await settle();
    expect(controller.lenis.stop).toHaveBeenCalledTimes(1);
    expect(controller.lenis.start).not.toHaveBeenCalled();
    release();
    expect(controller.lenis.start).toHaveBeenCalledTimes(1);
  });

  it('does not start an asynchronous runtime after the app has been destroyed', async () => {
    let resolveRuntime!: (runtime: Runtime) => void;
    vi.mocked(service.loadRuntime).mockReturnValue(
      new Promise((resolve) => {
        resolveRuntime = resolve;
      }),
    );
    TestBed.tick();
    TestBed.resetTestingModule();
    resolveRuntime({ createSmoothScroller: create } as unknown as Runtime);
    await Promise.resolve();
    await Promise.resolve();
    expect(create).not.toHaveBeenCalled();
    expect(document.documentElement.dataset['scrollEngine']).toBeUndefined();
  });

  it('preserves native navigation when the enhancement fails to load', async () => {
    vi.mocked(service.loadRuntime).mockRejectedValue(new Error('Offline'));
    const nativeScroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    await settle();
    service.scrollTo(200);
    expect(create).not.toHaveBeenCalled();
    expect(document.documentElement.dataset['scrollEngine']).toBe('native');
    expect(nativeScroll).toHaveBeenCalledWith({ top: 200, behavior: 'instant' });
  });
});
