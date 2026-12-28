// Hand-painted style scenery for Brainrot Surfers (three.js r128)
window.Scenery = (() => {
  'use strict';
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  function paint(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // One clump of real five-petal blossoms, with gaps between them
  const blossomTex = paint(256, 256, (g) => {
    const tones = ['#c95f86', '#e58aaa', '#f4adc4', '#fbd0dd', '#fff0f4'];
    for (let i = 0; i < 170; i++) {
      const a = rand(0, 6.28), d = Math.pow(Math.random(), 0.7) * 108;
      const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.85;
      const r = rand(6, 11), turn = rand(0, 6.28);
      // lighter at the top, like sunlight
      const tone = Math.max(0, Math.min(4, Math.floor((220 - y) / 42 + rand(-1, 1))));
      g.fillStyle = tones[tone];
      for (let p = 0; p < 5; p++) {
        const q = turn + p * 1.257;
        g.beginPath();
        g.ellipse(x + Math.cos(q) * r * 0.6, y + Math.sin(q) * r * 0.6, r * 0.62, r * 0.45, q, 0, 6.29);
        g.fill();
      }
      g.fillStyle = '#a8385f';
      g.beginPath(); g.arc(x, y, r * 0.2, 0, 6.29); g.fill();
    }
  });

  const barkTex = paint(128, 256, (g) => {
    g.fillStyle = '#5a4036'; g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = pick(['#2e1f1a', '#452f27', '#72564a', '#8b6f60']);
      g.fillRect(rand(0, 128), rand(0, 256), rand(8, 34), rand(1, 3)); // cherry bark has sideways lines
    }
  });

  const barkMat = new THREE.MeshLambertMaterial({ map: barkTex });
  const leafMat = new THREE.MeshLambertMaterial({
    map: blossomTex, alphaTest: 0.5, vertexColors: true, emissive: '#4a2432'
  });
  const leafShadow = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: blossomTex, alphaTest: 0.5
  });

  function geometry(d) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
    if (d.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3));
    return g;
  }

  // Tapered branch from a to b, merged into one mesh
  function limb(d, a, b, r1, r2) {
    const dir = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(r2, r1, dir.length() * 1.06, 7, 1, true).toNonIndexed();
   g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize())));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    g.translate(mid.x, mid.y, mid.z);
    d.p.push(...g.attributes.position.array);
    d.n.push(...g.attributes.normal.array);
    d.u.push(...g.attributes.uv.array);
    g.dispose();
  }

  function clump(d, at, size) {
    const right = V(rand(-1, 1), rand(-0.4, 0.4), rand(-1, 1)).normalize();
    const up = V(rand(-0.5, 0.5), 1, rand(-0.5, 0.5)).cross(right).cross(right).negate().normalize();
    const normal = at.clone().sub(V(0, 3, 0)).normalize();
    const shade = Math.min(1.1, 0.62 + (at.y - 2.5) * 0.18) * rand(0.92, 1.08);
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    // both windings, so the back of a card is lit like the front
    [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0].forEach((i) => {
      const [x, y] = corner[i];
      const v = at.clone().addScaledVector(right, x * size).addScaledVector(up, y * size);
      d.p.push(v.x, v.y, v.z);
      d.n.push(normal.x, normal.y, normal.z);
      d.u.push((x + 1) / 2, (y + 1) / 2);
      d.c.push(shade, shade, shade);
    });
  }

  function buildTree() {
    const wood = { p: [], n: [], u: [], c: [] };
    const leaves = { p: [], n: [], u: [], c: [] };
    const base = V(0, 0, 0);
    const knee = V(rand(-0.3, 0.3), 1.3, rand(-0.2, 0.2));
    const fork = V(rand(-0.3, 0.3), 2.4, rand(-0.3, 0.3));
    limb(wood, base, knee, 0.42, 0.28);
    limb(wood, knee, fork, 0.28, 0.23);
    const count = 5, start = rand(0, 6.28);
    for (let i = 0; i < count; i++) {
      const a = start + i * 6.283 / count + rand(-0.4, 0.4);
      const reach = rand(0.8, 1.7);
      const bend = fork.clone().add(V(Math.cos(a) * reach * 0.6, rand(0.6, 1.2), Math.sin(a) * reach * 0.6));
      const tip = bend.clone().add(V(Math.cos(a + rand(-0.6, 0.6)) * reach * 0.7, rand(0.2, 1), Math.sin(a) * reach * 0.7));
      limb(wood, fork, bend, 0.17, 0.09);
      limb(wood, bend, tip, 0.09, 0.025);
      [bend, tip].forEach((end) => {
        for (let k = 0; k < 9; k++) {
          clump(leaves, end.clone().add(V(rand(-0.75, 0.75), rand(-0.35, 0.65), rand(-0.75, 0.75))), rand(0.42, 0.68));
        }
      });
    }
    const tree = new THREE.Group();
    tree.add(new THREE.Mesh(geometry(wood), barkMat), new THREE.Mesh(geometry(leaves), leafMat));
    return tree;
  }

  let variants = null;
  function sakura() {
    if (!variants) variants = [buildTree(), buildTree(), buildTree(), buildTree()];
    const tree = pick(variants).clone();
    tree.rotation.y = rand(0, 6.28);
    tree.scale.setScalar(rand(0.85, 1.12));
    tree.children.forEach((m) => { m.castShadow = true; });
    tree.children[1].customDepthMaterial = leafShadow;
    return tree;
  }

  // Dims far scenery along with sunset and night
  function followSky(obj) {
    obj.onBeforeRender = (r, scene) => {
      obj.material.color.copy(scene.fog.color).multiplyScalar(1.35);
    };
  }

  function mountain() {
    const profile = [];
    for (let i = 0; i <= 40; i++) {
      const h = i / 40;
      profile.push(new THREE.Vector2(5 + 75 * Math.pow(1 - h, 1.8), h * 52 - 6));
    }
    const geo = new THREE.LatheGeometry(profile, 96);
    const pos = geo.attributes.position;
    const colors = [];
    const rock = new THREE.Color('#5d6f9e'), snow = new THREE.Color('#f3f4f8'), haze = new THREE.Color('#a9c8ea');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(x, z), h = (y + 6) / 52;
      const gully = Math.sin(a * 23) * 0.5 + Math.sin(a * 51 + 2) * 0.3 + Math.sin(a * 9 + 1) * 0.5;
      const k = 1 + gully * 0.035;
      // uneven top rim and ragged snow streaks
      const lift = h > 0.98 ? Math.sin(a * 7) * 1.1 : 0;
      pos.setXYZ(i, x * k, y + lift, z * k);
      const c = (h + gully * 0.11 > 0.66 ? snow : rock).clone();
      c.multiplyScalar(0.92 - Math.sin(a) * 0.14 + gully * 0.05); // sun from the left
      c.lerp(haze, Math.max(0, 0.75 - h * 1.5));
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    mesh.scale.z = 0.3;
    mesh.position.z = -185;
    followSky(mesh);
    return mesh;
  }

  function cloudTexture() {
    return paint(512, 256, (g) => {
      for (let i = 0; i < 110; i++) {
        const x = rand(90, 422), bell = 1 - Math.abs(x - 256) / 190;
        const y = 175 - Math.random() * 100 * bell, r = rand(20, 30) + 28 * bell;
        const s = g.createRadialGradient(x, y, 0, x, y, r);
        const tone = y > 150 ? '205,218,238' : '255,255,255';
        s.addColorStop(0, `rgba(${tone},0.5)`);
        s.addColorStop(1, `rgba(${tone},0)`);
        g.fillStyle = s;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    });
  }

  function clouds(group) {
    return [[-65, 58, -165, 46], [52, 62, -170, 40], [-12, 70, -178, 30], [30, 46, -160, 28]].map(([x, y, z, w]) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTexture(), transparent: true, depthWrite: false, fog: false }));
      s.position.set(x, y, z);
      s.scale.set(w, w / 2, 1);
      followSky(s);
      group.add(s);
      return s;
    });
  }

  return { sakura, mountain, clouds };
})();