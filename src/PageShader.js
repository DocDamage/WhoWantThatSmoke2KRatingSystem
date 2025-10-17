import * as THREE from "three";

function createFallbackTexture(color = "#ffffff") {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 2;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 2, 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export class PageShaderMaterial extends THREE.ShaderMaterial {
  constructor({ paperTexture, overlayTexture } = {}) {
    const paper = paperTexture ?? createFallbackTexture("#f4f0e6");
    const overlay = overlayTexture ?? createFallbackTexture("#ffffff");

    super({
      uniforms: {
        uTexture: { value: null },
        uPaper: { value: paper },
        uOverlay: { value: overlay },
        uCurl: { value: 0.0 },
        uGlow: { value: 0.35 },
        uTime: { value: 0.0 },
      },
      vertexShader: `
        uniform float uCurl;
        uniform float uTime;
        varying vec2 vUv;
        varying float vShade;
        varying float vCurve;

        void main() {
          vUv = uv;
          vec3 pos = position;

          float curl = sin(uv.y * 3.1415) * uCurl;
          float lateralFold = sin(uv.x * 3.1415) * uCurl * 0.35;

          pos.z += curl * 0.65;
          pos.y += lateralFold * 0.45;
          pos.x += sin(uTime * 0.7 + uv.y * 8.0) * 0.02 * uCurl;

          vShade = mix(0.65, 1.2, uv.y);
          vCurve = curl;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;

        uniform sampler2D uTexture;
        uniform sampler2D uPaper;
        uniform sampler2D uOverlay;
        uniform float uGlow;
        uniform float uTime;

        varying vec2 vUv;
        varying float vShade;
        varying float vCurve;

        float vignette(vec2 uv) {
          vec2 centered = uv - 0.5;
          float strength = dot(centered, centered) * 1.4;
          return clamp(1.0 - strength, 0.15, 1.0);
        }

        float grain(vec2 uv, float timeSeed) {
          return fract(sin(dot(uv * timeSeed, vec2(12.9898, 78.233))) * 43758.5453);
        }

        void main() {
          vec2 uv = vUv;
          vec4 pageSample = texture2D(uTexture, uv);

          vec3 paperTex = texture2D(uPaper, uv * 1.8 + vec2(0.01 * sin(uTime), 0.01 * cos(uTime * 0.4))).rgb;
          vec3 overlay = texture2D(uOverlay, uv * 1.05 + vec2(0.02 * sin(uTime * 0.4), 0.015 * cos(uTime * 0.3))).rgb;

          vec3 color = pageSample.rgb;
          color *= mix(vec3(0.92), paperTex, 0.32);
          color = mix(color, color * overlay, 0.2);

          float microNoise = grain(uv + vCurve, uTime + 12.0);
          color += vec3(microNoise * 0.035);

          float rim = smoothstep(0.92, 0.98, uv.x) + (1.0 - smoothstep(0.02, 0.08, uv.x));
          float gloss = smoothstep(0.4, 1.0, sin(uTime * 1.2 + uv.y * 8.0) * 0.5 + 0.5);
          vec3 neon = vec3(0.08, 0.26, 0.22) * (uGlow + gloss * 0.35);

          color += neon * rim * 0.6;
          color *= vignette(uv);
          color *= mix(0.82, 1.22, vShade);

          float alpha = max(pageSample.a, 0.96);
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });
  }
}

