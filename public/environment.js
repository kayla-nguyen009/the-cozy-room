import * as THREE from 'three';

const scenes = {
  day: {
    sky: ['#75c4eb', '#d6f2f5', '#fff3d1'], cloud: '#fffdf3',
    meadow: '#99c573', light: 0xfff9ed, ambient: 1.7, sun: 0xfff2d9, strength: 2.1,
    fill: 0xddefff, lamp: 1.8, shade: 0.38,
  },
  sunset: {
    sky: ['#ae8acb', '#ffac90', '#ffe3a0'], cloud: '#ffdfc6',
    meadow: '#a2ab5e', light: 0xffc6a5, ambient: 1.22, sun: 0xffae72, strength: 2,
    fill: 0xd1a9ec, lamp: 4, shade: 0.75,
  },
  night: {
    sky: ['#19204d', '#474f92', '#947caf'], cloud: '#9399ce',
    meadow: '#4c8678', light: 0xadbaff, ambient: 0.82, sun: 0xa3b9ff, strength: 0.82,
    fill: 0xb2abff, lamp: 7, shade: 1.25,
  },
};

export function timeOfDay(hour) {
  if (hour < 6 || hour >= 20) return 'night';
  return hour < 17 ? 'day' : 'sunset';
}

function canvasMap(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function oval(ctx, x, y, rx, ry, color, tilt = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  ctx.fill();
}

// Draw the backdrop only on scene changes and resizes, never in the frame loop.
function drawSky(map, mode, windowPane = false) {
  const { sky, cloud } = scenes[mode];
  const { width: w, height: h } = map.image;
  const ctx = map.image.getContext('2d');
  const night = mode === 'night';
  const horizon = windowPane ? h : h * 0.29;
  const gradient = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.forEach((color, i) => gradient.addColorStop(i / 2, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  if (night) {
    for (let i = 1; i <= (windowPane ? 29 : 98); i++) {
      const x = (i * 0.618034 % 1) * w;
      const y = (0.5 + Math.sin(i * 12.73) * 0.49) * horizon;
      const r = Math.min(w, h) * (i % 6 ? 0.002 : 0.005) * (windowPane ? 2 : 1);
      oval(ctx, x, y, r, r, '#fff5cb');
      if (i % 6 === 0) {
        oval(ctx, x, y, r * 2, r * 0.3, '#fff5cb');
        oval(ctx, x, y, r * 0.3, r * 2, '#fff5cb');
      }
    }
  }

  const size = Math.min(w, h);
  if (!windowPane) {
    const x = w * 0.83;
    const y = h * (mode === 'sunset' ? 0.106 : 0.075);
    const r = size * 0.042;
    ctx.save();
    ctx.shadowColor = '#ffefaa';
    ctx.shadowBlur = r * 0.72;
    ctx.fillStyle = night ? '#fff4c2' : '#fff1ab';
    ctx.beginPath();
    if (night) {
      ctx.arc(x, y, r, 0.12, 1.38 * Math.PI);
      ctx.quadraticCurveTo(x - r * 0.54, y + r * 0.48, x + r, y + r * 0.12);
    } else ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const clouds = windowPane
    ? [[0.18, 0.38, 0.16], [0.78, 0.71, 0.19]]
    : [[0.065, 0.16, 0.061], [0.29, 0.065, 0.046], [0.66, 0.046, 0.033], [0.95, 0.17, 0.059]];
  for (const [u, v, scale] of clouds) {
    const x = w * u, y = h * v, r = size * scale;
    ctx.fillStyle = cloud;
    ctx.globalAlpha = night ? 0.26 : 0.84;
    ctx.beginPath();
    for (const [dx, dy, rx, ry] of [[0, 0, 1.55, 0.27], [-0.73, -0.16, 0.51, 0.37],
      [0, -0.29, 0.64, 0.61], [0.67, -0.15, 0.46, 0.4]]) {
      ctx.moveTo(x + r * (dx + rx), y + r * dy);
      ctx.ellipse(x + r * dx, y + r * dy, rx * r, ry * r, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  map.needsUpdate = true;
}

function addGrass(scene) {
  const map = canvasMap(1024, 1024);
  const ctx = map.image.getContext('2d');
  ctx.fillStyle = '#f6fff0';
  ctx.fillRect(0, 0, 1024, 1024);
  // Small painted clumps of grass and scattered wildflowers.
  for (let i = 0; i < 750; i++) {
    const x = Math.random() * 1024, y = Math.random() * 1024;
    const color = i % 2 ? '#b2d99b' : '#d0e7aa';
    oval(ctx, x - 4, y, 2.4, 7, color, -0.64);
    oval(ctx, x + 3, y, 2.4, 8, color, 0.47);
    if (i % 13 === 0) {
      for (let j = 0; j < 5; j++) {
        const angle = j * Math.PI * 0.4;
        oval(ctx, x + 6 * Math.cos(angle), y + 6 * Math.sin(angle), 4, 4, '#ffffff');
      }
      oval(ctx, x, y, 3.6, 3.6, '#ffcd57');
    }
  }
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), new THREE.MeshStandardMaterial({ map }));
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.245;
  grass.receiveShadow = true;
  scene.add(grass);
  return grass.material;
}

export function setupEnvironment(scene, stage, { hemisphere, sun, fill, lamp, glass }) {
  const grass = addGrass(scene);
  const bounce = new THREE.PointLight(0xffd6ac, 0, 6);
  bounce.position.set(0, 2.6, 0);
  scene.add(bounce);
  let backdrop;
  const pane = canvasMap(512, 300);
  function updateBackdrop() {
    const width = Math.round(stage.clientWidth * 1.5);
    const height = Math.round(stage.clientHeight * 1.5);
    if (!width || !height) return;
    // WebGL texture storage has a fixed size once uploaded.
    if (backdrop?.image.width !== width || backdrop?.image.height !== height) {
      backdrop?.dispose();
      backdrop = canvasMap(width, height);
      scene.background = backdrop;
    }
    drawSky(backdrop, active);
  }
  glass.color.set(0x000000);
  glass.emissive.set(0xffffff);
  glass.emissiveMap = pane;
  glass.toneMapped = false;

  const controls = document.querySelectorAll('[data-scene]');
  let selection = 'auto';
  let active;
  function applyScene() {
    const mode = selection === 'auto' ? timeOfDay(new Date().getHours()) : selection;
    for (const button of controls) {
      button.setAttribute('aria-pressed', String(button.dataset.scene === selection));
    }
    document.getElementById('sceneStatus').textContent =
      (selection === 'auto' ? 'Local time' : 'Preview') + ' \u00b7 ' + mode;
    if (mode === active) return;
    active = mode;
    const palette = scenes[mode];
    updateBackdrop();
    drawSky(pane, mode, true);
    grass.color.set(palette.meadow);
    hemisphere.color.set(palette.light);
    hemisphere.groundColor.set(mode === 'night' ? 0x836f99 : 0xc8b6a3);
    hemisphere.intensity = palette.ambient;
    sun.color.set(palette.sun);
    sun.intensity = palette.strength;
    fill.color.set(palette.fill);
    bounce.intensity = mode === 'night' ? 3.2 : mode === 'sunset' ? 1 : 0;
    lamp.glow.intensity = palette.lamp;
    lamp.shade.emissiveIntensity = palette.shade;
  }

  for (const button of controls) {
    button.onclick = () => {
      selection = button.dataset.scene;
      applyScene();
    };
  }
  applyScene();
  new ResizeObserver(updateBackdrop).observe(stage);
  const checkClock = () => {
    if (selection === 'auto' && active !== timeOfDay(new Date().getHours())) applyScene();
  };
  setInterval(checkClock, 30000);
  document.addEventListener('visibilitychange', checkClock);
}
