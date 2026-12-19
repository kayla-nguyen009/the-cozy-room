import * as THREE from 'three';

export function buildRoom(scene, renderer) {
  const hemisphere = new THREE.HemisphereLight(0xfff9ed, 0xc8b6a3, 1.7);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xfff2d9, 2.1);
  sun.position.set(1, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.1, far: 25 });
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xddefff, 0.55);
  fill.position.set(-4, 4, 1);
  scene.add(fill);

  // Canvas-generated textures are real image maps, not Blender procedural nodes.
  function texture(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  let seed = 13;
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const wood = texture(1024, 1024, (c, w, h) => {
    for (let i = 0; i < 12; i++) {
      const y = (i * h) / 12;
      c.fillStyle = ['#bd936b', '#cba77f', '#d2b28a', '#c19e75'][i % 4];
      c.fillRect(0, y, w, h / 12);
      c.fillStyle = '#8f6d4e';
      c.fillRect(0, y, w, 2);
      c.save();
      c.beginPath();
      c.rect(0, y + 2, w, h / 12 - 2);
      c.clip();
      for (let k = 0; k < 35; k++) {
        const gy = y + (rand() * h) / 12,
          phase = rand() * 6.28;
        c.strokeStyle = rand() > 0.5 ? '#87634429' : '#f9deb544';
        c.lineWidth = 0.5 + rand() * 2;
        c.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const yy = gy + Math.sin(x * 0.012 + phase) * 2 + Math.sin(x * 0.036 + phase) * 1.4;
          if (x === 0) c.moveTo(x, yy);
          else c.lineTo(x, yy);
        }
        c.stroke();
      }
      c.restore();
    }
  });
  const rug = texture(1024, 1024, (c, w, h) => {
    for (let y = 0; y < 10; y++)
      for (let x = 0; x < 10; x++) {
        c.fillStyle = (x + y) % 2 ? '#eec1c6' : '#a6464d';
        c.fillRect((x * w) / 10, (y * h) / 10, w / 10 + 1, h / 10 + 1);
      }
  });
  const mat = (color, map = null) =>
    new THREE.MeshStandardMaterial({ color, map, roughness: 0.88 });
  const oak = mat('#ffffff', wood),
    walnut = mat('#96704e'),
    cream = mat('#f2e3c3'),
    teal = mat('#94c1bf'),
    green = mat('#6e9a6c');
  function mesh(geo, material, parent, x, y, z) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function box(w, h, d, material, x, y, z, parent = scene) {
    return mesh(new THREE.BoxGeometry(w, h, d), material, parent, x, y, z);
  }
  function rounded(w, h, d, r, material, x, y, z, parent = scene) {
    // Extruded rounded rectangle gives the cushions soft corners.
    const s = new THREE.Shape(),
      a = w / 2 - r,
      b = h / 2 - r;
    s.moveTo(-a, -h / 2);
    s.lineTo(a, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b);
    s.lineTo(w / 2, b);
    s.quadraticCurveTo(w / 2, h / 2, a, h / 2);
    s.lineTo(-a, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b);
    s.lineTo(-w / 2, -b);
    s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2);
    const bevel = Math.min(r * 0.55, d * 0.2);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: d - 2 * bevel,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      steps: 1,
      curveSegments: 8,
    });
    g.translate(0, 0, -(d - 2 * bevel) / 2);
    return mesh(g, material, parent, x, y, z);
  }
  box(10, 0.24, 9, oak, 0, -0.12, 0);
  box(10, 0.16, 0.18, walnut, 0, 0.06, -4.4);
  box(0.18, 0.16, 9, walnut, -4.9, 0.06, 0);
  box(10, 3.6, 0.17, teal, 0, 1.8, -4.4);
  box(0.17, 3.6, 9, teal, -4.9, 1.8, 0);
  box(10, 0.78, 0.19, oak, 0, 0.4, -4.29);
  box(0.19, 0.78, 9, oak, -4.79, 0.4, 0);
  box(10, 0.09, 0.23, walnut, 0, 0.82, -4.23);
  box(0.23, 0.09, 9, walnut, -4.73, 0.82, 0);
  box(10, 0.12, 0.24, walnut, 0, 3.58, -4.4);
  box(0.24, 0.12, 9, walnut, -4.9, 3.58, 0);
  // Thin rug with a red/pink checker pattern.
  box(7.3, 0.035, 6.3, mat('#ffffff', rug), 0.05, 0.02, 0.15);
  function couch(x, z, rotation) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotation;
    scene.add(g);
    rounded(3.5, 0.46, 1.45, 0.13, cream, 0, 0.34, 0, g);
    rounded(3.5, 1.05, 0.36, 0.16, cream, 0, 0.97, -0.63, g);
    for (const sign of [-1, 1]) rounded(0.38, 0.85, 1.42, 0.14, cream, sign * 1.53, 0.68, 0, g);
    for (const xx of [-0.94, 0, 0.94]) {
      rounded(0.86, 0.2, 1.03, 0.1, cream, xx, 0.64, 0.12, g);
      const p = rounded(0.82, 0.68, 0.22, 0.13, cream, xx, 1.08, -0.39, g);
      p.rotation.x = -0.1;
    }
    for (const xx of [-1.25, 1.25])
      for (const zz of [-0.48, 0.48]) box(0.14, 0.14, 0.14, walnut, xx, 0.07, zz, g);
    return g;
  }
  const rightCouch = couch(1.65, -3.02, 0);
  const leftCouch = couch(-3.45, 0.2, Math.PI / 2);
  mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.14, 64), oak, scene, 0.1, 0.8, 0.2);
  mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.69, 48), walnut, scene, 0.1, 0.38, 0.2);

  // Soft floor seat. Local +Z is the low, open front facing the window wall.
  function beanBag(x, z, yaw) {
    const bag = new THREE.Group();
    bag.position.set(x, 0.038, z);
    bag.rotation.y = yaw;
    scene.add(bag);

    // Shape a single fabric shell with a scooped seat and a higher rolled back.
    function surface(angle, latitude) {
      const radius = Math.cos(latitude);
      const height = Math.sin(latitude);
      const back = -Math.cos(angle);
      const folds = 1 + 0.018 * Math.cos(8 * angle) * radius ** 3;
      // Spread the crest across the upper shell for a round, padded back.
      const rim = 4 * radius ** 2 * height ** 2;
      const rise = 0.12 + 0.67 * ((1 + back) / 2) ** 1.6;
      const y = height > 0
        ? 0.32 + 0.09 * height + rim * rise
        : Math.max(0, 0.32 + 0.43 * height);
      return new THREE.Vector3(
        0.93 * radius * Math.sin(angle) * folds,
        y,
        -0.96 * radius * back * folds,
      );
    }

    const shell = new THREE.SphereGeometry(1, 64, 48);
    const points = shell.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const angle = Math.atan2(points.getX(i), points.getZ(i));
      const point = surface(angle, Math.asin(points.getY(i)));
      points.setXYZ(i, point.x, point.y, point.z);
    }
    shell.computeVertexNormals();
    mesh(shell, mat('#abc99f'), bag, 0, 0, 0);

    // A small matching welt follows the cushion around its widest point.
    const seam = Array.from({ length: 64 }, (_, i) => surface((i * Math.PI) / 32, 0));
    const curve = new THREE.CatmullRomCurve3(seam, true);
    mesh(new THREE.TubeGeometry(curve, 128, 0.014, 6, true), mat('#91b28a'), bag, 0, 0, 0);
  }
  beanBag(-0.6, 2.45, Math.PI - 0.4);

  function floorLamp(x, z) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);
    scene.add(lamp);
    const brass = mat('#ba854b');
    const shade = mat('#ffc786');
    shade.emissive.set('#ffad54');
    shade.emissiveIntensity = 0.38;
    shade.side = THREE.DoubleSide;

    mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.1, 40), walnut, lamp, 0, 0.05, 0);
    mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.12, 32), brass, lamp, 0, 0.16, 0);
    mesh(new THREE.CylinderGeometry(0.038, 0.052, 2.5, 20), walnut, lamp, 0, 1.4, 0);
    mesh(new THREE.SphereGeometry(0.09, 20, 12), brass, lamp, 0, 2.7, 0);

    // Soft pleats and rolled fabric edges around the warm shade.
    const fabric = new THREE.CylinderGeometry(0.32, 0.56, 0.71, 144, 1, true);
    const vertices = fabric.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const angle = Math.atan2(vertices.getX(i), vertices.getZ(i));
      const fold = 1 + 0.025 * Math.cos(24 * angle);
      vertices.setX(i, vertices.getX(i) * fold);
      vertices.setZ(i, vertices.getZ(i) * fold);
    }
    fabric.computeVertexNormals();
    mesh(fabric, shade, lamp, 0, 2.37, 0);
    for (const [radius, y] of [[0.32, 2.725], [0.56, 2.015]]) {
      const trim = mesh(new THREE.TorusGeometry(radius, 0.023, 8, 64), cream, lamp, 0, y, 0);
      trim.rotation.x = Math.PI / 2;
    }
    mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.45, 8), brass, lamp, -0.21, 1.89, 0.16);
    mesh(new THREE.SphereGeometry(0.055, 16, 12), walnut, lamp, -0.21, 1.65, 0.16);
    const glow = new THREE.PointLight(0xffc888, 1.8, 3.4);
    glow.position.y = 2.02;
    lamp.add(glow);
    return { glow, shade };
  }
  const lamp = floorLamp(4.17, -3.09);

  function vintageStereo(x, z, yaw) {
    const stereo = new THREE.Group();
    stereo.position.set(x, 0, z);
    stereo.rotation.y = yaw;
    scene.add(stereo);
    const mint = mat('#82b7ac');
    const cocoa = mat('#614538');
    const dial = mat('#ffcf82');
    const grille = mat('#ffffff', texture(256, 256, (c, w, h) => {
      c.fillStyle = '#785244';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#cda67c';
      for (let i = 0; i < w; i += 10) {
        c.fillRect(i, 0, 4, h);
        c.fillRect(0, i, w, 3);
      }
    }));

    // A short wooden console with fabric speakers and a cassette deck.
    for (const side of [-1, 1]) {
      for (const depth of [-0.21, 0.21]) {
        const leg = mesh(new THREE.CylinderGeometry(0.07, 0.045, 0.32, 12), walnut, stereo,
          side * 0.63, 0.16, depth);
        leg.rotation.z = side * 0.18;
      }
    }
    rounded(1.6, 0.69, 0.57, 0.1, walnut, 0, 0.67, 0, stereo);
    rounded(1.52, 0.61, 0.06, 0.08, mint, 0, 0.67, 0.35, stereo);
    function disc(radius, material, x, y, z) {
      const part = mesh(new THREE.CylinderGeometry(radius, radius, 0.034, 40), material,
        stereo, x, y, z);
      part.rotation.x = Math.PI / 2;
    }
    for (const side of [-1, 1]) {
      disc(0.244, cream, side * 0.49, 0.67, 0.414);
      disc(0.216, grille, side * 0.49, 0.67, 0.436);
      disc(0.045, cream, side * 0.15, 0.46, 0.424);
      disc(0.028, dial, side * 0.083, 0.646, 0.445);
    }
    rounded(0.4, 0.094, 0.033, 0.02, dial, 0, 0.855, 0.417, stereo);
    for (let i = -4; i <= 4; i++)
      box(0.012, i % 2 ? 0.036 : 0.06, 0.012, cocoa, i * 0.04, 0.864, 0.445, stereo);
    rounded(0.37, 0.154, 0.032, 0.025, cocoa, 0, 0.646, 0.411, stereo);
    box(0.14, 0.024, 0.018, cream, 0, 0.646, 0.444, stereo);
  }
  vintageStereo(-3.48, 3.05, 1.07);

  // Framed window, soft blue pane and muntins.
  const glass = mat('#b9d9e2');
  box(2.8, 1.65, 0.07, glass, 1.65, 2.47, -4.28);
  for (const xx of [0.22, 1.65, 3.08]) box(0.09, 1.82, 0.16, walnut, xx, 2.47, -4.18);
  for (const yy of [1.61, 2.47, 3.33]) box(2.95, 0.09, 0.16, walnut, 1.65, yy, -4.18);
  // Potted plant in the corner.
  mesh(new THREE.CylinderGeometry(0.36, 0.25, 0.55, 32), mat('#a8c9a0'), scene, -3.8, 0.28, -3.4);
  mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.025, 32), mat('#6e5540'), scene, -3.8, 0.56, -3.4);
  mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.9, 12), green, scene, -3.8, 1.45, -3.4);
  for (let i = 0; i < 11; i++) {
    let a = i * 2.4;
    const leaf = mesh(
      new THREE.SphereGeometry(1, 12, 8),
      green,
      scene,
      -3.8 + Math.cos(a) * 0.28,
      0.78 + i * 0.145,
      -3.4 + Math.sin(a) * 0.28,
    );
    leaf.scale.set(0.43 - i * 0.012, 0.075, 0.16);
    leaf.rotation.y = -a;
    leaf.rotation.z = 0.22;
  }

  // Cozy decorations: books, shelves, flower pots, art and cushions.
  const rose = mat('#d9969c'),
    gold = mat('#e4bc72'),
    sage = mat('#8fa889');
  const bookColors = [rose, gold, sage, mat('#7f9eaf'), mat('#b29ac4')];
  // Each shelf has a distinct arrangement.
  function shelf(y) {
    box(2.3, 0.12, 0.43, oak, -2.65, y, -4.0);
    for (const x of [-3.55, -1.75]) box(0.1, 0.26, 0.26, walnut, x, y - 0.17, -4.15);
  }
  shelf(1.65);
  shelf(2.55);
  for (let i = 0; i < 6; i++) {
    const h = 0.26 + rand() * 0.24;
    const x = -3.57 + i * 0.2;
    box(0.16, h, 0.27, bookColors[i % 5], x, 1.71 + h / 2, -3.96);
    box(0.17, 0.035, 0.28, cream, x, 1.77, -3.96);
  }
  function flowers(x, y, z, scale = 1, style = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    scene.add(g);
    const pots = [rose, sage, mat('#d6a16f')],
      petals = [cream, mat('#bba3d9'), gold, rose];
    mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.28, 24), pots[style], g, 0, 0.14, 0);
    for (let i = 0; i < 3 + style; i++) {
      const xx = (i - (2 + style) / 2) * 0.11,
        h = 0.35 + (i % 3) * 0.1;
      mesh(new THREE.CylinderGeometry(0.013, 0.013, h, 8), green, g, xx, h / 2 + 0.23, 0);
      if (style === 1) {
        const bud = mesh(new THREE.SphereGeometry(0.1, 16, 12), petals[1], g, xx, h + 0.25, 0);
        bud.scale.y = 1.5;
      } else {
        for (let j = 0; j < 5; j++) {
          const a = (j * 2 * Math.PI) / 5;
          mesh(
            new THREE.SphereGeometry(0.065, 12, 8),
            petals[style === 0 ? 0 : 2],
            g,
            xx + Math.cos(a) * 0.08,
            h + 0.23 + Math.sin(a) * 0.08,
            0,
          );
        }
        mesh(
          new THREE.SphereGeometry(0.05, 12, 8),
          style === 0 ? gold : walnut,
          g,
          xx,
          h + 0.23,
          0.05,
        );
      }
    }
  }
  flowers(-1.85, 1.72, -3.96, 0.68, 0);
  flowers(0.12, 0.88, 0.2, 0.82, 1);
  // Upper shelf: little clock, stacked books and a succulent.
  const clockFace = texture(256, 256, (c, w, h) => {
    c.fillStyle = '#fff2d5';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#795846';
    c.lineWidth = 8;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      c.beginPath();
      c.moveTo(128 + 100 * Math.sin(a), 128 - 100 * Math.cos(a));
      c.lineTo(128 + 88 * Math.sin(a), 128 - 88 * Math.cos(a));
      c.stroke();
    }
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(128, 70);
    c.lineTo(128, 128);
    c.lineTo(174, 143);
    c.stroke();
  });
  const clockBody = mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.12, 48),
    walnut,
    scene,
    -3.42,
    2.86,
    -3.96,
  );
  clockBody.rotation.x = Math.PI / 2;
  const clockDial = mesh(
    new THREE.CircleGeometry(0.225, 48),
    mat('#ffffff', clockFace),
    scene,
    -3.42,
    2.86,
    -3.89,
  );
  for (let i = 0; i < 3; i++)
    box(0.48 - i * 0.04, 0.075, 0.26, bookColors[(i + 2) % 5], -2.75, 2.65 + i * 0.08, -3.96);
  mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.2, 24), mat('#e5bd82'), scene, -1.9, 2.71, -3.96);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const leaf = mesh(
      new THREE.SphereGeometry(1, 12, 8),
      i % 2 ? sage : green,
      scene,
      -1.9 + Math.cos(a) * 0.07,
      2.87,
      -3.96 + Math.sin(a) * 0.07,
    );
    leaf.scale.set(0.07, 0.15, 0.055);
    leaf.rotation.z = Math.cos(a) * 0.55;
    leaf.rotation.x = Math.sin(a) * 0.55;
  }
  // Distinct pillows, inboard of the armrests and in front of the back cushions.
  const dotPillow = rounded(
    0.44, 0.44, 0.18, 0.1, mat('#ffffff'), 0.82, 1.075, -0.035, rightCouch,
  );
  const { geometry } = dotPillow;
  const { position, uv } = geometry.attributes;
  const [faces, sides] = geometry.groups;
  geometry.computeBoundingBox();
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  const spacing = size.x * 0.30;
  const radius = size.x * 0.08;

  // Leave a blue border around the front and back so no dots get cut off.
  function fabric(width, height, draw) {
    return texture(width, height, (ctx, w, h) => {
      ctx.fillStyle = '#91a9c4';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      draw((x, y, r) => {
        ctx.beginPath();
        ctx.arc(x * w, y * h, r * w, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }
  dotPillow.material.map = fabric(512, 512, dot => {
    for (const row of [-1, 0, 1]) {
      for (const col of row === 0 ? [-0.5, 0.5] : [-1, 0, 1]) {
        dot(0.5 + col * spacing / size.x, 0.5 + row * spacing / size.y, radius / size.x);
      }
    }
  });
  for (let i = faces.start; i < faces.start + faces.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / size.x, 0.5 + position.getY(i) / size.y);
  }

  // Unroll the side band along its actual perimeter, including rounded corners.
  // ExtrudeGeometry emits six vertices per quad, with bevels on both sides.
  const bevels = geometry.parameters.options.bevelSegments;
  const stride = 6 * (2 * bevels + 1);
  const lengths = [0];
  for (let i = sides.start; i < sides.start + sides.count; i += stride) {
    const j = i + bevels * 6;
    lengths.push(lengths.at(-1) + Math.hypot(
      position.getX(j + 1) - position.getX(j),
      position.getY(j + 1) - position.getY(j),
    ));
  }
  const perimeter = lengths.at(-1);
  const repeats = Math.round(perimeter / spacing);
  const band = fabric(128, 128, dot => dot(0.5, 0.5, radius * repeats / perimeter));
  band.wrapS = THREE.RepeatWrapping;
  dotPillow.material = [dotPillow.material, mat('#ffffff', band)];
  for (let i = 0; i < sides.count; i++) {
    const edge = Math.floor(i / stride);
    const atEnd = [1, 3, 4].includes(i % 6);
    const distance = lengths[edge + Number(atEnd)];
    const vertex = sides.start + i;
    uv.setXY(vertex, distance * repeats / perimeter, 0.5 + position.getZ(vertex) * repeats / perimeter);
  }
  dotPillow.rotation.z = -0.19;
  const flowerPillow = new THREE.Group();
  flowerPillow.position.set(-0.46, 1.09, -0.075);
  flowerPillow.rotation.z = 0.33;
  leftCouch.add(flowerPillow);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const petal = mesh(
      new THREE.SphereGeometry(1, 20, 12),
      rose,
      flowerPillow,
      Math.cos(a) * 0.15,
      Math.sin(a) * 0.15,
      0,
    );
    petal.scale.set(0.15, 0.15, 0.1);
  }
  const middle = mesh(new THREE.SphereGeometry(1, 20, 12), gold, flowerPillow, 0, 0, 0.055);
  middle.scale.set(0.125, 0.125, 0.095);
  // A small framed floral print on the side wall.
  const art = texture(256, 256, (c, w, h) => {
    c.fillStyle = '#fff3d8';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const x = 45 + i * 42,
        y = 70 + (i % 2) * 38;
      c.strokeStyle = '#718e69';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(x, 220);
      c.lineTo(x, y);
      c.stroke();
      for (let j = 0; j < 5; j++) {
        let a = (j * Math.PI * 2) / 5;
        c.fillStyle = i % 2 ? '#dfac64' : '#d98b9d';
        c.beginPath();
        c.arc(x + Math.cos(a) * 17, y + Math.sin(a) * 17, 13, 0, 7);
        c.fill();
      }
      c.fillStyle = '#f5d988';
      c.beginPath();
      c.arc(x, y, 10, 0, 7);
      c.fill();
    }
  });
  box(0.13, 0.88, 0.88, walnut, -4.72, 2.25, 1.6);
  box(0.14, 0.76, 0.76, mat('#ffffff', art), -4.64, 2.25, 1.6);
  for (let i = 0; i < 3; i++) box(0.35, 0.055, 0.23, bookColors[i], 0.55, 0.9 + i * 0.06, 0.45);

  return { hemisphere, sun, fill, lamp, glass };
}
