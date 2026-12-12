// K1805 s7: the pluck ripple's GLSL that two programs share, pure (no pixi): pluck_ripple.ts's filter, and gf's
// WebGPU composite, which bends the knot on its own canvas by the same uniforms (gpu_field/gf_backdrop.ts). The
// text is the filter's own, moved here unchanged, so the filter's program is the same source as before.

// Ripples at once; a new one past the cap replaces the oldest.
export const RIPPLE_MAX = 8;
// The shader skips a pixel more than this many band half widths from a
// ripple's front, so a disc reaches radius + REACH_BANDS x band.
export const REACH_BANDS = 3;

// The slot table's uniforms.
export const RIPPLE_DECL = `// Per ripple: (center x, center y, front radius, band half width), screen
// px; (displacement px, glint mix, ring alpha, unused).
uniform vec4 uRip[${RIPPLE_MAX}];
uniform vec4 uAmp[${RIPPLE_MAX}];
uniform float uCount;`;

// The sum over the live ripples at \`px\` (screen CSS px): the bend \`off\` (px), the glint mix and the ring alpha.
export const RIPPLE_SUM = `  vec2 off = vec2(0.0);
  float glint = 0.0;
  float ring = 0.0;
  for (int i = 0; i < ${RIPPLE_MAX}; i++) {
    if (float(i) >= uCount) break;
    vec4 r = uRip[i];
    vec4 a = uAmp[i];
    vec2 d = px - r.xy;
    float dist = length(d);
    float x = (dist - r.z) / r.w;
    if (abs(x) > ${REACH_BANDS.toFixed(1)}) continue;
    float g = exp(-x * x);
    // x e^{-x^2} peaks at 0.4289 (x = 0.7071): normalized to 1.
    float wave = x * g / 0.4289;
    // Fade the bend near the center, where the radial direction tears.
    float near = smoothstep(0.0, r.w, dist);
    off -= (dist > 1e-4 ? d / dist : vec2(0.0)) * (a.x * wave * near);
    glint = max(glint, a.y * g * near);
    ring = max(ring, a.z * exp(-3.0 * x * x));
  }`;
