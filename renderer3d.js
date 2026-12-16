/**
 * Terrain Run 3D renderer: plain WebGL2, no libraries.
 * Loaded before script.js; reads its CONFIG, state, and terrain functions at run time.
 * World axes: x right, y up, z forward along the course (meters).
 */

/* ------------------------------------------------------------------ math */

const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scale: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

/** Column-major 4x4 from three basis vectors and a translation. */
function basisMatrix(x, y, z, t = [0, 0, 0]) {
  return new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, t[0], t[1], t[2], 1]);
}

function multiplyMatrix(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

/** World-to-camera matrix for an orthonormal camera basis at position p. */
function viewMatrix(right, up, fwd, p) {
  return new Float32Array([
    right[0], up[0], fwd[0], 0,
    right[1], up[1], fwd[1], 0,
    right[2], up[2], fwd[2], 0,
    -V3.dot(right, p), -V3.dot(up, p), -V3.dot(fwd, p), 1,
  ]);
}

/** Perspective with +z forward; shift moves the horizon up the screen. */
function projectionMatrix(fx, fy, shift, near, far) {
  return new Float32Array([
    fx, 0, 0, 0,
    0, fy, 0, 0,
    0, shift, (far + near) / (far - near), 1,
    0, 0, (-2 * far * near) / (far - near), 0,
  ]);
}

/** sRGB hex or 0-255 triple to linear light. */
function linearColor(color) {
  const rgb = typeof color === "string" ? hexToRgb(color) : color;
  return rgb.map((v) => Math.pow(v / 255, 2.2));
}

/** Smooth 2D value noise in [0, 1]. */
function valueNoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smoothstep01(x - xi);
  const v = smoothstep01(y - yi);
  const at = (a, b) => hash01(a * 1.37 + b * 57.31);
  const top = at(xi, yi) * (1 - u) + at(xi + 1, yi) * u;
  const bottom = at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u;
  return top * (1 - v) + bottom * v;
}

/* --------------------------------------------------------------- shaders */

const GLSL_HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
`;

const GLSL_LIGHT = `
uniform vec3 uCam, uSunDir, uSunCol, uSkyAmb, uGroundAmb, uFogCol, uHeadDir;
uniform vec4 uFog;   // x haze density, y mist density, z mist base height, w time
uniform vec4 uHead;  // xyz position, w power
uniform float uWet, uShadowOn, uReflect; // uReflect: how much sky reaches this surface
uniform vec3 uZenith;
uniform mat4 uShadowMat;
uniform sampler2D uNoise;
uniform sampler2DShadow uShadow;

float shadowAt(vec3 wp) {
  if (uShadowOn < 0.5) return 1.0;
  vec3 s = (uShadowMat * vec4(wp, 1.0)).xyz * 0.5 + 0.5;
  vec2 e = abs(s.xy - 0.5);
  if (max(e.x, e.y) > 0.49 || s.z > 1.0) return 1.0;
  s.z -= 0.0012;
  float o = 1.25 / float(textureSize(uShadow, 0).x);
  float lit = 0.0;
  for (int i = 0; i < 9; i++) lit += texture(uShadow, s + vec3(vec2(i % 3 - 1, i / 3 - 1) * o, 0.0));
  return mix(lit / 9.0, 1.0, smoothstep(0.4, 0.49, max(e.x, e.y)));
}

// What a mirror-like surface sees in direction r
vec3 skyMirror(vec3 r) {
  vec3 above = mix(uFogCol, uZenith, smoothstep(0.0, 0.7, r.y));
  return mix(uGroundAmb * 0.5, above, smoothstep(-0.12, 0.1, r.y));
}

vec3 shade(vec3 wp, vec3 n, vec3 albedo, float gloss, float spec) {
  vec3 v = normalize(uCam - wp);
  float sun = max(dot(n, uSunDir), 0.0) * shadowAt(wp);
  vec3 ambient = mix(uGroundAmb, uSkyAmb, n.y * 0.5 + 0.5);
  float power = mix(10.0, 220.0, gloss);
  float shine = pow(max(dot(n, normalize(v + uSunDir)), 0.0), power) * spec * (1.0 + gloss * 7.0);
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 5.0);
  float mirror = gloss * gloss * (0.05 + 0.6 * fresnel) * uReflect;
  vec3 c = albedo * (ambient + uSunCol * sun) + uSunCol * shine * min(sun * 4.0, 1.0);
  c = mix(c, skyMirror(reflect(-v, n)), mirror);
  if (uHead.w > 0.01) {
    vec3 toLamp = uHead.xyz - wp;
    float dist = length(toLamp);
    vec3 l = toLamp / dist;
    float cone = smoothstep(0.86, 0.985, dot(-l, uHeadDir));
    float beam = uHead.w * cone / (1.0 + dist * dist * 0.0016);
    float facing = max(dot(n, l), 0.0) * 0.75 + 0.25;
    float glint = pow(max(dot(n, normalize(v + l)), 0.0), power) * spec * 2.0;
    c += vec3(1.0, 0.93, 0.78) * beam * (albedo * facing + glint);
  }
  return c;
}

vec3 fogged(vec3 c, vec3 wp) {
  vec3 d = wp - uCam;
  float len = max(length(d), 0.001);
  vec3 dir = d / len;
  float haze = len * uFog.x;
  float banks = texture(uNoise, wp.xz * 0.011 + vec2(uFog.w * 0.011, uFog.w * 0.017)).r;
  float low = exp(-max(wp.y - uFog.z, 0.0) * 0.1);
  float mist = uFog.y * len * (0.25 + 1.5 * banks) * low;
  float amount = 1.0 - exp(-haze * haze - mist);
  float beam = pow(max(dot(dir, uHeadDir), 0.0), 22.0) * uHead.w * min(uFog.y * 70.0, 1.0);
  float glare = pow(max(dot(dir, uSunDir), 0.0), 10.0);
  vec3 fog = uFogCol + uSunCol * glare * 0.12 + vec3(1.0, 0.93, 0.8) * beam * 0.055;
  return mix(c, fog, amount);
}
`;

const GLSL_TONE = `
uniform float uExposure;
// Filmic curve; very bright color washes toward white as it does on camera
vec3 tone(vec3 c) {
  c *= uExposure;
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, vec3(luma), 0.1 + 0.3 * smoothstep(0.5, 2.5, luma));
  c = clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  return pow(c, vec3(1.0 / 2.2));
}
`;

// Shared by props, bridges, pickups, and the cockpit
const OBJECT_VS = `${GLSL_HEAD}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec2 aMat;
uniform mat4 uViewProj, uModel;
uniform vec4 uBridge;      // start z, end z, sag, sway
uniform float uBridgeDrop; // meters the deck has fallen
out vec3 vPos, vNormal, vColor, vLocal;
out vec2 vMat;
void main() {
  vec3 p = aPos;
  vLocal = aPos;
  if (uBridge.y > uBridge.x) {
    float arc = sin(3.14159 * clamp((p.z - uBridge.x) / (uBridge.y - uBridge.x), 0.0, 1.0));
    float loose = fract(sin(floor(p.z * 2.0) * 12.99) * 437.5);
    p.y -= arc * uBridge.z + uBridgeDrop * (0.7 + loose * 0.6);
    p.x += arc * uBridge.w + uBridgeDrop * (loose - 0.5) * 0.25;
  }
  vec4 world = uModel * vec4(p, 1.0);
  vPos = world.xyz;
  vNormal = mat3(uModel) * aNormal;
  vColor = aColor;
  vMat = aMat;
  gl_Position = uViewProj * world;
}`;

const OBJECT_FS = `${GLSL_HEAD}${GLSL_LIGHT}${GLSL_TONE}
in vec3 vPos, vNormal, vColor, vLocal;
in vec2 vMat; // gloss (+2 stone or bark, +4 leaves), glow
uniform vec3 uTint;
uniform float uGrain; // leather and plastic grain inside the cabin
out vec4 outColor;

vec4 grainAt(vec3 p, vec3 side) {
  return texture(uNoise, p.zy) * side.x + texture(uNoise, p.xz) * side.y + texture(uNoise, p.xy) * side.z;
}

void main() {
  vec3 albedo = vColor * uTint;
  vec3 n = normalize(vNormal);
  float kind = vMat.x > 3.5 ? 2.0 : vMat.x > 1.5 ? 1.0 : 0.0;
  float gloss = vMat.x - kind * 2.0;
  if (kind > 0.5 || uGrain > 0.0) {
    vec3 side = pow(abs(n), vec3(4.0));
    side /= side.x + side.y + side.z;
    if (kind < 0.5) {
      vec4 g = mix(grainAt(vLocal * 17.0, side), grainAt(vLocal.yzx * 29.0 + 0.3, side.yzx), 0.5);
      n = normalize(n + (g.rgb - 0.5) * vec3(1.0, 1.0, 0.35) * uGrain);
      albedo *= 0.9 + g.g * 0.2;
    } else if (kind < 1.5) {
      vec4 wide = grainAt(vLocal * 0.31, side);
      vec4 fine = grainAt(vLocal * 1.35, side);
      n = normalize(n + (wide.rga - 0.5) * 0.75 + (fine.grg - 0.5) * 0.65);
      albedo *= (0.5 + wide.g * 0.55 + fine.r * 0.45) * (0.72 + 0.28 * smoothstep(0.0, 0.14, wide.a));
      albedo = mix(albedo, albedo * vec3(1.12, 1.0, 0.82), wide.r);
    } else {
      albedo *= 0.78 + 0.44 * grainAt(vLocal * 0.9, side).g;
    }
  }
  gloss = clamp(gloss + uWet * 0.25, 0.0, 1.0);
  vec3 c = shade(vPos, n, albedo, gloss, 0.02 + gloss * 0.5);
  if (kind > 1.5) {
    // Thin leaves glow a little when the sun is behind them
    float through = pow(max(dot(normalize(vPos - uCam), uSunDir), 0.0), 3.0);
    c += albedo * uSunCol * through * 0.5;
  }
  outColor = vec4(tone(fogged(c + albedo * vMat.y, vPos)), 1.0);
}`;

const DEPTH_FS = `${GLSL_HEAD}
void main() {}`;

const TERRAIN_VS = `${GLSL_HEAD}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor; // x: 1 on cliff walls, y: depth below the lip
uniform mat4 uViewProj;
out vec3 vPos, vNormal;
out vec2 vWall;
void main() {
  vPos = aPos;
  vNormal = aNormal;
  vWall = aColor.xy;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}`;

const TERRAIN_FS = `${GLSL_HEAD}${GLSL_LIGHT}${GLSL_TONE}
in vec3 vPos, vNormal;
in vec2 vWall;
uniform vec3 uBiomeEnd;
uniform float uCycle; // endless course length of one biome round, or 0
uniform vec3 uSurface[4];
uniform vec3 uSubsurface[4];
out vec4 outColor;

// Rounded stones scattered in patches, thicker beyond the road
float pebbles(vec2 p, vec4 w) {
  float cell = texture(uNoise, p * 0.43).a;
  float patchy = texture(uNoise, p * 0.071 + 0.4).g;
  float much = dot(w, vec4(0.2, 0.04, 0.2, 0.55)) + smoothstep(3.6, 6.5, abs(p.x)) * 0.16;
  return smoothstep(0.3, 0.75, cell) * smoothstep(1.0 - much, 1.14 - much, patchy + 0.18);
}

float bump(vec2 p, vec4 w) {
  vec4 a = texture(uNoise, p * 0.13);
  vec4 b = texture(uNoise, p * 0.53);
  float ripple = sin(p.y * 5.5 + a.r * 14.0 + p.x * 0.8) * 0.5 + 0.5;
  // Two wheel ruts with pushed-up edges
  float rut = (abs(p.x) - 1.0) / 0.3;
  float track = (rut * rut * 1.6 - 1.0) * exp(-rut * rut) * 0.06;
  return track + pebbles(p, w) * 0.035
       + w.x * (ripple * 0.05 + b.g * 0.05) + w.y * (a.g * 0.22 + b.r * 0.05)
       + w.z * (a.r * 0.2 + b.g * 0.1) + w.w * (b.r * 0.14 + a.a * 0.12 + a.r * 0.2);
}

void main() {
  vec2 p = vPos.xz;
  vec3 n = normalize(vNormal);
  float dist = length(vPos - uCam);
  vec4 big = texture(uNoise, p * 0.017);
  vec4 mid = texture(uNoise, p * 0.11);
  vec4 fine = texture(uNoise, p * 0.83);

  // Biome weights with a ragged border
  float z = vPos.z + (mid.r - 0.5) * 9.0;
  float wrapped = uCycle > 0.0 && z > 0.0 ? mod(z, uCycle) : z;
  vec3 past = smoothstep(uBiomeEnd - 2.0, uBiomeEnd + 2.0, vec3(wrapped));
  vec4 w = vec4(1.0 - past.x, past.x * (1.0 - past.y), past.y * (1.0 - past.z), past.z);
  if (uCycle > 0.0) w = mix(w, vec4(1.0, 0.0, 0.0, 0.0), smoothstep(uCycle - 4.0, uCycle, wrapped));

  vec3 surface = uSurface[0] * w.x + uSurface[1] * w.y + uSurface[2] * w.z + uSurface[3] * w.w;
  vec3 sub = uSubsurface[0] * w.x + uSubsurface[1] * w.y + uSubsurface[2] * w.z + uSubsurface[3] * w.w;
  float gloss = 0.08;
  float spec = 0.03;
  vec3 albedo;

  if (vWall.x > 0.5) {
    // Cliff strata fading into the dark
    vec4 rock = texture(uNoise, vec2(vPos.x * 0.06, vPos.y * 0.09));
    float bands = sin(vPos.y * 2.6 + rock.r * 5.0) * 0.5 + 0.5;
    albedo = mix(sub, surface, bands * 0.45) * (0.55 + rock.a * 0.6);
    albedo *= exp(-vWall.y * 0.11);
    n = normalize(n + vec3(rock.g - 0.5, rock.a - 0.5, 0.0) * 0.7);
  } else {
    float x = abs(p.x);
    float road = 1.0 - smoothstep(4.0, 5.6, x + (mid.g - 0.5) * 1.6);
    float ruts = exp(-pow((x - 1.0 + (mid.r - 0.5) * 0.25) / 0.3, 2.0)) * road;
    float steep = smoothstep(0.82, 0.6, n.y);

    albedo = mix(surface, sub, clamp(mid.r * 0.7 + steep * 0.8 - 0.1, 0.0, 1.0));
    albedo *= 0.78 + big.g * 0.44;
    albedo *= 0.88 + fine.b * 0.24;

    // Real dunes are paler and redder than the map color
    albedo = mix(albedo, albedo * vec3(0.8, 0.77, 1.22), w.x);
    albedo = mix(albedo, albedo * vec3(0.78, 0.92, 1.05), w.z);
    // Scrub, moss, and lichen away from the wheels
    float wild = smoothstep(5.0, 8.5, x) * (1.0 - steep);
    float growth = smoothstep(0.46, 0.62, big.r * 0.55 + mid.g * 0.45);
    albedo = mix(albedo, vec3(0.085, 0.1, 0.032) * (0.6 + fine.g * 0.9), wild * growth * w.z * 0.9);
    albedo = mix(albedo, vec3(0.2, 0.2, 0.12) * (0.6 + fine.g * 0.8), wild * growth * w.w * 0.5);
    albedo = mix(albedo, vec3(0.27, 0.2, 0.12) * (0.7 + fine.g * 0.6), wild * growth * w.x * 0.45);
    // Bare rock shows through snow on steep banks
    albedo = mix(albedo, vec3(0.13, 0.14, 0.15) * (0.5 + mid.r), smoothstep(0.45, 0.75, steep + mid.a * 0.2) * w.y);

    // Rock cracks, snow blue shadows, mud puddles
    albedo *= mix(1.0, 0.6 + 0.4 * smoothstep(0.02, 0.16, mid.a), w.w);
    float stones = pebbles(p, w) * (1.0 - smoothstep(30.0, 80.0, dist));
    vec3 stone = mix(vec3(0.2, 0.18, 0.16), vec3(0.42, 0.37, 0.31), texture(uNoise, p * 0.19 + 0.7).r) * (0.65 + fine.r * 0.7);
    albedo = mix(albedo, mix(stone, surface * 0.7, 0.35), stones * 0.85);
    albedo = mix(albedo, albedo * vec3(0.8, 0.9, 1.08), w.y * mid.g * 0.6);
    float puddle = smoothstep(0.66, 0.71, mid.g + ruts * 0.1 + uWet * 0.04) * (w.z + w.w * uWet * 0.5);

    // Packed road with tire tread pressed into the ruts
    albedo = mix(albedo, mix(sub, surface, 0.45) * (0.8 + mid.r * 0.3), road * 0.55 * (1.0 - w.y * 0.5));
    float tread = step(0.5, fract(p.y * 3.2 + x * 1.6)) * (1.0 - smoothstep(12.0, 34.0, dist));
    albedo *= 1.0 - ruts * (0.28 + tread * 0.2);
    // Hollows between bumps get less sky light
    albedo *= mix(1.0, 0.7 + 0.6 * texture(uNoise, p * 0.53).g, 1.0 - smoothstep(20.0, 60.0, dist));

    float relief = (1.0 - smoothstep(25.0, 75.0, dist)) * (1.0 - puddle);
    if (relief > 0.01) {
      float e = mix(0.035, 0.14, smoothstep(3.0, 30.0, dist));
      float h = bump(p, w);
      vec2 grad = vec2(bump(p + vec2(e, 0.0), w) - h, bump(p + vec2(0.0, e), w) - h) / e;
      n = normalize(n - vec3(grad.x, 0.0, grad.y) * relief * mix(0.75, 1.1, smoothstep(3.0, 30.0, dist)));
    }

    gloss = mix(gloss, 0.35, w.y);
    spec = mix(spec, 0.12, w.y);
    gloss = mix(gloss, 0.5, w.z);
    spec = mix(spec, 0.2, w.z);
    gloss = mix(gloss, 0.75, uWet * 0.7);
    spec = mix(spec, 0.3, uWet * 0.6);
    albedo *= 1.0 - uWet * 0.3;

    if (puddle > 0.01) {
      // Standing water: flat, dark, mirrors the sky, ringed by rain
      vec2 cell = p * 2.2;
      vec2 id = floor(cell);
      float rnd = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5);
      float age = fract(uFog.w * 1.4 + rnd);
      float r = length(fract(cell) - 0.5);
      float ring = sin((r - age * 0.5) * 40.0) * exp(-abs(r - age * 0.5) * 22.0) * (1.0 - age) * uWet;
      vec3 flatN = normalize(vec3(ring * 0.5, 1.0, ring * 0.5));
      n = normalize(mix(n, flatN, puddle));
      albedo = mix(albedo, sub * 0.22, puddle);
      gloss = mix(gloss, 0.95, puddle);
      spec = mix(spec, 0.5, puddle);
    }

    // Snow sparkle
    float glitter = step(0.93, texture(uNoise, p * 2.9 + uCam.xz * 0.003).b) * w.y;
    albedo += glitter * 0.7 * (1.0 - smoothstep(4.0, 26.0, dist));
  }

  vec3 c = shade(vPos, n, albedo, gloss, spec);
  outColor = vec4(tone(fogged(c, vPos)), 1.0);
}`;

const FULLSCREEN_VS = `${GLSL_HEAD}
out vec2 vNdc;
void main() {
  vNdc = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  gl_Position = vec4(vNdc, 1.0, 1.0);
}`;

const SKY_FS = `${GLSL_HEAD}${GLSL_TONE}
in vec2 vNdc;
uniform vec3 uRight, uUp, uFwd, uTop, uFogCol, uSunDir, uSunCol, uHeadDir;
uniform vec3 uLens; // fx, fy, horizon shift
uniform vec4 uSky;  // cloud, night, mist, time
uniform float uHeadPower;
uniform sampler2D uNoise;
out vec4 outColor;

// Sharp-crested mountain skyline
float ridge(float a, float row, float scale) {
  float big = texture(uNoise, vec2(a * scale, row)).r;
  float mid = 1.0 - abs(texture(uNoise, vec2(a * scale * 2.7, row + 0.13)).g * 2.0 - 1.0);
  float small = texture(uNoise, vec2(a * scale * 9.0, row + 0.31)).r;
  return big * 0.62 + mid * 0.3 + small * 0.08;
}

float cloudAt(vec2 p, vec2 drift) {
  vec2 bend = (texture(uNoise, p * 0.11 + drift).rg - 0.5) * 0.9;
  p += bend;
  return texture(uNoise, p * 0.042 + drift).r * 0.52 + texture(uNoise, p * 0.12 + drift * 1.7).g * 0.26
       + texture(uNoise, p * 0.34 + drift * 2.6).r * 0.14 + texture(uNoise, p * 0.95 + drift * 4.0).g * 0.08;
}

// Slopes facing the sun are lit, hollows are dark, and high ground keeps its snow
vec3 mountain(float a, float y, float crest, float row, float scale, vec3 stone, vec3 haze, float amount) {
  float turn = sin(a - atan(uSunDir.x, uSunDir.z));
  float face = texture(uNoise, vec2(a * scale * 5.0 + y * 1.5, y * 6.0 + row)).r - texture(uNoise, vec2(a * scale * 5.0 + y * 1.5 + 0.012, y * 6.0 + row)).r;
  float crag = texture(uNoise, vec2(a * 5.0, y * 16.0)).g;
  float lit = clamp(0.42 - turn * 0.2 + face * 7.0 + (crag - 0.5) * 0.5, 0.0, 1.0);
  float snow = smoothstep(0.62, 0.86, y / max(crest, 0.02) + (crag - 0.5) * 0.45) * smoothstep(0.07, 0.14, crest);
  vec3 c = mix(stone, uFogCol * 0.75, snow * 0.7) * (0.45 + lit * 0.9) + uSunCol * lit * mix(0.045, 0.2, snow);
  return mix(c, haze, amount);
}

void main() {
  vec3 dir = normalize(uRight * (vNdc.x / uLens.x) + uUp * ((vNdc.y - uLens.z) / uLens.y) + uFwd);
  float y = max(dir.y, 0.0);
  vec3 col = mix(uFogCol, uTop, pow(smoothstep(0.0, 0.75, y), 0.62));
  float toSun = max(dot(dir, uSunDir), 0.0);
  float night = uSky.y;
  float clear = 1.0 - uSky.x * 0.85;

  // Stars and moon after dark, sun before
  if (night > 0.3) {
    vec2 s = dir.xz / (dir.y + 0.35);
    float star = texture(uNoise, s * 1.7).b * texture(uNoise, s * 2.3 + 0.37).b;
    col += vec3(0.8, 0.9, 1.0) * smoothstep(0.72, 0.9, star) * (night - 0.3) * clear * smoothstep(0.05, 0.4, y);
  }
  float disc = smoothstep(0.9993, 0.9996, toSun);
  vec3 moon = vec3(0.85, 0.9, 1.0) * (0.65 + 0.5 * texture(uNoise, dir.xy * 9.0).r);
  col += mix(uSunCol * 5.0, moon, smoothstep(0.6, 0.9, night)) * disc * clear;
  col += uSunCol * (pow(toSun, 350.0) * 0.5 + pow(toSun, 24.0) * 0.16) * clear;

  // Two drifting cloud layers, lit toward the sun
  vec2 cp = dir.xz / (dir.y + 0.12);
  vec2 drift = vec2(uSky.w * 0.004, uSky.w * 0.002);
  float puff = cloudAt(cp, drift);
  float edge = 0.61 - uSky.x * 0.3;
  float cover = smoothstep(edge, edge + 0.16, puff) * smoothstep(0.01, 0.2, y);
  // Sample again toward the sun: thicker that way means this part is in shade
  vec2 sunward = normalize(uSunDir.xz / (uSunDir.y + 0.12) - cp + 1e-4) * 0.55;
  float light = clamp(0.55 + (puff - cloudAt(cp + sunward, drift)) * 3.2 - smoothstep(edge, edge + 0.4, puff) * 0.3, 0.0, 1.0);
  vec3 cloudCol = mix(uFogCol * 0.62, uFogCol * 1.02 + uSunCol * (0.2 + 0.35 * pow(toSun, 5.0)) * (1.0 - night * 0.6), light);
  col = mix(col, cloudCol, cover * 0.92);

  // Layered mountain silhouettes
  float a = atan(dir.x, dir.z);
  float far = 0.035 + ridge(a, 0.21, 0.35) * 0.15;
  float near = 0.005 + ridge(a, 0.63, 0.6) * 0.12;
  vec3 stone = uTop * 0.3 + uFogCol * 0.12;
  col = mix(col, mountain(a, dir.y, far, 0.21, 0.35, stone, uFogCol, 0.6), smoothstep(far + 0.0012, far - 0.0012, dir.y));
  col = mix(col, mountain(a, dir.y, near, 0.63, 0.6, stone, uFogCol, 0.36), smoothstep(near + 0.0012, near - 0.0012, dir.y));

  // Haze and mist swallow the horizon, and headlights light the mist
  float veil = exp(-y * mix(16.0, 3.2, uSky.z));
  float beam = pow(max(dot(dir, uHeadDir), 0.0), 22.0) * uHeadPower * uSky.z;
  col = mix(col, uFogCol + vec3(1.0, 0.93, 0.8) * beam * 0.055, veil);
  outColor = vec4(tone(col), 1.0);
}`;

// Rain, snow, and wind streaks: instanced quads wrapped in a box around the camera
const PRECIP_VS = `${GLSL_HEAD}
layout(location = 0) in vec4 aSeed;
uniform mat4 uViewProj;
uniform vec3 uCam, uFwd, uBox, uShift, uVel; // uVel: streak relative to the camera
uniform vec3 uShape; // width, streak seconds, sway
uniform float uTime;
out vec2 vUv;
out float vFade;
void main() {
  vec3 center = uCam + uFwd * uBox.z * 0.38;
  vec3 p = aSeed.xyz * uBox + uShift * (0.8 + 0.4 * aSeed.w);
  p.x += sin(uTime * 1.3 + aSeed.w * 40.0) * uShape.z;
  p = mod(p - center, uBox) - uBox * 0.5 + center;
  vec2 corner = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2.0 - 1.0;
  vec3 streak = uVel * uShape.y * 0.5;
  vec3 view = normalize(p - uCam);
  float len = length(streak);
  vec3 along = len > uShape.x ? streak : normalize(cross(view, vec3(1.0, 0.0, 0.0))) * uShape.x;
  vec3 side = normalize(cross(view, along)) * uShape.x * (0.6 + 0.8 * aSeed.w);
  vec3 world = p + along * corner.y + side * corner.x;
  float d = length(p - uCam);
  vFade = smoothstep(1.6, 3.5, d) * (1.0 - smoothstep(uBox.z * 0.5, uBox.z * 0.8, d));
  vUv = corner;
  gl_Position = uViewProj * vec4(world, 1.0);
}`;

const PRECIP_FS = `${GLSL_HEAD}
in vec2 vUv;
in float vFade;
uniform vec4 uColor;
out vec4 outColor;
void main() {
  float a = (1.0 - vUv.x * vUv.x) * (1.0 - vUv.y * vUv.y);
  outColor = vec4(uColor.rgb, uColor.a * a * vFade);
}`;

// Tire spray and drifting fog wisps
const SPRITE_VS = `${GLSL_HEAD}
layout(location = 0) in vec4 aCenter; // xyz, radius
layout(location = 1) in vec4 aTint;
uniform mat4 uViewProj;
uniform vec3 uRight, uUp;
out vec2 vUv;
out vec4 vTint;
out vec3 vPos;
void main() {
  vUv = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2.0 - 1.0;
  vTint = aTint;
  vPos = aCenter.xyz + (uRight * vUv.x + uUp * vUv.y) * aCenter.w;
  gl_Position = uViewProj * vec4(vPos, 1.0);
}`;

const SPRITE_FS = `${GLSL_HEAD}${GLSL_TONE}
in vec2 vUv;
in vec4 vTint;
in vec3 vPos;
uniform sampler2D uNoise;
uniform vec3 uLight;
uniform vec4 uHead;
uniform vec3 uHeadDir;
out vec4 outColor;
void main() {
  float soft = max(0.0, 1.0 - dot(vUv, vUv));
  float puff = texture(uNoise, vUv * 0.16 + vPos.xz * 0.02).r;
  vec3 toLamp = vPos - uHead.xyz;
  float beam = pow(max(dot(normalize(toLamp), uHeadDir), 0.0), 14.0) * uHead.w / (1.0 + dot(toLamp, toLamp) * 0.004);
  vec3 c = vTint.rgb * (uLight + vec3(1.0, 0.93, 0.8) * beam * 0.45);
  outColor = vec4(tone(c), vTint.a * soft * smoothstep(0.2, 0.75, puff));
}`;

// World seen through the windshield: water drops, wipers, glow, speed vignette
const GLASS_FS = `${GLSL_HEAD}
in vec2 vNdc;
uniform sampler2D uScene;
uniform vec3 uRight, uUp, uFwd; // camera basis in cockpit space
uniform vec3 uLens;
uniform vec4 uGlass; // rain, time, speed ratio, aspect
uniform vec2 uWiper; // phase, rate
uniform vec2 uHurt;  // body damage 0-1, hit flash 0-1
uniform vec3 uSunSpot; // sun on screen in xy, shaft strength in z
uniform float uFilm;   // film grain strength
uniform sampler2D uNoise;
out vec4 outColor;

vec3 hash3(vec2 p) {
  vec3 q = vec3(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9)));
  return fract(sin(q) * 43758.5453);
}

// Returns a lens offset in xy and coverage in z
vec3 beads(vec2 g, float cells, float amount, float t) {
  vec2 q = g * cells;
  vec2 id = floor(q);
  vec3 r = hash3(id);
  vec2 d = fract(q) - 0.5 - (r.xy - 0.5) * 0.55;
  d.y *= 0.85;
  float life = fract(r.z * 7.0 + t * 0.09);
  float size = (0.1 + 0.24 * r.z) * smoothstep(0.0, 0.08, life) * smoothstep(1.0, 0.75, life);
  float on = step(fract(r.x * 5.3 + r.y), amount);
  float m = smoothstep(size, size * 0.55, length(d)) * on;
  return vec3(d / max(size, 0.02) * m, m);
}

vec3 runners(vec2 g, float amount, float t) {
  vec2 q = g * vec2(16.0, 3.4);
  float col = floor(q.x);
  vec3 c = hash3(vec2(col, 3.0));
  q.y += t * (0.35 + c.x * 0.5) + c.y * 9.0;
  vec2 id = vec2(col, floor(q.y));
  vec3 r = hash3(id + 17.0);
  vec2 f = vec2(fract(q.x) - 0.5, fract(q.y));
  float wobble = (r.x - 0.5) * 0.4 + sin(g.y * 34.0 + r.y * 20.0) * 0.07;
  float on = step(r.z, amount * 0.75);
  vec2 d = vec2(f.x - wobble, (f.y - 0.2) * 4.7);
  float head = smoothstep(0.24, 0.13, length(d)) * on;
  float trail = smoothstep(0.11, 0.04, abs(f.x - wobble)) * smoothstep(0.2, 0.3, f.y) * smoothstep(0.95, 0.35, f.y) * on;
  return vec3(d / 0.24 * head + vec2((f.x - wobble) / 0.11 * trail * 0.5, 0.0), max(head, trail * 0.6));
}

float sinceWiped(vec2 g, vec2 pivot) {
  vec2 d = g - pivot;
  float r = length(d);
  float s = (atan(d.y, d.x) - 0.1) / 1.85; // same sweep as the wiper meshes
  if (r < 0.05 || r > 0.46 || s < 0.0 || s > 1.0) return 9.0;
  float pass = acos(1.0 - 2.0 * s);
  return min(mod(uWiper.x - pass, 6.28318), mod(uWiper.x + pass, 6.28318)) / uWiper.y;
}

void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  float rain = uGlass.x;
  vec2 shift = vec2(0.0);
  float wet = 0.0;
  float mistLod = 0.0;

  if (rain > 0.01) {
    vec3 dir = uRight * (vNdc.x / uLens.x) + uUp * ((vNdc.y - uLens.z) / uLens.y) + uFwd;
    vec2 g = dir.xy * (1.15 - 0.28 * 0.3226) / max(dir.z + 0.3226 * dir.y, 0.05);
    float since = min(sinceWiped(g, vec2(0.02, -0.26)), sinceWiped(g, vec2(0.66, -0.26)));
    float regrow = smoothstep(0.05, 1.3, since);
    float amount = rain * regrow;
    vec3 a = beads(g, 34.0, amount * 0.75, uGlass.y);
    vec3 b = beads(g + 3.7, 19.0, amount * 0.6, uGlass.y * 0.8);
    vec3 c = runners(g, amount, uGlass.y);
    shift = a.xy * 0.018 + b.xy * 0.03 + c.xy * 0.03;
    wet = max(max(a.z, b.z), c.z);
    mistLod = rain * regrow * 2.2 * (1.0 - wet);
  }

  vec3 col = textureLod(uScene, clamp(uv - shift * vec2(1.0 / uGlass.w, 1.0) * 2.2, 0.002, 0.998), mistLod).rgb;
  if (wet > 0.0) {
    float lit = dot(normalize(vec3(shift * 60.0, 1.0)), normalize(vec3(-0.4, 0.75, 0.5)));
    col = col * (0.82 + 0.3 * lit) + pow(max(lit, 0.0), 24.0) * 0.3 * wet * (0.2 + col);
  }

  // Soft glow around bright areas
  vec3 glow = textureLod(uScene, uv, 4.0).rgb * 0.6 + textureLod(uScene, uv, 5.5).rgb * 0.4;
  col += max(glow - 0.55, 0.0) * 0.4;

  // Shafts of light fan out from the sun wherever the view toward it is clear
  if (uSunSpot.z > 0.01) {
    vec2 stride = (uSunSpot.xy - uv) / 16.0;
    float start = hash3(gl_FragCoord.xy).x;
    vec3 shafts = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      vec3 s = textureLod(uScene, clamp(uv + stride * (float(i) + start), 0.0, 1.0), 2.5).rgb;
      shafts += max(s - 0.72, 0.0);
    }
    col += shafts / 16.0 * uSunSpot.z * smoothstep(1.1, 0.1, length((uSunSpot.xy - uv) * vec2(uGlass.w, 1.0)));
  }

  // Windshield cracks spread from two impact points as the body takes damage
  if (uHurt.x > 0.3) {
    vec3 ray = uRight * (vNdc.x / uLens.x) + uUp * ((vNdc.y - uLens.z) / uLens.y) + uFwd;
    vec2 q = ray.xy / max(ray.z, 0.2);
    for (int i = 0; i < 2; i++) {
      vec2 d = q - (i == 0 ? vec2(0.52, 0.2) : vec2(-0.36, 0.08));
      float r = length(d);
      float a = atan(d.y, d.x) * 2.5465 + texture(uNoise, d * 0.7 + float(i) * 0.3).r * 0.9;
      float reach = (uHurt.x - 0.3 - float(i) * 0.25) * 0.75;
      float spoke = abs(fract(a) - 0.5) * r;
      float ring = abs(fract(r * 11.0 + floor(a) * 0.37) - 0.5) / 11.0;
      float line = smoothstep(0.0022, 0.0006, spoke) + smoothstep(0.0016, 0.0004, ring) * step(r, reach * 0.5);
      col = mix(col, vec3(0.86, 0.91, 0.95), clamp(line, 0.0, 1.0) * 0.6 * step(r, reach));
    }
  }

  vec2 v = vNdc * vec2(0.9, 0.8);
  col *= 1.0 - smoothstep(0.45, 1.5, length(v)) * (0.25 + uGlass.z * 0.5);
  col = mix(col, vec3(0.75, 0.05, 0.03), uHurt.y * smoothstep(0.35, 1.5, length(v)) * 0.75);
  // Grain also hides banding in fog and dark skies
  col += (hash3(gl_FragCoord.xy + fract(uGlass.y) * 91.0).x - 0.5) * uFilm;
  outColor = vec4(col, 1.0);
}`;

const SCREEN_VS = `${GLSL_HEAD}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
uniform mat4 uViewProj, uModel;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = uViewProj * uModel * vec4(aPos, 1.0);
}`;

const SCREEN_FS = `${GLSL_HEAD}
in vec2 vUv;
uniform sampler2D uImage;
out vec4 outColor;
void main() {
  vec3 c = texture(uImage, vUv).rgb;
  float sheen = smoothstep(0.35, 0.0, abs(vUv.x * 0.6 + vUv.y - 0.5)) * 0.018;
  outColor = vec4(c + sheen, 1.0);
}`;

/* ---------------------------------------------------------- mesh building */

/** Collects triangles as [position, normal, linear color, gloss, glow]. */
class MeshBuilder {
  constructor() {
    this.data = [];
    this.transform = null; // optional (point) => point
  }

  vertex(p, n, c, gloss, glow) {
    this.data.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], gloss, glow);
  }

  tri(a, b, c, color, { gloss = 0.1, glow = 0, normals = null, outward = null } = {}) {
    const col = typeof color === "string" ? linearColor(color) : color;
    const pts = this.transform ? [a, b, c].map(this.transform) : [a, b, c];
    let face = V3.norm(V3.cross(V3.sub(pts[1], pts[0]), V3.sub(pts[2], pts[0])));
    if (outward) {
      const from = this.transform ? this.transform(outward) : outward;
      if (V3.dot(face, V3.sub(pts[0], from)) < 0) face = V3.scale(face, -1);
    }
    pts.forEach((p, i) => this.vertex(p, normals ? normals[i] : face, col, gloss, glow));
  }

  /** outward: a point behind the surface, used to orient the normal. */
  quad(a, b, c, d, color, opts) {
    this.tri(a, b, c, color, opts);
    this.tri(a, c, d, color, opts);
  }

  box(center, size, color, opts = {}) {
    const [x, y, z] = center;
    const [hx, hy, hz] = size.map((v) => v / 2);
    const corner = (i) => [x + (i & 1 ? hx : -hx), y + (i & 2 ? hy : -hy), z + (i & 4 ? hz : -hz)];
    for (const f of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) {
      this.quad(corner(f[0]), corner(f[1]), corner(f[2]), corner(f[3]), color, { ...opts, outward: center });
    }
  }

  /** Tapered cylinder between two points with smooth sides. */
  tube(p0, p1, r0, r1, color, { sides = 8, gloss = 0.1, glow = 0, cap = true } = {}) {
    const axis = V3.norm(V3.sub(p1, p0));
    const u = V3.norm(V3.cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const v = V3.cross(axis, u);
    const dir = (i) => {
      const a = (i / sides) * Math.PI * 2;
      return V3.add(V3.scale(u, Math.cos(a)), V3.scale(v, Math.sin(a)));
    };
    for (let i = 0; i < sides; i++) {
      const d0 = dir(i);
      const d1 = dir(i + 1);
      const a = V3.add(p0, V3.scale(d0, r0));
      const b = V3.add(p0, V3.scale(d1, r0));
      const c = V3.add(p1, V3.scale(d1, r1));
      const d = V3.add(p1, V3.scale(d0, r1));
      this.tri(a, b, c, color, { gloss, glow, normals: [d0, d1, d1] });
      this.tri(a, c, d, color, { gloss, glow, normals: [d0, d1, d0] });
      if (cap) {
        this.tri(p0, a, b, color, { gloss, glow, outward: p1 });
        this.tri(p1, d, c, color, { gloss, glow, outward: p0 });
      }
    }
  }

  /** Weathered boulder: an octahedron split `detail` times, then pushed around by noise. */
  boulder(center, radii, seed, colorAt, gloss = 0.12, detail = 3) {
    const faces = [];
    const axes = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]];
    for (let i = 0; i < 4; i++) {
      faces.push([[0, 1, 0], axes[i], axes[(i + 1) % 4]], [[0, -1, 0], axes[i], axes[(i + 1) % 4]]);
    }
    const split = (list) => list.flatMap(([a, b, c]) => {
      const ab = V3.norm(V3.add(a, b));
      const bc = V3.norm(V3.add(b, c));
      const ca = V3.norm(V3.add(c, a));
      return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]];
    });
    const lump = (d, f) => (valueNoise(d[0] * f + seed, d[1] * f + d[2] * f * 0.7) + valueNoise(d[2] * f + seed + 31, d[0] * f * 0.7 - d[1] * f)) / 2;
    const place = (d) => {
      const k = 0.6 + 0.5 * lump(d, 1.7) + 0.22 * lump(d, 4.3);
      return [center[0] + d[0] * radii[0] * k, center[1] + d[1] * radii[1] * k, center[2] + d[2] * radii[2] * k];
    };
    let list = faces;
    for (let i = 0; i < detail; i++) list = split(list);
    for (const f of list) {
      const pts = f.map(place);
      const flat = V3.norm(V3.cross(V3.sub(pts[1], pts[0]), V3.sub(pts[2], pts[0])));
      const face = V3.dot(flat, f[0]) < 0 ? V3.scale(flat, -1) : flat;
      // Between a smooth pebble and a chipped crag
      f.forEach((d, i) => this.vertex(pts[i], V3.norm(V3.add(V3.scale(d, 0.8), face)), colorAt(d), GRAIN_STONE + gloss, 0));
    }
  }

  /** Smooth surface from fn(u, v) => point over the unit square; up orients the normals. */
  surface(fn, nu, nv, color, up, opts = {}) {
    const e = 1e-3;
    const normal = (u, v) => {
      const n = V3.norm(V3.cross(V3.sub(fn(u + e, v), fn(u - e, v)), V3.sub(fn(u, v + e), fn(u, v - e))));
      return V3.dot(n, up) < 0 ? V3.scale(n, -1) : n;
    };
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const at = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv]);
        const p = at.map(([u, v]) => fn(u, v));
        const n = at.map(([u, v]) => normal(u, v));
        this.tri(p[0], p[1], p[2], color, { ...opts, normals: [n[0], n[1], n[2]] });
        this.tri(p[0], p[2], p[3], color, { ...opts, normals: [n[0], n[2], n[3]] });
      }
    }
  }
}

/**
 * Turn a signed distance function into a smooth mesh (naive surface nets).
 */
function addSdfMesh(mesh, sdf, min, max, step, colorAt, mapPoint, mapNormal, gloss) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / step) + 1);
  const at = (x, y, z) => x + n[0] * (y + n[1] * z);
  const pos = (x, y, z) => [min[0] + x * step, min[1] + y * step, min[2] + z * step];
  const field = new Float32Array(n[0] * n[1] * n[2]);
  for (let z = 0; z < n[2]; z++) {
    for (let y = 0; y < n[1]; y++) {
      for (let x = 0; x < n[0]; x++) field[at(x, y, z)] = sdf(pos(x, y, z));
    }
  }
  const cells = new Map();
  const cellVertex = (x, y, z) => {
    const key = at(x, y, z);
    if (cells.has(key)) return cells.get(key);
    let sum = [0, 0, 0];
    let count = 0;
    for (let i = 0; i < 8; i++) {
      for (const axis of [1, 2, 4]) {
        if (i & axis) continue;
        const a = [x + (i & 1), y + ((i >> 1) & 1), z + ((i >> 2) & 1)];
        const j = i | axis;
        const b = [x + (j & 1), y + ((j >> 1) & 1), z + ((j >> 2) & 1)];
        const fa = field[at(...a)];
        const fb = field[at(...b)];
        if (fa < 0 !== fb < 0) {
          sum = V3.add(sum, V3.mix(pos(...a), pos(...b), fa / (fa - fb)));
          count++;
        }
      }
    }
    const p = V3.scale(sum, 1 / Math.max(1, count));
    const e = step * 0.5;
    const normal = V3.norm([
      sdf([p[0] + e, p[1], p[2]]) - sdf([p[0] - e, p[1], p[2]]),
      sdf([p[0], p[1] + e, p[2]]) - sdf([p[0], p[1] - e, p[2]]),
      sdf([p[0], p[1], p[2] + e]) - sdf([p[0], p[1], p[2] - e]),
    ]);
    const vertex = { p: mapPoint(p), n: mapNormal(normal), c: colorAt(p, normal) };
    cells.set(key, vertex);
    return vertex;
  };
  const emit = (...v) => {
    for (const i of [0, 1, 2, 0, 2, 3]) mesh.vertex(v[i].p, v[i].n, v[i].c, gloss, 0);
  };
  for (let z = 1; z < n[2] - 1; z++) {
    for (let y = 1; y < n[1] - 1; y++) {
      for (let x = 1; x < n[0] - 1; x++) {
        const inside = field[at(x, y, z)] < 0;
        if (inside !== field[at(x + 1, y, z)] < 0) {
          emit(cellVertex(x, y - 1, z - 1), cellVertex(x, y, z - 1), cellVertex(x, y, z), cellVertex(x, y - 1, z));
        }
        if (inside !== field[at(x, y + 1, z)] < 0) {
          emit(cellVertex(x - 1, y, z - 1), cellVertex(x, y, z - 1), cellVertex(x, y, z), cellVertex(x - 1, y, z));
        }
        if (inside !== field[at(x, y, z + 1)] < 0) {
          emit(cellVertex(x - 1, y - 1, z), cellVertex(x, y - 1, z), cellVertex(x, y, z), cellVertex(x - 1, y, z));
        }
      }
    }
  }
}

/* ---------------------------------------------------------- world content */

const HILL_HEIGHT = { sand: 10, snow: 14, mud: 6, rock: 24 };

/** Ground height including the hills on either side of the road. */
function terrainHeight(x, z) {
  const base = getBaseTerrainY(z);
  const d = Math.abs(x) - 5.2;
  if (d <= 0) return base;
  const here = HILL_HEIGHT[getBiomeAt(z - 12).id];
  const next = HILL_HEIGHT[getBiomeAt(z + 12).id];
  const biome = getBiomeAt(z);
  const blend = here === next ? 0 : smoothstep01((z - (getBiomeEnd(z - 12) - 12)) / 24);
  const height = here + (next - here) * blend;
  const rolling = valueNoise(x * 0.04 + 40, z * 0.034) * 1.2 + valueNoise(x * 0.11 + 9, z * 0.1) * 0.35 - 0.38;
  const craggy = biome.id === "rock" ? Math.abs(valueNoise(x * 0.16, z * 0.15) - 0.5) * 7 : 0;
  const small = (valueNoise(x * 0.45, z * 0.45) - 0.45) * 0.8 * smoothstep01(d / 3);
  return base + small + (rolling * height + craggy) * smoothstep01(d / 36);
}

const SIDE_COLUMNS = [1.2, 2.6, 4, 5.2, 6.2, 7.4, 9, 11, 14, 18, 23, 29, 37, 48, 64, 88, 125, 180];
const TERRAIN_COLUMNS = [...SIDE_COLUMNS.map((x) => -x).reverse(), 0, ...SIDE_COLUMNS];
const WALL_DEPTHS = [0, 0.7, 1.6, 3, 5, 8, 12, 18, 27, 45];

/** Cliff edges wander off the straight lip once they leave the road. */
function cliffJag(x, seed) {
  const d = Math.abs(x) - 7;
  return d <= 0 ? 0 : (valueNoise(x * 0.16, seed) - 0.35) * 3.4 * smoothstep01(d / 5);
}

/** Append a grid of points (rows x columns) with smooth normals facing `toward`. */
function addTerrainGrid(data, rows, kindAt, toward) {
  const last = rows.length - 1;
  const cols = rows[0].length;
  const normals = rows.map((row, i) => row.map((_, j) => {
    const dv = V3.sub(rows[Math.min(last, i + 1)][j], rows[Math.max(0, i - 1)][j]);
    const du = V3.sub(row[Math.min(cols - 1, j + 1)], row[Math.max(0, j - 1)]);
    const n = V3.norm(V3.cross(dv, du));
    return V3.dot(n, toward) < 0 ? V3.scale(n, -1) : n;
  }));
  for (let i = 0; i < last; i++) {
    for (let j = 0; j < cols - 1; j++) {
      for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) {
        const p = rows[a][b];
        const n = normals[a][b];
        const kind = kindAt(a);
        data.push(p[0], p[1], p[2], n[0], n[1], n[2], kind[0], kind[1], 0, 0, 0);
      }
    }
  }
}

/** Ground, cliff walls, and chasm floor between z0 and z1. */
function buildTerrainChunk(holes, z0, z1) {
  const data = [];
  const step = CONFIG.RENDER3D.ROW_STEP_M;
  const edgeShift = (x, z) => {
    for (const hole of holes) {
      const before = hole.startM - z;
      const after = z - hole.endM;
      if (before >= 0 && before < 6) return cliffJag(x, hole.startM) * (1 - before / 6);
      if (after >= 0 && after < 6) return -cliffJag(x, hole.endM) * (1 - after / 6);
    }
    return 0;
  };
  const pointAt = (x, z) => [x, terrainHeight(x, z), z + edgeShift(x, z)];

  // Solid stretches of this chunk, split at holes
  let start = z0;
  const spans = [];
  for (const hole of holes) {
    if (hole.endM <= z0 || hole.startM >= z1) continue;
    if (hole.startM > start) spans.push([start, hole.startM]);
    start = hole.endM;
  }
  if (start < z1) spans.push([start, z1]);
  for (const [a, b] of spans) {
    const count = Math.max(1, Math.ceil((b - a) / step));
    const rows = [];
    for (let i = 0; i <= count; i++) {
      const z = a + ((b - a) * i) / count;
      rows.push(TERRAIN_COLUMNS.map((x) => pointAt(x, z)));
    }
    addTerrainGrid(data, rows, () => [0, 0], [0, 1, 0]);
  }

  for (const hole of holes) {
    for (const [z, facing] of [[hole.startM, 1], [hole.endM, -1]]) {
      if (z < z0 || z >= z1) continue;
      const rows = WALL_DEPTHS.map((depth) => TERRAIN_COLUMNS.map((x) => {
        const top = pointAt(x, z);
        // Undercut, so a falling jeep's camera never ends up inside the rock
        const bulge = -valueNoise(x * 0.35 + z, depth * 0.4) * Math.min(1.6, depth) - Math.min(2, depth * 0.4);
        return [top[0], top[1] - depth, top[2] + bulge * facing];
      }));
      addTerrainGrid(data, rows, (i) => [1, WALL_DEPTHS[i]], [0, 0, facing]);
    }
    if (hole.startM >= z0 && hole.startM < z1) {
      const floorY = getBaseTerrainY(hole.startM) - 38;
      const rows = [hole.startM - 8, hole.endM + 8].map((z) => TERRAIN_COLUMNS.map((x) => [x, floorY, z]));
      addTerrainGrid(data, rows, () => [1, 24], [0, 1, 0]);
    }
  }
  return data;
}

/** Striped lip and warning posts: red for a gap, amber for a loose bridge. */
function addHazardMarkers(mesh, hole) {
  const color = hole.isBridge ? "#f59e0b" : "#ef4444";
  const halfW = CONFIG.RENDER.ROAD_HALF_WIDTH_M;
  const z = hole.startM;
  const lift = (zz) => getBaseTerrainY(zz) + 0.035;
  for (let i = 0; i < 10; i++) {
    const x = -halfW + i * 0.96;
    const stripe = i % 2 ? "#f8fafc" : color;
    mesh.quad([x, lift(z - 1.1), z - 1.1], [x + 0.96, lift(z - 1.1), z - 1.1], [x + 0.96, lift(z), z], [x, lift(z), z], stripe, {
      glow: 0.35, outward: [x, -99, z],
    });
  }
  for (const side of [-1, 1]) {
    const x = side * (halfW + 0.35);
    const y = getBaseTerrainY(z - 0.6);
    for (let i = 0; i < 6; i++) {
      mesh.tube([x, y + i * 0.42, z - 0.6], [x, y + (i + 1) * 0.42, z - 0.6], 0.12, 0.12, i % 2 ? "#f8fafc" : color, { sides: 8, glow: 0.35 });
    }
    // Arrow boards point in from the roadside
    const cx = x + side * 0.9;
    mesh.box([cx, y + 1.7, z - 0.6], [1.5, 0.8, 0.07], color, { glow: 0.45 });
    for (const off of [-0.35, 0.15]) {
      const px = cx - side * off;
      const pz = z - 0.65;
      mesh.quad([px, y + 1.98, pz], [px - side * 0.25, y + 1.7, pz], [px, y + 1.42, pz], [px + side * 0.12, y + 1.7, pz], "#ffffff", { glow: 0.5, outward: [px, y + 1.7, z] });
    }
  }
}

function addGoalArch(mesh, z) {
  const halfW = CONFIG.RENDER.ROAD_HALF_WIDTH_M + 0.6;
  const y = getBaseTerrainY(z);
  const top = y + CONFIG.RENDER.GOAL_ARCH_HEIGHT_M;
  for (const side of [-1, 1]) {
    for (const dz of [-0.35, 0.35]) {
      mesh.tube([side * halfW, y - 0.5, z + dz], [side * halfW, top + 0.4, z + dz], 0.12, 0.12, "#d5dde6", { gloss: 0.6 });
    }
    for (let i = 0; i < 12; i++) {
      const a = y + i * 0.85;
      const flip = i % 2 ? 0.35 : -0.35;
      mesh.tube([side * halfW, a, z - flip], [side * halfW, a + 0.85, z + flip], 0.05, 0.05, "#aab6c3", { sides: 5 });
    }
    mesh.box([side * halfW, top + 0.6, z], [0.5, 0.4, 0.9], "#fff2c8", { glow: 2.2 });
    // Flag on each tower
    mesh.surface(
      (u, v) => [side * (halfW + u * 2.2), top + 0.9 + v * 1.1, z + Math.sin(u * 7) * 0.16],
      8, 2, side < 0 ? "#f59e0b" : "#ef4444", [0, 0, -1], { glow: 0.6 }
    );
  }
  const columns = 16;
  const cell = (halfW * 2) / columns;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < columns; col++) {
      mesh.box(
        [-halfW + (col + 0.5) * cell, top - 0.3 - row * cell, z], [cell, cell, 0.18],
        (row + col) % 2 ? "#15181d" : "#ffffff", { glow: (row + col) % 2 ? 0.05 : 0.7 }
      );
    }
  }
  for (let i = 0; i < 2; i++) {
    for (let col = 0; col < 10; col++) {
      const x = -4.8 + col * 0.96;
      const a = z + i * 0.8;
      mesh.quad([x, getBaseTerrainY(a) + 0.04, a], [x + 0.96, getBaseTerrainY(a) + 0.04, a], [x + 0.96, getBaseTerrainY(a + 0.8) + 0.04, a + 0.8], [x, getBaseTerrainY(a + 0.8) + 0.04, a + 0.8], (i + col) % 2 ? "#15181d" : "#ffffff", { outward: [x, -99, a] });
    }
  }
}

/** Green stop box for the braking lesson. */
function addStopZone(mesh, zone) {
  const y = getBaseTerrainY(zone.startM) + 0.04;
  const paint = (x0, x1, za, zb) =>
    mesh.quad([x0, y, za], [x1, y, za], [x1, y, zb], [x0, y, zb], "#22c55e", { glow: 0.3, outward: [x0, -99, za] });
  paint(-4.6, 4.6, zone.startM, zone.startM + 0.7);
  paint(-4.6, 4.6, zone.endM - 0.7, zone.endM);
  paint(-4.6, -4.1, zone.startM, zone.endM);
  paint(4.1, 4.6, zone.startM, zone.endM);
  for (let z = zone.startM + 3; z < zone.endM - 2; z += 3) paint(-0.2, 0.2, z, z + 1.4);
  for (const z of [zone.startM, zone.endM]) {
    for (const side of [-1, 1]) {
      mesh.tube([side * 5.1, y, z], [side * 5.1, y + 2.6, z], 0.08, 0.08, "#e8edf2");
      mesh.box([side * 5.1, y + 2.3, z], [0.9, 0.7, 0.08], "#22c55e", { glow: 0.6 });
    }
  }
}

/** Two pairs of blue posts for the steering lesson. */
function addGates(mesh, gates, halfWidth) {
  for (const gate of gates) {
    const y = getBaseTerrainY(gate.z);
    for (const side of [-1, 1]) {
      const x = gate.x + side * (halfWidth + 0.15);
      mesh.tube([x, y - 0.2, gate.z], [x, y + 2.8, gate.z], 0.1, 0.1, "#2f8cff", { glow: 0.5 });
    }
    mesh.box([gate.x, y + 2.9, gate.z], [halfWidth * 2 + 0.5, 0.45, 0.1], "#2f8cff", { glow: 0.6 });
  }
}

/** Ice, bog, or soft sand draped over the road with a ragged edge. */
function buildPatch(h) {
  const mesh = new MeshBuilder();
  const look = {
    ice: { color: "#3f93bd", rim: "#8cc9e4", gloss: 0.9, glow: 0 },
    bog: { color: "#1c1109", rim: "#3a2413", gloss: 0.95, glow: 0 },
    soft: { color: "#f3d9a0", rim: "#d8b36c", gloss: 0.05, glow: 0.04 },
  }[h.kind];
  const sides = 36;
  const edge = (a, k) => {
    const r = k * (0.88 + 0.2 * valueNoise(Math.cos(a) * 2 + h.z, Math.sin(a) * 2 + 7));
    const x = h.x + Math.cos(a) * h.halfW * r;
    const z = h.z + Math.sin(a) * h.halfL * r;
    const mound = h.kind === "soft" ? (1 - k) * 0.35 + Math.sin(z * 4) * 0.03 * (1 - k) : 0;
    return [x, terrainHeight(x, z) + 0.07 + mound, z];
  };
  const rings = [0, 0.35, 0.65, 0.86, 1];
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const up = [0, 1, 0];
      const opts = h.kind === "soft" ? { gloss: look.gloss, glow: look.glow, outward: [h.x, -99, h.z] } : { gloss: look.gloss, glow: look.glow, normals: [up, up, up] };
      mesh.quad(edge(a0, rings[j]), edge(a1, rings[j]), edge(a1, rings[j + 1]), edge(a0, rings[j + 1]), j === 3 ? look.rim : look.color, opts);
    }
  }
  return mesh.data;
}

/** Boulder or log, centered on the origin. */
function buildSolidHazard(kind, biomeId) {
  const mesh = new MeshBuilder();
  if (kind === "log") {
    mesh.tube([-1.7, 0, 0], [1.7, 0, 0], 0.36, 0.31, "#5d4029", { sides: 12 });
    mesh.tube([-1.74, 0, 0], [-1.7, 0, 0], 0.3, 0.3, "#b88f5f", { sides: 12 });
    mesh.tube([1.7, 0, 0], [1.74, 0, 0], 0.26, 0.26, "#b88f5f", { sides: 12 });
    mesh.tube([0.6, 0.2, 0], [0.9, 0.75, 0.1], 0.09, 0.04, "#5d4029", { sides: 6 });
    return mesh.data;
  }
  const color = { sand: "#8d6238", snow: "#8ea3b3", mud: "#5b4a3b", rock: "#6f777d" }[biomeId];
  const big = kind === "roller" ? 1.15 : 1;
  mesh.boulder([0, 0, 0], [0.95 * big, 0.9 * big, 0.95 * big], 5, (n) => linearColor(biomeId === "snow" && n[1] > 0.4 ? "#f2f8fd" : color));
  return mesh.data;
}

/** Blue toolbox with a white cross. */
function buildRepairKit() {
  const mesh = new MeshBuilder();
  const opts = { gloss: 0.6, glow: 0.35 };
  mesh.box([0, 0, 0], [0.9, 0.55, 0.42], "#1d5fd6", opts);
  mesh.box([0, 0.3, 0], [0.94, 0.07, 0.46], "#123f94", opts);
  for (const z of [-0.22, 0.22]) {
    mesh.box([0, 0, z], [0.34, 0.11, 0.02], "#ffffff", { glow: 0.6 });
    mesh.box([0, 0, z], [0.11, 0.34, 0.02], "#ffffff", { glow: 0.6 });
  }
  for (const x of [-0.18, 0.18]) mesh.tube([x, 0.33, 0], [x, 0.46, 0], 0.03, 0.03, "#c9d3de", opts);
  mesh.tube([-0.2, 0.47, 0], [0.2, 0.47, 0], 0.035, 0.035, "#c9d3de", opts);
  return mesh.data;
}

/** Bridge at rest; the vertex shader adds sag, sway, and collapse. */
function buildBridge(bridge) {
  const mesh = new MeshBuilder();
  const halfW = CONFIG.RENDER.ROAD_HALF_WIDTH_M;
  const deck = (z) => {
    const t = (z - bridge.startM) / (bridge.endM - bridge.startM);
    return getBridgeLineY(bridge, z) - Math.sin(Math.PI * t) * 0.35;
  };
  for (let z = bridge.startM; z < bridge.endM - 0.05; z += 0.5) {
    const r = hash01(z * 2);
    const tone = linearColor(shadeRgb([150, 102, 58], 0.7 + r * 0.45));
    const y = deck(z + 0.21) - 0.06;
    mesh.box([(r - 0.5) * 0.3, y, z + 0.21], [halfW * 2 - r * 0.4, 0.11, 0.4], tone);
  }
  for (const side of [-1, 1]) {
    const x = side * halfW;
    for (let z = bridge.startM; z < bridge.endM - 0.01; z += 2) {
      const end = Math.min(bridge.endM, z + 2);
      const droop = (zz) => deck(zz) + 1.15 - Math.sin((Math.PI * (zz - bridge.startM)) / (bridge.endM - bridge.startM)) * 0.2;
      mesh.tube([x, droop(z), z], [x, droop(end), end], 0.045, 0.045, "#cdb07c", { sides: 6, cap: false });
      mesh.tube([x, deck(z) + 0.03, z], [x, deck(end) + 0.03, end], 0.05, 0.05, "#8d7450", { sides: 6, cap: false });
      mesh.tube([x, deck(z), z], [x, droop(z), z], 0.022, 0.022, "#cdb07c", { sides: 5, cap: false });
    }
  }
  return mesh.data;
}

function buildCanister() {
  const mesh = new MeshBuilder();
  const red = "#d3211c";
  const opts = { gloss: 0.6, glow: 0.35 };
  mesh.box([0, 0, 0], [0.74, 0.86, 0.3], red, opts);
  mesh.box([0, 0, 0], [0.64, 0.95, 0.24], red, opts);
  for (const z of [-0.16, 0.16]) {
    for (const flip of [-1, 1]) {
      mesh.quad([-0.27, -0.3 * flip, z], [-0.2, -0.36 * flip, z], [0.27, 0.3 * flip, z], [0.2, 0.36 * flip, z], "#ffd9d2", { gloss: 0.5, glow: 0.5, outward: [0, 0, 0] });
    }
  }
  for (const x of [-0.18, 0, 0.18]) mesh.tube([x, 0.46, 0], [x, 0.58, 0], 0.03, 0.03, red, opts);
  mesh.tube([-0.22, 0.59, 0], [0.22, 0.59, 0], 0.035, 0.035, red, opts);
  mesh.tube([0.31, 0.4, 0], [0.4, 0.56, 0], 0.075, 0.075, "#f5c542", { gloss: 0.7, glow: 0.4 });
  return mesh.data;
}

/* --------------------------------------------------------------- cockpit */

// Cockpit space: driver's eye at the origin, x right, y up, z forward
const WHEEL = { center: [0, -0.43, 0.58], radius: 0.185, rim: 0.0155, tilt: 0.38, grip: 0.98 };
const MIRRORS = [
  { unit: 5, width: 640, height: 160, center: [0.4, 0.2, 0.8535], size: [0.256, 0.066], zoom: 1.9, turn: 0 },
  { unit: 6, width: 320, height: 236, center: [-1.04, -0.07, 1.0255], size: [0.196, 0.146], zoom: 2, turn: 0.16 },
];
const WIPER_PIVOTS = [[0.02, -0.26], [0.66, -0.26]];
const ELBOW = [0.34, -0.74, 0.12];

/** Point on the (slightly raked) windshield for glass coordinates x, y. */
function glassPoint(x, y, off = 0) {
  return [x, y, 1.15 - (y + 0.28) * 0.3226 - off];
}

function buildJeepExterior() {
  const mesh = new MeshBuilder();
  const cx = 0.3;
  const paint = "#c8460f";
  mesh.surface((u, v) => {
    const s = u * 2 - 1;
    const bulge = 0.032 * Math.exp(-((s * 2.6) ** 4)) * smoothstep01(v * 5);
    return [cx + s * (0.66 - v * 0.07), -0.3 - 0.05 * v * v - 0.06 * s ** 6 + bulge, 1.2 + v * 1.2];
  }, 28, 12, paint, [0, 1, 0], { gloss: 0.85 });
  for (const side of [-1, 1]) {
    // Fenders, hood latches, and indicator lamps
    mesh.surface((u, v) => [cx + side * (0.6 + u * 0.34), -0.37 - 0.07 * u * u - 0.07 * (v * 2 - 1) ** 4, 1.35 + v * 1.0], 6, 10, "#23282f", [0, 1, 0], { gloss: 0.35 });
    mesh.box([cx + side * 0.56, -0.335, 1.75], [0.03, 0.03, 0.1], "#15181c", { gloss: 0.5 });
    mesh.box([cx + side * 0.78, -0.365, 2.1], [0.1, 0.035, 0.06], "#ff9d2e", { glow: 0.35, gloss: 0.6 });
  }
  for (const x of [-0.12, 0.12]) mesh.box([cx + x, -0.288, 1.6], [0.07, 0.012, 0.3], "#1b1f25");
  // Driver's door mirror
  mesh.tube([-0.84, -0.2, 1.02], [-0.98, -0.13, 1.06], 0.012, 0.012, "#14181d");
  mesh.box([-1.04, -0.07, 1.06], [0.22, 0.17, 0.06], "#1a1f26", { gloss: 0.5 });
  return mesh.data;
}

function buildInterior() {
  const mesh = new MeshBuilder();
  const left = -0.82;
  const right = 1.42;
  const leather = "#23272d";
  const trim = "#0f1215";
  const orange = "#e0661c";

  // Padded dash top with a rounded front lip, then the dash face
  const dashProfile = [[1.2, -0.285], [1.0, -0.287], [0.84, -0.297], [0.78, -0.312], [0.757, -0.335], [0.762, -0.36], [0.785, -0.52], [0.8, -0.85]];
  const along = (t) => {
    const f = Math.min(dashProfile.length - 1.001, Math.max(0, t * (dashProfile.length - 1)));
    const i = Math.floor(f);
    const k = f - i;
    return [0, 1].map((a) => dashProfile[i][a] * (1 - k) + dashProfile[i + 1][a] * k);
  };
  mesh.surface((u, v) => {
    const [z, y] = along(v);
    return [left + u * (right - left), y + 0.012 * Math.sin(u * Math.PI), z];
  }, 24, 28, leather, [0, 0.5, -1], { gloss: 0.22 });
  for (const y of [-0.344, -0.35]) {
    mesh.box([(left + right) / 2, y + 0.008, 0.755], [right - left, 0.0025, 0.004], orange, { glow: 0.05 });
  }

  // Instrument binnacle: shell, visor, bezel
  mesh.surface((u, v) => {
    const a = Math.PI * u;
    return [-Math.cos(a) * 0.185, -0.415 + Math.sin(a) ** 0.6 * 0.085, 0.7 + v * 0.14];
  }, 24, 3, trim, [0, 1, 0], { gloss: 0.3 });
  mesh.box([0, -0.425, 0.768], [0.35, 0.16, 0.012], "#08090b", { gloss: 0.4 });
  mesh.box([0, -0.505, 0.742], [0.35, 0.02, 0.03], trim);

  // Gyroscope housing
  mesh.tube([-0.46, -0.42, 0.78], [-0.46, -0.42, 0.75], 0.094, 0.088, "#8f9aa6", { sides: 36, gloss: 0.8 });
  mesh.tube([-0.46, -0.42, 0.752], [-0.46, -0.42, 0.7485], 0.083, 0.083, "#07080a", { sides: 36 });

  // Center screen bezel, knobs, switches
  mesh.box([0.47, -0.415, 0.765], [0.3, 0.185, 0.03], "#0a0c0f", { gloss: 0.6 });
  for (const [x, w] of [[0.318, 0.004], [0.622, 0.004]]) mesh.box([x, -0.415, 0.75], [w, 0.185, 0.012], "#9aa5b1", { gloss: 0.8 });
  for (let i = 0; i < 5; i++) {
    mesh.box([0.37 + i * 0.05, -0.535, 0.772], [0.036, 0.024, 0.02], "#2d333b", { gloss: 0.4 });
    mesh.box([0.37 + i * 0.05, -0.53, 0.7605], [0.014, 0.003, 0.002], i === 1 ? "#ffb03a" : "#7fd6ff", { glow: 0.7 });
  }

  // Round air vents with slats
  for (const x of [-0.68, 0.71, 1.24]) {
    const c = [x, -0.41, 0.762];
    mesh.tube(c, [x, -0.41, 0.742], 0.058, 0.054, "#8f9aa6", { sides: 22, gloss: 0.8 });
    mesh.tube([x, -0.41, 0.745], [x, -0.41, 0.74], 0.047, 0.047, "#07080a", { sides: 22 });
    for (let i = -1; i <= 1; i++) mesh.box([x, -0.41 + i * 0.024, 0.737], [0.084 - Math.abs(i) * 0.018, 0.005, 0.006], "#39414b", { gloss: 0.5 });
  }

  // Passenger grab bar and glovebox seam
  mesh.tube([0.8, -0.395, 0.72], [1.14, -0.395, 0.72], 0.014, 0.014, "#14171b", { sides: 12, gloss: 0.4 });
  for (const x of [0.8, 1.14]) mesh.tube([x, -0.395, 0.72], [x, -0.395, 0.78], 0.017, 0.02, "#8f9aa6", { sides: 10, gloss: 0.8 });
  mesh.box([0.97, -0.46, 0.772], [0.42, 0.004, 0.004], trim);

  // Doors
  for (const [x, s] of [[left - 0.02, 1], [right + 0.02, -1]]) {
    mesh.box([x, -0.62, 0.35], [0.07, 0.6, 1.75], "#1b1f25", { gloss: 0.2 });
    mesh.box([x + s * 0.045, -0.4, 0.45], [0.05, 0.045, 0.6], leather, { gloss: 0.25 });
    mesh.box([x + s * 0.04, -0.315, 0.35], [0.012, 0.006, 1.6], orange, { glow: 0.04 });
  }

  // Windshield frame, pillars, header, roll cage
  const frame = "#15191e";
  for (const x of [left, right]) {
    mesh.tube(glassPoint(x, -0.32), glassPoint(x * 0.98, 0.38), 0.036, 0.034, frame, { sides: 10, gloss: 0.3 });
    mesh.tube(glassPoint(x, 0.38), [x, 0.42, -0.5], 0.035, 0.035, frame, { sides: 10, gloss: 0.3 });
  }
  mesh.tube(glassPoint(left, -0.285), glassPoint(right, -0.285), 0.014, 0.014, frame, { sides: 8 });
  mesh.box([(left + right) / 2, 0.385, 0.9], [right - left, 0.07, 0.1], frame, { gloss: 0.2 });
  mesh.box([(left + right) / 2, 0.44, 0.2], [right - left, 0.03, 1.5], "#22262c");
  for (const x of [-0.16, 0.92]) {
    mesh.box([x, 0.335, 0.82], [0.46, 0.09, 0.016], "#31363d", { gloss: 0.1 });
    mesh.box([x, 0.292, 0.82], [0.46, 0.004, 0.018], orange);
  }
  mesh.tube([0.4, 0.36, 0.89], [0.4, 0.22, 0.875], 0.009, 0.009, frame);
  mesh.box([0.4, 0.2, 0.872], [0.275, 0.085, 0.034], "#0d1013", { gloss: 0.5 });
  return mesh.data;
}

function buildWiper() {
  const mesh = new MeshBuilder();
  mesh.box([0.16, 0, 0], [0.32, 0.013, 0.008], "#0b0d10", { gloss: 0.3 });
  mesh.box([0.28, 0.006, 0.004], [0.35, 0.01, 0.014], "#050607", { gloss: 0.2 });
  mesh.tube([0, 0, -0.012], [0, 0, 0.012], 0.016, 0.016, "#0b0d10");
  return mesh.data;
}

/**
 * Steering wheel with both gloved hands gripping it, in wheel space:
 * x right, y up along the wheel, z toward the driver.
 */
function buildWheelAndHands() {
  const mesh = new MeshBuilder();
  const { radius, rim, grip } = WHEEL;
  const ring = (a, b, r, tube) => [Math.sin(a) * (r + tube * Math.cos(b)), Math.cos(a) * (r + tube * Math.cos(b)), tube * Math.sin(b)];
  const addRing = (r, tube, color, opts, from = 0, to = 1) => {
    const nu = 56;
    const nv = 12;
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => [(from + (to - from) * (u / nu)) * Math.PI * 2, (v / nv) * Math.PI * 2]);
        const p = corners.map(([a, b]) => ring(a, b, r, tube));
        const n = corners.map(([a, b]) => ring(a, b, 0, 1));
        mesh.tri(p[0], p[1], p[2], color, { ...opts, normals: [n[0], n[1], n[2]] });
        mesh.tri(p[0], p[2], p[3], color, { ...opts, normals: [n[0], n[2], n[3]] });
      }
    }
  };
  addRing(radius, rim, "#1a1d22", { gloss: 0.3 });
  addRing(radius, rim * 1.04, "#e0661c", { gloss: 0.3 }, -0.012, 0.012); // top-center marker
  for (const a of [Math.PI / 2 + 0.12, -Math.PI / 2 - 0.12, Math.PI]) {
    const tip = [Math.sin(a) * radius, Math.cos(a) * radius, 0];
    mesh.tube(V3.scale(tip, 0.2), tip, 0.017, 0.011, "#8c97a3", { sides: 10, gloss: 0.8 });
  }
  mesh.tube([0, 0, -0.02], [0, 0, 0.022], 0.056, 0.05, "#15181c", { sides: 28, gloss: 0.35 });
  mesh.tube([0, 0, 0.022], [0, 0, 0.026], 0.024, 0.022, "#e0661c", { sides: 20, gloss: 0.6 });
  mesh.tube([0, 0, -0.1], [0, 0, -0.02], 0.035, 0.035, "#0f1215", { sides: 14 });

  // One hand as blended capsules around the rim: t along the rim, r outward, n toward the driver
  const capsule = (p, a, b, ra, rb) => {
    const ab = V3.sub(b, a);
    const t = Math.max(0, Math.min(1, V3.dot(V3.sub(p, a), ab) / V3.dot(ab, ab)));
    const d = V3.sub(p, V3.add(a, V3.scale(ab, t)));
    return Math.hypot(d[0], d[1], d[2]) - (ra + (rb - ra) * t);
  };
  const blend = (a, b, k) => {
    const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
    return b + (a - b) * h - k * h * (1 - h);
  };
  const fingers = [-0.034, -0.0125, 0.009, 0.03].map((t, i) => {
    const long = [0.9, 1, 1.03, 0.97][i];
    return [
      [t * 0.92, 0.041 * long, 0.012], [t, 0.037 * long, -0.016], [t, 0.008, -0.034 * long],
      [t, -0.021 * long, -0.022], [t * 0.98, -0.027 * long, 0.003],
    ];
  });
  const handSdf = (p) => {
    let palm = capsule(p, [-0.026, 0.033, 0.026], [0.022, 0.035, 0.022], 0.0185, 0.0175);
    palm = blend(palm, capsule(p, [-0.03, 0.022, 0.032], [0.018, 0.018, 0.03], 0.0155, 0.0145), 0.016);
    palm = blend(palm, capsule(p, [-0.034, 0.034, 0.034], [-0.066, 0.04, 0.062], 0.021, 0.0235), 0.022);
    let d = palm;
    d = blend(d, capsule(p, [-0.006, 0.02, 0.036], [0.03, 0.006, 0.0285], 0.0135, 0.0115), 0.012);
    d = Math.min(d, blend(d, capsule(p, [0.03, 0.006, 0.0285], [0.058, 0.0, 0.0235], 0.0112, 0.0095), 0.006));
    for (const f of fingers) {
      let finger = 9;
      for (let i = 0; i < f.length - 1; i++) {
        finger = blend(finger, capsule(p, f[i], f[i + 1], 0.0106 - i * 0.0006, 0.0101 - i * 0.0006), 0.003);
      }
      d = blend(d, finger, 0.0035);
    }
    return d;
  };
  const tan = linearColor("#8a5a34");
  const dark = linearColor("#2a211b");
  const knuckle = linearColor("#c98a52");
  const gloveColor = (p) => {
    if (p[0] < -0.05) return dark; // wrist strap
    const overKnuckles = Math.exp(-(((p[2] - 0.008) / 0.011) ** 2)) * (p[1] > 0.03 ? 1 : 0);
    const seam = Math.abs(Math.sin((p[0] + 0.0015) * 146)) < 0.16 && p[2] < 0.0 ? 0.6 : 1;
    return V3.scale(V3.mix(tan, knuckle, overKnuckles * 0.8), seam);
  };
  for (const side of [-1, 1]) {
    // side -1 is the left hand; tangent points up toward the top of the wheel
    const out = [side * Math.sin(grip), Math.cos(grip), 0];
    const tangent = [-side * Math.cos(grip), Math.sin(grip), 0];
    const rotate = (v) => [tangent[0] * v[0] + out[0] * v[1], tangent[1] * v[0] + out[1] * v[1], v[2]];
    const place = (p) => V3.add(V3.scale(out, radius), rotate(p));
    addSdfMesh(mesh, handSdf, [-0.1, -0.046, -0.055], [0.076, 0.08, 0.096], 0.0032, gloveColor, place, rotate, 0.3);
  }
  return mesh.data;
}

/** Wrist position in wheel space, where the sleeve attaches. */
function wristInWheel(side) {
  const t = -0.062;
  const r = WHEEL.radius + 0.04;
  return [side * (Math.sin(WHEEL.grip) * r - Math.cos(WHEEL.grip) * t), Math.cos(WHEEL.grip) * r + Math.sin(WHEEL.grip) * t, 0.058];
}

/** Jacket sleeve along +z from the cuff (z = 0) to the elbow (z = 1). */
function buildSleeve() {
  const mesh = new MeshBuilder();
  const radiusAt = (v) => 0.031 + v * 0.03 + Math.sin(v * 46) * 0.0016 * (1 - v);
  mesh.surface((u, v) => {
    const a = u * Math.PI * 2;
    return [Math.cos(a) * radiusAt(v), Math.sin(a) * radiusAt(v), v];
  }, 20, 30, "#2f4258", [0, 0, 0], { gloss: 0.12 });
  // surface() cannot orient a closed tube, so point normals away from the axis
  for (let i = 0; i < mesh.data.length; i += 11) {
    const outward = mesh.data[i] * mesh.data[i + 3] + mesh.data[i + 1] * mesh.data[i + 4];
    if (outward < 0) for (let k = 3; k < 6; k++) mesh.data[i + k] *= -1;
  }
  mesh.tube([0, 0, -0.04], [0, 0, 0.06], 0.0345, 0.0345, "#e0661c", { sides: 20 });
  return mesh.data;
}

/* ------------------------------------------------------- dashboard screens */

/** Instrument cluster: speed, rev counter, fuel, gear, odometer, warning lamps. */
function drawCluster(c, w, h, env) {
  const jeep = state.jeep;
  const kmh = Math.abs(jeep.speed) * 3.6;
  const throttle = state.keys.forward;
  const gearTop = CONFIG.GEARS.TOP[jeep.gear - 1];
  const spinning = jeep.stuck && (throttle || state.keys.backward) ? 0.7 : 0; // wheels spin in the mud
  const revs = jeep.speed < 0 ? -jeep.speed / CONFIG.MAX_REVERSE_SPEED : jeep.speed / gearTop;
  const rpm = Math.min(0.97, 0.11 + Math.max(spinning, revs * 0.74) + (throttle ? 0.05 : 0)) + Math.sin(state.elapsedTime * 31) * 0.006;
  const fuel = state.fuel / 100;
  const lowFuel = state.fuel < CONFIG.LOW_FUEL_THRESHOLD;

  const bg = c.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0b0f15");
  bg.addColorStop(1, "#05070a");
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  c.textAlign = "center";
  c.textBaseline = "middle";

  const dial = (x, y, r, value, max, stepBy, labelEvery, redFrom, accent, caption) => {
    const a0 = Math.PI * 0.78;
    const sweep = Math.PI * 1.44;
    const face = c.createRadialGradient(x, y, r * 0.2, x, y, r);
    face.addColorStop(0, "#1a222c");
    face.addColorStop(1, "#090c11");
    c.fillStyle = face;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = "#5c6874";
    c.stroke();
    c.lineWidth = 9;
    c.strokeStyle = accent;
    c.beginPath();
    c.arc(x, y, r * 0.93, a0, a0 + sweep * Math.max(0, Math.min(1, value / max)));
    c.stroke();
    for (let v = 0; v <= max + 1e-6; v += stepBy) {
      const a = a0 + (v / max) * sweep;
      const major = Math.round(v / stepBy) % labelEvery === 0;
      const red = v >= redFrom;
      c.strokeStyle = red ? "#ff5a4d" : "#e6edf5";
      c.lineWidth = major ? 5 : 2.5;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * r * 0.87, y + Math.sin(a) * r * 0.87);
      c.lineTo(x + Math.cos(a) * r * (major ? 0.74 : 0.8), y + Math.sin(a) * r * (major ? 0.74 : 0.8));
      c.stroke();
      if (major) {
        c.fillStyle = red ? "#ff8a80" : "#e6edf5";
        c.font = `600 ${Math.round(r * 0.145)}px system-ui, sans-serif`;
        c.fillText(String(Math.round(v)), x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6);
      }
    }
    const a = a0 + Math.max(0, Math.min(1, value / max)) * sweep;
    c.strokeStyle = "#ff6a2b";
    c.lineWidth = 8;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x - Math.cos(a) * r * 0.14, y - Math.sin(a) * r * 0.14);
    c.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
    c.stroke();
    c.lineCap = "butt";
    c.fillStyle = "#2b333d";
    c.beginPath();
    c.arc(x, y, r * 0.12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#9fb0c2";
    c.font = `600 ${Math.round(r * 0.12)}px system-ui, sans-serif`;
    c.fillText(caption, x, y + r * 0.82);
  };

  dial(w * 0.2, h * 0.5, h * 0.44, kmh, 140, 10, 2, 999, "#f59e0b", "km/h");
  dial(w * 0.8, h * 0.5, h * 0.44, rpm * 8, 8, 0.5, 2, 6.5, "#38bdf8", "rpm ×1000");

  // Middle column: digital speed, gear, fuel bar, odometer
  const cx = w * 0.5;
  c.fillStyle = "#ffffff";
  c.font = `700 ${Math.round(h * 0.25)}px system-ui, sans-serif`;
  c.fillText(String(Math.round(kmh)), cx, h * 0.17);
  const manual = state.settings.gears === "manual";
  const shift = !manual || jeep.speed < 1 ? "" : revs > 0.92 && jeep.gear < 5 ? " ▲" : revs < CONFIG.GEARS.LUG_BELOW && jeep.gear > 1 ? " ▼" : "";
  c.fillStyle = shift ? "#4ade80" : "#fbbf24";
  c.font = `700 ${Math.round(h * 0.13)}px system-ui, sans-serif`;
  c.fillText(getGearLabel() + shift, cx, h * 0.35);
  const blink = !lowFuel || Math.sin(state.elapsedTime * 8) > -0.2;
  const hurt = state.health < CONFIG.HEALTH.LIMP_BELOW;
  const bars = [
    ["Fuel", fuel, lowFuel ? (blink ? "#ff4d3d" : "#5a1c17") : "#34d399"],
    ["Body", state.health / CONFIG.HEALTH.MAX, hurt ? "#ff4d3d" : "#60a5fa"],
  ];
  const barW = w * 0.19;
  bars.forEach(([name, value, color], i) => {
    const y = h * (0.44 + i * 0.13);
    c.fillStyle = "#212a34";
    c.fillRect(cx - barW / 2, y, barW, h * 0.11);
    c.fillStyle = color;
    c.fillRect(cx - barW / 2, y, barW * Math.max(0, value), h * 0.11);
    c.fillStyle = "#ffffff";
    c.font = `700 ${Math.round(h * 0.08)}px system-ui, sans-serif`;
    c.shadowColor = "#000000";
    c.shadowBlur = 6;
    c.fillText(`${name} ${Math.ceil(value * 100)}%`, cx, y + h * 0.06);
    c.shadowBlur = 0;
  });

  // Warning lamps: low fuel, headlights, wipers, hazard ahead
  const lamps = [
    ["FUEL", lowFuel && blink, "#ff4d3d"],
    ["LIGHTS", env.night > 0.35, "#4ade80"],
    ["WIPERS", env.rain > 0.05, "#38bdf8"],
    ["HAZARD", !!getHazardWarning(), "#fbbf24"],
  ];
  c.font = `700 ${Math.round(h * 0.052)}px system-ui, sans-serif`;
  lamps.forEach(([name, on, color], i) => {
    c.fillStyle = on ? color : "#222a33";
    const x = cx + (i % 2 ? 1 : -1) * w * 0.045;
    c.fillText(name, x, h * (i < 2 ? 0.87 : 0.945));
  });
}

/** Gyroscope: artificial horizon with the jeep's pitch and roll, plus steering input. */
function drawGyroscope(c, w, h) {
  const jeep = state.jeep;
  const cx = w / 2;
  const cy = h / 2;
  const r = w * 0.485;
  const pitchDeg = (jeep.pitch * 180) / Math.PI;
  const rollDeg = (jeep.roll * 180) / Math.PI;
  const perDeg = r / 42;
  c.fillStyle = "#07080a";
  c.fillRect(0, 0, w, h);

  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.clip();
  c.translate(cx, cy);
  c.rotate(-jeep.roll * 1.8); // exaggerated so small leans are readable
  c.translate(0, pitchDeg * perDeg);
  const far = 190 * perDeg;
  c.fillStyle = "#2f7fc4";
  c.fillRect(-w, -far, w * 2, far);
  c.fillStyle = "#7a4d26";
  c.fillRect(-w, 0, w * 2, far);
  c.fillStyle = "#ffffff";
  c.fillRect(-w, -2, w * 2, 4);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `600 ${Math.round(w * 0.06)}px system-ui, sans-serif`;
  for (let d = -180; d <= 180; d += 10) {
    if (!d) continue;
    const half = d % 20 ? w * 0.07 : w * 0.13;
    c.fillRect(-half, -d * perDeg - 1.5, half * 2, 3);
    if (d % 20 === 0) c.fillText(String(Math.abs(d)), half + w * 0.06, -d * perDeg);
  }
  c.restore();

  // Fixed jeep symbol, and a red ring when it leans dangerously
  c.strokeStyle = "#ffb020";
  c.lineWidth = w * 0.022;
  c.beginPath();
  c.moveTo(cx - w * 0.27, cy);
  c.lineTo(cx - w * 0.1, cy);
  c.lineTo(cx - w * 0.05, cy + w * 0.05);
  c.moveTo(cx + w * 0.27, cy);
  c.lineTo(cx + w * 0.1, cy);
  c.lineTo(cx + w * 0.05, cy + w * 0.05);
  c.stroke();
  const danger = Math.max(Math.abs(pitchDeg), Math.abs(rollDeg)) > 35;
  c.strokeStyle = danger ? "#ff4d3d" : "#39424d";
  c.lineWidth = w * (danger ? 0.05 : 0.025);
  c.beginPath();
  c.arc(cx, cy, r - c.lineWidth / 2, 0, Math.PI * 2);
  c.stroke();

  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "rgba(5, 8, 12, 0.78)";
  c.fillRect(cx - w * 0.3, h * 0.74, w * 0.6, h * 0.1);
  c.fillStyle = "#ffffff";
  c.font = `700 ${Math.round(w * 0.06)}px system-ui, sans-serif`;
  c.fillText(`Pitch ${Math.round(pitchDeg)}°  Roll ${Math.round(rollDeg)}°`, cx, h * 0.792);
  c.fillStyle = "#1b222b";
  c.fillRect(cx - w * 0.2, h * 0.875, w * 0.4, h * 0.03);
  c.fillStyle = "#ffb020";
  c.fillRect(cx + jeep.steer * w * 0.18 - w * 0.02, h * 0.86, w * 0.04, h * 0.06);
}

/** Center screen: ground profile ahead with hazards, plus biome, weather, and progress. */
function drawRouteScreen(c, w, h, env) {
  const jeep = state.jeep;
  c.fillStyle = "#07131c";
  c.fillRect(0, 0, w, h);
  c.textBaseline = "middle";
  c.textAlign = "left";
  c.fillStyle = "#ffffff";
  c.font = `700 ${Math.round(h * 0.105)}px system-ui, sans-serif`;
  c.fillText(getBiomeAt(jeep.z).name, w * 0.05, h * 0.11);
  c.textAlign = "right";
  c.fillStyle = "#9fd8ff";
  c.font = `600 ${Math.round(h * 0.085)}px system-ui, sans-serif`;
  c.fillText(env.label, w * 0.95, h * 0.11);

  const ahead = 160;
  const back = 15;
  const toX = (z) => ((z - jeep.z + back) / (ahead + back)) * w;
  const toY = (y) => h * 0.55 - (y - jeep.y) * h * 0.026;
  c.strokeStyle = "rgba(120, 190, 230, 0.14)";
  c.lineWidth = 2;
  for (let z = Math.ceil((jeep.z - back) / 25) * 25; z < jeep.z + ahead; z += 25) {
    c.beginPath();
    c.moveTo(toX(z), h * 0.2);
    c.lineTo(toX(z), h * 0.82);
    c.stroke();
  }
  for (let z = jeep.z - back; z < jeep.z + ahead; z += 1.25) {
    const hole = track.holes.find((item) => z > item.startM && z < item.endM);
    if (hole && !hole.isBridge) continue;
    const biome = getBiomeAt(z);
    const x = toX(z);
    const top = toY(getBaseTerrainY(z));
    const wide = (1.25 / (ahead + back)) * w + 1;
    if (hole) {
      c.fillStyle = "#f59e0b";
      c.fillRect(x, top, wide, h * 0.02);
    } else {
      c.fillStyle = biome.subsurface;
      c.fillRect(x, top, wide, h * 0.84 - top);
      c.fillStyle = biome.surface;
      c.fillRect(x, top, wide, h * 0.025);
    }
  }
  for (const hole of track.holes) {
    const x = toX(hole.startM);
    if (x < 0 || x > w) continue;
    c.fillStyle = hole.isBridge ? "#f59e0b" : "#ff4d3d";
    c.textAlign = "center";
    c.font = `700 ${Math.round(h * 0.075)}px system-ui, sans-serif`;
    c.fillText(hole.isBridge ? "Bridge" : "Gap", Math.min(w * 0.88, Math.max(w * 0.1, toX((hole.startM + hole.endM) / 2))), h * 0.26);
  }
  for (const hazard of state.hazards) {
    const x = toX(hazard.z);
    if (!hazard.shown || hazard.hit || x < 0 || x > w) continue;
    const y = toY(getBaseTerrainY(hazard.z));
    c.fillStyle = { soft: "#ffe2a8", ice: "#4cc9f0", bog: "#120a04" }[hazard.kind] || "#ff9b3d";
    if (HAZARD_KINDS[hazard.kind].solid) {
      c.beginPath();
      c.arc(x, y - 7, 8, 0, Math.PI * 2);
      c.fill();
    } else {
      c.fillRect(x - 14, y, 28, 10);
    }
  }
  for (const can of state.canisters) {
    const x = toX(can.z);
    c.fillStyle = can.kind === "repair" ? "#60a5fa" : "#ff4d3d";
    if (!can.collected && x > 0 && x < w) c.fillRect(x - 6, toY(can.y) - 14, 12, 16);
  }
  const jx = toX(jeep.z);
  const jy = toY(jeep.y);
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.moveTo(jx, jy - 4);
  c.lineTo(jx - 12, jy - 26);
  c.lineTo(jx + 12, jy - 26);
  c.fill();

  c.fillStyle = "#0b1c28";
  c.fillRect(0, h * 0.84, w, h * 0.16);
  c.fillStyle = "#1d3442";
  c.fillRect(w * 0.05, h * 0.895, w * 0.55, h * 0.05);
  c.fillStyle = "#38bdf8";
  c.fillRect(w * 0.05, h * 0.895, w * 0.55 * Math.max(0, Math.min(1, track.endless ? (jeep.z % BLOCK_M) / BLOCK_M : jeep.z / track.lengthM)), h * 0.05);
  c.textAlign = "right";
  c.fillStyle = "#e6f4ff";
  c.font = `700 ${Math.round(h * 0.085)}px system-ui, sans-serif`;
  c.fillText(track.endless ? `${Math.max(0, Math.floor(jeep.z))} m` : `${Math.max(0, Math.ceil(track.lengthM - jeep.z))} m left`, w * 0.96, h * 0.925);
}

/* --------------------------------------------------------------- renderer */

function createNoisePixels(size) {
  const pixels = new Uint8Array(size * size * 4);
  const lattice = (cells, seed) => {
    const v = Float32Array.from({ length: cells * cells }, (_, i) => hash01(i * 1.13 + seed));
    return (x, y) => {
      const fx = (x / size) * cells;
      const fy = (y / size) * cells;
      const xi = Math.floor(fx);
      const yi = Math.floor(fy);
      const u = smoothstep01(fx - xi);
      const w = smoothstep01(fy - yi);
      const at = (a, b) => v[(a % cells) + (b % cells) * cells];
      return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - w) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * w;
    };
  };
  const octaves = (seed) => [4, 8, 16, 32, 64].map((cells, i) => [lattice(cells, seed + i * 31), 0.5 ** (i + 1)]);
  const a = octaves(3);
  const b = octaves(517);
  const sum = (list, x, y) => Math.max(0, Math.min(1, (list.reduce((t, [fn, k]) => t + fn(x, y) * k, 0) / 0.97 - 0.5) * 1.7 + 0.5));
  const cells = 9; // cracked-rock pattern
  const points = Array.from({ length: cells * cells }, (_, i) => [hash01(i * 2.3 + 7), hash01(i * 4.1 + 19)]);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * cells;
      const gy = (y / size) * cells;
      let d1 = 9;
      let d2 = 9;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const cx = Math.floor(gx) + i;
          const cy = Math.floor(gy) + j;
          const p = points[((cx + cells) % cells) + ((cy + cells) % cells) * cells];
          const d = Math.hypot(cx + p[0] - gx, cy + p[1] - gy);
          if (d < d1) [d1, d2] = [d, d1];
          else if (d < d2) d2 = d;
        }
      }
      const i = (x + y * size) * 4;
      pixels[i] = sum(a, x, y) * 255;
      pixels[i + 1] = sum(b, x, y) * 255;
      pixels[i + 2] = hash01(x * 1.7 + y * 311.3) * 255;
      pixels[i + 3] = Math.min(1, (d2 - d1) * 1.6) * 255;
    }
  }
  return pixels;
}

/**
 * Create the renderer. Throws when WebGL2 is unavailable so the caller can fall back.
 */
function createRenderer3D(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("WebGL2 is not supported");
  const R = CONFIG.RENDER3D;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(`Shader error: ${gl.getShaderInfoLog(shader)}`);
    }
    return shader;
  }

  function createProgram(vs, fs) {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(`Link error: ${gl.getProgramInfoLog(program)}`);
    }
    const uniforms = new Map();
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i);
      uniforms.set(info.name.replace("[0]", ""), { type: info.type, at: gl.getUniformLocation(program, info.name) });
    }
    return { program, uniforms };
  }

  /** Bind a program and set the uniforms it actually uses. */
  function use(prog, ...groups) {
    gl.useProgram(prog.program);
    for (const values of groups) setUniforms(prog, values);
  }

  function setUniforms({ uniforms }, values) {
    for (const name in values) {
      const u = uniforms.get(name);
      if (!u) continue;
      const v = values[name];
      if (u.type === gl.FLOAT) gl.uniform1f(u.at, v);
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.at, v);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.at, v);
      else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.at, v);
      else if (u.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.at, false, v);
      else gl.uniform1i(u.at, v); // samplers
    }
  }

  const programs = {
    object: createProgram(OBJECT_VS, OBJECT_FS),
    depth: createProgram(OBJECT_VS, DEPTH_FS),
    terrain: createProgram(TERRAIN_VS, TERRAIN_FS),
    sky: createProgram(FULLSCREEN_VS, SKY_FS),
    precip: createProgram(PRECIP_VS, PRECIP_FS),
    sprite: createProgram(SPRITE_VS, SPRITE_FS),
    glass: createProgram(FULLSCREEN_VS, GLASS_FS),
    screen: createProgram(SCREEN_VS, SCREEN_FS),
  };

  /** Upload interleaved floats; layout lists the component count of each attribute. */
  function createMesh(data, layout = [3, 3, 3, 2], { divisor = 0, usage = gl.STATIC_DRAW } = {}) {
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    const stride = layout.reduce((a, b) => a + b, 0);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data instanceof Float32Array ? data : new Float32Array(data), usage);
    let offset = 0;
    layout.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(i, divisor);
      offset += size;
    });
    gl.bindVertexArray(null);
    return { vao, buffer, count: data.length / stride };
  }

  function draw(mesh) {
    if (!mesh.count) return;
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  function createTexture(unit, filterMin, filterMag, wrap) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filterMin);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filterMag);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return texture;
  }

  // Texture units stay fixed: 0 noise, 1 shadow, 2 scene, 3 cluster, 4 route screen, 5-6 mirrors, 7 gyroscope
  createTexture(0, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, createNoisePixels(256));
  gl.generateMipmap(gl.TEXTURE_2D);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso) {
    gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(R.ANISOTROPY, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }

  const shadowTexture = createTexture(1, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, R.SHADOW_SIZE, R.SHADOW_SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  const shadowTarget = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTexture, 0);

  function createPanel(unit, width, height, paint, quad, round = false) {
    const art = document.createElement("canvas");
    art.width = width;
    art.height = height;
    createTexture(unit, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
    const [cx, cy, z, w, h, lean] = quad;
    const at = (u, v) => [cx + (u - 0.5) * w, cy + (0.5 - v) * h, z + (0.5 - v) * lean, u, v];
    const rim = (i) => at(0.5 + 0.49 * Math.cos((i / 20) * Math.PI), 0.5 + 0.49 * Math.sin((i / 20) * Math.PI));
    return {
      unit, paint, art, art2d: art.getContext("2d"),
      mesh: createMesh(
        round
          ? Array.from({ length: 40 }, (_, i) => [at(0.5, 0.5), rim(i), rim(i + 1)]).flat(2)
          : [at(0, 0), at(1, 0), at(1, 1), at(0, 0), at(1, 1), at(0, 1)].flat(),
        [3, 2]
      ),
    };
  }

  function repaintPanel(panel, env) {
    panel.paint(panel.art2d, panel.art.width, panel.art.height, env);
    gl.activeTexture(gl.TEXTURE0 + panel.unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, panel.art);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  const panels = [
    createPanel(3, 1024, 460, drawCluster, [0, -0.427, 0.742, 0.31, 0.139, 0.012]),
    createPanel(4, 640, 380, drawRouteScreen, [0.47, -0.415, 0.747, 0.272, 0.161, 0]),
    createPanel(7, 384, 384, drawGyroscope, [-0.46, -0.42, 0.747, 0.166, 0.166, 0], true),
  ];

  const meshes = {
    canister: createMesh(buildCanister()),
    repair: createMesh(buildRepairKit()),
    log: createMesh(buildSolidHazard("log", "mud")),
    rocks: Object.fromEntries(BIOME_LIST.map((b) => [b.id, createMesh(buildSolidHazard("rock", b.id))])),
    roller: createMesh(buildSolidHazard("roller", "rock")),
    exterior: createMesh(buildJeepExterior()),
    interior: createMesh(buildInterior()),
    wiper: createMesh(buildWiper()),
    wheel: createMesh(buildWheelAndHands()),
    sleeve: createMesh(buildSleeve()),
  };
  const seeds = createMesh(
    Float32Array.from({ length: Math.max(R.RAIN_DROPS, R.SNOW_FLAKES) * 4 }, () => Math.random()), [4], { divisor: 1 }
  );
  const MAX_SPRITES = 160;
  const spriteData = new Float32Array(MAX_SPRITES * 8);
  const sprites = createMesh(spriteData, [4, 4], { divisor: 1, usage: gl.DYNAMIC_DRAW });
  const emptyVao = gl.createVertexArray();

  // Each mirror shows its own small render of the road behind, flipped left to right
  const mirrors = MIRRORS.map((spec) => {
    const texture = createTexture(spec.unit, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, spec.width, spec.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, spec.width, spec.height);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    const [cx, cy, z] = spec.center;
    const at = (u, v) => [cx + (u - 0.5) * spec.size[0], cy + (v - 0.5) * spec.size[1], z - 0.004, 1 - u, v];
    return { ...spec, target, mesh: createMesh([at(0, 0), at(1, 0), at(1, 1), at(0, 0), at(1, 1), at(0, 1)].flat(), [3, 2]) };
  });

  /* ---- render targets */

  let width = 1;
  let height = 1;
  let quality = 1; // 1: shadows and anti-aliasing, 0: neither
  let sceneTexture = null;
  let colorBuffer = null;
  let depthBuffer = null;
  const drawTarget = gl.createFramebuffer();
  const resolveTarget = gl.createFramebuffer();

  function resize(w, h) {
    width = Math.max(2, w);
    height = Math.max(2, h);
    canvas.width = width;
    canvas.height = height;
    gl.deleteTexture(sceneTexture);
    gl.deleteRenderbuffer(colorBuffer);
    gl.deleteRenderbuffer(depthBuffer);

    const samples = quality ? Math.min(R.MSAA, gl.getParameter(gl.MAX_SAMPLES)) : 0;
    sceneTexture = createTexture(2, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    colorBuffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, colorBuffer);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, width, height);
    depthBuffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuffer);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, width, height);

    gl.bindFramebuffer(gl.FRAMEBUFFER, drawTarget);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colorBuffer);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuffer);
    gl.bindFramebuffer(gl.FRAMEBUFFER, resolveTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTexture, 0);
  }

  /** Give up shadows and anti-aliasing once; returns false when nothing is left to drop. */
  function lowerQuality() {
    if (!quality) return false;
    quality = 0;
    resize(width, height);
    return true;
  }

  /* ---- course geometry, built once per track */

  const CHUNK_PARTS = ["terrain", "props", "scenery", "distant", "clutter"];
  const NO_MESH = { count: 0 };
  const worlds = new Map();
  let world = null;

  function setTrack(nextTrack) {
    if (world && world.source !== nextTrack && world.source.endless) disposeWorld(world);
    if (nextTrack.endless) {
      world = createWorld(nextTrack);
    } else {
      if (!worlds.has(nextTrack.id)) worlds.set(nextTrack.id, createWorld(nextTrack));
      world = worlds.get(nextTrack.id);
    }
  }

  function createWorld(source) {
    const result = { source, chunks: [], pending: [], builtTo: -80, bridges: new Map(), patches: new Map() };
    const end = source.endless ? R.VIEW_DISTANCE_M + R.CHUNK_M : source.lengthM + R.VIEW_DISTANCE_M;
    while (result.builtTo < end) addChunk(result);
    for (const job of result.pending.splice(0)) job();
    return result;
  }

  function deleteMesh(mesh) {
    gl.deleteBuffer(mesh.buffer);
    gl.deleteVertexArray(mesh.vao);
  }

  function deleteChunk(chunk) {
    chunk.gone = true;
    for (const part of CHUNK_PARTS) {
      if (chunk[part] !== NO_MESH) deleteMesh(chunk[part]);
    }
  }

  function disposeWorld(old) {
    for (const chunk of old.chunks) deleteChunk(chunk);
    for (const mesh of [...old.bridges.values(), ...old.patches.values()]) deleteMesh(mesh);
  }

  /**
   * Append the next chunk. Its parts are queued in target.pending, so an endless course
   * can build one part per frame, far out of sight, instead of pausing for all of them.
   */
  function addChunk(target) {
    const { source } = target;
    const z = target.builtTo;
    const end = z + R.CHUNK_M;
    const chunk = { z0: z, z1: end };
    for (const part of CHUNK_PARTS) chunk[part] = NO_MESH;
    const build = (part, fill) => target.pending.push(() => {
      if (chunk.gone) return;
      const mesh = new MeshBuilder();
      fill(mesh);
      chunk[part] = createMesh(mesh.data);
    });
    target.pending.push(() => {
      if (!chunk.gone) chunk.terrain = createMesh(buildTerrainChunk(source.holes, z, end));
    });
    build("props", (mesh) => {
      // Signs and markers look the same at any distance
      for (const hole of source.holes) {
        if (hole.startM >= z && hole.startM < end) addHazardMarkers(mesh, hole);
      }
      if (source.lengthM >= z && source.lengthM < end) addGoalArch(mesh, source.lengthM);
      if (source.id === "training") {
        const { STOP_ZONE, GATES, GATE_HALF_WIDTH } = CONFIG.TRAINING;
        if (STOP_ZONE.startM >= z && STOP_ZONE.startM < end) addStopZone(mesh, STOP_ZONE);
        addGates(mesh, GATES.filter((g) => g.z >= z && g.z < end), GATE_HALF_WIDTH);
      }
    });
    build("distant", (mesh) => addScenery(mesh, source.holes, z, end, true));
    build("scenery", (mesh) => addScenery(mesh, source.holes, z, end, false));
    build("clutter", (mesh) => addClutter(mesh, source.holes, z, end));
    target.chunks.push(chunk);
    target.builtTo = end;
  }

  /** Endless course: build ahead a little each frame and free what is far behind. */
  function streamWorld(z) {
    if (!world.source.endless) return;
    if (world.pending.length) world.pending.shift()();
    for (let i = 0; i < R.CHUNKS_PER_FRAME && world.builtTo < z + R.VIEW_DISTANCE_M + R.CHUNK_M; i++) addChunk(world);
    while (world.chunks.length && world.chunks[0].z1 < z - R.MIRROR_VIEW_M - 10) {
      const old = world.chunks.shift();
      deleteChunk(old);
      for (const [store, live] of [[world.bridges, state.bridges], [world.patches, state.hazards]]) {
        for (const [id, mesh] of store) {
          if (live.some((item) => item.id === id)) continue;
          deleteMesh(mesh);
          store.delete(id);
        }
      }
    }
  }

  /** Mesh for one bridge or ground patch, built the first time it is seen. */
  function lazyMesh(store, item, build) {
    if (!store.has(item.id)) store.set(item.id, createMesh(build(item)));
    return store.get(item.id);
  }

  /* ---- per-frame drawing */

  const IDENTITY = basisMatrix([1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const WHITE = [1, 1, 1];
  const NO_BRIDGE = { uModel: IDENTITY, uTint: WHITE, uGrain: 0, uExposure: R.EXPOSURE, uBridge: [0, 0, 0, 0], uBridgeDrop: 0 };
  const surfaceColors = new Float32Array(BIOME_LIST.flatMap((b) => linearColor(b.surface)));
  const subsurfaceColors = new Float32Array(BIOME_LIST.flatMap((b) => linearColor(b.subsurface)));
  const precipShift = { rain: [0, 0, 0], snow: [0, 0, 0] };
  let lastTime = 0;
  let wiperPhase = 0;
  let sandShift = 0;
  let frameCount = 0;

  function cameraFor(jeep) {
    const deg = Math.PI / 180;
    const cp = Math.cos(jeep.pitch);
    const sp = Math.sin(jeep.pitch);
    const cr = Math.cos(jeep.roll);
    const sr = Math.sin(jeep.roll);
    const heading = [Math.sin(jeep.yaw), 0, Math.cos(jeep.yaw)];
    const across = [heading[2], 0, -heading[0]];
    const fwd = V3.add(V3.scale(heading, cp), [0, sp, 0]);
    const up0 = V3.sub([0, cp, 0], V3.scale(heading, sp));
    const right = V3.sub(V3.scale(across, cr), V3.scale(up0, sr));
    const up = V3.add(V3.scale(up0, cr), V3.scale(across, sr));
    const yaw = state.gaze.yawDeg * deg;
    const tilt = state.gaze.pitchDeg * deg;
    // Gaze turns the head inside the cabin
    const headRight = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const level = [Math.sin(yaw), 0, Math.cos(yaw)];
    const headFwd = V3.add(V3.scale(level, Math.cos(tilt)), [0, Math.sin(tilt), 0]);
    const headUp = V3.sub([0, Math.cos(tilt), 0], V3.scale(level, Math.sin(tilt)));
    const toWorld = (v) => V3.add(V3.add(V3.scale(right, v[0]), V3.scale(up, v[1])), V3.scale(fwd, v[2]));
    return {
      pos: [jeep.x - across[0] * R.DRIVER_OFFSET_M, jeep.y + R.CAMERA_HEIGHT_M + jeep.suspensionOffset * 0.45 - (jeep.stuck ? 0.22 : 0), jeep.z - across[2] * R.DRIVER_OFFSET_M],
      chassis: { right, up, fwd },
      head: { right: headRight, up: headUp, fwd: headFwd },
      right: toWorld(headRight), up: toWorld(headUp), fwd: toWorld(headFwd),
    };
  }

  /** main is false for shadows and mirrors, which can do without the smallest details. */
  function drawObjects(prog, chunks, elapsed, main = false) {
    setUniforms(prog, NO_BRIDGE);
    for (const chunk of chunks) {
      draw(chunk.props);
      const ahead = chunk.z0 - state.jeep.z;
      const detailed = quality && chunk.z1 > state.jeep.z - 15 && ahead < R.DETAIL_VIEW_M;
      draw(detailed && (main || prog === programs.depth) ? chunk.scenery : chunk.distant);
      if (main && detailed && ahead < R.CLUTTER_VIEW_M) draw(chunk.clutter);
    }
    for (const can of state.canisters) {
      if (can.collected || can.z < chunks[0].z0 || can.z > chunks[chunks.length - 1].z1) continue;
      const a = elapsed * 1.5 + can.id;
      const y = can.y + 0.1 + Math.sin(elapsed * 3.5 + can.id) * 0.16;
      setUniforms(prog, { uModel: basisMatrix([Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)], [can.x, y, can.z]) });
      draw(can.kind === "repair" ? meshes.repair : meshes.canister);
    }
    setUniforms(prog, { uModel: IDENTITY });
    const nearest = chunks[0].z0;
    const farthest = Math.min(chunks[chunks.length - 1].z1, state.jeep.z + CONFIG.HAZARDS.REVEAL_M);
    const solids = [];
    for (const h of state.hazards) {
      if (!h.shown || h.hit || h.z < nearest || h.z > farthest) continue;
      if (HAZARD_KINDS[h.kind].solid) solids.push(h);
      else draw(lazyMesh(world.patches, h, buildPatch));
    }
    for (const h of solids) {
      const radius = h.kind === "log" ? 0.32 : h.kind === "roller" ? 0.9 : 0.5;
      const a = h.kind === "roller" ? h.x / 0.9 : h.kind === "log" ? 0 : h.z;
      const at = [h.x, terrainHeight(h.x, h.z) + radius, h.z];
      // Rolling boulders turn about the road axis, resting ones just vary in heading
      const model = h.kind === "roller"
        ? basisMatrix([Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1], at)
        : basisMatrix([Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)], at);
      setUniforms(prog, { uModel: model });
      draw(h.kind === "log" ? meshes.log : h.kind === "roller" ? meshes.roller : meshes.rocks[getBiomeAt(h.z).id]);
    }
    setUniforms(prog, { uModel: IDENTITY });
    for (const bridge of state.bridges) {
      if (bridge.collapseAnim >= 1 || bridge.endM < chunks[0].z0 || bridge.startM > chunks[chunks.length - 1].z1) continue;
      const sway = Math.sin(bridge.swayPhase) * 0.22 * Math.min(1, bridge.sag);
      setUniforms(prog, { uBridge: [bridge.startM, bridge.endM, bridge.sag, sway], uBridgeDrop: bridge.collapseAnim ** 2 * 26 });
      draw(lazyMesh(world.bridges, bridge, buildBridge));
    }
    setUniforms(prog, NO_BRIDGE);
  }

  /** Orthographic sun view around the road ahead, snapped to texels to stop shimmer. */
  function shadowMatrix(sunDir, cam) {
    const right = V3.norm(V3.cross([0, 1, 0], sunDir));
    const up = V3.cross(sunDir, right);
    const center = [0, cam.pos[1], cam.pos[2] + R.SHADOW_RADIUS_M * 0.75];
    const texel = (R.SHADOW_RADIUS_M * 2) / R.SHADOW_SIZE;
    const snap = (v) => Math.round(v / texel) * texel;
    const k = 1 / R.SHADOW_RADIUS_M;
    const depth = 1 / 140;
    return new Float32Array([
      right[0] * k, up[0] * k, -sunDir[0] * depth, 0,
      right[1] * k, up[1] * k, -sunDir[1] * depth, 0,
      right[2] * k, up[2] * k, -sunDir[2] * depth, 0,
      -snap(V3.dot(right, center)) * k, -snap(V3.dot(up, center)) * k, V3.dot(sunDir, center) * depth, 1,
    ]);
  }

  function drawPrecip(count, box, shift, velocity, shape, color, frameUniforms) {
    if (count < 1) return;
    use(programs.precip, frameUniforms, { uBox: box, uShift: shift, uVel: velocity, uShape: shape, uColor: color });
    gl.bindVertexArray(seeds.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.floor(count));
  }

  function drawSprites(cam, env, fogColor, light, frameUniforms, elapsed) {
    let n = 0;
    const put = (x, y, z, size, rgb, alpha) => {
      if (n >= MAX_SPRITES || alpha <= 0.004) return;
      spriteData.set([x, y, z, size, rgb[0], rgb[1], rgb[2], alpha], n * 8);
      n++;
    };
    if (env.mist > 0.15) {
      // Fog banks drifting across the road, farthest first
      const gap = 5;
      const first = Math.floor(cam.pos[2] / gap);
      for (let i = R.FOG_WISPS; i >= 0; i--) {
        const id = first + i;
        const z = id * gap;
        const away = z - cam.pos[2];
        const x = (hash01(id * 3.1) - 0.5) * 26 + Math.sin(elapsed * 0.22 + id) * 3;
        const fade = smoothstep01((away - 7) / 16) * (1 - smoothstep01((away - 90) / 70));
        put(x, getBaseTerrainY(z) + 0.8 + hash01(id) * 1.4, z, 5 + hash01(id * 7) * 5, V3.scale(fogColor, 1.9), env.mist * 0.55 * fade);
      }
    }
    for (const p of state.particles) {
      const rgb = linearColor(p.color.match(/\d+/g).slice(0, 3).map(Number));
      const life = Math.max(0, p.life / p.maxLife);
      put(p.x, p.y, p.z, p.size * (0.05 + (1 - life) * 0.1), rgb.map((v, i) => v * light[i]), life * 0.8);
    }
    if (!n) return;
    use(programs.sprite, frameUniforms, { uLight: WHITE, uExposure: R.EXPOSURE });
    gl.bindBuffer(gl.ARRAY_BUFFER, sprites.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, spriteData.subarray(0, n * 8));
    gl.bindVertexArray(sprites.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }

  function drawCockpit(cam, proj, lighting, env, elapsed, fogColor) {
    const jeep = state.jeep;
    const { right, up, fwd } = cam.chassis;
    const shake = Math.min(1, Math.abs(jeep.speed) / CONFIG.MAX_FORWARD_SPEED);
    const bob = [
      Math.sin(elapsed * 17) * 0.0012 * shake,
      jeep.suspensionOffset * 0.018 + Math.sin(elapsed * 23) * 0.0016 * shake,
      0,
    ];
    const offset = V3.add(V3.add(V3.scale(right, bob[0]), V3.scale(up, bob[1])), V3.scale(fwd, bob[2]));
    const body = basisMatrix(right, up, fwd, offset);
    const viewProj = multiplyMatrix(proj, viewMatrix(cam.right, cam.up, cam.fwd, [0, 0, 0]));
    // Drawn relative to the eye, so no fog, shadows, or headlights apply
    const base = {
      ...lighting, ...NO_BRIDGE, uViewProj: viewProj, uModel: body,
      uCam: [0, 0, 0], uFog: [0, 0, 0, 0], uHead: [0, 0, 0, 0], uShadowOn: 0,
    };
    const prog = programs.object;
    use(prog, base);
    draw(meshes.exterior);
    setUniforms(prog, { uWet: 0 });

    // Cabin: shaded by the roof, with a warm glow from the gauges after dark
    const cabin = 0.16 * env.night;
    setUniforms(prog, {
      uTint: WHITE, uGrain: 0.16, uReflect: 0.3,
      uSunCol: V3.scale(lighting.uSunCol, 0.42),
      uSkyAmb: V3.add(V3.scale(lighting.uSkyAmb, 1.25), [cabin * 0.8, cabin * 0.75, cabin * 0.8]),
      uGroundAmb: V3.add(V3.scale(lighting.uGroundAmb, 0.95), [cabin * 1.5, cabin * 1.1, cabin * 0.7]),
    });
    draw(meshes.interior);

    const sweep = 0.1 + 1.85 * (0.5 - 0.5 * Math.cos(wiperPhase));
    for (const [x, y] of WIPER_PIVOTS) {
      const alongX = [Math.cos(sweep), Math.sin(sweep), -Math.sin(sweep) * 0.3226];
      const alongY = [-Math.sin(sweep), Math.cos(sweep), -Math.cos(sweep) * 0.3226];
      setUniforms(prog, { uModel: multiplyMatrix(body, basisMatrix(alongX, alongY, [0, 0, 1], glassPoint(x, y, 0.004))) });
      draw(meshes.wiper);
    }

    // Wheel and hands turn together with road feedback
    const busy = state.mode === "playing" ? shake : 0;
    const turn = jeep.steer * 0.5 + jeep.roll * 0.8 + busy * (Math.sin(elapsed * 2.1) * 0.05 + Math.sin(elapsed * 5.3) * 0.022 + Math.sin(elapsed * 27) * 0.006);
    const ct = Math.cos(WHEEL.tilt);
    const st = Math.sin(WHEEL.tilt);
    const planeUp = [0, ct, st];
    const toDriver = [0, st, -ct];
    const wx = V3.add([Math.cos(turn), 0, 0], V3.scale(planeUp, -Math.sin(turn)));
    const wy = V3.add([Math.sin(turn), 0, 0], V3.scale(planeUp, Math.cos(turn)));
    const wheel = basisMatrix(wx, wy, toDriver, WHEEL.center);
    setUniforms(prog, { uModel: multiplyMatrix(body, wheel) });
    draw(meshes.wheel);
    for (const side of [-1, 1]) {
      const w = wristInWheel(side);
      const wrist = V3.add(WHEEL.center, V3.add(V3.add(V3.scale(wx, w[0]), V3.scale(wy, w[1])), V3.scale(toDriver, w[2])));
      const arm = V3.sub([side * ELBOW[0], ELBOW[1], ELBOW[2]], wrist);
      const axis = V3.norm(arm);
      const sideAxis = V3.norm(V3.cross([0, 1, 0], axis));
      setUniforms(prog, { uModel: multiplyMatrix(body, basisMatrix(sideAxis, V3.cross(axis, sideAxis), arm, wrist)) });
      draw(meshes.sleeve);
    }

    use(programs.screen, { uViewProj: viewProj, uModel: body });
    for (const panel of [...panels, ...mirrors]) {
      setUniforms(programs.screen, { uImage: panel.unit });
      draw(panel.mesh);
    }
  }

  function drawSky(basis, lens, lighting, env, top, headPower) {
    use(programs.sky, {
      uRight: basis.right, uUp: basis.up, uFwd: basis.fwd, uNoise: 0,
      uExposure: R.EXPOSURE, uTop: top, uFogCol: lighting.uFogCol, uSunDir: lighting.uSunDir, uSunCol: lighting.uSunCol, uLens: lens,
      uSky: [env.cloud, env.night, env.mist, state.elapsedTime], uHeadPower: headPower, uHeadDir: lighting.uHeadDir,
    });
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function drawTerrain(chunks, lighting, viewProj) {
    use(programs.terrain, lighting, {
      uExposure: R.EXPOSURE, uViewProj: viewProj, uBiomeEnd: world.source.biome ? [1e5, 2e5, 3e5] : BIOME_LIST.slice(0, 3).map((b) => b.endM),
      uCycle: world.source.endless ? BLOCK_M * BIOME_LIST.length : 0,
      uSurface: surfaceColors, uSubsurface: subsurfaceColors,
    });
    for (const chunk of chunks) draw(chunk.terrain);
  }

  /** Road behind the jeep, rendered small into one mirror's texture. */
  function drawMirror(mirror, cam, lighting, env, top) {
    const { right, up, fwd } = cam.chassis;
    const back = V3.norm(V3.add(V3.scale(fwd, -1), V3.scale(right, -mirror.turn)));
    const basis = { fwd: back, up, right: V3.cross(up, back) };
    const pos = V3.add(V3.add(cam.pos, V3.scale(fwd, -1.6)), V3.scale(up, 0.15));
    const fx = mirror.zoom;
    const fy = (fx * mirror.size[0]) / mirror.size[1];
    const viewProj = multiplyMatrix(projectionMatrix(fx, fy, 0, 0.3, 400), viewMatrix(basis.right, basis.up, basis.fwd, pos));
    // Dim tail lamps instead of headlights
    const behind = { ...lighting, uCam: pos, uHead: [...pos, lighting.uHead[3] * 0.25], uHeadDir: back };
    const chunks = world.chunks.filter((c) => c.z0 < state.jeep.z + 4 && c.z1 > state.jeep.z - R.MIRROR_VIEW_M);
    gl.bindFramebuffer(gl.FRAMEBUFFER, mirror.target);
    gl.viewport(0, 0, mirror.width, mirror.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    if (chunks.length) {
      drawTerrain(chunks, behind, viewProj);
      use(programs.object, behind, { uViewProj: viewProj });
      drawObjects(programs.object, chunks, state.elapsedTime);
    }
    drawSky(basis, [fx, fy, 0], behind, env, top, 0);
  }

  function render(env) {
    if (!world || gl.isContextLost()) return;
    const jeep = state.jeep;
    const elapsed = state.elapsedTime;
    const dt = Math.max(0, Math.min(0.1, elapsed - lastTime));
    lastTime = elapsed;
    streamWorld(jeep.z);
    const cam = cameraFor(jeep);

    const aspect = width / height;
    let fy = 1 / Math.tan((R.FOV_Y_DEG * Math.PI) / 360);
    if (fy / aspect > R.MAX_HORIZONTAL_SCALE) fy = R.MAX_HORIZONTAL_SCALE * aspect;
    const fx = fy / aspect;
    const lens = [fx, fy, R.HORIZON_SHIFT];
    const viewProj = multiplyMatrix(projectionMatrix(fx, fy, R.HORIZON_SHIFT, 0.3, 700), viewMatrix(cam.right, cam.up, cam.fwd, cam.pos));

    // Weather for this frame
    const sunDir = [Math.sin(env.azim) * Math.cos(env.elev), Math.sin(env.elev), Math.cos(env.azim) * Math.cos(env.elev)];
    const fogColor = linearColor(env.horizon);
    const top = linearColor(env.top);
    const sunColor = V3.scale(linearColor(env.light), env.power);
    const skyAmb = V3.scale(V3.mix(fogColor, top, 0.4), env.ambient * 1.5);
    const headPower = R.HEADLIGHT_POWER * smoothstep01((env.night - 0.25) / 0.4);
    const wet = smoothstep01(env.rain * 1.6);
    const lampDir = V3.norm(V3.sub(cam.chassis.fwd, V3.scale(cam.chassis.up, 0.06)));
    const lamp = V3.add(V3.add(cam.pos, V3.scale(cam.chassis.fwd, 2.4)), [R.DRIVER_OFFSET_M, -0.75, 0]);
    const shadowOn = quality && env.power > 0.35 ? 1 : 0;
    const lighting = {
      uCam: cam.pos, uSunDir: sunDir, uSunCol: sunColor, uSkyAmb: skyAmb,
      uGroundAmb: V3.scale(skyAmb, 0.45), uFogCol: fogColor, uZenith: top, uReflect: 1,
      uFog: [R.CLEAR_FOG_DENSITY, R.MIST_DENSITY * env.mist, jeep.y - 0.5, elapsed],
      uHead: [...lamp, headPower], uHeadDir: lampDir, uWet: wet, uShadowOn: shadowOn,
      uShadowMat: shadowOn ? shadowMatrix(sunDir, cam) : IDENTITY, uNoise: 0, uShadow: 1,
    };
    const chunks = world.chunks.filter((c) => c.z1 > jeep.z - R.VIEW_BEHIND_M && c.z0 < jeep.z + R.VIEW_DISTANCE_M);

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);

    if (shadowOn) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
      gl.viewport(0, 0, R.SHADOW_SIZE, R.SHADOW_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use(programs.depth, { uViewProj: lighting.uShadowMat });
      const near = chunks.filter((c) => c.z0 < jeep.z + R.SHADOW_RADIUS_M * 2);
      if (near.length) drawObjects(programs.depth, near, elapsed);
    }

    drawMirror(mirrors[frameCount % mirrors.length], cam, lighting, env, top); // one mirror per frame

    gl.bindFramebuffer(gl.FRAMEBUFFER, drawTarget);
    gl.viewport(0, 0, width, height);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    const frameUniforms = {
      uViewProj: viewProj, uCam: cam.pos, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTime: elapsed, uNoise: 0,
      uHead: lighting.uHead, uHeadDir: lampDir,
    };
    if (chunks.length) {
      drawTerrain(chunks, lighting, viewProj);
      use(programs.object, lighting, { uViewProj: viewProj });
      drawObjects(programs.object, chunks, elapsed, true);
    }

    // Sky last, only where nothing was drawn
    drawSky(cam, lens, lighting, env, top, headPower);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    const light = skyAmb.map((v, i) => Math.min(1.4, v + sunColor[i] * 0.35));
    drawSprites(cam, env, fogColor, light, frameUniforms, elapsed);

    // Precipitation slants toward the windshield as the jeep speeds up
    const rainBox = [26, 14, 30];
    const rainFall = [1.5, -17, 0];
    const snowBox = [26, 14, 30];
    const snowFall = [0.9, -1.9, 0];
    for (let i = 0; i < 3; i++) {
      precipShift.rain[i] += rainFall[i] * dt;
      precipShift.snow[i] += snowFall[i] * dt;
    }
    const glowUp = V3.mix(fogColor, WHITE, 0.25 + headPower * 0.05).map((v) => Math.pow(v, 1 / 2.2));
    drawPrecip(R.RAIN_DROPS * env.rain, rainBox, precipShift.rain, [1.5, -17, -jeep.speed], [0.007, 0.034, 0], [...glowUp, 0.42], frameUniforms);
    drawPrecip(R.SNOW_FLAKES * env.snow, snowBox, precipShift.snow, [0.9, -1.9, -jeep.speed], [0.022, 0.006, 0.5], [0.97, 0.98, 1, 0.85], frameUniforms);
    const rush = Math.max(0, Math.abs(jeep.speed) / CONFIG.MAX_FORWARD_SPEED - 0.35);
    drawPrecip(R.WIND_MOTES * rush, rainBox, [0, 0, 0], [0, 0, -jeep.speed], [0.01, 0.06, 0], [...glowUp, 0.3 * rush], frameUniforms);
    const wind = getWind();
    sandShift += wind * 5 * dt;
    if (Math.abs(wind) > 0.2) {
      // Sand streaming across the road during a gust
      drawPrecip(R.RAIN_DROPS * 0.5, rainBox, [sandShift, 0, 0], [wind * 5, 0, -jeep.speed], [0.016, 0.035, 0], [0.93, 0.78, 0.5, Math.min(0.6, Math.abs(wind) * 0.2)], frameUniforms);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, drawTarget);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolveTarget);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE2);
    gl.generateMipmap(gl.TEXTURE_2D);

    // Wipers run in the rain, then finish their sweep and park
    const turnSoFar = wiperPhase % (Math.PI * 2);
    if (env.rain > 0.04) wiperPhase = turnSoFar + dt * R.WIPER_RATE;
    else if (turnSoFar > 0) wiperPhase = turnSoFar + dt * R.WIPER_RATE >= Math.PI * 2 ? 0 : turnSoFar + dt * R.WIPER_RATE;

    // Where the sun sits on screen, and how strongly its light streams through the air
    const ahead = V3.dot(sunDir, cam.fwd);
    const sunX = (fx * V3.dot(sunDir, cam.right)) / Math.max(ahead, 0.01);
    const sunY = (fy * V3.dot(sunDir, cam.up)) / Math.max(ahead, 0.01) + R.HORIZON_SHIFT;
    const inView = smoothstep01((ahead - 0.15) / 0.3) * (1 - smoothstep01((Math.max(Math.abs(sunX), Math.abs(sunY)) - 1) / 0.8));
    const shafts = quality * R.SUN_SHAFTS * inView * (1 - env.night * 0.9) * (1 - env.cloud * 0.5) * (1 - env.rain);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.DEPTH_TEST);
    use(programs.glass, {
      uScene: 2, uRight: cam.head.right, uUp: cam.head.up, uFwd: cam.head.fwd, uLens: lens,
      uGlass: [env.rain, elapsed, Math.min(1, Math.abs(jeep.speed) / CONFIG.MAX_FORWARD_SPEED), aspect],
      uWiper: [wiperPhase, R.WIPER_RATE], uHurt: [1 - state.health / CONFIG.HEALTH.MAX, state.hitFlash], uNoise: 0,
      uSunSpot: [sunX * 0.5 + 0.5, sunY * 0.5 + 0.5, shafts], uFilm: R.FILM_GRAIN,
    });
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (frameCount++ % R.DASH_REDRAW_FRAMES === 0) {
      for (const panel of panels) repaintPanel(panel, env);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    drawCockpit(cam, projectionMatrix(fx, fy, R.HORIZON_SHIFT, 0.05, 8), lighting, env, elapsed, fogColor);
    gl.bindVertexArray(null);
  }

  return { resize, setTrack, lowerQuality, render };
}
