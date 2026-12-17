/**
 * Tiny GLSL programs for the animated parts of the hero scene. They write
 * display-space colour directly (the canvas is `flat`, the bake is already
 * tone-mapped by Blender's AgX), so values here are what the visitor sees.
 * The per-vertex `color` attribute is the Blender `Tag` (see build_scene.py).
 */

const tagVertex = /* glsl */ `
  attribute vec4 color;
  varying vec4 vTag;
  varying vec2 vUv;
  #ifdef SHELL
    uniform float uWidth;
    varying vec3 vN;
    varying vec3 vV;
  #endif
  void main() {
    vTag = color;
    #ifdef USE_UV_FLOW
      vUv = uv;
    #endif
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    #ifdef SHELL
      // Glow shell: inflate in view space, in world units (meshes are quantized,
      // so a local-space offset would be scaled by the dequantization transform).
      vN = normalize(normalMatrix * normal);
      mv.xyz += vN * uWidth;
      vV = normalize(-mv.xyz);
    #endif
    gl_Position = projectionMatrix * mv;
  }
`

const common = /* glsl */ `
  uniform float uTime;
  uniform float uGate; // 0..1, peaks as a token passes the eval gate
  #ifdef SHELL
    uniform float uShell;
    varying vec3 vN;
    varying vec3 vV;
  #endif
  // Solid core, or a soft additive halo when compiled as a glow shell.
  vec4 emit(vec3 col, float shellWeight) {
    #ifdef SHELL
      float f = abs(dot(normalize(vN), normalize(vV)));
      return vec4(col, pow(f, 2.2) * uShell * shellWeight);
    #else
      return vec4(col, 1.0);
    #endif
  }
  varying vec4 vTag;
  varying vec2 vUv;
  float hash(float n) { return fract(sin(n) * 43758.5453123); }
  const vec3 DEEP = vec3(0.035, 0.06, 0.13);
  const vec3 BLUE = vec3(0.30, 0.56, 1.0);
  const vec3 ICE = vec3(0.78, 0.89, 1.0);
  const vec3 MINT = vec3(0.42, 1.0, 0.76);
`

/** LEDs, rings, edge light, eval gate. Group = round(R * 8). */
export const glowShader = {
  vertexShader: tagVertex,
  fragmentShader: /* glsl */ `
    ${common}
    void main() {
      float g = floor(vTag.r * 8.0 + 0.5);
      vec3 col;
      if (g < 1.5) {
        // GPU bars: each sled shimmers with its own compute load
        float ph = vTag.g * 6.283 + vTag.b * 2.1;
        float k = 0.66 + 0.34 * sin(uTime * 1.25 + ph * 2.0) * sin(uTime * 0.37 + ph);
        col = mix(BLUE, ICE, 0.3) * k;
      } else if (g < 2.5) {
        // status dots: sparse, desynchronised blinking
        float id = vTag.g * 97.0 + vTag.b * 13.0;
        float on = step(0.42, hash(id + floor(uTime * 1.4 + hash(id) * 5.0)));
        vec3 hue = hash(id * 3.1) > 0.82 ? MINT : BLUE;
        col = mix(DEEP * 1.6, hue, on);
      } else if (g < 3.5) {
        // edge lights: plinth outline dim, rack edges brighter
        float k = mix(0.32, 0.72, step(0.25, vTag.g)) * (0.92 + 0.08 * sin(uTime * 0.6));
        col = BLUE * k;
      } else if (g < 4.5) {
        // rings (model base, retrieval store, agent orbit, console)
        col = BLUE * (0.62 + 0.26 * sin(uTime * 0.9 + vTag.g * 6.283));
      } else {
        // production + eval gate: healthy mint; the gate (B = 1) flashes as tokens pass
        col = MINT * (0.72 + 0.22 * sin(uTime * 1.1 + vTag.g * 4.0));
        col *= 1.0 + step(0.5, vTag.b) * uGate * 1.4;
      }
      float w = g < 2.5 ? 0.45 : (g < 3.5 ? 0.6 : 1.0);
      gl_FragColor = emit(col, w);
    }
  `,
}

/**
 * Transformer cells. Attention layers use a causal (lower-triangular) mask;
 * MLP layers fire sparsely. A wave of activation climbs the stack with the tokens.
 */
export const cellsShader = {
  vertexShader: tagVertex,
  fragmentShader: /* glsl */ `
    ${common}
    void main() {
      float layer = floor(vTag.r * 8.0);
      bool attention = vTag.a < 0.5;
      float n = attention ? 7.0 : 11.0;
      float row = floor(vTag.g * n + 0.5);
      float col = floor(vTag.b * n + 0.5);
      float wave = fract(uTime * 0.16) * 7.5 - 0.75;
      float near = exp(-pow((layer - wave) * 1.3, 2.0));
      float tick = floor(uTime * 0.85 + layer * 0.37);
      float i;
      if (attention) {
        float causal = step(col, row);
        float w = pow(hash(layer * 131.0 + row * 17.0 + col * 3.0 + tick * 7.1), 4.0);
        float diag = row == col ? 0.3 : 0.0;
        i = 0.05 + causal * (0.07 + (w * 1.25 + diag) * (0.3 + 0.7 * near));
      } else {
        float w = pow(hash(layer * 71.0 + row * 23.0 + col * 5.0 + tick * 3.3), 9.0);
        i = 0.05 + w * 1.5 * (0.35 + 0.65 * near) + 0.05 * near;
      }
      vec3 c = mix(DEEP, BLUE, clamp(i, 0.0, 1.0)) + ICE * max(i - 1.0, 0.0) * 0.6;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
}

/** Data streams: dim tube with pulses travelling along UV.x (0 = source). */
export const streamShader = {
  vertexShader: tagVertex,
  fragmentShader: /* glsl */ `
    ${common}
    uniform float uLength[8];
    void main() {
      int id = int(floor(vTag.r * 16.0 + 0.5));
      float len = uLength[id];
      float speed = id == 4 ? 1.6 : 1.15;
      float spacing = id == 1 ? 1.25 : (id == 4 ? 0.7 : 1.7);
      float d = vUv.x * len - uTime * speed + float(id) * 0.37;
      float p = fract(d / spacing);
      float head = smoothstep(0.78, 0.97, p) * (1.0 - smoothstep(0.97, 1.0, p));
      vec3 hue = id == 4 ? MINT : (id == 2 || id == 3 ? ICE : BLUE);
      vec3 c = DEEP * 1.8 + BLUE * 0.18 + hue * head * 1.05;
      #ifdef SHELL
        // the halo follows the pulses, with only a faint idle glow
        gl_FragColor = emit(BLUE * 0.25 + hue * head * 1.3, 0.35 + head * 1.6);
      #else
        gl_FragColor = vec4(c, 1.0);
      #endif
    }
  `,
}

/** Layer slabs: barely-there glass with fresnel edges. */
export const glassShader = {
  vertexShader: /* glsl */ `
    varying vec3 vN;
    varying vec3 vV;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal);
      vV = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vN;
    varying vec3 vV;
    void main() {
      float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
      gl_FragColor = vec4(vec3(0.55, 0.72, 1.0), 0.035 + 0.32 * f);
    }
  `,
}

/** Agent tool nodes: dark steel lit by a fixed key, blue fresnel rim, soft core glow. */
export const toolShader = {
  vertexShader: glassShader.vertexShader,
  fragmentShader: /* glsl */ `
    varying vec3 vN;
    varying vec3 vV;
    void main() {
      vec3 n = normalize(vN);
      float key = max(dot(n, normalize(vec3(-0.4, 0.8, 0.45))), 0.0);
      float rim = pow(1.0 - max(dot(n, normalize(vV)), 0.0), 2.0);
      vec3 c = vec3(0.07, 0.09, 0.14) + vec3(0.42, 0.48, 0.58) * key * 0.55 + vec3(0.35, 0.6, 1.0) * rim * 0.9;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
}

/** Token halos: round, soft, additive points. */
export const haloShader = {
  vertexShader: /* glsl */ `
    attribute float aAlpha;
    varying float vAlpha;
    uniform float uScale;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vAlpha = aAlpha;
      gl_PointSize = uScale / -mv.z;
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: /* glsl */ `
    varying float vAlpha;
    void main() {
      vec2 p = gl_PointCoord - 0.5;
      float d = length(p) * 2.0;
      float a = pow(max(1.0 - d, 0.0), 2.4) * vAlpha;
      gl_FragColor = vec4(0.55, 0.78, 1.0, a);
    }
  `,
}
