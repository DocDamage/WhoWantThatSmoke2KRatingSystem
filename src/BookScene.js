import * as THREE from "three";
import { gsap } from "gsap";
import html2canvas from "html2canvas";
import { PageShaderMaterial } from "./PageShader";

const FALLBACK_TOOLS = [
  { id: "sequencer", title: "Sequencer" },
  { id: "mixer", title: "Mixer" },
  { id: "lyricGen", title: "Lyric Forge" },
  { id: "bookGen", title: "Book Architect" },
];

const sceneState = {
  renderer: null,
  scene: null,
  camera: null,
  bookGroup: null,
  pages: null,
  lights: null,
  analyser: null,
  audioSourceNode: null,
  rafId: null,
  resizeObserver: null,
  isTurning: false,
  currentIndex: 0,
  tools: FALLBACK_TOOLS,
  onPageTurn: null,
  container: null,
  resizeHandler: null,
  keyHandler: null,
  spacebarHandler: null,
  sfx: null,
};

export async function initBookScene({
  container,
  audioCtx,
  audioElement,
  tools = FALLBACK_TOOLS,
  onPageTurn,
} = {}) {
  if (!container) {
    throw new Error("No container supplied to initBookScene.");
  }

  dispose();

  sceneState.container = container;
  sceneState.tools = Array.isArray(tools) && tools.length ? tools : FALLBACK_TOOLS;
  sceneState.onPageTurn = typeof onPageTurn === "function" ? onPageTurn : null;

  const { renderer, scene, camera } = createRenderer(container);
  sceneState.renderer = renderer;
  sceneState.scene = scene;
  sceneState.camera = camera;

  const textures = await loadBookTextures(renderer);
  const { bookGroup, leftPage, rightPage, dropShadow } = createBook(textures);
  sceneState.bookGroup = bookGroup;
  sceneState.pages = { left: leftPage, right: rightPage, dropShadow };

  const lights = createLights();
  sceneState.lights = lights;
  lights.forEach((light) => scene.add(light));

  scene.add(bookGroup);
  scene.add(createFloor());

  if (audioCtx && audioElement) {
    attachAudioAnalyser(audioCtx, audioElement);
    hookSpacebar(audioElement);
  } else {
    sceneState.analyser = null;
  }

  setupEventHandlers(container);

  await primePages();
  startAnimationLoop();

  sceneState.onPageTurn?.(0, {
    left: sceneState.tools[0],
    right: sceneState.tools[(0 + 1) % sceneState.tools.length],
  });

  sceneState.sfx = createSfxCollection();

  return {
    turnPage: (direction) => turnPage(direction === "prev" ? "prev" : "next"),
    refreshCurrentSpread: async () => {
      await primePages(true);
      playSfx("spray");
    },
    setTools: (nextTools) => {
      sceneState.tools = Array.isArray(nextTools) && nextTools.length ? nextTools : FALLBACK_TOOLS;
    },
    getCurrentIndex: () => sceneState.currentIndex,
    dispose,
  };
}

function createRenderer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const { width, height } = getContainerSize(container);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040407);

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.set(0.2, 1.6, 6.5);

  return { renderer, scene, camera };
}

async function loadBookTextures(renderer) {
  const loader = new THREE.TextureLoader();
  try {
    const [paperTexture, overlayTexture, spineTexture] = await Promise.all([
      loader.loadAsync("/textures/paper-grain.png"),
      loader.loadAsync("/textures/graffiti-overlay.png"),
      loader.loadAsync("/textures/spine-metal.png"),
    ]);

    const anisotropy = renderer.capabilities.getMaxAnisotropy?.() ?? 1;
    [paperTexture, overlayTexture, spineTexture].forEach((tex) => {
      if (!tex) return;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = anisotropy;
      tex.needsUpdate = true;
    });

    paperTexture.wrapS = paperTexture.wrapT = THREE.RepeatWrapping;
    paperTexture.repeat.set(1.25, 1.25);

    overlayTexture.wrapS = overlayTexture.wrapT = THREE.RepeatWrapping;
    overlayTexture.repeat.set(1.05, 1.05);
    overlayTexture.transparent = true;

    spineTexture.wrapS = spineTexture.wrapT = THREE.RepeatWrapping;
    spineTexture.repeat.set(1, 3.5);
    spineTexture.rotation = Math.PI / 2;

    return { paperTexture, overlayTexture, spineTexture };
  } catch (err) {
    console.warn("Falling back to procedural book textures", err);
    return createFallbackTextures(renderer);
  }
}

function createFallbackTextures(renderer) {
  const makeTexture = (size, draw) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.1, 1.1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy?.() ?? 1;
    return tex;
  };

  const paperTexture = makeTexture(512, (ctx, size) => {
    ctx.fillStyle = "#f6f2e9";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "rgba(210, 200, 180, 0.12)";
    for (let i = 0; i < 8000; i += 1) {
      ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
    }
  });
  paperTexture.repeat.set(1.2, 1.2);

  const overlayTexture = makeTexture(512, (ctx, size) => {
    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(126, 254, 255, 0.25)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i += 1) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * size, Math.random() * size);
      ctx.bezierCurveTo(
        Math.random() * size,
        Math.random() * size,
        Math.random() * size,
        Math.random() * size,
        Math.random() * size,
        Math.random() * size
      );
      ctx.stroke();
    }
  });
  overlayTexture.transparent = true;
  overlayTexture.repeat.set(1.05, 1.05);

  const spineTexture = makeTexture(256, (ctx, size) => {
    const gradient = ctx.createLinearGradient(0, 0, size, 0);
    gradient.addColorStop(0, "#0a0f16");
    gradient.addColorStop(0.2, "#2b3448");
    gradient.addColorStop(0.5, "#97a2bb");
    gradient.addColorStop(0.8, "#2b3448");
    gradient.addColorStop(1, "#0a0f16");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  });
  spineTexture.repeat.set(1, 3);
  spineTexture.rotation = Math.PI / 2;

  return { paperTexture, overlayTexture, spineTexture };
}

function createBook({ paperTexture, overlayTexture, spineTexture }) {
  const bookGroup = new THREE.Group();
  bookGroup.position.y = 0.2;

  const pageWidth = 2.2;
  const pageHeight = 3.0;
  const pageGeometry = new THREE.PlaneGeometry(pageWidth, pageHeight, 96, 96);

  const leftMaterial = new PageShaderMaterial({
    paperTexture,
    overlayTexture,
  });
  const rightMaterial = new PageShaderMaterial({
    paperTexture,
    overlayTexture,
  });

  const leftPage = new THREE.Mesh(pageGeometry, leftMaterial);
  const rightPage = new THREE.Mesh(pageGeometry, rightMaterial);

  leftPage.position.x = -pageWidth / 2 - 0.01;
  rightPage.position.x = pageWidth / 2 + 0.01;
  leftPage.rotation.y = Math.PI;

  leftPage.receiveShadow = true;
  rightPage.castShadow = true;

  const leftEdge = createNeonEdge(pageGeometry, 0x12f4d1);
  const rightEdge = createNeonEdge(pageGeometry, 0xff5bc3);
  leftPage.add(leftEdge);
  rightPage.add(rightEdge);

  const spineGeometry = new THREE.BoxGeometry(0.22, pageHeight + 0.08, 0.5);
  const spineMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.92,
    roughness: 0.18,
    map: spineTexture,
  });
  const spine = new THREE.Mesh(spineGeometry, spineMaterial);
  spine.castShadow = true;
  bookGroup.add(spine, leftPage, rightPage);

  const dropShadow = createDropShadow(pageWidth, pageHeight);
  bookGroup.add(dropShadow);

  return { bookGroup, leftPage, rightPage, dropShadow };
}

function createNeonEdge(geometry, color) {
  const edges = new THREE.EdgesGeometry(geometry, 15);
  const lineMaterial = new THREE.LineBasicMaterial({
    color,
    linewidth: 2,
    transparent: true,
    opacity: 0.35,
  });
  const lines = new THREE.LineSegments(edges, lineMaterial);
  lines.position.z = 0.001;
  return lines;
}

function createDropShadow(width, height) {
  const shadowGeometry = new THREE.PlaneGeometry(width * 1.4, height * 0.6);
  const shadowMaterial = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0,
  });
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.4, -height * 0.48, 0);
  shadow.renderOrder = 1;
  return shadow;
}

function createFloor() {
  const geometry = new THREE.PlaneGeometry(18, 18);
  const material = new THREE.MeshStandardMaterial({
    color: 0x060810,
    roughness: 1,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -1.6;
  mesh.receiveShadow = true;
  return mesh;
}

function createLights() {
  const ambient = new THREE.AmbientLight(0x1f2534, 0.85);

  const key = new THREE.SpotLight(0xffd27f, 1.35, 18, Math.PI / 5, 0.4, 1.2);
  key.position.set(6, 7, 5);
  key.castShadow = true;

  const fill = new THREE.PointLight(0x4dc0ff, 0.6, 18, 2);
  fill.position.set(-4, 2.5, 4);

  const rim = new THREE.DirectionalLight(0xff4fe0, 0.55);
  rim.position.set(-3, 5, -6);
  rim.castShadow = false;

  return [ambient, key, fill, rim];
}

function attachAudioAnalyser(audioCtx, audioElement) {
  try {
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.75;

    const source = audioCtx.createMediaElementSource(audioElement);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    sceneState.analyser = analyser;
    sceneState.audioSourceNode = source;
  } catch (err) {
    console.warn("Audio analyser hookup failed", err);
    sceneState.analyser = null;
  }
}

function hookSpacebar(audioElement) {
  if (!audioElement) return;
  const handleKey = (event) => {
    if (event.code !== "Space") return;
    event.preventDefault();
    if (audioElement.paused) {
      audioElement.play().catch(() => {});
    } else {
      audioElement.pause();
    }
  };
  window.addEventListener("keydown", handleKey);
  sceneState.spacebarHandler = handleKey;
}

function setupEventHandlers(container) {
  const resize = () => resizeRenderer(container);
  window.addEventListener("resize", resize);
  sceneState.resizeHandler = resize;

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => resizeRenderer(container));
    observer.observe(container);
    sceneState.resizeObserver = observer;
  } else {
    sceneState.resizeObserver = null;
  }

  const keyHandler = (event) => {
    if (event.key === "ArrowRight") turnPage("next");
    if (event.key === "ArrowLeft") turnPage("prev");
  };
  window.addEventListener("keydown", keyHandler);
  sceneState.keyHandler = keyHandler;
}

function resizeRenderer(container) {
  const { renderer, camera } = sceneState;
  if (!renderer || !camera) return;
  const { width, height } = getContainerSize(container);
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

async function primePages(forceRefresh = false) {
  const { pages, tools } = sceneState;
  if (!pages || !tools.length) return;

  const currentIndex = sceneState.currentIndex;
  const nextIndex = (currentIndex + 1) % tools.length;

  if (forceRefresh) {
    await renderToolToMaterial(tools[currentIndex].id, pages.left.material);
    await renderToolToMaterial(tools[nextIndex].id, pages.right.material);
    return;
  }

  if (!pages.left.material.uniforms.uTexture.value) {
    await renderToolToMaterial(tools[currentIndex].id, pages.left.material);
  }
  if (!pages.right.material.uniforms.uTexture.value) {
    await renderToolToMaterial(tools[nextIndex].id, pages.right.material);
  }
}

async function turnPage(direction) {
  if (sceneState.isTurning || !sceneState.pages) return;

  const total = sceneState.tools.length;
  if (total <= 1) return;

  sceneState.isTurning = true;
  const goingNext = direction === "next";
  const { left, right, dropShadow } = sceneState.pages;

  const currentIndex = sceneState.currentIndex;
  const newIndex = (currentIndex + (goingNext ? 1 : -1) + total) % total;
  const upcomingIndex = (newIndex + 1) % total;

  dropShadow.material.opacity = 0.0;
  playSfx("pageFlip");

  const timeline = gsap.timeline({
    duration: 1.35,
    ease: "power2.inOut",
    onComplete: async () => {
      sceneState.currentIndex = newIndex;
      await renderToolToMaterial(sceneState.tools[newIndex].id, left.material);
      await renderToolToMaterial(sceneState.tools[upcomingIndex].id, right.material);
      right.rotation.y = 0;
      right.material.uniforms.uCurl.value = 0;
      dropShadow.material.opacity = 0;
      sceneState.isTurning = false;
      sceneState.onPageTurn?.(newIndex, {
        left: sceneState.tools[newIndex],
        right: sceneState.tools[upcomingIndex],
      });
      playSfx("spray");
    },
  });

  timeline
    .to(right.rotation, {
      y: goingNext ? -Math.PI : Math.PI,
      onUpdate: () => {
        const curl = Math.abs(right.rotation.y) / Math.PI;
        right.material.uniforms.uCurl.value = curl;
        dropShadow.material.opacity = curl * 0.55;
      },
    })
    .call(() => {
      // soften left page lighting as right page turns over it
      left.material.uniforms.uGlow.value *= 0.85;
    }, null, ">-=0.6");
}

function startAnimationLoop() {
  const { renderer, scene, camera, bookGroup, pages, lights, analyser } = sceneState;
  if (!renderer || !scene || !camera || !bookGroup || !pages) return;

  const clock = new THREE.Clock();
  const [ambient, key, fill, rim] = lights ?? [];

  const animate = () => {
    sceneState.rafId = requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();

    bookGroup.rotation.y = Math.sin(elapsed * 0.25) * 0.08;
    bookGroup.rotation.x = Math.cos(elapsed * 0.34) * 0.035;
    bookGroup.position.y = 0.2 + Math.sin(elapsed * 0.6) * 0.05;

    pages.left.material.uniforms.uTime.value = elapsed;
    pages.right.material.uniforms.uTime.value = elapsed;

    let energy = (Math.sin(elapsed * 0.8) + 1) / 2;
    if (analyser) {
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const sum = data.reduce((acc, v) => acc + v, 0);
      energy = sum / (data.length * 255);
    }

    const glow = 0.25 + energy * 0.9;
    pages.left.material.uniforms.uGlow.value = glow;
    pages.right.material.uniforms.uGlow.value = glow;

    if (key) key.intensity = 1.1 + energy * 1.4;
    if (fill) fill.intensity = 0.55 + energy * 0.7;
    if (rim) rim.intensity = 0.4 + energy * 0.9;
    if (ambient) ambient.intensity = 0.75 + energy * 0.25;

    if (pages.dropShadow) {
      pages.dropShadow.position.x = 0.4 + Math.sin(elapsed * 0.5) * 0.1;
    }

    renderer.render(scene, camera);
  };

  animate();
}

async function renderToolToMaterial(toolId, material) {
  if (!toolId || !material) return;
  const element = document.getElementById(toolId);
  if (!element) return;

  const canvas = await html2canvas(element, {
    backgroundColor: "#0b0f17",
    scale: window.devicePixelRatio,
    logging: false,
    useCORS: true,
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  material.uniforms.uTexture.value = texture;
}

function createSfxCollection() {
  if (typeof Audio === "undefined") {
    return {};
  }
  const createClip = (src, volume) => {
    const audio = new Audio(src);
    audio.volume = volume;
    audio.preload = "auto";
    audio.crossOrigin = "anonymous";
    return audio;
  };

  return {
    pageFlip: createClip("/sfx/pageflip.mp3", 0.55),
    spray: createClip("/sfx/spray.mp3", 0.4),
  };
}

function playSfx(name) {
  const clip = sceneState.sfx?.[name];
  if (!clip) return;
  try {
    clip.currentTime = 0;
    void clip.play();
  } catch (err) {
    console.warn("SFX playback blocked", err);
  }
}

function getContainerSize(container) {
  const rect = container.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  return { width, height };
}

function dispose() {
  const {
    renderer,
    scene,
    bookGroup,
    lights,
    pages,
    rafId,
    resizeHandler,
    keyHandler,
    spacebarHandler,
    resizeObserver,
    audioSourceNode,
    analyser,
    container,
  } = sceneState;

  if (rafId) cancelAnimationFrame(rafId);
  sceneState.rafId = null;

  if (resizeHandler) window.removeEventListener("resize", resizeHandler);
  sceneState.resizeHandler = null;

  if (keyHandler) window.removeEventListener("keydown", keyHandler);
  sceneState.keyHandler = null;

  if (spacebarHandler) window.removeEventListener("keydown", spacebarHandler);
  sceneState.spacebarHandler = null;

  if (resizeObserver) {
    resizeObserver.disconnect();
    sceneState.resizeObserver = null;
  }

  if (audioSourceNode) {
    try {
      audioSourceNode.disconnect();
      analyser?.disconnect();
    } catch (err) {
      console.warn("Audio node disposal failed", err);
    }
  }
  sceneState.audioSourceNode = null;
  sceneState.analyser = null;
  if (sceneState.sfx) {
    Object.values(sceneState.sfx).forEach((clip) => {
      try {
        clip.pause?.();
      } catch (err) {
        console.warn("Failed to stop sfx", err);
      }
    });
  }
  sceneState.sfx = null;

  if (pages) {
    ["left", "right"].forEach((key) => {
      const mesh = pages[key];
      if (mesh) {
        mesh.geometry?.dispose();
        disposeMaterial(mesh.material);
      }
    });
    if (pages.dropShadow) {
      pages.dropShadow.geometry?.dispose();
      disposeMaterial(pages.dropShadow.material);
    }
  }
  sceneState.pages = null;

  if (bookGroup) {
    scene?.remove(bookGroup);
  }
  sceneState.bookGroup = null;

  if (lights) {
    lights.forEach((light) => scene?.remove(light));
  }
  sceneState.lights = null;

  if (renderer) {
    renderer.dispose();
    if (renderer.domElement?.parentElement === container) {
      container.removeChild(renderer.domElement);
    }
  }
  sceneState.renderer = null;
  sceneState.scene = null;
  sceneState.camera = null;
  sceneState.tools = FALLBACK_TOOLS;
  sceneState.currentIndex = 0;
  sceneState.container = null;
}

function disposeMaterial(material) {
  if (!material) return;
  if (material.uniforms?.uTexture?.value) {
    material.uniforms.uTexture.value.dispose?.();
  }
  material.dispose?.();
}
