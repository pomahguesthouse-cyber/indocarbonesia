// Model pabrik 3D. Tampilan saja: semua angka datang dari model.js lewat set().
import { buatAlat } from "./alat.js";
import { buatKirim } from "./kirim.js";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
export function createScene(view, tags, S, onPick, stok, ambil) {
  const T = THREE;
  T.ColorManagement.legacyMode = false;
  const R = new T.WebGLRenderer({ antialias: true, alpha: true });
  R.outputEncoding = T.sRGBEncoding;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  view.prepend(R.domElement);
  let cur = 2;
  const tagEls = [];
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 1, 1.5, 1500);
  scene.add(new T.HemisphereLight(0xffffff, 0xd9a550, 0.5));
  const sun = new T.DirectionalLight(0xfff4e0, 0.8);
  sun.position.set(-32, 60, 34);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, {
    left: -50,
    right: 50,
    top: 42,
    bottom: -42,
    near: 1,
    far: 150,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(sun);
  const {
    berlubang,
    G,
    m,
    M,
    pads,
    spin,
    heaps,
    powBags,
    granBags,
    bed,
    belt,
    pipe,
    siku,
    kendaraan,
    selesai,
  } = buatAlat(T, scene, S);
  const floor = M(0xeed9ae);
  {
    const e = new T.Mesh(new T.ShapeGeometry(berlubang(1600, 1600, 0, 0)), floor);
    e.rotation.x = -Math.PI / 2;
    e.receiveShadow = true;
    scene.add(e);
  }
  // aliran: titik, warna, jenis (belt = padat, pipe = gas atau cair)
  const F = [
    [
      "belt",
      m.black,
      [
        [-17.4, -3.5, -14],
        [-5, 8.6, -14],
      ],
    ],
    [
      "belt",
      m.black,
      [
        [-3, 1.3, -14],
        [11, 1.3, -14],
        [17.2, 8.2, -14],
      ],
    ],
    [
      "belt",
      m.black,
      [
        [19, 1.2, -12],
        [19, 1.2, -9.5],
        [19.4, 7.6, -1],
      ],
    ],
    [
      "belt",
      m.black,
      [
        [-3, 1.1, 1],
        [-5.4, 1.1, 1],
        [-8.6, 5.2, 1],
      ],
    ],
    [
      "belt",
      m.black,
      [
        [-19, 1.4, 1],
        [-21, 1.4, 1],
        [-25.8, 6.8, 1],
      ],
    ],
    [
      "belt",
      m.black,
      [
        [-29, 2.2, 2.5],
        [-31, 2.2, 5],
        [-32, 5.4, 8],
      ],
      "Serbuk halus",
      0.3,
      0.55,
    ],
    [
      "belt",
      m.black,
      [
        [-25.4, 2, 3.5],
        [-24.4, 2, 9],
        [-20.6, 5.4, 13],
      ],
      "Butiran",
      0.68,
    ],
    [
      "belt",
      m.black,
      [
        [-6.4, 3.4, 14],
        [-3.6, 3.4, 14],
        [-1.2, 5, 14],
      ],
    ],
    [
      "belt",
      m.black,
      [
        [11.6, 1.2, 14],
        [13.6, 1.2, 14],
        [18.6, 7.4, 14],
      ],
    ],
    [
      "pipe",
      m.red,
      [
        [21, 6.2, 1],
        [27.2, 6.2, 1],
      ],
      "Gas panas",
      0.35,
    ],
    [
      "pipe",
      m.bag,
      [
        [30, 8.4, 1],
        [30, 9.6, 1],
        [30, 9.6, -3.4],
        [-2, 9.6, -3.4],
        [-2, 5.8, -3.4],
        [-2, 5.8, -1.6],
      ],
      "Uap",
      0.45,
    ],
    [
      "pipe",
      m.water,
      [
        [-14, 0.9, 16.2],
        [-14, 0.9, 21.5],
      ],
      "Air limbah",
      0.5,
    ],
    [
      "pipe",
      m.black,
      [
        [20.4, 2.3, -13.2],
        [24.7, 2.3, -13.2],
        [24.7, 6.1, -13.2],
        [26.8, 6.1, -13.2],
      ],
      "Debu",
      0.36,
    ],
    [
      "belt",
      m.black,
      [
        [28, 1.15, -13.3],
        [29.8, 1.15, -13.3],
        [33, 4, -13.3],
      ],
      0,
      0,
      0.55,
    ],
  ];
  // Pipa berwarna: gelombang warna berjalan dari awal ke ujung pipa. Warna mengisi pipa saat aliran mulai dan terkuras saat berhenti.
  const WAVE = [
    [0xfff0a0, 0xf09a00],
    [0xffc9bd, 0xd8100a],
    [0xb9f0c0, 0x0c7f6a],
    [0xb3a89b, 0x241f1b],
  ]; // gas panas, uap, air limbah, debu: ekor, kepala
  let pipes = 0;
  function pipeMat(u, off, len) {
    const q = new T.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.4, metalness: 0.1 }),
      own = { uO: { value: off }, uL: { value: len } };
    q.onBeforeCompile = (h) => {
      Object.assign(h.uniforms, u, own);
      h.vertexShader = h.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uO,uL;varying float vD;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvD=uO+uv.y*uL;");
      h.fragmentShader = h.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float uT,uHead,uTail;uniform vec3 uA,uB;varying float vD;",
        )
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\nfloat fill=(1.-smoothstep(uHead-.8,uHead,vD))*smoothstep(uTail,uTail+.8,vD);float ph=fract((uT-vD)/5.);vec3 wave=mix(uB,uA,smoothstep(.08,.85,ph)*(1.-smoothstep(.93,1.,ph)));diffuseColor.rgb=mix(diffuseColor.rgb,wave,fill);",
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=wave*fill*.3;",
        );
    };
    return q;
  }
  const flows = [],
    texts = [];
  F.forEach(([k, mat, pts, txt, at, grain = 1]) => {
    const P = pts.map((p) => new T.Vector3(...p)),
      L = [0];
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
    const len = L[L.length - 1],
      w = k === "pipe" ? WAVE[pipes++] : 0,
      u = w && {
        uT: { value: 0 },
        uHead: { value: 0 },
        uTail: { value: 0 },
        uA: { value: new T.Color(w[0]) },
        uB: { value: new T.Color(w[1]) },
      };
    if (k === "belt") belt(pts);
    else {
      pipe(
        pts,
        txt === "Uap"
          ? [
              [24.5, 9.6, -3.4],
              [13, 9.6, -3.4],
              [4, 9.6, -3.4],
            ]
          : 0,
      );
      const S1 = P.map((p, i) =>
        i && i < P.length - 1 ? siku(P[i - 1], p, P[i + 1], 0.36, 0.95, 20) : null,
      ); // siku di tiap belokan
      const pasang = (g, o, l) => {
        const e = new T.Mesh(g, pipeMat(u, o, l));
        e.castShadow = e.receiveShadow = true;
        scene.add(e);
        return e;
      };
      P.slice(1).forEach((b, i) => {
        const s = S1[i],
          k = S1[i + 1],
          a = s ? s.e : P[i],
          c = k ? k.s : b,
          o = L[i] + (s ? s.t : 0),
          l = a.distanceTo(c),
          e = pasang(new T.CylinderGeometry(0.36, 0.36, l, 20), o, l);
        e.position.lerpVectors(a, c, 0.5);
        e.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), c.clone().sub(a).normalize());
        if (k) pasang(k.geo, L[i + 1] - k.t, 2 * k.t);
      });
    }
    const pos = (d, o) => {
      let i = 1;
      while (i < L.length - 1 && d > L[i]) i++;
      o.lerpVectors(P[i - 1], P[i], (d - L[i - 1]) / (L[i] - L[i - 1]));
      return i;
    };
    function label() {
      if (txt) {
        const v = new T.Vector3();
        pos(len * at, v);
        v.y += 1.5;
        const e = document.createElement("i");
        e.textContent = txt;
        tags.append(e);
        texts.push({ e, v });
      }
    }
    if (k === "pipe") {
      flows.push({ u, len, on: false, pace: 1 });
      label();
      return;
    }
    const n = Math.round((len * 13) / grain),
      im = new T.InstancedMesh(new T.IcosahedronGeometry(0.105), mat, n);
    im.frustumCulled = false;
    scene.add(im);
    // arah menyamping tiap ruas, supaya butiran tersebar selebar sabuk
    const side = P.slice(1).map((b, i) => {
      const x = b.x - P[i].x,
        z = b.z - P[i].z,
        l = Math.hypot(x, z);
      return [-z / l, x / l];
    });
    label();
    flows.push({ grain, im, n, len, P, pos, side, on: false, t: 0 });
  });
  selesai();
  const steamTag = texts.find((o) => o.e.textContent === "Uap").e,
    dustTag = texts.find((o) => o.e.textContent === "Debu").e;
  const tmp = new T.Object3D();
  function flow() {
    for (const f of flows) {
      if (f.u) continue;
      f.im.visible = f.on;
      if (!f.on) continue;
      for (let i = 0; i < f.n; i++) {
        const d = ((i / f.n) * f.len + f.t) % f.len,
          k = f.pos(d, tmp.position);
        const w = (((i * 0.618034) % 1) - 0.5) * 2,
          s = w * 0.42;
        tmp.position.x += f.side[k - 1][0] * s;
        tmp.position.z += f.side[k - 1][1] * s;
        tmp.position.y += -0.12 + ((i * 0.3719) % 1) * 0.16 * (1 - w * w);
        tmp.rotation.set(i, i * 2.1, 0);
        tmp.scale.setScalar((0.7 + ((i * 0.2917) % 1) * 0.6) * f.grain);
        tmp.updateMatrix();
        f.im.setMatrixAt(i, tmp.matrix);
      }
      f.im.instanceMatrix.needsUpdate = true;
    }
  }
  // label alat
  const boxes = S.map((s) => new T.Box3().setFromObject(G[s.id]));
  const anchors = boxes.map((b) => {
    const c = b.getCenter(new T.Vector3());
    c.y = b.max.y + 0.6;
    return c;
  });
  anchors[8].set(30.5, 8.8, 2);
  anchors[2].set(9, 8.6, 1);
  anchors[0].set(-27, 2.6, -18);
  anchors[11].set(30.6, 5.6, -12);
  anchors[9].set(-32.6, 6, 12);
  anchors[7].set(24.6, 6.3, 13);
  S.forEach((s, i) => {
    const b = document.createElement("button");
    b.innerHTML = `<b>${s.n}</b><span>${s.name}</span>`;
    b.setAttribute("aria-label", s.n + ". " + s.name);
    b.onclick = () => onPick(i);
    tags.append(b);
    tagEls.push(b);
  });
  const C = new OrbitControls(cam, R.domElement);
  C.enableDamping = true;
  C.enablePan = true;
  C.screenSpacePanning = false;
  C.keyPanSpeed = 30;
  R.domElement.tabIndex = 0;
  R.domElement.setAttribute("aria-label", "Gambar 3D pabrik. Tombol panah untuk menggeser.");
  C.listenToKeyEvents(R.domElement);
  C.minDistance = 9;
  C.maxDistance = 600;
  C.maxPolarAngle = 1.2;
  R.domElement.style.touchAction = "pan-y";
  view.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
    },
    { capture: true, passive: true },
  );
  const whole = new T.Box3(new T.Vector3(-44, 0, -18), new T.Vector3(35, 5, 27.5));
  let go = null,
    mode = -1,
    W = 1,
    Hh = 1;
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  // jarak kamera terdekat yang memuat seluruh kotak, dengan isi di tengah layar
  // bagian layar yang tertutup judul (atas) dan bilah kendali (bawah)
  const pads2 = () => {
    const h = view.clientHeight,
      q = (s) => view.parentElement.querySelector(s)?.offsetHeight || 0;
    return [(q("header") + 12) / h, (q("#clock") + 4) / h];
  };
  const probe = new T.PerspectiveCamera();
  function fit(b, d, pad) {
    const c = b.getCenter(new T.Vector3()),
      q = new T.Vector3();
    let D = b.getSize(q).length() * 1.8;
    probe.fov = cam.fov;
    probe.aspect = cam.aspect;
    probe.near = 1;
    probe.far = 900;
    probe.updateProjectionMatrix();
    const tn = Math.tan((cam.fov * Math.PI) / 360);
    for (let n = 0; n < 12; n++) {
      probe.position.copy(c).addScaledVector(d, D);
      probe.lookAt(c);
      probe.updateMatrixWorld();
      let x0 = 9,
        x1 = -9,
        y0 = 9,
        y1 = -9;
      for (let i = 0; i < 8; i++) {
        q.set(
          i & 1 ? b.max.x : b.min.x,
          i & 2 ? b.max.y : b.min.y,
          i & 4 ? b.max.z : b.min.z,
        ).project(probe);
        x0 = Math.min(x0, q.x);
        x1 = Math.max(x1, q.x);
        y0 = Math.min(y0, q.y);
        y1 = Math.max(y1, q.y);
      }
      const e = probe.matrixWorld.elements,
        [pt, pb] = pads2();
      y0 += pt - pb;
      y1 += pt - pb;
      c.addScaledVector(
        q.set(e[0], e[1], e[2]),
        ((x0 + x1) / 2) * D * tn * cam.aspect,
      ).addScaledVector(q.set(e[4], e[5], e[6]), ((y0 + y1) / 2) * D * tn);
      D *= Math.max(x1 - x0, (y1 - y0) / (1 - pt - pb)) / 2 / pad;
    }
    // titik putar diletakkan di dekat lantai supaya geseran mudah dibatasi; arah pandang tetap
    const p = c.clone().addScaledVector(d, D);
    return { t: c.addScaledVector(d, (2 - c.y) / d.y), p };
  }
  function fly(g, now) {
    C.enableDamping = false;
    C.update();
    C.enableDamping = true; // hentikan sisa gerakan geser atau putar
    if (now || still) {
      cam.position.copy(g.p);
      C.target.copy(g.t);
      C.update();
      go = null;
    } else go = { ...g, k: 0, p0: cam.position.clone(), t0: C.target.clone() };
  }
  // sudut awal dipilih Faizal: 6 derajat dari kiri, 53 derajat dari atas lantai
  const HOME = new T.Vector3().setFromSphericalCoords(
    1,
    ((90 - 53.2) * Math.PI) / 180,
    (-6.02 * Math.PI) / 180,
  );
  function home(now) {
    mode = -1;
    fly(fit(whole, HOME, 0.985), now);
  }
  let padColor = 0xd6c096;
  const focus = (i, move) => {
    pads.forEach((p, k) => p.color.set(k === i ? 0xb8290b : padColor));
    if (!move) return;
    mode = i;
    const d = cam.position.clone().sub(C.target);
    d.y = Math.max(d.y, d.length() * 0.4);
    fly(fit(boxes[i].clone().expandByScalar(0.6), d.normalize(), 0.85));
  };
  C.addEventListener("start", () => (go = null));
  // batas geser: titik tengah pandangan tidak boleh keluar dari area pabrik
  const LIM = { x: [-34, 33], z: [-17, 26] };
  function limit() {
    if (go) return;
    for (const k of ["x", "z"]) {
      const a = C.target[k],
        b = Math.min(LIM[k][1], Math.max(LIM[k][0], a));
      if (a !== b) {
        C.target[k] = b;
        cam.position[k] += b - a;
      }
    }
  }
  const zoom = (f) => {
    const d = cam.position.clone().sub(C.target);
    d.setLength(Math.min(C.maxDistance, Math.max(C.minDistance, d.length() * f)));
    fly({ t: C.target.clone(), p: C.target.clone().add(d) });
  };
  let last = 0,
    seen = true;
  let down;
  const ray = new T.Raycaster();
  R.domElement.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
  R.domElement.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = view.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - r.left) / W) * 2 - 1, 1 - ((e.clientY - r.top) / Hh) * 2),
      cam,
    );
    const h = ray.intersectObjects(Object.values(G), true)[0];
    if (h) {
      let o = h.object;
      while (o.userData.i === undefined) o = o.parent;
      onPick(o.userData.i);
    }
  });
  const v = new T.Vector3();
  function place(e, p, c) {
    v.copy(p).project(cam);
    let x = ((v.x + 1) / 2) * W;
    const y = ((1 - v.y) / 2) * Hh;
    if (!c && x < W) x = Math.min(x, W - (e.w || (e.w = e.offsetWidth)) + 13);
    e.style.visibility =
      v.z < 1 && x > -20 && x < W + 20 && y > 0 && y < Hh + 20 ? "visible" : "hidden";
    e.style.transform = `translate(${x - (c ? 0 : 15)}px,${y}px) translate(${c ? "-50%" : "0"},-50%)`;
  }
  function size() {
    if (!view.clientWidth) return;
    W = view.clientWidth;
    Hh = view.clientHeight;
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    R.setSize(W, Hh);
    cam.aspect = W / Hh;
    cam.updateProjectionMatrix();
    tags.classList.toggle("few", W < 700);
    tagEls.forEach((e) => (e.w = 0));
    if (mode < 0) home(1);
    draw();
  }
  function draw() {
    flow();
    C.update();
    limit();
    cam.updateMatrixWorld();
    R.render(scene, cam);
    // label yang lebih dekat ke kamera di atas
    S.forEach((s, i) => {
      place(tagEls[i], anchors[i]);
      tagEls[i].style.zIndex = i === cur ? 5 : 2;
    });
    texts.forEach((o) => place(o.e, o.v, 1));
  }
  let masuk = 0;
  const kirim = buatKirim(kendaraan, stok, ambil, () => heaps[0].position.y + 0.7);
  const kirimTag = [
    [23.5, 0, 28.7],
    [-28.9, 0, 27.7],
    [-37, 0, -10],
  ].map((a) => {
    const e = document.createElement("i");
    tags.append(e);
    texts.push({ e, v: new T.Vector3(...a) });
    return e;
  });
  const acak = (i, n) => {
    const v = Math.sin(i * n + 1) * 43758.5453;
    return v - Math.floor(v);
  };
  let speed = 0,
    shake = 0,
    guling = 0;
  function tick(dt) {
    if (!speed) return;
    kirim.maju((dt * speed) / 2.4, masuk);
    for (const f of flows) {
      if (!f.u) {
        f.t += dt * speed;
        continue;
      }
      const { uT, uHead, uTail } = f.u,
        d = dt * speed * 2.4 * f.pace;
      uT.value += d;
      if (f.on) {
        uTail.value = 0;
        uHead.value = Math.min(f.len + 1, uHead.value + d);
      } else if (uHead.value) {
        uTail.value += d;
        if (uTail.value > f.len + 1) uHead.value = uTail.value = 0;
      }
    }
    // isi kiln terbawa naik di sisi belakang, meluncur ke depan, dan maju perlahan ke kap keluar (kiri)
    if (speed && bed.count) {
      guling += dt * speed;
      const a = bed.instanceMatrix.array;
      for (let i = 0; i < bed.count; i++) {
        a[i * 16 + 12] = (((((acak(i, 12.9898) - guling * 0.006) % 1) + 1) % 1) - 0.5) * 19;
        a[i * 16 + 14] =
          (((acak(i, 78.233) + guling * (0.1 + ((i * 0.2917) % 1) * 0.05)) % 1) - 0.5) * 3;
      }
      bed.instanceMatrix.needsUpdate = true;
    }
    spin.forEach(({ g, ax, v }) => {
      if (ax === "shake") {
        shake += dt * v;
        g.position.x = -27 + Math.sin(shake) * 0.035;
        g.position.z = 1 + Math.cos(shake) * 0.035;
      } else g.rotation[ax] += dt * speed * v;
    });
  }
  let bingkai = 0;
  function loop(ms) {
    bingkai = requestAnimationFrame(loop);
    const real = Math.min(0.5, (ms - last) / 1000),
      dt = Math.min(0.05, real);
    last = ms;
    if (!seen) return;
    tick(real);
    if (go) {
      go.k = Math.min(1, go.k + dt / 0.9);
      const e = 1 - (1 - go.k) ** 3;
      cam.position.lerpVectors(go.p0, go.p, e);
      C.target.lerpVectors(go.t0, go.t, e);
      if (go.k === 1) go = null;
    }
    draw();
  }

  focus(cur);
  tagEls[cur].classList.add("on");
  const ro = new ResizeObserver(size);
  ro.observe(view);
  size();
  const io = new IntersectionObserver((e) => (seen = e[0].isIntersecting));
  io.observe(view);
  bingkai = requestAnimationFrame(loop);
  const cold = new T.Color(0x7a1b08),
    hot = new T.Color(0xffa23a);
  let key = "";
  const night = matchMedia("(prefers-color-scheme:dark)"),
    paint = () => {
      floor.color.set(night.matches ? 0x4d3820 : 0xeed9ae);
      padColor = night.matches ? 0x6b5031 : 0xd6c096;
      focus(cur);
    };
  night.addEventListener("change", paint);
  paint();
  return {
    home: (now) => home(now),
    zoom,
    pan(v) {
      C.mouseButtons.LEFT = v ? T.MOUSE.PAN : T.MOUSE.ROTATE;
      C.touches.ONE = v ? T.TOUCH.PAN : T.TOUCH.ROTATE;
      R.domElement.style.touchAction = v ? "none" : "pan-y";
    },
    kirim,
    view: () => [...cam.position.toArray(), ...C.target.toArray()],
    select(i, move) {
      tagEls[cur].classList.remove("on");
      cur = i;
      tagEls[cur].classList.add("on");
      focus(i, move);
    },
    // q: kecepatan animasi, aliran aktif, suhu, isi kiln (0..1), stok, jumlah kantong
    set(q) {
      speed = q.speed;
      masuk = q.masuk;
      if (q.reset) kirim.ulang();
      flows.forEach((f, i) => {
        f.on = !!q.on[i];
        if (f.u && q.reset) f.u.uHead.value = f.u.uTail.value = 0;
      });
      flows[10].pace = Math.min(1.8, Math.max(0.45, Math.sqrt(q.steam / 375)));
      dustTag.textContent =
        q.dust > 0
          ? `Debu ${q.dust.toLocaleString("id-ID", { maximumFractionDigits: 2 })} ton/hari`
          : "Debu";
      steamTag.textContent =
        q.on[10] && q.steam > 0
          ? `Uap ${Math.round(q.steam).toLocaleString("id-ID")} kg/jam`
          : "Uap";
      m.hot.color.copy(cold).lerp(hot, Math.min(1, Math.max(0, (q.temp - 800) / 200)));
      bed.count = Math.round(2600 * Math.min(1, q.fill));
      const ada = q.stock - Math.min(kirim.pasok.tertunda(), q.stock * 0.5),
        h = ada > 0.05 ? Math.min(1, ada / 100) : 0;
      heaps[0].userData.isi(h); // bak digambar penuh pada 100 ton
      granBags.set(q.gran);
      powBags.set(q.pow);
      ["Karbon aktif", "Serbuk"].forEach((n, i) => {
        const t = `${n} terkirim ${Math.round(q.kirim[i]).toLocaleString("id-ID")} ton`;
        if (kirimTag[i].textContent !== t) kirimTag[i].textContent = t;
      });
      {
        const t = `Biochar masuk ${Math.round(q.masuk).toLocaleString("id-ID")} ton`;
        if (kirimTag[2].textContent !== t) kirimTag[2].textContent = t;
      }
      const nk = [
        Math.floor(Math.min(12, q.gran) * 4),
        Math.floor(Math.min(4, q.pow) * 4),
        h.toFixed(2),
      ].join();
      if (nk !== key) {
        key = nk;
        R.shadowMap.needsUpdate = true;
      }
    },
    shadows() {
      R.shadowMap.autoUpdate = false;
      R.shadowMap.needsUpdate = true;
    },
    // dipanggil saat halaman ditinggalkan
    buang() {
      cancelAnimationFrame(bingkai);
      ro.disconnect();
      io.disconnect();
      night.removeEventListener("change", paint);
      C.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((q) => {
          if (q) {
            q.map?.dispose();
            q.dispose();
          }
        });
      });
      R.dispose();
      R.forceContextLoss();
      R.domElement.remove();
      tags.replaceChildren();
    },
  };
}
