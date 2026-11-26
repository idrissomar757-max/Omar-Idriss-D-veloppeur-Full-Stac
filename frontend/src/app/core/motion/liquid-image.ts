import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import type { gsap } from 'gsap';

const vertex = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision mediump float;
  uniform sampler2D uImage;
  uniform vec2 uResolution;
  uniform vec2 uImageSize;
  uniform vec2 uMouse;
  uniform vec2 uVelocity;
  uniform vec4 uWakeNear;
  uniform vec4 uWakeFar;
  uniform float uTime;
  uniform float uStrength;
  varying vec2 vUv;
  vec2 flow(vec2 point, vec2 center, vec2 velocity, float phase, float weight) {
    float aspect = uResolution.x / uResolution.y;
    vec2 delta = (point - center) * vec2(aspect, 1.0);
    vec2 motion = velocity * vec2(aspect, 1.0);
    vec2 axis = motion / max(length(motion), 0.001);
    if (length(motion) < 0.001) axis = vec2(1.0, 0.0);
    vec2 across = vec2(-axis.y, axis.x);
    float stretch = 1.0 + min(length(motion) * 0.22, 0.75);
    float radius = length(vec2(dot(delta, axis) / stretch, dot(delta, across)));
    float falloff = exp(-radius * radius * 18.0);
    float wave = sin(radius * 34.0 - uTime * 7.0 + phase);
    vec2 radial = delta / max(length(delta), 0.001);
    // Sampling against the motion makes image features follow the cursor.
    return (radial * wave * 0.012 - motion * 0.012) * falloff * weight;
  }
  void main() {
    float aspect = uResolution.x / uResolution.y;
    float imageAspect = uImageSize.x / uImageSize.y;
    vec2 contain = vec2(max(aspect / imageAspect, 1.0), max(imageAspect / aspect, 1.0));
    vec2 imageUv = (vUv - 0.5) * contain + 0.5;
    if (imageUv.x < 0.0 || imageUv.x > 1.0 || imageUv.y < 0.0 || imageUv.y > 1.0) {
      gl_FragColor = vec4(0.0);
    } else {
      float edge = min(min(imageUv.x, imageUv.y), min(1.0 - imageUv.x, 1.0 - imageUv.y));
      vec2 displacement = flow(vUv, uMouse, uVelocity, 0.0, 1.0)
        + flow(vUv, uWakeNear.xy, uWakeNear.zw, 1.4, 0.5)
        + flow(vUv, uWakeFar.xy, uWakeFar.zw, 2.8, 0.24);
      imageUv += displacement * uStrength * smoothstep(0.0, 0.06, edge) * contain / vec2(aspect, 1.0);
      gl_FragColor = texture2D(uImage, clamp(imageUv, 0.0, 1.0));
    }
  }
`;

export function createLiquidImage(
  host: HTMLElement,
  image: HTMLImageElement,
  ticker: typeof gsap.ticker,
) {
  const canvas = document.createElement('canvas');
  canvas.className = 'liquid-image-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  // Probe the same canvas used by OGL, so unsupported WebGL stays a quiet fallback.
  if (
    !canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      premultipliedAlpha: false,
    })
  )
    return null;
  const renderer = new Renderer({
    canvas,
    webgl: 1,
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: false,
    dpr: Math.min(window.devicePixelRatio || 1, 1.5),
    powerPreference: 'low-power',
  });
  const gl = renderer.gl;
  const texture = new Texture(gl, {
    image,
    generateMipmaps: false,
    minFilter: gl.LINEAR,
    magFilter: gl.LINEAR,
  });
  // OGL 1.0.11 otherwise attempts TEXTURE_WRAP_R, which WebGL 1 does not expose.
  if (!renderer.isWebgl2) Object.assign(texture.state, { wrapR: texture.wrapR });
  const geometry = new Triangle(gl);
  const uniforms = {
    uImage: { value: texture },
    uResolution: { value: new Float32Array([1, 1]) },
    uImageSize: { value: new Float32Array([image.naturalWidth, image.naturalHeight]) },
    uMouse: { value: new Float32Array([0.5, 0.5]) },
    uVelocity: { value: new Float32Array([0, 0]) },
    uWakeNear: { value: new Float32Array([0.5, 0.5, 0, 0]) },
    uWakeFar: { value: new Float32Array([0.5, 0.5, 0, 0]) },
    uTime: { value: 0 },
    uStrength: { value: 0 },
  };
  const program = new Program(gl, {
    vertex,
    fragment,
    uniforms,
    // The triangle writes straight RGBA to the entire transparent canvas.
    // Blending here would multiply soft alpha edges a second time in the browser.
    transparent: false,
    depthTest: false,
    depthWrite: false,
    cullFace: false,
  });
  if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
    geometry.remove();
    program.remove();
    gl.deleteTexture(texture.texture);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
  const mesh = new Mesh(gl, { geometry, program });
  let rect = image.getBoundingClientRect();
  let destroyed = false;
  let lost = false;
  let running = false;
  let hovered = false;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let velocityX = 0;
  let velocityY = 0;
  let lastMove = 0;
  let impulse = 0;
  const originalOpacity = image.style.opacity;

  const resize = () => {
    rect = image.getBoundingClientRect();
    const parent = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height);
    canvas.style.left = `${rect.left - parent.left}px`;
    canvas.style.top = `${rect.top - parent.top}px`;
    canvas.style.filter = getComputedStyle(image).filter;
    canvas.style.borderRadius = getComputedStyle(image).borderRadius;
    uniforms.uResolution.value.set([rect.width, rect.height]);
  };
  const stop = () => {
    ticker.remove(tick);
    running = false;
    hovered = false;
    impulse = 0;
    velocityX = velocityY = 0;
    uniforms.uStrength.value = 0;
    uniforms.uVelocity.value.fill(0);
    uniforms.uWakeNear.value.fill(0, 2);
    uniforms.uWakeFar.value.fill(0, 2);
    canvas.hidden = true;
    image.style.opacity = originalOpacity;
    host.classList.remove('is-liquid-active');
  };
  const tick = (time: number, milliseconds: number) => {
    if (destroyed || lost || document.hidden) {
      stop();
      return;
    }
    const dt = Math.min(Math.max(milliseconds / 1000, 0.001), 0.05);
    const follow = 1 - Math.exp(-12 * dt);
    uniforms.uMouse.value[0] += (mouseX - uniforms.uMouse.value[0]) * follow;
    uniforms.uMouse.value[1] += (mouseY - uniforms.uMouse.value[1]) * follow;
    uniforms.uVelocity.value[0] += (velocityX - uniforms.uVelocity.value[0]) * follow;
    uniforms.uVelocity.value[1] += (velocityY - uniforms.uVelocity.value[1]) * follow;
    const nearFollow = 1 - Math.exp(-8 * dt);
    const farFollow = 1 - Math.exp(-5 * dt);
    for (let axis = 0; axis < 2; axis++) {
      uniforms.uWakeNear.value[axis] +=
        (uniforms.uMouse.value[axis] - uniforms.uWakeNear.value[axis]) * nearFollow;
      uniforms.uWakeNear.value[axis + 2] +=
        (uniforms.uVelocity.value[axis] - uniforms.uWakeNear.value[axis + 2]) * nearFollow;
      uniforms.uWakeFar.value[axis] +=
        (uniforms.uWakeNear.value[axis] - uniforms.uWakeFar.value[axis]) * farFollow;
      uniforms.uWakeFar.value[axis + 2] +=
        (uniforms.uWakeNear.value[axis + 2] - uniforms.uWakeFar.value[axis + 2]) * farFollow;
    }
    uniforms.uStrength.value += ((hovered ? impulse : 0) - uniforms.uStrength.value) * follow;
    velocityX *= Math.exp(-9 * dt);
    velocityY *= Math.exp(-9 * dt);
    impulse *= Math.exp(-3.5 * dt);
    uniforms.uTime.value = time;
    try {
      renderer.render({ scene: mesh });
    } catch {
      lost = true;
      stop();
      return;
    }
    if (
      uniforms.uStrength.value < 0.002 &&
      impulse < 0.002 &&
      Math.hypot(...uniforms.uVelocity.value) < 0.002
    )
      stop();
  };
  const start = () => {
    if (running || destroyed || lost) return;
    running = true;
    resize();
    try {
      renderer.render({ scene: mesh });
    } catch {
      lost = true;
      stop();
      return;
    }
    canvas.hidden = false;
    image.style.opacity = '0';
    host.classList.add('is-liquid-active');
    ticker.add(tick);
  };
  const point = (event: PointerEvent) => ({
    x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
    y: 1 - Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
  });
  canvas.hidden = true;
  host.appendChild(canvas);
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    stop();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  const sizeObserver = new ResizeObserver(() => {
    if (running) resize();
  });
  sizeObserver.observe(image);
  const themeObserver = new MutationObserver(() => {
    if (running) resize();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  return {
    enter(event: PointerEvent) {
      if (lost || destroyed) return;
      resize();
      const position = point(event);
      mouseX = position.x;
      mouseY = position.y;
      uniforms.uMouse.value.set([mouseX, mouseY]);
      uniforms.uWakeNear.value.set([mouseX, mouseY, 0, 0]);
      uniforms.uWakeFar.value.set([mouseX, mouseY, 0, 0]);
      lastMove = performance.now();
      hovered = true;
      impulse = 0.14;
      start();
    },
    move(event: PointerEvent) {
      if (lost || destroyed) return;
      rect = image.getBoundingClientRect();
      const position = point(event);
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastMove) / 1000, 1 / 120), 0.064);
      velocityX = Math.max(-3, Math.min(3, (position.x - mouseX) / dt));
      velocityY = Math.max(-3, Math.min(3, (position.y - mouseY) / dt));
      mouseX = position.x;
      mouseY = position.y;
      lastMove = now;
      const pixelsPerSecond = Math.hypot(velocityX * rect.width, velocityY * rect.height);
      impulse = Math.min(1, pixelsPerSecond / 1800 + 0.08);
      hovered = true;
      start();
    },
    leave() {
      hovered = false;
    },
    stop,
    destroy() {
      destroyed = true;
      stop();
      sizeObserver.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      geometry.remove();
      program.remove();
      gl.deleteTexture(texture.texture);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
