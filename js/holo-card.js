/* -------------------------------------------------------------------------- */
/* Holo card                                                                */
/*                                                                            */
/* A port of the React Bits "HoloCard" effect to vanilla JS, for the OAKBERRY */
/* photocard. The card face gets a real holographic foil: a procedural        */
/* pattern in a fragment shader, lit by a pointer-tracked light, with a        */
/* sparkling silver border and a glossy glare.                                */
/*                                                                            */
/* The old version used a CSS gradient with screen blend, which reads as a     */
/* flat rainbow smear rather than foil. This is the actual thing.            */
/*                                                                            */
/* If WebGL2 is unavailable the card falls back to a CSS gradient, so it still */
/* looks like something on old browsers.                                      */
/* -------------------------------------------------------------------------- */

const HOLO_VERTEX = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const HOLO_FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uSize;
uniform float uAspect;
uniform vec2 uTilt;
uniform vec2 uLight;
uniform float uDistance;
uniform int uPreset;
uniform float uIntensity;
uniform float uScale;
uniform float uEdge;
uniform float uFrame;
uniform float uRadius;
uniform float uGlare;
uniform vec3 uFoil;

out vec4 outColor;

const float TAU = 6.28318530718;

struct Foil {
  float mask;
  float angle;
  float jitter;
  vec2 facet;
};

float hash(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

vec2 hash2(vec2 p) {
  return vec2(hash(p), hash(p + 17.31));
}

vec3 hue(float t) {
  t = abs(fract(t * 0.5) * 2.0 - 1.0);
  vec3 c = mix(vec3(0.1, 0.25, 1.0), vec3(0.0, 0.85, 1.0), smoothstep(0.0, 0.25, t));
  c = mix(c, vec3(0.25, 1.0, 0.2), smoothstep(0.25, 0.45, t));
  c = mix(c, vec3(1.0, 0.92, 0.05), smoothstep(0.45, 0.65, t));
  c = mix(c, vec3(1.0, 0.45, 0.05), smoothstep(0.65, 0.85, t));
  return mix(c, vec3(0.95, 0.12, 0.3), smoothstep(0.85, 1.0, t));
}

// Rings of foil dashes — the pattern on a trading card.
Foil bursts(vec2 p) {
  vec2 q = mat2(0.7071068, 0.7071068, -0.7071068, 0.7071068) * (p - vec2(0.5, 0.5 * uAspect)) / (0.283 / uScale);
  vec2 d = fract(q) - 0.5;
  float u = length(d) / 0.49;
  float angle = atan(d.y, d.x);
  if (u < 0.12) {
    float ring = min(floor(u / 0.045 + 0.5), 2.0);
    float count = max(1.0, ring * 6.0);
    float spot = (floor(angle / TAU * count) + 0.5) / count * TAU;
    vec2 dot = vec2(cos(spot), sin(spot)) * ring * 0.045;
    float m = smoothstep(0.024, 0.012, length(d / 0.49 - dot));
    return Foil(m, angle, 0.5, vec2(0.0));
  }
  bool inner = u < 0.66;
  float slot = angle / TAU * (inner ? 56.0 : 72.0);
  bool shifted = mod(floor(slot), 2.0) > 0.5;
  vec2 band = inner ? (shifted ? vec2(0.45, 0.61) : vec2(0.33, 0.49)) : (shifted ? vec2(0.84, 0.99) : vec2(0.7, 0.85));
  float across = abs(u - (band.x + band.y) * 0.5) / ((band.y - band.x) * 0.5);
  float along = abs(fract(slot) - 0.5) * 2.0;
  float width = inner ? 0.72 : 0.6;
  float m = smoothstep(1.0, 0.78, across) * smoothstep(width, width - 0.2, along);
  return Foil(m, angle, 0.5, vec2(0.0));
}

// Sparkling hexagons on the silver border.
vec3 sparkles(vec2 p, vec3 halfway, vec2 sweep, float awake) {
  vec2 g = p * 62.0;
  vec2 cell = floor(g);
  vec2 d = fract(g) - 0.5 - (hash2(cell) - 0.5) * 0.36;
  float spin = hash(cell + 3.0) * TAU;
  d = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * d;
  vec2 a = abs(d);
  float hexagon = max(a.x * 0.866 + a.y * 0.5, a.y);
  float size = mix(0.22, 0.38, hash(cell + 2.0));
  float piece = smoothstep(size, size - 0.07, hexagon) * step(0.42, hash(cell + 4.0));
  vec3 facet = normalize(vec3((hash2(cell + 6.0) - 0.5) * 0.9, 1.0));
  float flash = pow(max(dot(facet, halfway), 0.0), 6.0);
  vec3 tint = hue(dot(sweep, vec2(cos(spin), sin(spin))) * 1.2 + dot(sweep, vec2(0.8, 0.6)) * 0.8 + hash(cell + 8.0) * 0.5);
  vec3 color = piece * tint * (0.3 + 1.6 * flash) * awake;
  vec2 fine = p * 210.0;
  vec2 speckCell = floor(fine);
  float speck = smoothstep(0.24, 0.0, length(fract(fine) - 0.5 - (hash2(speckCell) - 0.5) * 0.5)) * step(0.72, hash(speckCell + 1.0));
  float speckFlash = pow(max(dot(normalize(vec3((hash2(speckCell + 2.0) - 0.5) * 0.9, 1.0)), halfway), 0.0), 10.0);
  return color + vec3(1.2) * speck * speckFlash * (1.0 - piece);
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x / uSize.x, 1.0 - gl_FragCoord.y / uSize.y);
  vec2 p = vec2(uv.x, uv.y * uAspect);
  vec2 center = vec2(0.5, 0.5 * uAspect);
  vec2 q = abs(p - center) - center + uRadius;
  float outside = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float pixel = 1.0 / uSize.x;
  float alpha = clamp(0.5 - outside / pixel, 0.0, 1.0);
  if (alpha <= 0.0) {
    outColor = vec4(0.0);
    return;
  }

  mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(uTilt.x), sin(uTilt.x), 0.0, -sin(uTilt.x), cos(uTilt.x));
  mat3 ry = mat3(cos(uTilt.y), 0.0, -sin(uTilt.y), 0.0, 1.0, 0.0, sin(uTilt.y), 0.0, cos(uTilt.y));
  mat3 turn = rx * ry;
  vec3 world = turn * vec3(p - center, 0.0);
  vec3 view = normalize(transpose(turn) * (vec3(0.0, 0.0, uDistance) - world));
  vec3 lamp = vec3((uLight - 0.5) * vec2(1.1, 1.1 * uAspect), 0.9);
  vec3 light = normalize(transpose(turn) * (lamp - world));
  vec3 halfway = normalize(light + view);
  vec2 sweep = light.xy + view.xy;
  float sheen = pow(max(halfway.z, 0.0), 10.0);
  float shine = pow(max(halfway.z, 0.0), 80.0);
  float frame = 1.0 - smoothstep(uFrame - pixel, uFrame + pixel, -outside);

  Foil f = bursts(p);

  vec3 metal = uFoil;
  vec4 look = vec4(0.25, 1.9, 0.12, 1.0);
  vec2 dir = vec2(cos(f.angle), sin(f.angle));
  float phase = dot(sweep, dir) * look.x + dot(sweep, vec2(0.8, 0.6)) * look.y + f.jitter * look.z;
  vec3 tint = hue(phase);
  float glint = pow(max(dot(normalize(vec3(f.facet, 1.0)), halfway), 0.0), 24.0) * step(0.001, length(f.facet));
  vec3 foil = mix(tint, vec3(1.0), 0.12) * (1.15 + 0.3 * sheen) + metal * glint * 1.2;
  float tilted = smoothstep(0.02, 0.21, length(sin(uTilt)));
  float awake = mix(0.2, 1.0, tilted);
  float strength = uIntensity * f.mask * (1.0 - frame) * awake;

  // The canvas draws ONLY the foil, with the transparency of the foil
  // itself, so the photograph underneath shows through. The photo is a
  // plain <img> in the markup: a file:// image cannot be read into a
  // texture (the browser treats a local file as cross-origin, and
  // texImage2D throws a SecurityError), so mixing the photo into the
  // shader is not possible here.
  //
  // The foil is kept translucent on purpose: a real holographic card is
  // foil ON a printed photo, and the picture has to stay readable. The
  // burst pattern reads strongest where the card is tilted towards the
  // light, and fades back when it lies flat.
  float coat = clamp(strength * look.w, 0.0, 1.0) * 0.62;
  vec3 color = foil * coat;
  color += sparkles(p, halfway, sweep, mix(0.55, 1.0, tilted)) * uEdge * frame;
  color += uFoil * sheen * 0.12 * frame;
  color += vec3(sheen * 0.07 + shine * 0.3) * uGlare;
  // The alpha follows the coat, so where the foil is thin the photograph
  // comes through almost untouched. The frame (the silver border) and the
  // glare stay opaque — they are not part of the printed picture.
  float foilAlpha = clamp(coat + frame * 0.9 + sheen * 0.12, 0.0, 1.0);
  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(color * alpha * foilAlpha, alpha * foilAlpha);
}`;

const HOLO_PRESETS = ["bursts", "stars", "shards", "cosmos", "rainbow", "swirl", "glitter", "gold"];

function mountHoloCard(root, options = {}) {
  if (!root) return null;

  const canvas = root.querySelector("[data-holo-canvas]");
  const image = root.querySelector("[data-holo-image]");
  if (!canvas || !image) return null;

  const preset = HOLO_PRESETS.indexOf(options.preset ?? "bursts");
  const intensity = options.intensity ?? 0.85;
  const scale = options.scale ?? 1;
  const edgeSparkle = options.edgeSparkle ?? 0.8;
  const frame = (options.frame ?? 4) / 100;
  const glare = options.glare ?? 0.5;
  const radius = options.radius ?? 14;
  const tiltMax = options.tiltMax ?? 14;
  const hoverScale = options.hoverScale ?? 1.04;
  const idle = options.idle ?? true;
  const foilColor = options.foilColor ?? "#e2e6ec";

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });

  if (!gl) {
    // No WebGL2 — the CSS fallback in the stylesheet takes over.
    root.dataset.holoFallback = "";
    return null;
  }

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  };

  const vertex = compile(gl.VERTEX_SHADER, HOLO_VERTEX);
  const fragment = compile(gl.FRAGMENT_SHADER, HOLO_FRAGMENT);
  if (!vertex || !fragment) {
    root.dataset.holoFallback = "";
    return null;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "position");
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    root.dataset.holoFallback = "";
    return null;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uniforms = {};
  for (const name of [
    "uSize",
    "uAspect",
    "uTilt",
    "uLight",
    "uDistance",
    "uPreset",
    "uIntensity",
    "uScale",
    "uEdge",
    "uFrame",
    "uRadius",
    "uGlare",
    "uFoil",
  ]) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }

  // The foil colour, in linear space.
  const probe = document.createElement("canvas").getContext("2d");
  let foil = [0.78, 0.8, 0.84];
  if (probe) {
    probe.fillStyle = "#000000";
    probe.fillStyle = foilColor;
    const resolved = probe.fillStyle;
    if (resolved.length === 7) {
      foil = [1, 3, 5].map((i) =>
        Math.pow(parseInt(resolved.slice(i, i + 2), 16) / 255, 2.2),
      );
    }
  }

  const state = {
    tiltX: 0,
    tiltY: 0,
    tiltVX: 0,
    tiltVY: 0,
    lightX: 0.36,
    lightY: 0.26,
    lightVX: 0,
    lightVY: 0,
    lift: 1,
    liftV: 0,
    clock: Math.random() * 40,
  };

  const pointer = { x: 0.5, y: 0.5, inside: false };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0;
  let last = 0;
  let alive = true;

  const draw = () => {
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.uniform2f(uniforms.uSize, w, h);
    gl.uniform1f(uniforms.uAspect, h / w);
    gl.uniform2f(
      uniforms.uTilt,
      (state.tiltX * Math.PI) / 180,
      (state.tiltY * Math.PI) / 180,
    );
    gl.uniform2f(uniforms.uLight, state.lightX, state.lightY);
    gl.uniform1f(uniforms.uDistance, 1100 / Math.max(1, canvas.clientWidth));
    gl.uniform1i(uniforms.uPreset, preset);
    gl.uniform1f(uniforms.uIntensity, intensity);
    gl.uniform1f(uniforms.uScale, scale);
    gl.uniform1f(uniforms.uEdge, edgeSparkle);
    gl.uniform1f(uniforms.uFrame, frame);
    gl.uniform1f(uniforms.uRadius, radius / Math.max(1, canvas.clientWidth));
    gl.uniform1f(uniforms.uGlare, glare);
    gl.uniform3f(uniforms.uFoil, foil[0], foil[1], foil[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const spring = (value, velocity, target, stiffness, damping, dt) => {
    const next = velocity + ((target - value) * stiffness - velocity * damping) * dt;
    return [value + next * dt, next];
  };

  const tick = (now) => {
    raf = 0;
    if (!alive) return;
    const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
    last = now;

    let targetX = 0;
    let targetY = 0;
    let lightX = 0.36;
    let lightY = 0.26;
    let lift = 1;

    if (pointer.inside && !reduce) {
      targetX = (0.5 - pointer.y) * 2 * tiltMax;
      targetY = (pointer.x - 0.5) * 2 * tiltMax;
      lightX = pointer.x;
      lightY = pointer.y;
      lift = hoverScale;
    } else if (idle && !reduce) {
      state.clock += dt;
      const t = state.clock;
      targetX = Math.sin(t * 0.7) * tiltMax * 0.28;
      targetY = Math.sin(t * 0.53 + 1.2) * tiltMax * 0.4;
      lightX = 0.5 + Math.sin(t * 0.41) * 0.42;
      lightY = 0.38 + Math.sin(t * 0.33 + 0.6) * 0.3;
    }

    const steps = Math.ceil(dt / (1 / 240));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      [state.tiltX, state.tiltVX] = spring(state.tiltX, state.tiltVX, targetX, 150, 16, h);
      [state.tiltY, state.tiltVY] = spring(state.tiltY, state.tiltVY, targetY, 150, 16, h);
      [state.lightX, state.lightVX] = spring(state.lightX, state.lightVX, lightX, 220, 30, h);
      [state.lightY, state.lightVY] = spring(state.lightY, state.lightVY, lightY, 220, 30, h);
      [state.lift, state.liftV] = spring(state.lift, state.liftV, lift, 320, 30, h);
    }

    const rotor = root.querySelector("[data-holo-rotor]");
    if (rotor) {
      rotor.style.transform = `perspective(1100px) scale(${state.lift}) rotateX(${state.tiltX}deg) rotateY(${state.tiltY}deg)`;
    }

    draw();

    const moving =
      Math.abs(state.tiltVX) +
      Math.abs(state.tiltVY) +
      Math.abs(state.liftV) * 40 +
      Math.abs(state.lightVX) * 60 +
      Math.abs(state.lightVY) * 60;
    if (moving > 0.02 || pointer.inside || idle) raf = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (raf || !alive) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  // The photograph is a plain <img> in the markup, sitting UNDER the
  // canvas. It cannot be read into a texture: the site is opened from the
  // file system, and a browser treats a `file://` image as cross-origin —
  // `texImage2D` throws a SecurityError, and so do `getImageData`,
  // `createImageBitmap` and XHR. The only readable form would be a data
  // URI, which would mean embedding the photos as base64.
  //
  // So the canvas draws ONLY the foil, with the foil's own transparency,
  // and the browser composites it over the photograph underneath. The
  // effect is the same as mixing the photo in the shader, and it costs
  // nothing.
  const load = () => {
    root.dataset.holoReady = "";
    draw();
    wake();
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    draw();
    wake();
  };

  const track = (event) => {
    const rect = root.getBoundingClientRect();
    pointer.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    pointer.y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    pointer.inside = true;
    wake();
  };

  const leave = () => {
    pointer.inside = false;
    wake();
  };

  root.addEventListener("pointerenter", track);
  root.addEventListener("pointermove", track);
  root.addEventListener("pointerleave", leave);
  root.addEventListener("pointercancel", leave);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  load();
  resize();

  return {
    destroy: () => {
      alive = false;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      root.removeEventListener("pointerenter", track);
      root.removeEventListener("pointermove", track);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointercancel", leave);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
