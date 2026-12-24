// Bentuk semua peralatan pabrik. Dibuat dari bentuk dasar three.js; tidak memakai berkas model dari luar.
// Satuan gambar: 1 satuan kira-kira 0,5 m. Posisi ujung ban berjalan dan pipa ada di scene.js.
export function buatAlat(T, scene, S) {
  const PI = Math.PI,
    HX = [0, 0, PI / 2],
    HZ = [PI / 2, 0, 0]; // arah silinder: sepanjang x, sepanjang z
  const M = (c, o = {}) =>
    new T.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.08, ...o });
  const m = {
    white: M(0xf3efe6),
    steel: M(0xa9b0b2, { metalness: 0.35, roughness: 0.45 }),
    dark: M(0x33302c),
    black: M(0x1d1a18, { roughness: 0.8 }),
    shell: M(0x8a4b1c, { roughness: 0.9 }),
    blue: M(0x2f6690),
    teal: M(0x12777a),
    red: M(0xb8290b),
    yellow: M(0xf2c230),
    bag: M(0xfffaf0),
    hot: new T.MeshBasicMaterial({ color: 0xff6a1a }),
    water: M(0x3fa7b5, { roughness: 0.2 }),
    acid: M(0xc9d84a, { roughness: 0.25 }),
    sludge: M(0x7a6a4c),
    brick: M(0xc77b4e, { side: T.DoubleSide }),
    steel2: M(0xa9b0b2, { metalness: 0.35, roughness: 0.45, side: T.DoubleSide }),
    conc: M(0xb8b0a0, { roughness: 0.95 }),
    frame: M(0x4a5256, { metalness: 0.25 }),
    bright: M(0xd6dadb, { metalness: 0.5, roughness: 0.3 }),
    brass: M(0xb8862b, { metalness: 0.5, roughness: 0.35 }),
    belt: M(0x8b877f, { roughness: 0.85 }),
    rubber: M(0x23211f, { roughness: 0.9 }),
    powder: M(0x8d9496, { roughness: 0.8 }),
    green: M(0x2f9a55),
    comp: M(0x4f3620, { roughness: 0.95 }),
  };
  let grp;
  const spin = [],
    pads = [],
    heaps = [],
    powBags = {},
    granBags = {},
    G = {};
  let bed;
  // ---- bentuk dasar ----
  function add(geo, mat, x, y, z, o = {}) {
    const e = new T.Mesh(geo, mat);
    e.position.set(x, y, z);
    if (o.r) e.rotation.set(...o.r);
    e.castShadow = !o.ns;
    e.receiveShadow = true;
    if (o.keep) e.userData.keep = 1;
    grp.add(e);
    return e;
  }
  const box = (w, h, d, mat, x, y, z, o) => add(new T.BoxGeometry(w, h, d), mat, x, y, z, o);
  const cyl = (r1, r2, h, mat, x, y, z, o = {}) =>
    add(
      new T.CylinderGeometry(
        r1,
        r2,
        h,
        o.seg || (r1 > 1 || r2 > 1 ? 44 : r1 > 0.3 ? 20 : 10),
        1,
        !!o.open,
      ),
      mat,
      x,
      y,
      z,
      o,
    );
  const tor = (r, t, mat, x, y, z, o = {}) =>
    add(new T.TorusGeometry(r, t, o.ts || 8, o.seg || 44), mat, x, y, z, {
      r: [0, PI / 2, 0],
      ...o,
    }); // lingkaran tegak lurus sumbu x
  const FLAT = [PI / 2, 0, 0]; // torus mendatar
  function within(g, f) {
    const p = grp;
    p.add(g);
    grp = g;
    f();
    grp = p;
    return g;
  }
  const at = (x, y, z, ry, f) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    return within(g, f);
  };
  // bagian yang bergerak: ax = sumbu putar, v = kecepatan
  const turn = (x, y, z, ax, v, f) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.userData.dyn = 1;
    spin.push({ g, ax, v });
    return within(g, f);
  };
  const A = new T.Vector3(),
    B = new T.Vector3(),
    Y = new T.Vector3(0, 1, 0);
  function bar(a, b, r, mat, seg = 8) {
    A.set(...a);
    B.set(...b);
    const l = A.distanceTo(B),
      e = add(new T.CylinderGeometry(r, r, l, seg), mat, 0, 0, 0);
    e.position.lerpVectors(A, B, 0.5);
    e.quaternion.setFromUnitVectors(Y, B.sub(A).normalize());
    return e;
  }
  // siku (elbow) melengkung di titik b antara a dan c. R = jari-jari lengkung; v pada uv = arah aliran
  function siku(a, b, c, r, R, rad = 16) {
    const d1 = b.clone().sub(a),
      d2 = c.clone().sub(b),
      l1 = d1.length(),
      l2 = d2.length();
    d1.normalize();
    d2.normalize();
    const ang = d1.angleTo(d2);
    if (ang < 0.02 || ang > 3) return null;
    const tan = Math.tan(ang / 2);
    R = Math.min(R, (0.45 * Math.min(l1, l2)) / tan);
    const t = R * tan,
      s = b.clone().addScaledVector(d1, -t),
      n = d2.clone().addScaledVector(d1, -d1.dot(d2)).normalize(),
      o = s.clone().addScaledVector(n, R),
      k = new T.Curve();
    k.getPoint = (u) =>
      o
        .clone()
        .addScaledVector(n, -R * Math.cos(u * ang))
        .addScaledVector(d1, R * Math.sin(u * ang));
    const geo = new T.TubeGeometry(k, Math.max(6, Math.round(ang * 9)), r, rad),
      uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
    return { geo, t, s, e: b.clone().addScaledVector(d2, t), d1, d2 };
  }
  // sambungan flensa: dua piringan berbaut dengan paking di tengah
  const arah = (p, d, f) => {
    const g = new T.Group();
    g.position.copy(p);
    g.quaternion.setFromUnitVectors(Y, d);
    return within(g, f);
  };
  const flensa = (p, d, r, mat = m.steel) =>
    arah(p, d, () => {
      const R = r * 1.32 + 0.05,
        h = Math.max(0.05, r * 0.2);
      for (const e of [-1, 1]) cyl(R, R, h, mat, 0, e * h * 0.62, 0, { seg: 24 });
      cyl(R * 0.9, R * 0.9, h * 0.3, m.red, 0, 0, 0, { seg: 20 });
      const n = r > 0.3 ? 10 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2,
          q = (R + r) / 2 + 0.015;
        cyl(0.045, 0.045, h * 3.4, m.dark, Math.cos(a) * q, 0, Math.sin(a) * q, { seg: 6 });
      }
    });
  // sambungan soket pada pipa kecil
  const soket = (p, d, r, mat = m.steel) =>
    arah(p, d, () => {
      cyl(r * 1.3, r * 1.3, r * 1.5, mat, 0, 0, 0, { seg: 12 });
      for (const e of [-1, 1])
        cyl(r * 1.45, r * 1.45, r * 0.35, mat, 0, e * r * 0.75, 0, { seg: 12 });
    });
  // sambungan ekspansi berlipat
  const lipat = (p, d, r, n = 6) =>
    arah(p, d, () => {
      for (let i = 0; i < n; i++)
        add(
          new T.TorusGeometry(r * 1.12, r * 0.16, 6, 24),
          m.bright,
          0,
          (i - (n - 1) / 2) * r * 0.42,
          0,
          { r: FLAT },
        );
      for (const e of [-1, 1])
        cyl(r * 1.45, r * 1.45, 0.08, m.steel, 0, e * (n / 2 + 0.35) * r * 0.42, 0, { seg: 24 });
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5;
        bar(
          [Math.cos(a) * r * 1.38, -(n / 2 + 0.4) * r * 0.42, Math.sin(a) * r * 1.38],
          [Math.cos(a) * r * 1.38, (n / 2 + 0.4) * r * 0.42, Math.sin(a) * r * 1.38],
          0.035,
          m.dark,
          6,
        );
      }
    });
  function tube(pts, r, mat) {
    const P = pts.map((p) => new T.Vector3(...p)),
      besar = r >= 0.2,
      sb = besar ? flensa : soket;
    if (mat === m.rubber) {
      for (let i = 1; i < P.length; i++) {
        bar(pts[i - 1], pts[i], r, mat, 18);
        const d = P[i].clone().sub(P[i - 1]),
          l = d.length();
        d.normalize();
        for (let q = 0.12; q < l; q += 0.2)
          arah(P[i - 1].clone().addScaledVector(d, q), d, () =>
            add(new T.TorusGeometry(r, 0.035, 5, 18), m.dark, 0, 0, 0, { r: FLAT }),
          );
      }
      return;
    }
    let s = P[0];
    for (let i = 1; i < P.length; i++) {
      const k =
          i < P.length - 1
            ? siku(P[i - 1], P[i], P[i + 1], r, r * (besar ? 2.1 : 3), besar ? 18 : 10)
            : null,
        e = k ? k.s : P[i],
        d = e.clone().sub(s),
        l = d.length();
      d.normalize();
      if (l > 0.01) {
        bar(s.toArray(), e.toArray(), r, mat, besar ? 20 : 10);
        const n = Math.floor(l / (besar ? 4 : 3.2));
        for (let q = 1; q <= n; q++) sb(s.clone().addScaledVector(d, (l * q) / (n + 1)), d, r);
      }
      if (i === 1) sb(s.clone().addScaledVector(d, Math.min(0.1, l / 4)), d, r);
      if (i === P.length - 1) sb(e.clone().addScaledVector(d, -Math.min(0.1, l / 4)), d, r);
      if (k) {
        add(k.geo, mat, 0, 0, 0);
        sb(k.s, k.d1, r);
        sb(k.e, k.d2, r);
        s = k.e;
      } else s = P[i];
    }
  }
  // cincin berpenampang kotak, sumbu x
  const ring = (ro, ri, w, mat, x, y, z, o = {}) =>
    add(
      new T.LatheGeometry(
        [
          [ri, -w / 2],
          [ro, -w / 2],
          [ro, w / 2],
          [ri, w / 2],
          [ri, -w / 2],
        ].map((p) => new T.Vector2(...p)),
        52,
      ),
      mat,
      x,
      y,
      z,
      { r: HX, ...o },
    );
  const dome = (r, h, mat, x, y, z, r3) => {
    const g = new T.SphereGeometry(r, 36, 12, 0, PI * 2, 0, PI / 2);
    g.scale(1, h / r, 1);
    return add(g, mat, x, y, z, { r: r3 });
  };
  // baut melingkar pada sambungan; ax = sumbu lingkaran
  function bolts(n, r, x, y, z, ax = "x", s = 0.07, mat = m.dark) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2,
        c = Math.cos(a) * r,
        d = Math.sin(a) * r;
      if (ax === "x") cyl(s, s, 0.16, mat, x, y + c, z + d, { r: HX, seg: 6 });
      else if (ax === "z") cyl(s, s, 0.16, mat, x + c, y + d, z, { r: HZ, seg: 6 });
      else cyl(s, s, 0.16, mat, x + c, y, z + d, { seg: 6 });
    }
  }
  const flange = (r, x, y, z, ax = "x", mat = m.bright) => {
    cyl(r, r, 0.16, mat, x, y, z, { r: ax === "x" ? HX : ax === "z" ? HZ : 0, seg: 24 });
    bolts(8, r - 0.09, x, y, z, ax, 0.045);
  };
  const post = (x, z, h, w = 0.26, mat = m.frame, y0 = 0.16) => {
    box(w, h - y0, w, mat, x, (h + y0) / 2, z);
    box(w * 2.1, 0.1, w * 2.1, mat, x, y0 + 0.05, z);
  };
  // rangka baja: kolom, balok atas dan pengaku silang
  function frame(x0, x1, z0, z1, h, mat = m.frame, w = 0.26) {
    for (const x of [x0, x1]) for (const z of [z0, z1]) post(x, z, h, w, mat);
    for (const z of [z0, z1]) {
      box(x1 - x0 + w, w, w, mat, (x0 + x1) / 2, h - w / 2, z);
      bar([x0, 0.4, z], [x1, h - 0.3, z], 0.06, mat);
      bar([x1, 0.4, z], [x0, h - 0.3, z], 0.06, mat);
    }
    for (const x of [x0, x1]) box(w, w, z1 - z0, mat, x, h - w / 2, (z0 + z1) / 2);
  }
  // pagar pengaman mengikuti titik [x,z] pada ketinggian y
  function rail(pts, y, h = 1.7) {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = pts[i - 1],
        [c, d] = pts[i],
        l = Math.hypot(c - a, d - b),
        n = Math.max(1, Math.round(l / 1.8));
      for (let k = 0; k <= n; k++)
        bar(
          [a + ((c - a) * k) / n, y, b + ((d - b) * k) / n],
          [a + ((c - a) * k) / n, y + h, b + ((d - b) * k) / n],
          0.05,
          m.yellow,
          6,
        );
      for (const q of [h, h * 0.52]) bar([a, y + q, b], [c, y + q, d], 0.05, m.yellow, 6);
    }
  }
  // lantai kisi
  function deck(x0, x1, z0, z1, y) {
    box(x1 - x0, 0.08, z1 - z0, m.frame, (x0 + x1) / 2, y - 0.04, (z0 + z1) / 2);
    for (const z of [z0, z1]) box(x1 - x0, 0.24, 0.08, m.yellow, (x0 + x1) / 2, y - 0.05, z);
    for (const x of [x0, x1]) box(0.08, 0.24, z1 - z0, m.yellow, x, y - 0.05, (z0 + z1) / 2);
  }
  // tangga tegak; ry = arah hadap, cage = sangkar pengaman
  function ladder(x, z, y0, y1, ry = 0, cage = 0) {
    at(x, 0, z, ry, () => {
      for (const s of [-0.32, 0.32]) bar([s, y0, 0], [s, y1 + 0.9, 0], 0.05, m.yellow, 6);
      for (let y = y0 + 0.35; y < y1; y += 0.45)
        bar([-0.32, y, 0], [0.32, y, 0], 0.04, m.yellow, 5);
      if (cage) {
        for (let y = y0 + 3; y <= y1 + 0.8; y += 1)
          add(new T.TorusGeometry(0.55, 0.035, 5, 14, PI), m.yellow, 0, y, 0.05, { r: FLAT });
        for (const a of [0.5, 1.57, 2.64])
          bar(
            [Math.cos(a) * 0.55, y0 + 3, 0.05 + Math.sin(a) * 0.55],
            [Math.cos(a) * 0.55, y1 + 0.8, 0.05 + Math.sin(a) * 0.55],
            0.03,
            m.yellow,
            5,
          );
      }
    });
  }
  // motor listrik: badan bersirip, tutup kipas, kotak terminal, kaki, poros ke +x
  function motor(x, y, z, s = 1, ry = 0, mat = m.blue) {
    at(x, y, z, ry, () => {
      cyl(0.42 * s, 0.42 * s, 1.2 * s, mat, 0, 0, 0, { r: HX });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * PI * 2;
        box(1.1 * s, 0.1 * s, 0.03 * s, mat, 0, Math.cos(a) * 0.45 * s, Math.sin(a) * 0.45 * s, {
          r: [a, 0, 0],
        });
      }
      cyl(0.46 * s, 0.4 * s, 0.26 * s, m.dark, -0.7 * s, 0, 0, { r: HX });
      box(0.4 * s, 0.24 * s, 0.36 * s, mat, 0.05 * s, 0.54 * s, 0);
      box(0.9 * s, 0.14 * s, 0.9 * s, m.dark, 0, -0.46 * s, 0);
      cyl(0.09 * s, 0.09 * s, 0.6 * s, m.bright, 0.8 * s, 0, 0, { r: HX });
    });
  }
  // motor tegak dengan kotak gigi (pengaduk)
  function vmotor(x, y, z, s = 1) {
    box(0.9 * s, 0.5 * s, 0.8 * s, m.dark, x, y + 0.25 * s, z);
    cyl(0.38 * s, 0.38 * s, 1 * s, m.blue, x, y + 1 * s, z);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      box(
        0.05 * s,
        0.9 * s,
        0.1 * s,
        m.blue,
        x + Math.cos(a) * 0.41 * s,
        y + 1 * s,
        z + Math.sin(a) * 0.41 * s,
        { r: [0, -a, 0] },
      );
    }
    cyl(0.42 * s, 0.42 * s, 0.2 * s, m.dark, x, y + 1.58 * s, z);
  }
  // kipas sentrifugal: rumah keong, poros sepanjang x
  function fan(x, y, z, s = 1, mat = m.blue) {
    cyl(1 * s, 1 * s, 0.7 * s, mat, x, y, z, { r: HX });
    box(0.7 * s, 1.15 * s, 0.9 * s, mat, x, y + 0.6 * s, z - 0.55 * s);
    cyl(0.45 * s, 0.55 * s, 0.4 * s, m.steel, x - 0.5 * s, y, z, { r: HX });
    tor(1 * s, 0.05 * s, m.dark, x - 0.35 * s, y, z);
    tor(1 * s, 0.05 * s, m.dark, x + 0.35 * s, y, z);
    box(1.9 * s, 0.2, 1.7 * s, m.frame, x + 0.6 * s, y - 1.05 * s, z);
    motor(x + 1.15 * s, y - 0.35 * s, z, 0.85 * s, PI);
  }
  // katup dengan roda tangan; pipa sepanjang ax
  function valve(x, y, z, ax = "x", s = 1, up = 1) {
    cyl(0.3 * s, 0.3 * s, 0.5 * s, m.dark, x, y, z, { r: ax === "x" ? HX : ax === "z" ? HZ : 0 });
    for (const q of [-0.3 * s, 0.3 * s])
      cyl(
        0.36 * s,
        0.36 * s,
        0.1 * s,
        m.dark,
        x + (ax === "x" ? q : 0),
        y + (ax === "y" ? q : 0),
        z + (ax === "z" ? q : 0),
        { r: ax === "x" ? HX : ax === "z" ? HZ : 0 },
      );
    if (up) {
      bar([x, y, z], [x, y + 0.85 * s, z], 0.07 * s, m.bright);
      add(new T.TorusGeometry(0.34 * s, 0.05 * s, 6, 20), m.red, x, y + 0.85 * s, z, { r: FLAT });
      for (const a of [0, PI / 2])
        box(0.66 * s, 0.04 * s, 0.05 * s, m.red, x, y + 0.85 * s, z, { r: [0, a, 0] });
    } else {
      bar([x, y, z], [x, y, z + 0.85 * s], 0.07 * s, m.bright);
      add(new T.TorusGeometry(0.34 * s, 0.05 * s, 6, 20), m.red, x, y, z + 0.85 * s);
      for (const a of [0, PI / 2])
        box(0.66 * s, 0.05 * s, 0.04 * s, m.red, x, y, z + 0.85 * s, { r: [0, 0, a] });
    }
  }
  const gauge = (x, y, z, r = 0.26) => {
    cyl(r, r, 0.1, m.dark, x, y, z, { r: HZ, seg: 20 });
    cyl(r * 0.84, r * 0.84, 0.04, m.white, x, y, z + 0.06, { r: HZ, seg: 20 });
    box(0.03, r * 0.7, 0.02, m.red, x + r * 0.2, y + r * 0.2, z + 0.09, { r: [0, 0, -0.7] });
  };
  const pump = (x, z, ry = 0, mat = m.blue) =>
    at(x, 0.16, z, ry, () => {
      box(2.1, 0.16, 0.8, m.frame, 0.3, 0.08, 0);
      cyl(0.42, 0.42, 0.36, mat, -0.45, 0.62, 0, { r: HX });
      cyl(0.16, 0.16, 0.5, mat, -0.45, 1.05, 0);
      cyl(0.24, 0.24, 0.08, m.bright, -0.45, 1.3, 0);
      cyl(0.18, 0.18, 0.3, mat, -0.75, 0.62, 0, { r: HX });
      motor(0.65, 0.66, 0, 0.7, PI);
    });
  // panel kendali
  const panel = (x, z, ry = 0) =>
    at(x, 0.16, z, ry, () => {
      box(1.5, 2.9, 0.8, m.white, 0, 1.55, 0);
      box(1.5, 0.12, 0.8, m.dark, 0, 0.06, 0);
      box(1.3, 2.5, 0.05, m.steel, 0, 1.6, 0.42);
      box(0.7, 0.45, 0.05, m.dark, 0, 2.35, 0.46);
      [m.green, m.yellow, m.red].forEach((q, i) =>
        cyl(0.08, 0.08, 0.08, q, -0.3 + i * 0.3, 1.85, 0.47, { r: HZ, seg: 12 }),
      );
      box(0.07, 0.4, 0.07, m.dark, 0.5, 1.4, 0.47);
    });
  // roda tumpu (trunnion) untuk tabung berputar: r = jari-jari luar cincin, cy = tinggi sumbu tabung
  function trunnion(x, cy, z, r, w, v, rr = 0.6, base = m.conc) {
    const d = r + rr,
      dz = d * 0.53,
      ry = cy - d * Math.sqrt(1 - 0.53 * 0.53),
      top = ry - rr - 0.05;
    if (top > 0.3) box(w + 1.5, top - 0.1, dz * 2 + 2 * rr + 0.7, base, x, (top + 0.1) / 2, z);
    box(w + 1.3, 0.12, dz * 2 + 2 * rr + 0.5, m.frame, x, top + 0.02, z);
    for (const s of [-1, 1]) {
      turn(x, ry, z + s * dz, "x", (-v * r) / rr, () => {
        cyl(rr, rr, w, m.steel, 0, 0, 0, { r: HX, seg: 28 });
        for (const e of [-1, 1]) {
          cyl(rr * 0.55, rr * 0.55, 0.06, m.dark, (e * w) / 2, 0, 0, { r: HX });
          bolts(6, rr * 0.75, (e * w) / 2, 0, 0, "x", 0.05);
        }
        cyl(0.13, 0.13, w + 1.1, m.bright, 0, 0, 0, { r: HX });
      });
      for (const e of [-1, 1]) {
        box(0.36, ry - top, 0.62, m.blue, x + e * (w / 2 + 0.36), (ry + top) / 2, z + s * dz);
        cyl(0.31, 0.31, 0.38, m.blue, x + e * (w / 2 + 0.36), ry, z + s * dz, { r: HX });
        for (const q of [-0.36, 0.36])
          cyl(0.06, 0.06, 0.14, m.dark, x + e * (w / 2 + 0.36), top + 0.14, z + s * dz + q, {
            seg: 6,
          });
      }
    }
  }
  // roda gigi, sumbu x
  function gear(n, ro, ri, w, mat, x = 0) {
    const s = new T.Shape(),
      t = ro * 0.09,
      p = (PI * 2) / n;
    for (let i = 0; i < n; i++) {
      const a = i * p;
      [
        [0, ro - t],
        [0.22, ro - t],
        [0.34, ro],
        [0.62, ro],
        [0.74, ro - t],
      ].forEach(([f, r], k) => {
        const q = a + f * p;
        s[i || k ? "lineTo" : "moveTo"](Math.cos(q) * r, Math.sin(q) * r);
      });
    }
    s.closePath();
    const h = new T.Path();
    h.absarc(0, 0, ri, 0, PI * 2, true);
    s.holes.push(h);
    const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 40 });
    g.translate(0, 0, -w / 2);
    return add(g, mat, x, 0, 0, { r: [0, PI / 2, 0] });
  }
  // kap ujung tabung: badan bersudut miring, rusuk penguat, pintu periksa
  function hood(x, w, h, d, y0, z, mat, o = {}) {
    const c = 0.4,
      s = new T.Shape(
        [
          [-d / 2, 0],
          [d / 2, 0],
          [d / 2, h - c],
          [d / 2 - c, h],
          [-d / 2 + c, h],
          [-d / 2, h - c],
        ].map((p) => new T.Vector2(...p)),
      ),
      g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2);
    add(g, mat, x, y0, z, { r: [0, PI / 2, 0] });
    const rib = o.rib || m.steel;
    for (const f of [0.02, 0.5, 0.93]) {
      const y = y0 + h * f * 0.93 + 0.1;
      for (const e of [-1, 1]) box(w + 0.1, 0.12, 0.12, rib, x, y, z + e * (d / 2 + 0.03));
      for (const e of [-1, 1]) box(0.1, 0.12, d, rib, x + e * (w / 2 + 0.03), y, z);
    }
    for (const e of [-1, 1])
      for (const q of [-1, 1])
        box(0.14, h - c, 0.14, rib, x + (e * w) / 2, y0 + (h - c) / 2, z + (q * d) / 2);
    if (o.door !== 0) {
      const dy = y0 + h * (o.dy || 0.3),
        dz = z + d / 2 + 0.08;
      box(w * 0.6, h * 0.24, 0.1, m.steel, x, dy, dz);
      for (const q of [-1, 1]) {
        cyl(0.06, 0.06, 0.3, m.dark, x - w * 0.3, dy + q * h * 0.08, dz + 0.05, { seg: 8 });
        box(0.3, 0.08, 0.12, m.dark, x + w * 0.27, dy + q * h * 0.08, dz + 0.08);
      }
      cyl(0.2, 0.2, 0.14, m.bright, x, y0 + h * 0.72, dz, { r: HZ, seg: 16 });
      cyl(0.13, 0.13, 0.16, m.hot, x, y0 + h * 0.72, dz, { r: HZ, seg: 14 });
    }
  }
  const pyr = (w1, w2, h, mat, x, y, z, o = {}) =>
    add(new T.CylinderGeometry(w1 / Math.SQRT2, w2 / Math.SQRT2, h, 4, 1, !!o.open), mat, x, y, z, {
      r: [0, PI / 4, 0],
    });
  // siklon di atas rangka
  function cyclone(x, z, r, y0, mat = m.white) {
    const h1 = r * 2.2,
      h2 = r * 3;
    cyl(r, r, h1, mat, x, y0 + h2 + h1 / 2, z, { seg: 32 });
    cyl(r, r * 0.3, h2, mat, x, y0 + h2 / 2, z, { seg: 32 });
    cyl(r * 0.45, r * 0.45, r, mat, x, y0 + h2 + h1 + r * 0.4, z);
    for (const y of [y0 + h2, y0 + h2 + h1]) tor(r + 0.02, 0.06, m.steel, x, y, z, { r: FLAT });
    cyl(r * 0.36, r * 0.36, 0.5, m.dark, x, y0 - 0.2, z);
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2,
        c = Math.cos(a) * (r + 0.1),
        d = Math.sin(a) * (r + 0.1);
      post(x + c, z + d, y0 + h2 + 0.2, 0.15);
    }
    tor(r + 0.14, 0.06, m.frame, x, y0 + h2 * 0.35, z, { r: FLAT, seg: 4 });
    return y0 + h2 + h1 + r * 0.9;
  }
  // karung 25 kg: bantal pipih, ujung dijahit, pita warna di tengah
  const L = 1.28,
    W = 0.72,
    TH = 0.25,
    sackGeo = (base, band) => {
      const g = new T.BoxGeometry(L, TH, W, 16, 2, 8),
        p = g.attributes.position,
        col = new Float32Array(p.count * 3),
        a = new T.Color(base),
        b = new T.Color(band);
      for (let i = 0; i < p.count; i++) {
        const u = (p.getX(i) / L) * 2,
          v = (p.getZ(i) / W) * 2,
          e = Math.max(0, Math.abs(u) - 0.9) * 10,
          h = (1 - Math.abs(u) ** 6 * 0.85) * (1 - Math.abs(v) ** 5 * 0.55);
        p.setXYZ(
          i,
          p.getX(i) * (1 - 0.03 * v * v),
          p.getY(i) * h * (1 + Math.sin(u * 7 + v * 5) * 0.05),
          p.getZ(i) * (1 - 0.05 * (1 - Math.abs(u)) + 0.02 * e),
        );
        (Math.abs(u) < 0.4 ? b : a).toArray(col, i * 3);
      }
      g.setAttribute("color", new T.BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    };
  const sackMat = M(0xffffff, { vertexColors: true, roughness: 0.8 }),
    GRAN = sackGeo(0xf6efdf, 0x12777a),
    POW = sackGeo(0x99a0a2, 0xe0a21a);
  const pallet = (x, z, w, d) => {
    for (let i = 0; i < 6; i++)
      box(w, 0.07, d / 6 - 0.08, m.shell, x, 0.4, z - d / 2 + d / 12 + (i * d) / 6);
    for (const q of [-0.45, 0, 0.45]) box(0.22, 0.2, d, m.shell, x + w * q, 0.27, z);
  };
  // tumpukan karung: spots = letak palet; 5 karung per lapis, 8 lapis = 40 karung = 1 ton per palet, dua tingkat palet
  function stack(spots, geo, out) {
    const n = spots.length * 80,
      im = new T.InstancedMesh(geo, sackMat, n),
      q = new T.Object3D();
    let k = 0;
    const tops = [];
    for (let tier = 0; tier < 2; tier++)
      for (const [x, z] of spots) {
        const y0 = 0.46 + tier * 2.28;
        if (!tier) pallet(x, z, 2.05, 2);
        else {
          const g = new T.Group();
          g.position.y = 2.28;
          g.userData.dyn = 1;
          within(g, () => pallet(x, z, 2.05, 2));
          tops.push(g);
        }
        for (let l = 0; l < 8; l++) {
          const f = l % 2 ? -1 : 1;
          for (let i = 0; i < 5; i++) {
            const a = i < 3;
            q.position.set(
              x + f * (a ? -0.37 : 0.65),
              y0 + TH * (l + 0.42),
              z + (a ? (i - 1) * 0.68 : (i - 3.5) * 1),
            );
            q.rotation.set(0, (a ? 0 : Math.PI / 2) + Math.sin(k * 7.3) * 0.03, 0);
            q.scale.set(a ? 1 : 0.78, 1, a ? 0.95 : 1);
            q.updateMatrix();
            im.setMatrixAt(k++, q.matrix);
          }
        }
      }
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    im.count = 0;
    grp.add(im);
    out.set = (t) => {
      const c = Math.min(n, Math.floor(t * 40 + 1e-6));
      im.count = c;
      tops.forEach((g, i) => (g.visible = c > (spots.length + i) * 40));
    };
  }
  const oneSack = (geo, x, y, z, r) => {
    const e = add(geo, sackMat, x, y, z, { r, keep: 1 });
    return e;
  };
  // tumpukan bahan yang tidak rata
  const mound = (mat, x, z, r, h) => {
    const g = new T.SphereGeometry(1, 72, 36, 0, PI * 2, 0, PI / 2),
      p = g.attributes.position,
      nz = (a, b, c) =>
        Math.sin(a * 2.1 + b * 1.3) *
        Math.sin(b * 2.7 - c * 1.9 + 1) *
        Math.sin(c * 2.3 + a * 1.1 + 2);
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)),
        d = (Math.acos(Math.min(1, p.getY(i))) / PI) * 2,
        R = r * (1 + 0.05 * Math.sin(a * 2 + 1) + 0.03 * Math.sin(a * 3)),
        px = Math.cos(a) * d * R,
        pz = Math.sin(a) * d * R,
        y = h * (1 - Math.sqrt(d * d + 0.012) * 0.995 + 0.0) + 0.12;
      const l =
        (nz(px * 1.1, d * 3, pz * 1.1) * 0.3 + nz(px * 3, pz * 3, d * 9) * 0.13) *
        Math.min(1, (1 - d) * 8);
      p.setXYZ(i, px, Math.max(0, y + l) - h / 2, pz);
    }
    g.computeVertexNormals();
    const list = [[g, new T.Matrix4()]],
      o = new T.Object3D();
    for (let i = 0; i < 1500; i++) {
      const a = i * 2.4,
        d = Math.sqrt((i + 0.5) / 1500) * 1.04;
      o.position.set(
        Math.cos(a) * d * r,
        Math.max(0.05, h * (1 - d) - 0.02) - h / 2,
        Math.sin(a) * d * r,
      );
      o.rotation.set(i, i * 2.3, 0);
      o.scale.setScalar(0.05 + ((i * 0.618) % 1) * 0.06);
      o.updateMatrix();
      list.push([new T.IcosahedronGeometry(1), o.matrix.clone()]);
    }
    return add(fuse(list), mat, x, h / 2 + 0.1, z, { keep: 1 });
  };

  // ---- penggabungan bentuk supaya tetap ringan ----
  function fuse(list) {
    let nv = 0,
      ni = 0;
    for (const [g] of list) {
      nv += g.attributes.position.count;
      ni += g.index ? g.index.count : g.attributes.position.count;
    }
    const P = new Float32Array(nv * 3),
      N = new Float32Array(nv * 3),
      I = new Uint32Array(ni),
      v = new T.Vector3(),
      nm = new T.Matrix3();
    let o = 0,
      k = 0;
    for (const [g, mx] of list) {
      const p = g.attributes.position,
        n = g.attributes.normal;
      nm.getNormalMatrix(mx);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
          .applyMatrix4(mx)
          .toArray(P, (o + i) * 3);
        v.fromBufferAttribute(n, i)
          .applyMatrix3(nm)
          .normalize()
          .toArray(N, (o + i) * 3);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = g.index.getX(i) + o;
      else for (let i = 0; i < p.count; i++) I[k++] = i + o;
      o += p.count;
    }
    const r = new T.BufferGeometry();
    r.setAttribute("position", new T.BufferAttribute(P, 3));
    r.setAttribute("normal", new T.BufferAttribute(N, 3));
    r.setIndex(new T.BufferAttribute(I, 1));
    return r;
  }
  function bake(root) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(),
      by = new Map(),
      gone = [];
    (function walk(o) {
      for (const c of o.children) {
        if (c.userData.dyn) {
          bake(c);
          continue;
        }
        if (c.isMesh && !c.isInstancedMesh && !c.userData.keep) {
          const k = c.material.uuid + c.castShadow;
          if (!by.has(k)) by.set(k, { mat: c.material, sh: c.castShadow, l: [] });
          by.get(k).l.push([c.geometry, inv.clone().multiply(c.matrixWorld)]);
          gone.push(c);
        }
        walk(c);
      }
    })(root);
    gone.forEach((c) => c.parent.remove(c));
    for (const { mat, sh, l } of by.values()) {
      const e = new T.Mesh(fuse(l), mat);
      e.castShadow = sh;
      e.receiveShadow = true;
      root.add(e);
      l.forEach((q) => q[0].dispose());
    }
  }
  // lubang bak biochar dan parit konveyor pada lantai, [x,z]; dipakai pelat alas dan lantai pabrik
  const BAK = { x0: -32.2, x1: -15.6, z0: -17.7, z1: -9.6, d: 4.4 };
  const berlubang = (w, d, x, z) => {
    const p = (a, b) => new T.Vector2(a - x, z - b),
      s = new T.Shape([
        p(x - w / 2, z - d / 2),
        p(x + w / 2, z - d / 2),
        p(x + w / 2, z + d / 2),
        p(x - w / 2, z + d / 2),
      ]),
      { x0, x1, z0, z1 } = BAK,
      a = x0 - 0.25,
      b = x1 + 0.25,
      c = z0 - 0.25,
      e = z1 + 0.25;
    s.holes.push(
      new T.Path([
        p(a, c),
        p(b, c),
        p(b, -15.1),
        p(-12.9, -15.1),
        p(-12.9, -12.9),
        p(b, -12.9),
        p(b, e),
        p(a, e),
      ]),
    );
    return s;
  };
  function st(id, x, z, w, d, f) {
    grp = new T.Group();
    grp.userData.i = S.findIndex((s) => s.id === id);
    scene.add(grp);
    const lb = id === "biochar",
      p = lb
        ? add(
            new T.ExtrudeGeometry(berlubang(w, d, x, z), { depth: 0.16, bevelEnabled: false }),
            M(0xd6c096),
            x,
            0,
            z,
            { r: [-PI / 2, 0, 0], keep: 1 },
          )
        : box(w, 0.16, d, M(0xd6c096), x, 0.08, z, { keep: 1 });
    pads[grp.userData.i] = p.material;
    f();
    bake(grp);
    G[id] = grp;
  }

  // ---- 1. biochar: bak penampungan di bawah lantai, konveyor miring dalam parit, silo ----
  // permukaan isi bak: bergelombang, rata sampai ke dinding, naik turun mengikuti stok
  function isiBak() {
    const { x0, x1, z0, z1 } = BAK,
      w = x1 - x0 + 0.2,
      d = z1 - z0 + 0.2,
      g = new T.PlaneGeometry(w, d, 120, 60),
      p = g.attributes.position;
    g.rotateX(-PI / 2);
    const H = (x, z) => {
      const c = (a, b, r) => Math.max(0, 1 - Math.hypot(x - a, (z - b) * 1.15) / r);
      return (
        0.12 +
        0.95 * c(-4.6, -0.4, 4.6) +
        0.8 * c(1.6, 0.3, 4.4) +
        0.07 * Math.sin(x * 2.3 + z) * Math.sin(z * 2.9 - x * 0.7) +
        0.04 * Math.sin(x * 6.1) * Math.sin(z * 5.3)
      );
    };
    for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const l = [[g, new T.Matrix4()]],
      o = new T.Object3D();
    for (let i = 0; i < 3000; i++) {
      const q = (n) => {
          const v = Math.sin(i * n) * 43758.5453;
          return v - Math.floor(v) - 0.5;
        },
        x = q(12.9898) * (w - 0.4),
        z = q(78.233) * (d - 0.4);
      o.position.set(x, H(x, z) + 0.01, z);
      o.rotation.set(i, i * 2.3, 0);
      o.scale.setScalar(0.05 + ((i * 0.381966) % 1) * 0.06);
      o.updateMatrix();
      l.push([new T.IcosahedronGeometry(1), o.matrix.clone()]);
    }
    const e = add(fuse(l), m.black, (x0 + x1) / 2, 0, (z0 + z1) / 2, { keep: 1 });
    e.userData.isi = (f) => {
      e.visible = f > 0;
      e.scale.y = Math.min(1, 0.15 + f * 3);
      e.position.y = -BAK.d + 0.02 + f * (BAK.d - 1.5);
    };
    return e;
  }
  st("biochar", -15, -13.5, 37, 10, () => {
    heaps.push(isiBak());
    {
      const { x0, x1, z0, z1, d } = BAK,
        t = 0.5,
        h = d + 0.5,
        y = 0.5 - h / 2,
        cx = (x0 + x1) / 2,
        cz = (z0 + z1) / 2; // dinding dan dasar beton, bibir .5 di atas lantai
      box(x1 - x0 + 1, 0.3, z1 - z0 + 1, m.conc, cx, -d - 0.15, cz);
      for (const z of [z0 - t / 2, z1 + t / 2]) box(x1 - x0 + 2 * t, h, t, m.conc, cx, y, z);
      box(t, h, z1 - z0, m.conc, x0 - t / 2, y, cz);
      const X = x1 + t / 2;
      box(t, h, -15.1 - z0, m.conc, X, y, (z0 - 15.1) / 2);
      box(t, h, z1 + 12.9, m.conc, X, y, (z1 - 12.9) / 2);
      box(t, 1, 2.2, m.conc, X, 0, -14);
      box(t, 1.8, 2.2, m.conc, X, -3.5, -14);
      for (const z of [-15.2, -12.8]) box(2.3, 3.3, 0.2, m.conc, -14.05, -1.35, z);
      box(0.2, 3.1, 2.6, m.conc, -12.85, -1.45, -14);
      box(2.3, 0.2, 2.4, m.conc, -14.05, -2.9, -14); // parit konveyor
      for (const z of [z0 - t / 2, z1 + t / 2])
        box(x1 - x0 + 2 * t, 0.05, t * 0.5, m.yellow, cx, 0.52, z);
      for (const x of [x0 - t / 2, X]) box(t * 0.5, 0.05, z1 - z0, m.yellow, x, 0.52, cz);
      for (let x = x0 + 2.4; x < x1 - 1; x += 2.8)
        box(0.3, d, 0.16, m.conc, x, -d / 2 + 0.2, z0 + 0.08);
      for (let i = 0; i <= 8; i++)
        box(
          i % 2 ? 0.35 : 0.6,
          0.07,
          0.04,
          i > 6 ? m.red : m.white,
          -24.2,
          -d + 0.35 + i * 0.5,
          z0 + 0.03,
        );
      box(0.07, 4.1, 0.04, m.white, -24.5, -d + 2.35, z0 + 0.03); // skala tinggi isi
      rail(
        [
          [x0 - 0.25, z0 - 0.25],
          [X, z0 - 0.25],
          [X, -15.2],
          [-12.8, -15.2],
        ],
        0.5,
        1.3,
      );
      rail(
        [
          [-12.8, -12.8],
          [X, -12.8],
          [X, z1 + 0.25],
          [x0 - 0.25, z1 + 0.25],
        ],
        0.5,
        1.3,
      ); // sisi kiri terbuka untuk menuang
      for (const z of [-16, -11.3]) box(0.35, 0.3, 2.6, m.yellow, x0 - 0.55, 0.3, z);
      ladder(-18.6, z0 + 0.35, -d, 0.5, 0);
      for (const e of [-1, 1])
        box(2.4, 0.7, 0.08, m.yellow, -16.75, -2.5, -14 + e * 0.8, { r: [0, 0, 0.77] });
    }
    frame(-5.6, -2.4, -15.6, -12.4, 3.6);
    cyl(2.3, 2.3, 4.4, m.steel, -4, 5.4, -14);
    cyl(2.3, 0.45, 1.9, m.steel, -4, 2.25, -14);
    cyl(0.4, 2.4, 0.8, m.bright, -4, 8, -14);
    for (const y of [3.3, 4.4, 5.5, 6.6, 7.55]) tor(2.32, 0.07, m.frame, -4, y, -14, { r: FLAT });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2;
      box(0.07, 4.2, 0.14, m.steel, -4 + Math.cos(a) * 2.33, 5.4, -14 + Math.sin(a) * 2.33, {
        r: [0, -a, 0],
      });
    }
    const top = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * PI * 2;
      top.push([-4 + Math.cos(a) * 2.2, -14 + Math.sin(a) * 2.2]);
    }
    rail(top, 7.6, 1.2);
    ladder(-4, -11.5, 0.16, 7.6, 0, 1);
    box(0.5, 0.5, 0.5, m.blue, -3.2, 8.35, -13);
    box(0.9, 0.5, 0.9, m.red, -4, 1.1, -14);
    motor(-4, 1.1, -12.9, 0.55, PI / 2); // katup putar di bawah corong
    bar([-6.35, 3.2, -13.6], [-6.35, 7.4, -13.6], 0.06, m.white);
    for (const y of [3.6, 7.1]) box(0.2, 0.3, 0.3, m.red, -6.35, y, -13.6);
  });

  // ---- 2. penggiling palu (hammer mill) dan ayakan getar ----
  st("giling", 19, -14, 10, 10, () => {
    frame(16.6, 23.2, -16.4, -11.6, 3.1);
    deck(16.4, 23.4, -16.6, -11.4, 3.2);
    rail(
      [
        [16.5, -16.5],
        [23.3, -16.5],
        [23.3, -11.5],
        [20.9, -11.5],
      ],
      3.2,
    );
    ladder(22.2, -11.25, 0.16, 3.2);
    const s = new T.Shape(
        [
          [-1.9, 0],
          [1.9, 0],
          [2.1, 1.1],
          [1.5, 2.4],
          [-1.5, 2.4],
          [-2.1, 1.1],
        ].map((p) => new T.Vector2(...p)),
      ),
      g = new T.ExtrudeGeometry(s, { depth: 2.8, bevelEnabled: false });
    add(g, m.white, 18.9, 3.2, -15.4);
    for (const z of [-15.4, -12.6])
      for (const y of [3.35, 4.3]) {
        box(4.3, 0.16, 0.18, m.steel, 18.9, y, z);
        for (let i = -4; i <= 4; i++)
          cyl(0.06, 0.06, 0.26, m.dark, 18.9 + i * 0.45, y, z, { r: HZ, seg: 6 });
      }
    box(1.3, 1.1, 0.12, m.red, 18.9, 4.95, -12.52);
    for (const q of [-0.4, 0.4]) box(0.12, 0.4, 0.2, m.dark, 18.9 + q, 4.95, -12.45);
    for (const z of [-16, -12.05]) {
      box(0.9, 0.75, 0.5, m.blue, 18.9, 3.6, z);
      cyl(0.38, 0.38, 0.55, m.blue, 18.9, 4.1, z, { r: HZ });
    }
    turn(18.9, 4.1, -11.55, "z", 3, () => {
      ringZ(0.95, 0.62, 0.28, m.red);
      for (let i = 0; i < 3; i++) box(1.5, 0.18, 0.16, m.red, 0, 0, 0, { r: [0, 0, (i * PI) / 3] });
      cyl(0.16, 0.16, 0.7, m.bright, 0, 0, 0, { r: HZ });
    });
    pyr(4, 1.9, 1.5, m.steel2, 18.9, 6.4, -14, { open: 1 });
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      box(3.9, 0.16, 0.16, m.frame, 18.9 + Math.sin(a) * 1.9, 7.15, -14 + Math.cos(a) * 1.9, {
        r: [0, a, 0],
      });
    }
    motor(21.9, 3.95, -15, 1.25, PI / 2);
    box(3.7, 1.2, 0.4, m.yellow, 20.4, 4.1, -16.1);
    for (const x of [18.6, 22]) cyl(0.6, 0.6, 0.4, m.yellow, x, 4.1, -16.1, { r: HZ });
    pyr(3, 2.2, 0.8, m.steel, 18.9, 2.7, -14);
    const v = new T.Group();
    v.position.set(19, 1.75, -13.9);
    v.rotation.x = 0.14;
    within(v, () => {
      for (const e of [-1, 1]) box(0.12, 0.7, 3.8, m.yellow, e * 1.55, 0, 0);
      box(3, 0.05, 3.7, m.steel, 0, 0.05, 0);
      for (let i = 0; i < 9; i++) box(3, 0.06, 0.06, m.dark, 0, 0.1, -1.7 + i * 0.42);
      box(3.1, 0.6, 0.1, m.yellow, 0, 0, -1.9);
    });
    motor(20.95, 1.75, -14, 0.55);
    for (const x of [17.3, 20.7]) for (const z of [-15.4, -12.7]) coil(x, 0.35, z, 0.17, 0.95);
    panel(15, -10.6);
  });
  function ringZ(ro, ri, w, mat) {
    ring(ro, ri, w, mat, 0, 0, 0, { r: HZ });
  }
  function coil(x, y, z, r, h, mat = m.red) {
    const p = [];
    for (let i = 0; i <= 44; i++) {
      const a = (i / 44) * PI * 2 * 4.5;
      p.push(new T.Vector3(Math.cos(a) * r, (i / 44) * h, Math.sin(a) * r));
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(p), 64, 0.045, 5), mat, x, y, z);
  }

  // ---- 3. tungku putar (rotary kiln) aktivasi uap ----
  st("kiln", 9, 1, 25, 8, () => {
    const k = new T.Group(),
      V = 0.16;
    k.position.set(9, 4.6, 1);
    k.rotation.z = 0.035;
    within(k, () => {
      // tabung berputar utuh; bagian yang melewati jendela tidak digambar, jadi bukaan tetap diam di tempat
      const JX = [1.16, 6.74],
        JA = -0.2,
        JW = 0.85,
        sudut = {
          get value() {
            return tabung.rotation.x;
          },
        };
      let tabung;
      const jendela = (q) => {
        const c = q.clone();
        c.onBeforeCompile = (h) => {
          h.uniforms.uR = sudut;
          h.vertexShader = h.vertexShader
            .replace("#include <common>", "#include <common>\nuniform float uR;varying vec3 vK;")
            .replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\nvK=vec3(position.x,position.y*cos(uR)-position.z*sin(uR),position.y*sin(uR)+position.z*cos(uR));",
            );
          h.fragmentShader = h.fragmentShader
            .replace("#include <common>", "#include <common>\nvarying vec3 vK;")
            .replace(
              "#include <clipping_planes_fragment>",
              `#include <clipping_planes_fragment>\nif(abs(vK.x)>${JX[0]}&&abs(vK.x)<${JX[1]}&&abs(atan(vK.y,vK.z)-(${JA}))<${JW})discard;`,
            );
        };
        return c;
      };
      const K = {
          baja: jendela(m.steel2),
          bata: jendela(m.brick),
          nat: jendela(M(0x8a4a2c)),
          rangka: jendela(m.frame),
          terang: jendela(m.bright),
          biru: jendela(m.blue),
          las: jendela(M(0x8b9395, { metalness: 0.35 })),
        },
        N = { ns: 1 };
      tabung = turn(0, 0, 0, "x", V, () => {
        const ar = (x, a, r, f) => {
          const g = new T.Group();
          g.position.set(x, Math.sin(a) * r, Math.cos(a) * r);
          g.rotation.x = -a;
          return within(g, f);
        }; // +z = arah keluar
        cyl(2.3, 2.3, 20, K.baja, 0, 0, 0, { r: HX, open: 1, seg: 64, ns: 1 });
        cyl(2.12, 2.12, 13.6, K.bata, 0, 0, 0, { r: HX, open: 1, seg: 64, ns: 1 });
        for (const x of [-9.9, -6.85, -1.05, 1.05, 6.85, 9.9]) {
          ring(2.46, 2.28, 0.2, m.frame, x, 0, 0);
          bolts(24, 2.39, x + 0.12, 0, 0, "x", 0.05);
        }
        for (const x of [-5.6, -3.9, -2.2, 2.2, 3.9, 5.6])
          tor(2.33, 0.045, K.rangka, x, 0, 0, { ts: 6, seg: 60, ns: 1 });
        // sambungan las memanjang, pelat penguat berbaut, tutup periksa, termokopel
        [
          [-8.4, 3, 0.4],
          [-8.4, 3, 3.5],
          [-3.9, 5.5, 1.2],
          [-3.9, 5.5, 4.3],
          [3.9, 5.5, 2.4],
          [3.9, 5.5, 5.5],
          [8.4, 3, 1.9],
          [8.4, 3, 5],
        ].forEach(([x, l, a]) => ar(x, a, 2.31, () => box(l, 0.09, 0.05, K.las, 0, 0, 0, N)));
        for (const x of [-4.75, -3.05, 3.05, 4.75])
          for (let q = 0; q < 4; q++)
            ar(x, (q * PI) / 2 + (x > 0 ? 0.5 : 0) + (Math.abs(x) > 4 ? 0.785 : 0), 2.33, () => {
              box(1.1, 0.8, 0.07, K.las, 0, 0, 0, N);
              for (const u of [-0.42, 0.42])
                for (const w of [-0.28, 0.28])
                  cyl(0.05, 0.05, 0.07, K.rangka, u, w, 0.05, { r: HZ, seg: 6, ns: 1 });
            });
        for (const [x, a] of [
          [-8.75, 0.3],
          [-8.75, 3.44],
          [8.75, 1.5],
          [8.75, 4.64],
        ])
          ar(x, a, 2.32, () => {
            cyl(0.5, 0.5, 0.14, m.steel, 0, 0, 0.03, { r: HZ });
            cyl(0.38, 0.38, 0.08, m.dark, 0, 0, 0.13, { r: HZ });
            for (let i = 0; i < 8; i++)
              cyl(
                0.045,
                0.045,
                0.08,
                m.dark,
                Math.cos((i * PI) / 4) * 0.44,
                Math.sin((i * PI) / 4) * 0.44,
                0.13,
                { r: HZ, seg: 6 },
              );
          });
        for (const [x, a] of [
          [-9.35, 2],
          [-5.1, 2.8],
          [5.1, 0.9],
          [9.35, 3],
        ])
          ar(x, a, 2.3, () => {
            cyl(0.08, 0.08, 0.3, K.terang, 0, 0, 0.12, { r: HZ, ns: 1 });
            box(0.24, 0.24, 0.18, K.biru, 0, 0, 0.33, N);
          });
        // bata tahan api: garis nat, dan sirip pengaduk di dalam
        for (let x = -6.4; x < 6.6; x += 0.8)
          tor(2.115, 0.02, K.nat, x, 0, 0, { ts: 4, seg: 48, ns: 1 });
        for (let i = 0; i < 24; i++)
          ar(0, (i * PI) / 12, 2.11, () => box(13.5, 0.04, 0.03, K.nat, 0, 0, 0, N));
        for (let i = 0; i < 8; i++)
          ar(0, (i * PI) / 4 + 0.2, 1.98, () => {
            for (const x of [-3.95, 3.95]) box(5.3, 0.13, 0.3, K.rangka, x, 0, 0, N);
          });
      });
      // bayangan memakai bentuk potong yang diam, dan bingkai jendela
      const bayang = new T.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: false,
        side: T.DoubleSide,
      });
      for (const [x, l] of [
        [-8.4, 3.2],
        [8.4, 3.2],
        [0, 2],
      ])
        cyl(2.3, 2.3, l, bayang, x, 0, 0, { r: HX, open: 1 });
      for (const x of [-3.95, 3.95]) {
        const g = new T.Group();
        g.position.x = x;
        g.rotation.x = 0.3;
        within(g, () => {
          add(
            new T.CylinderGeometry(2.3, 2.3, 5.7, 48, 1, true, 0.95, PI * 2 - 1.7),
            bayang,
            0,
            0,
            0,
            { r: HX },
          );
          for (const a of [0.95, 0.95 + PI * 2 - 1.7]) {
            const e = box(5.6, 0.2, 0.2, m.brick, 0, 0, 0);
            A.set(Math.sin(a) * 2.21, 0, Math.cos(a) * 2.21).applyAxisAngle(
              new T.Vector3(0, 0, 1),
              PI / 2,
            );
            e.position.copy(A);
          }
        });
      }
      const isi = new T.Group();
      isi.rotation.x = 0.16;
      within(isi, () => {
        box(19.6, 0.5, 2.9, m.hot, 0, -1.35, 0, { ns: 1 }); // isi miring karena terbawa putaran
        bed = new T.InstancedMesh(new T.IcosahedronGeometry(0.1), m.black, 2600);
        const q = new T.Object3D();
        for (let i = 0; i < 2600; i++) {
          const v = (n) => {
            const w = Math.sin(i * n + 1) * 43758.5453;
            return w - Math.floor(w) - 0.5;
          };
          q.position.set(v(12.9898) * 19, -1.06 + ((i * 0.3719) % 1) * 0.16, v(78.233) * 3);
          q.rotation.set(i, i * 2, 0);
          q.scale.setScalar(0.7 + ((i * 0.2917) % 1) * 0.6);
          q.updateMatrix();
          bed.setMatrixAt(i, q.matrix);
        }
        grp.add(bed);
      });
      // cincin tumpu dengan ganjal
      for (const x of [-7.4, 7.4])
        turn(x, 0, 0, "x", V, () => {
          ring(2.78, 2.42, 0.85, m.steel, 0, 0, 0);
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * PI * 2;
            for (const e of [-1, 1])
              box(0.4, 0.14, 0.4, m.frame, e * 0.55, Math.cos(a) * 2.4, Math.sin(a) * 2.4, {
                r: [a, 0, 0],
              });
          }
        });
      // roda gigi besar
      turn(0, 0, 0, "x", V, () => {
        gear(56, 3.1, 2.62, 0.55, m.red);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * PI * 2;
          box(0.9, 0.1, 0.7, m.frame, 0, Math.cos(a) * 2.48, Math.sin(a) * 2.48, {
            r: [a + 0.25, 0, 0],
          });
        }
      });
    });
    trunnion(1.6, 4.34, 1, 2.78, 1, V, 0.62);
    trunnion(16.4, 4.86, 1, 2.78, 1, V, 0.62);
    for (const e of [-1, 1]) {
      cyl(0.42, 0.42, 0.36, m.yellow, 1.6 + e * 0.68, 1.72, 1);
      cyl(0.12, 0.12, 1, m.bright, 1.6 + e * 0.68, 1.3, 1);
    } // roda penahan geser
    // penggerak: pinyon, kotak gigi, motor
    box(6.6, 1.35, 1.9, m.conc, 11.1, 0.8, 4);
    turn(9, 2.35, 3.85, "x", (-V * 3.1) / 0.62, () => {
      gear(12, 0.66, 0.14, 0.7, m.steel);
      cyl(0.15, 0.15, 2.8, m.bright, 0.5, 0, 0, { r: HX });
    });
    for (const x of [8.3, 9.75]) {
      box(0.4, 0.8, 0.7, m.blue, x, 1.85, 3.9);
      cyl(0.32, 0.32, 0.42, m.blue, x, 2.35, 3.85, { r: HX });
    }
    box(1.6, 1.6, 1.5, m.yellow, 11.2, 2.3, 3.95);
    box(1.8, 0.16, 1.7, m.dark, 11.2, 2.35, 3.95);
    box(1.7, 0.14, 1.6, m.dark, 11.2, 1.55, 3.95);
    cyl(0.3, 0.3, 0.3, m.bright, 12.2, 2.35, 3.95, { r: HX });
    motor(13.3, 2.2, 3.95, 1.15, PI);
    // kap keluar (kiri) dengan corong, dan pembakar
    hood(-2, 2, 4.2, 5.4, 2.1, 1, m.white);
    pyr(2.6, 1.1, 1.1, m.steel, -2.1, 1.55, 1);
    for (const z of [-1.5, 3.5]) for (const x of [-2.85, -1.15]) post(x, z, 2.2, 0.28);
    ring(2.75, 2.35, 0.35, m.yellow, -0.85, 4.25, 1);
    ring(2.75, 2.35, 0.35, m.yellow, 18.85, 4.95, 1);
    flange(0.62, -2, 5.8, -1.8, "z");
    cyl(0.95, 0.95, 0.2, m.steel, -3.1, 4.9, 1, { r: HX });
    bolts(12, 0.82, -3.2, 4.9, 1);
    cyl(0.5, 0.75, 1.1, m.red, -3.7, 4.9, 1, { r: HX });
    cyl(0.75, 0.75, 0.6, m.blue, -4.2, 5.1, 1.75, { r: HZ });
    motor(-4.2, 5.1, 2.7, 0.6, PI / 2);
    tube(
      [
        [-3.6, 4.9, 0.4],
        [-3.6, 4.9, -1.9],
        [-3.6, 0.5, -1.9],
      ],
      0.13,
      m.yellow,
    );
    valve(-3.6, 4.9, -0.7, "z", 0.6);
    valve(-3.6, 3, -1.9, "y", 0.6, 0);
    gauge(-3.6, 3.9, -1.7, 0.22);
    deck(-3.1, -0.6, 3.8, 5, 3.2);
    for (const x of [-3, -0.7]) post(x, 4.9, 3.2, 0.16);
    rail(
      [
        [-3.1, 3.85],
        [-3.1, 4.95],
        [-1.4, 4.95],
      ],
      3.2,
    );
    ladder(-0.95, 5, 0.16, 3.2, 0);
    // kap masuk (kanan) dengan corong umpan
    hood(20, 2, 5.4, 5.4, 1.7, 1, m.white);
    for (const z of [-1.5, 3.5]) for (const x of [19.15, 20.85]) post(x, z, 1.8, 0.28);
    pyr(1.9, 1.1, 0.9, m.steel2, 19.5, 7.3, -0.6, { open: 1 });
    flange(0.6, 21.1, 6.2, 1);
  });

  // ---- 4. pendingin putar dengan semprotan air ----
  st("dingin", -13, 1, 13, 7, () => {
    const V = 0.35;
    turn(-13, 3, 1, "x", V, () => {
      cyl(1.5, 1.5, 8.6, m.blue, 0, 0, 0, { r: HX });
      for (const x of [-3, 3]) ring(1.8, 1.48, 0.55, m.steel, x, 0, 0);
      for (const x of [-4.2, -1.4, 1.4, 4.2]) {
        ring(1.62, 1.48, 0.16, m.bright, x, 0, 0);
        bolts(16, 1.56, x + 0.1, 0, 0, "x", 0.045);
      }
      gear(40, 1.86, 1.48, 0.3, m.red, -0.4);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        box(1.9, 0.06, 0.12, m.bright, -2.2 + 0.4, Math.cos(a) * 1.52, Math.sin(a) * 1.52, {
          r: [a, 0, 0],
        });
        box(1.9, 0.06, 0.12, m.bright, 2.2, Math.cos(a) * 1.52, Math.sin(a) * 1.52, {
          r: [a, 0, 0],
        });
      }
    });
    for (const x of [-16, -10]) trunnion(x, 3, 1, 1.8, 0.6, V, 0.38, m.frame);
    for (const z of [-0.9, 2.9]) box(10.6, 0.22, 0.24, m.frame, -13, 0.27, z);
    // bak penampung air dan pipa semprot
    box(4.3, 0.1, 3.6, m.steel, -13, 0.75, 1);
    for (const z of [-0.8, 2.8]) box(4.3, 0.5, 0.08, m.steel, -13, 0.98, z);
    for (const x of [-15.1, -10.9]) box(0.08, 0.5, 3.6, m.steel, x, 0.98, 1);
    box(4.2, 0.04, 3.5, m.water, -13, 0.98, 1, { ns: 1 });
    tube(
      [
        [-10.2, 0.6, -1.8],
        [-10.2, 5.35, -1.8],
        [-10.2, 5.35, 1],
        [-16, 5.35, 1],
      ],
      0.12,
      m.teal,
    );
    for (let x = -15.8; x < -10.3; x += 0.9) {
      cyl(0.04, 0.12, 0.3, m.brass, x, 5.12, 1);
    }
    valve(-10.2, 3, -1.8, "y", 0.6, 0);
    bar([-16, 1, -1.8], [-16, 5.35, -1.8], 0.08, m.frame);
    bar([-16, 5.35, -1.8], [-16, 5.35, 1], 0.08, m.frame);
    pump(-9.6, -1.7, PI, m.teal);
    // penggerak rantai
    box(1.7, 1, 1.2, m.frame, -13.2, 0.66, 3.75);
    box(0.9, 0.9, 0.9, m.yellow, -13.4, 1.6, 3.75);
    motor(-12.2, 1.6, 3.75, 0.75, PI);
    box(0.3, 1.9, 0.7, m.yellow, -13.4, 2.2, 3.15, { r: [-0.5, 0, 0] });
    hood(-8.2, 1.1, 3.7, 3.5, 1.1, 1, m.white, { dy: 0.28 });
    for (const z of [-0.5, 2.5]) post(-8.2, z, 1.2, 0.24);
    pyr(1.6, 1, 0.5, m.steel2, -8.4, 4.95, 1, { open: 1 });
    ring(1.75, 1.5, 0.2, m.yellow, -8.8, 3, 1);
    hood(-18.1, 1.2, 3.7, 3.5, 1.4, 1, m.white, { dy: 0.28 });
    for (const z of [-0.5, 2.5]) post(-18.1, z, 1.5, 0.24);
    pyr(1.4, 0.8, 0.5, m.steel, -18.4, 1.25, 1);
    ring(1.75, 1.5, 0.2, m.yellow, -17.4, 3, 1);
    cyl(0.35, 0.35, 0.9, m.steel, -18.1, 5.4, 1);
    cyl(0.6, 0.35, 0.3, m.steel, -18.1, 5.95, 1);
  });

  // ---- 5. ayakan getar bundar ----
  st("ayak", -27, 1, 8, 7, () => {
    cyl(1.75, 1.9, 0.25, m.conc, -27, 0.28, 1);
    cyl(1.4, 1.55, 1.3, m.blue, -27, 1.05, 1);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + 0.6;
      cyl(0.32, 0.32, 0.1, m.dark, -27 + Math.cos(a) * 1.47, 1, 1 + Math.sin(a) * 1.47, {
        r: [PI / 2, 0, PI / 2 - a],
      });
    }
    tor(1.62, 0.09, m.frame, -27, 1.7, 1, { r: FLAT });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      coil(-27 + Math.cos(a) * 1.72, 1.72, 1 + Math.sin(a) * 1.72, 0.15, 0.6, m.dark);
    }
    turn(-27, 0, 1, "shake", 26, () => {
      tor(1.8, 0.1, m.frame, 0, 2.36, 0, { r: FLAT });
      cyl(2.15, 1.8, 0.35, m.steel, 0, 2.5, 0);
      for (let i = 0; i < 3; i++) {
        const y = 3.05 + i * 0.95;
        cyl(2.15, 2.15, 0.86, i === 1 ? m.yellow : m.bright, 0, y, 0);
        tor(2.2, 0.09, m.dark, 0, y + 0.45, 0, { r: FLAT });
        box(0.5, 0.22, 0.22, m.red, 0.2, y + 0.45, 2.3);
        cyl(0.07, 0.07, 0.7, m.bright, 0.2, y + 0.45, 2.3, { r: HX, seg: 6 });
      }
      dome(2.15, 0.75, m.white, 0, 5.42, 0);
      cyl(0.55, 0.55, 0.5, m.white, 0.65, 6.05, 0);
      cyl(0.5, 0.5, 0.35, m.rubber, 0.65, 6.35, 0);
      cyl(0.35, 0.35, 0.16, m.steel, -1, 5.98, 0);
      // corong keluar tiap tingkat
      for (const [y, a, q] of [
        [2.95, 2.5, m.bright],
        [3.85, 1.05, m.yellow],
      ])
        at(0, y, 0, -a, () => {
          box(1.3, 0.5, 0.8, q, 2.5, -0.1, 0, { r: [0, 0, -0.4] });
          box(0.12, 0.62, 0.92, m.dark, 3.1, -0.35, 0, { r: [0, 0, -0.4] });
        });
    });
    tube(
      [
        [-25.75, 3.4, 3.1],
        [-25.4, 2.3, 3.4],
      ],
      0.36,
      m.rubber,
    );
    tube(
      [
        [-29.45, 2.55, 2.75],
        [-29.2, 2.35, 2.6],
      ],
      0.34,
      m.rubber,
    );
  });

  // ---- 10. serbuk: penggiling halus, siklon, saringan kantong ----
  st("serbuk", -31, 12, 9, 11, () => {
    cyl(1.75, 1.9, 0.5, m.conc, -32.6, 0.4, 9);
    cyl(1.45, 1.6, 1.3, m.white, -32.6, 1.3, 9);
    cyl(1.7, 1.7, 1.2, m.blue, -32.6, 2.5, 9);
    for (const y of [1.92, 3.1]) {
      tor(1.72, 0.08, m.steel, -32.6, y, 9, { r: FLAT });
      bolts(18, 1.72, -32.6, y + 0.08, 9, "y", 0.05);
    }
    cyl(0.95, 1.65, 1.2, m.white, -32.6, 3.75, 9);
    cyl(0.95, 0.95, 0.7, m.red, -32.6, 4.7, 9);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.5;
      at(-32.6, 2.5, 9, -a, () => {
        box(0.5, 0.9, 0.6, m.yellow, 1.9, 0, 0);
        cyl(0.18, 0.18, 0.6, m.dark, 2.3, 0.1, 0, { r: HX });
      });
    }
    box(0.7, 1.1, 0.7, m.steel, -32, 5, 8, { r: [0.3, 0, 0] });
    vmotor(-32.9, 5.05, 9.2, 0.75);
    motor(-34.6, 1.1, 9, 0.95);
    const t = cyclone(-28.6, 8.7, 1, 1.8);
    tube(
      [
        [-31.8, 4.75, 9],
        [-30.4, 5.9, 8.9],
        [-29.4, 5.9, 8.9],
      ],
      0.32,
      m.bright,
    );
    const by = 1.9;
    for (const x of [-29.5, -27.4]) for (const z of [11.3, 13.3]) post(x, z, by + 1.1, 0.17);
    pyr(2.3, 0.5, 1.3, m.steel, -28.45, by + 0.35, 12.3);
    box(2.3, 3, 2.3, m.white, -28.45, by + 2.5, 12.3);
    for (const f of [0.35, 1.2, 2.4, 3.6]) box(2.4, 0.1, 2.4, m.steel, -28.45, by + 0.7 + f, 12.3);
    for (let i = 0; i < 5; i++) cyl(0.12, 0.12, 0.3, m.brass, -29.3 + i * 0.42, by + 4.5, 13.1);
    bar([-29.6, by + 4.55, 13.4], [-27.3, by + 4.55, 13.4], 0.1, m.teal);
    tube(
      [
        [-28.6, t - 0.2, 8.7],
        [-28.6, t + 0.35, 8.7],
        [-28.6, t + 0.35, 11],
        [-28.6, 5.6, 11],
        [-28.6, 5.6, 11.4],
      ],
      0.3,
      m.bright,
    );
    fan(-28.8, 1.25, 15.7, 0.9);
    tube(
      [
        [-27.3, 5.4, 12.3],
        [-26.9, 5.4, 12.3],
        [-26.9, 5.4, 15.7],
        [-29.9, 5.4, 15.7],
        [-29.9, 1.25, 15.7],
        [-29.4, 1.25, 15.7],
      ],
      0.26,
      m.bright,
    );
    stack(
      [
        [-34, 15],
        [-31.8, 15],
      ],
      POW,
      powBags,
    );
    box(1.1, 0.2, 0.9, m.yellow, -28.6, 0.3, 8.7);
    oneSack(POW, -28.6, 1.05, 8.7, [0, 0, PI / 2]);
  });

  // ---- 6. tangki cuci asam dan bilas berpengaduk ----
  st("cuci", -14, 14, 17, 8, () => {
    [
      [-19.5, m.acid],
      [-14, m.water],
      [-8.5, m.water],
    ].forEach(([x, q], i) => {
      const w = i ? m.white : m.teal;
      cyl(2.2, 2.2, 4.2, w, x, 2.3, 14, { open: 1 });
      ring(2.26, 2, 0.14, m.steel, x, 4.42, 14, { r: [0, 0, 0] });
      cyl(2.05, 2.05, 0.08, q, x, 4.28, 14, { ns: 1 });
      for (const y of [0.35, 1.4, 2.5, 3.6]) tor(2.23, 0.06, m.steel, x, y, 14, { r: FLAT });
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * PI * 2 + 0.2;
        box(0.16, 0.5, 0.3, m.frame, x + Math.cos(a) * 2.3, 0.4, 14 + Math.sin(a) * 2.3, {
          r: [0, -a, 0],
        });
      }
      for (const z of [13.65, 14.35]) box(4.7, 0.34, 0.12, m.frame, x, 4.7, z);
      box(1.5, 0.1, 1.1, m.frame, x, 4.9, 14);
      vmotor(x, 4.95, 14, 0.95);
      turn(x, 4.38, 14, "y", 2.2, () => {
        cyl(0.1, 0.1, 0.9, m.bright, 0, 0.2, 0);
        for (let j = 0; j < 3; j++)
          box(1.4, 0.08, 0.34, m.bright, Math.cos(j * 2.09) * 0.75, 0, -Math.sin(j * 2.09) * 0.75, {
            r: [0.35, j * 2.09, 0],
            ns: 1,
          });
      });
      bar([x + 1.1, 1, 16.02], [x + 1.1, 3.9, 16.02], 0.06, m.white);
      for (const y of [1, 3.9]) valve(x + 1.1, y, 15.98, "y", 0.3, 0);
      cyl(0.5, 0.5, 0.14, m.steel, x - 0.9, 1.2, 16.03, { r: [PI / 2, 0, 0.42] });
    });
    // pipa antar tangki, jalan inspeksi di belakang, dosis asam
    for (const x of [-16.75, -11.25]) {
      bar([x - 0.75, 3.7, 14.8], [x + 0.75, 3.7, 14.8], 0.2, m.bright);
      valve(x, 3.7, 14.8, "x", 0.7);
    }
    deck(-20.3, -6.2, 10.4, 11.7, 4.1);
    for (let x = -20; x < -6; x += 4.55) for (const z of [10.5, 11.6]) post(x, z, 4.1, 0.18);
    rail(
      [
        [-20.2, 11.6],
        [-20.2, 10.5],
        [-6.3, 10.5],
      ],
      4.1,
    );
    ladder(-6.1, 11.05, 0.16, 4.1, PI / 2);
    tube(
      [
        [-21.6, 4.9, 10.9],
        [-6.8, 4.9, 10.9],
      ],
      0.13,
      m.teal,
    );
    for (const x of [-14, -8.5])
      tube(
        [
          [x + 0.9, 4.9, 10.9],
          [x + 0.9, 4.9, 12.7],
        ],
        0.11,
        m.teal,
      );
    box(1.6, 1.6, 1.4, m.acid, -21.3, 1.2, 17);
    for (let i = 0; i < 4; i++)
      for (const z of [16.25, 17.75])
        bar([-22.1 + i * 0.53, 0.4, z], [-22.1 + i * 0.53, 2.1, z], 0.035, m.bright, 5);
    for (const y of [0.6, 1.2, 1.8])
      for (const z of [16.25, 17.75]) bar([-22.1, y, z], [-20.5, y, z], 0.035, m.bright, 5);
    pump(-19.2, 17.1, 0, m.teal);
    tube(
      [
        [-19.65, 1.4, 17.1],
        [-19.65, 5, 17.1],
        [-19.65, 5, 15.4],
      ],
      0.09,
      m.teal,
    );
    flange(0.55, -14, 0.9, 16.3, "z");
    bar([-14, 0.9, 15.9], [-14, 0.9, 16.3], 0.34, m.bright);
    // saringan pengering air sebelum pengering
    box(1.5, 0.12, 2, m.steel, -6.2, 4.15, 14, { r: [0, 0, -0.3] });
    for (const z of [13, 15]) box(1.5, 0.5, 0.1, m.steel, -6.2, 4.3, z, { r: [0, 0, -0.3] });
    for (const z of [13.1, 14.9]) post(-5.8, z, 3.8, 0.16);
  });

  // ---- 7. pengering putar, pemanas udara, siklon ----
  st("kering", 5, 14, 14, 7, () => {
    const V = 0.35;
    turn(5, 3.2, 14, "x", V, () => {
      cyl(1.7, 1.7, 9.4, m.white, 0, 0, 0, { r: HX });
      for (const x of [-3, 3]) ring(2, 1.68, 0.55, m.red, x, 0, 0);
      for (const x of [-4.5, -1.5, 1.5, 4.5]) {
        ring(1.82, 1.68, 0.16, m.steel, x, 0, 0);
        bolts(18, 1.76, x + 0.1, 0, 0, "x", 0.045);
      }
      gear(44, 2.05, 1.68, 0.3, m.dark, 0.5);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        for (const x of [-2, 2.2])
          box(1.3, 0.08, 0.4, m.steel, x, Math.cos(a) * 1.72, Math.sin(a) * 1.72, { r: [a, 0, 0] });
      }
    });
    for (const x of [2, 8]) trunnion(x, 3.2, 14, 2, 0.6, V, 0.4, m.frame);
    for (const z of [12.2, 15.8]) box(9.8, 0.22, 0.24, m.frame, 5, 0.27, z);
    box(1.7, 1.2, 1.1, m.frame, 5.4, 0.76, 16.7);
    box(0.9, 0.9, 0.9, m.yellow, 5.4, 1.8, 16.7);
    motor(6.6, 1.8, 16.7, 0.75, PI);
    box(0.3, 1.8, 0.7, m.yellow, 5.5, 2.4, 16.1, { r: [-0.5, 0, 0] });
    hood(-0.6, 1.2, 3.9, 3.9, 1.2, 14, m.steel, { rib: m.frame, dy: 0.28 });
    for (const z of [12.4, 15.6]) post(-0.6, z, 1.3, 0.24);
    pyr(1.7, 1, 0.5, m.steel2, -0.8, 5.2, 14, { open: 1 });
    ring(1.95, 1.7, 0.2, m.yellow, 0.1, 3.2, 14);
    hood(10.6, 1.3, 3.9, 3.9, 1.2, 14, m.steel, { rib: m.frame, door: 0 });
    for (const z of [12.4, 15.6]) post(10.6, z, 1.3, 0.24);
    pyr(1.4, 0.9, 0.5, m.steel, 10.9, 1.05, 14);
    ring(1.95, 1.7, 0.2, m.yellow, 9.8, 3.2, 14);
    cyl(0.75, 0.75, 1.4, m.red, 10.6, 2.8, 16.6, { r: HZ });
    cyl(0.4, 0.6, 0.4, m.dark, 10.6, 2.8, 17.4, { r: HZ });
    for (const z of [16.1, 17.1]) post(10.6, z, 2.1, 0.18);
    tube(
      [
        [10.6, 2.8, 17.3],
        [9.5, 2.8, 17.3],
        [9.5, 0.5, 17.3],
      ],
      0.09,
      m.yellow,
    );
    valve(9.5, 1.7, 17.3, "y", 0.45, 0);
    // udara basah: kap masuk, siklon, kipas, cerobong
    const t = cyclone(2.1, 11.3, 0.75, 1.5);
    tube(
      [
        [-0.6, 5, 13.2],
        [-0.6, 5.7, 13.2],
        [-0.6, 5.7, 11],
        [0.2, 4.5, 11],
        [1.4, 4.5, 11],
      ],
      0.3,
      m.bright,
    );
    fan(4.6, 1.1, 11.3, 0.8);
    tube(
      [
        [2.1, t - 0.2, 11.3],
        [2.1, t + 0.3, 11.3],
        [3.6, t + 0.3, 11.3],
        [3.6, 1.1, 11.3],
        [4, 1.1, 11.3],
      ],
      0.25,
      m.bright,
    );
    cyl(0.3, 0.3, 5.2, m.steel, 4.6, 4.3, 10.85);
    cyl(0.34, 0.34, 0.3, m.red, 4.6, 6.8, 10.85);
    panel(8.8, 11.1);
  });

  // ---- 8. pengemasan karung ----
  st("kemas", 24, 14, 14, 9, () => {
    frame(18.3, 21.7, 12.3, 15.7, 4.4, m.blue, 0.3);
    cyl(1.9, 1.9, 1.9, m.steel, 20, 5.75, 14);
    cyl(1.9, 0.42, 1.5, m.steel, 20, 4.05, 14);
    cyl(0.5, 1.95, 0.5, m.bright, 20, 6.95, 14);
    for (const y of [4.85, 5.75, 6.65]) tor(1.93, 0.07, m.frame, 20, y, 14, { r: FLAT });
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2;
      box(0.5, 0.5, 0.3, m.frame, 20 + Math.cos(a) * 2.05, 4.65, 14 + Math.sin(a) * 2.05, {
        r: [0, -a, 0],
      });
    }
    box(0.9, 0.3, 0.9, m.red, 20, 3.25, 14);
    cyl(0.36, 0.36, 0.3, m.rubber, 20, 2.98, 14);
    motor(20.95, 3.3, 14, 0.4, PI);
    // timbangan, karung yang sedang diisi, ban rol keluar
    box(1.5, 0.9, 1.3, m.blue, 20, 0.62, 14);
    box(1.4, 0.14, 1.2, m.yellow, 20, 1.2, 14);
    for (const e of [-1, 1]) box(0.08, 0.7, 0.9, m.steel, 20 + e * 0.55, 1.6, 14);
    oneSack(GRAN, 20, 1.95, 14, [0, 0, PI / 2]);
    cyl(0.3, 0.16, 0.4, m.steel, 20, 2.7, 14);
    for (const z of [13.45, 14.55]) {
      box(2.4, 0.18, 0.08, m.frame, 21.95, 1.1, z);
      for (const x of [21, 22.9]) post(x, z, 1.1, 0.12);
    }
    for (let x = 20.9; x < 23.1; x += 0.27) cyl(0.08, 0.08, 1.05, m.bright, x, 1.13, 14, { r: HZ });
    oneSack(GRAN, 22, 1.34, 14, [0, 0, 0]);
    cyl(0.3, 0.3, 0.9, m.steel, 19.1, 7.2, 14.9);
    box(0.9, 0.9, 0.9, m.white, 19.1, 7.8, 14.9); // penyaring debu di atas corong
    ladder(20, 12.05, 0.16, 6.6, PI);
    panel(22.9, 10.7);
    gauge(20, 3.75, 14.95, 0.24);
    stack(
      [
        [24.4, 12.6],
        [26.7, 12.6],
        [29, 12.6],
        [24.4, 16],
        [26.7, 16],
        [29, 16],
      ],
      GRAN,
      granBags,
    );
  });

  // ---- 9. ketel uap pipa api dari gas panas kiln ----
  st("boiler", 30, 2, 9, 10, () => {
    const cy = 3.4;
    for (const z of [-0.3, 2.3]) box(7.4, 0.3, 0.35, m.frame, 30.2, 0.31, z);
    for (const x of [28.6, 32]) {
      box(0.6, 1.5, 3, m.red, x, 1.1, 1);
      box(1.1, 0.12, 3.3, m.dark, x, 0.5, 1);
    }
    cyl(2.2, 2.2, 5.6, m.white, 30.3, cy, 1, { r: HX });
    for (let x = 27.8; x < 33.2; x += 0.88) tor(2.21, 0.045, m.steel, x, cy, 1);
    // ruang gas masuk
    hood(26.9, 1.2, 6, 4.6, 0.8, 1, m.red, { rib: m.dark, door: 0 });
    for (const z of [-0.7, 2.7]) post(26.9, z, 0.9, 0.3);
    ring(2.45, 2, 0.2, m.dark, 27.6, cy, 1);
    flange(0.6, 26.25, 6.2, 1);
    box(0.12, 2.2, 1.8, m.steel, 26.25, 2.7, 1);
    for (const y of [2, 3.4]) for (const z of [0.2, 1.8]) box(0.2, 0.14, 0.36, m.dark, 26.2, y, z);
    // ruang asap belakang dengan pintu berbaut
    ring(2.4, 2, 0.2, m.dark, 33.1, cy, 1);
    cyl(2.2, 2.2, 0.7, m.red, 33.5, cy, 1, { r: HX });
    bolts(22, 2.02, 33.88, cy, 1, "x", 0.08);
    cyl(0.6, 0.6, 0.12, m.dark, 33.9, cy, 1, { r: HX });
    // kubah uap, katup utama, katup pengaman, lubang orang
    cyl(0.72, 0.72, 1.5, m.white, 30, 6, 1);
    dome(0.72, 0.35, m.white, 30, 6.75, 1);
    tor(0.73, 0.05, m.steel, 30, 5.75, 1, { r: FLAT });
    cyl(0.3, 0.3, 1.4, m.bright, 30, 7.6, 1);
    valve(30, 7.6, 1, "y", 1, 0);
    flange(0.58, 30, 8.35, 1, "y");
    for (const x of [31.4, 32.2]) {
      cyl(0.12, 0.12, 0.5, m.steel, x, 5.8, 1);
      cyl(0.2, 0.24, 0.75, m.brass, x, 6.35, 1);
      cyl(0.13, 0.13, 0.4, m.brass, x + 0.25, 6.2, 1, { r: HX });
      bar([x - 0.1, 6.75, 1], [x - 0.7, 6.9, 1], 0.04, m.dark);
    }
    cyl(0.55, 0.55, 0.3, m.red, 28.5, 5.65, 1);
    bolts(10, 0.46, 28.5, 5.85, 1, "y", 0.06);
    // gelas penduga dan pengukur tekanan
    for (const x of [29, 29.6]) {
      bar([x, 2.9, 3.35], [x, 4.5, 3.35], 0.07, m.bright);
      for (const y of [2.9, 4.5]) {
        bar([x, y, 2.9], [x, y, 3.4], 0.06, m.brass);
        valve(x, y, 3.35, "y", 0.25, 0);
      }
    }
    gauge(30.6, 4.6, 3.35, 0.34);
    bar([30.6, 4.6, 2.8], [30.6, 4.6, 3.3], 0.05, m.brass);
    // tangki air umpan dan pompa
    cyl(0.95, 0.95, 2.6, m.steel, 28, 2.6, 5.4, { r: HX });
    for (const e of [-1, 1])
      dome(0.95, 0.3, m.steel, 28 + e * 1.3, 2.6, 5.4, [0, 0, (-e * PI) / 2]);
    for (const x of [27.1, 28.9]) for (const z of [4.8, 6]) post(x, z, 2, 0.16);
    for (const x of [27.2, 28.8]) tor(0.97, 0.04, m.dark, x, 2.6, 5.4);
    pump(29.7, 6.2, PI / 2, m.teal);
    tube(
      [
        [28.9, 1.8, 5.9],
        [29.7, 1.4, 6.65],
      ],
      0.1,
      m.teal,
    );
    tube(
      [
        [29.7, 1.45, 6.65],
        [30.4, 1.45, 5.6],
        [30.4, 1.45, 4],
        [31, 2.4, 4],
        [31, 2.4, 3],
      ],
      0.1,
      m.teal,
    );
    valve(30.4, 1.45, 4.8, "z", 0.5);
    panel(33.7, 6.2, 0.0);
    // cerobong di belakang ketel: sambungan, tangga, cincin tali
    const sx = 33.5,
      sz = -2;
    bar([sx, 4.3, -0.9], [sx, 4.3, sz], 0.5, m.steel, 20);
    cyl(1.05, 1.05, 0.4, m.conc, sx, 0.36, sz);
    cyl(0.92, 1, 0.3, m.dark, sx, 0.7, sz);
    cyl(0.68, 0.82, 11.4, m.white, sx, 6.4, sz);
    for (const y of [3.2, 6.2, 9.2]) {
      cyl(0.94, 0.94, 0.14, m.steel, sx, y, sz, { seg: 28 });
      bolts(12, 0.86, sx, y + 0.08, sz, "y", 0.05);
    }
    cyl(0.7, 0.72, 1.2, m.red, sx, 11.4, sz);
    tor(0.7, 0.07, m.dark, sx, 12.1, sz, { r: FLAT });
    ladder(sx + 0.95, sz, 1, 11, PI / 2, 1);
    for (const [x, z] of [
      [29.5, -2.8],
      [34.3, 6.8],
    ])
      bar([sx, 9.3, sz], [x, 0.2, z], 0.025, m.dark, 4);
  });

  // ---- 11. pengolahan air limbah ----
  st("limbah", -13, 24, 18, 7, () => {
    [
      [-18, m.acid],
      [-13, m.water],
      [-8.6, m.water],
    ].forEach(([x, q], i) => {
      const w = i === 2 ? 3.6 : 4.4;
      for (const z of [21.6, 26.4]) box(w, 1.9, 0.25, m.conc, x, 1.1, z);
      for (const e of [-1, 1]) box(0.25, 1.9, 5, m.conc, x + e * (w / 2 - 0.1), 1.1, 24);
      box(w - 0.3, 0.1, 4.6, q, x, 1.65, 24, { ns: 1 });
      if (i < 2) {
        for (const z of [23.7, 24.3]) box(w, 0.2, 0.12, m.frame, x, 2.15, z);
        vmotor(x, 2.2, 24, 0.75);
        turn(x, 1.74, 24, "y", i ? 1.2 : 2.4, () => {
          for (let j = 0; j < 3; j++)
            box(
              1.4,
              0.06,
              0.28,
              m.bright,
              Math.cos(j * 2.09) * 0.75,
              0,
              -Math.sin(j * 2.09) * 0.75,
              { r: [0.3, j * 2.09, 0], ns: 1 },
            );
        });
      } else
        for (let j = 0; j < 7; j++)
          box(w - 0.3, 0.7, 0.06, m.steel, x, 1.6, 22.3 + j * 0.42, { r: [0.6, 0, 0] });
    });
    for (const x of [-15.5, -10.6]) {
      bar([x - 0.6, 1.3, 23], [x + 0.6, 1.3, 23], 0.2, m.bright);
    }
    rail(
      [
        [-20.2, 21.65],
        [-6.9, 21.65],
      ],
      2.05,
      1.4,
    );
    tube(
      [
        [-14, 0.9, 21.4],
        [-14, 2.4, 21.5],
        [-14, 2.4, 22.3],
      ],
      0.3,
      m.bright,
    );
    [
      [22.6, m.blue],
      [24.3, m.white],
    ].forEach(([z, q]) => {
      cyl(0.6, 0.6, 1.7, q, -21.2, 1, z);
      for (const y of [0.5, 1, 1.5]) tor(0.61, 0.04, q, -21.2, y, z, { r: FLAT });
      box(0.4, 0.4, 0.4, m.red, -21.2, 2.05, z);
      tube(
        [
          [-21, 2.05, z],
          [-20.4, 2.3, z],
          [-19.9, 2.3, z],
        ],
        0.06,
        m.teal,
      );
    });
    pump(-9.3, 27, 0, m.teal);
    tube(
      [
        [-9.75, 1.4, 27],
        [-9.75, 2.7, 27],
        [-5.2, 2.7, 27],
        [-5.2, 2.7, 26.2],
      ],
      0.1,
      m.teal,
    );
    // penyaring tekan lumpur
    for (const z of [21.9, 26]) for (const x of [-5.8, -4.6]) post(x, z, 2.6, 0.16);
    for (const x of [-5.8, -4.6]) box(0.12, 0.2, 4.4, m.bright, x, 2.6, 24);
    for (let i = 0; i < 13; i++)
      box(1.35, 1.35, 0.17, i % 2 ? m.white : m.teal, -5.2, 2.7, 22.7 + i * 0.215);
    for (const z of [22.3, 25.8]) box(1.5, 1.6, 0.25, m.blue, -5.2, 2.7, z);
    cyl(0.25, 0.25, 0.8, m.bright, -5.2, 2.7, 21.9, { r: HZ });
    cyl(0.05, 1.05, 1.2, m.sludge, -5.2, 0.75, 24, { seg: 18 });
  });

  // ---- D. debu biochar: saringan debu dan pencampur kompos ----
  st("debu", 30, -14, 10, 9, () => {
    for (const x of [27, 29.4]) for (const z of [-14.6, -12]) post(x, z, 3.2, 0.18);
    for (const z of [-14.6, -12]) {
      bar([27, 0.4, z], [29.4, 3, z], 0.05, m.frame);
      bar([29.4, 0.4, z], [27, 3, z], 0.05, m.frame);
    }
    pyr(2.5, 0.6, 1.4, m.steel, 28.2, 2.45, -13.3);
    box(2.6, 3.5, 2.7, m.white, 28.2, 4.9, -13.3);
    for (const y of [3.2, 4.3, 5.5, 6.6]) box(2.7, 0.1, 2.8, m.steel, 28.2, y, -13.3);
    for (const x of [27.55, 28.85]) {
      box(1.05, 2.1, 0.08, m.steel, x, 4.9, -11.92);
      box(0.1, 0.4, 0.12, m.dark, x + 0.35, 4.9, -11.86);
    }
    for (let i = 0; i < 6; i++) cyl(0.12, 0.12, 0.32, m.brass, 27.2 + i * 0.4, 6.8, -12.4);
    bar([27, 6.86, -12.1], [29.4, 6.86, -12.1], 0.1, m.teal);
    box(0.7, 0.4, 0.7, m.red, 28.2, 1.6, -13.3);
    motor(28.2, 1.6, -12.6, 0.42, PI / 2);
    ladder(29.75, -14, 0.16, 6.6, PI / 2);
    flange(0.58, 26.85, 6.1, -13.2);
    fan(27.6, 1.25, -16.9, 0.85);
    tube(
      [
        [28.2, 6.6, -14],
        [28.2, 7.3, -14],
        [28.2, 7.3, -15.6],
        [26.9, 7.3, -15.6],
        [26.9, 1.25, -16.2],
        [27, 1.25, -16.9],
      ],
      0.26,
      m.bright,
    );
    cyl(0.28, 0.28, 4, m.steel, 27.6, 4.1, -17.35);
    // pencampur berpita
    const mx = 33.2,
      mz = -13.3;
    add(new T.CylinderGeometry(1.05, 1.05, 4.2, 32, 1, true, -PI / 2, PI), m.steel2, mx, 2.3, mz, {
      r: HZ,
    });
    for (const e of [-1, 1]) {
      box(2.1, 0.5, 0.1, m.steel, mx, 2.5, mz + e * 2.1);
      cyl(1.05, 1.05, 0.1, m.steel, mx, 2.3, mz + e * 2.1, { r: HZ });
      box(0.1, 0.5, 4.2, m.steel, mx + e * 1.05, 2.55, mz);
      for (const q of [-1.6, 1.6]) post(mx + e * 0.8, mz + q, 1.8, 0.18);
    }
    box(1.95, 0.1, 4.1, m.comp, mx, 2.25, mz);
    turn(mx, 2.3, mz, "z", 1.6, () => {
      cyl(0.1, 0.1, 4.3, m.bright, 0, 0, 0, { r: HZ });
      for (let i = 0; i < 16; i++) {
        const a = i * 0.8;
        box(0.14, 0.75, 0.22, m.bright, Math.cos(a) * 0.5, Math.sin(a) * 0.5, -1.8 + i * 0.24, {
          r: [0, 0, a - PI / 2],
        });
      }
    });
    box(0.8, 0.8, 0.7, m.yellow, mx, 2.3, mz + 2.55);
    motor(mx, 2.3, mz + 3.4, 0.7, PI / 2);
    box(1, 1.5, 0.9, m.frame, mx, 0.9, mz + 2.9);
    // bak kompos
    box(4.2, 1.8, 0.3, m.conc, 31.9, 1, -18.2);
    for (const x of [29.9, 33.9]) box(0.3, 1.8, 2, m.conc, x, 1, -17.2);
    mound(m.comp, 31.9, -17, 1.6, 1.7);
  });

  // ban berjalan: rangka, sabuk, rol, kaki dan motor. P = titik lintasan
  const belts = new T.Group();
  scene.add(belts);
  function belt(P) {
    grp = belts;
    P = P.map((p) => new T.Vector3(...p));
    P.slice(1).forEach((b, i) => {
      const a = P[i],
        l = a.distanceTo(b),
        g = new T.Group();
      g.position.lerpVectors(a, b, 0.5);
      g.position.y -= 0.3;
      belts.add(g);
      g.lookAt(b.x, b.y - 0.3, b.z);
      within(g, () => {
        box(1.16, 0.06, l, m.belt, 0, 0.08, 0);
        box(1.1, 0.04, l, m.rubber, 0, -0.3, 0);
        for (const e of [-1, 1]) {
          box(0.09, 0.34, l + 0.1, m.frame, e * 0.68, -0.04, 0);
          box(0.05, 0.12, l, m.yellow, e * 0.68, 0.19, 0);
        }
        for (let z = -l / 2 + 0.4; z < l / 2; z += 1) {
          cyl(0.09, 0.09, 1.3, m.bright, 0, -0.02, z, { r: HX, seg: 8 });
          if (((z * 10) | 0) % 2) cyl(0.07, 0.07, 1.3, m.bright, 0, -0.38, z, { r: HX, seg: 8 });
        }
        if (!i) cyl(0.24, 0.24, 1.24, m.dark, 0, -0.1, -l / 2, { r: HX });
        if (i === P.length - 2) {
          cyl(0.26, 0.26, 1.24, m.dark, 0, -0.1, l / 2, { r: HX });
          motor(1.35, -0.1, l / 2 - 0.1, 0.5, PI);
          box(0.3, 0.5, 0.5, m.yellow, 0.85, -0.1, l / 2 - 0.1);
        }
      });
      const n = Math.max(1, Math.floor(l / 3.6)),
        dx = b.x - a.x,
        dz = b.z - a.z,
        q = Math.hypot(dx, dz),
        sx = (-dz / q) * 0.68,
        sz = (dx / q) * 0.68;
      for (let k = 0; k < n; k++) {
        const f = (k + 0.5) / n,
          x = a.x + dx * f,
          z = a.z + dz * f,
          y = a.y + (b.y - a.y) * f - 0.5;
        if (y < 0.35) continue;
        for (const e of [-1, 1]) {
          bar(
            [x + sx * e * 1.25, 0, z + sz * e * 1.25],
            [x + sx * e, y, z + sz * e],
            0.09,
            m.frame,
          );
          box(0.4, 0.08, 0.4, m.frame, x + sx * e * 1.25, 0.05, z + sz * e * 1.25);
        }
        if (y > 1.8) {
          bar([x + sx * 1.2, 0.4, z + sz * 1.2], [x - sx, y - 0.2, z - sz], 0.045, m.frame);
          bar([x - sx * 1.2, 0.4, z - sz * 1.2], [x + sx, y - 0.2, z + sz], 0.045, m.frame);
        }
      }
    });
  }
  // sambungan pipa dan tiang penyangga
  function pipe(P, rack) {
    grp = belts;
    P = P.map((p) => new T.Vector3(...p));
    let s = P[0];
    const r = 0.36;
    for (let i = 1; i < P.length; i++) {
      const k = i < P.length - 1 ? siku(P[i - 1], P[i], P[i + 1], r, 0.95) : null,
        e = k ? k.s : P[i],
        d = e.clone().sub(s),
        l = d.length();
      d.normalize();
      const n = Math.floor(l / 4.2);
      for (let q = 1; q <= n; q++) flensa(s.clone().addScaledVector(d, (l * q) / (n + 1)), d, r);
      if (i === 1) flensa(s.clone().addScaledVector(d, 0.12), d, r);
      if (i === P.length - 1) flensa(e.clone().addScaledVector(d, -0.12), d, r);
      if (k) {
        flensa(k.s, k.d1, r);
        flensa(k.e, k.d2, r);
        s = k.e;
      }
    }
    (rack || []).forEach(([x, y, z]) => {
      post(x, z, y - 0.5, 0.28, m.frame, 0.02);
      box(0.3, 0.16, 1.7, m.frame, x, y - 0.46, z);
      for (const e of [-1, 1]) bar([x, y - 1.4, z], [x, y - 0.5, z + e * 0.75], 0.06, m.frame);
      add(new T.TorusGeometry(0.42, 0.06, 6, 18), m.dark, x, y, z, { r: [0, PI / 2, 0] });
    });
  }
  // perlengkapan pada pipa utama: katup, sambungan ekspansi, pengukur, pembuang air
  function perlengkapan() {
    grp = belts;
    const X = new T.Vector3(1, 0, 0),
      U = new T.Vector3(0, 1, 0),
      v = (x, y, z) => new T.Vector3(x, y, z);
    // jalur uap: katup utama, pengukur, pembuang air kondensat, sambungan ekspansi, katup pengatur
    valve(27.4, 9.6, -3.4, "x", 1.45);
    bar([22, 9.6, -3.4], [22, 10.5, -3.4], 0.06, m.brass);
    gauge(22, 10.75, -3.4, 0.36);
    bar([17.3, 9.6, -3.4], [17.3, 8.5, -3.4], 0.16, m.bright);
    cyl(0.22, 0.22, 0.12, m.steel, 17.3, 8.45, -3.4);
    tube(
      [
        [17.3, 8.75, -3.3],
        [17.3, 8.75, -2.9],
        [17.3, 7.7, -2.9],
      ],
      0.07,
      m.bright,
    );
    valve(17.3, 8.2, -2.9, "y", 0.3, 0);
    cyl(0.17, 0.17, 0.3, m.brass, 17.3, 7.75, -2.9);
    lipat(v(8.6, 9.6, -3.4), X, 0.36, 8);
    cyl(0.44, 0.44, 0.6, m.blue, 1, 9.6, -3.4, { r: HX });
    for (const e of [-1, 1]) cyl(0.55, 0.55, 0.1, m.steel, 1 + e * 0.34, 9.6, -3.4, { r: HX });
    bar([1, 9.9, -3.4], [1, 10.6, -3.4], 0.09, m.bright);
    for (const e of [-1, 1])
      bar([1 + e * 0.2, 9.95, -3.4], [1 + e * 0.2, 10.55, -3.4], 0.045, m.dark);
    cyl(0.5, 0.5, 0.16, m.red, 1, 10.65, -3.4);
    dome(0.48, 0.32, m.red, 1, 10.72, -3.4);
    box(0.3, 0.36, 0.3, m.dark, 1.45, 10.15, -3.4);
    bar([-2, 7.9, -3.4], [-1.3, 7.9, -3.4], 0.05, m.brass);
    gauge(-1.2, 7.9, -3.3, 0.3);
    // jalur gas panas: sambungan ekspansi dan pelat pengatur
    lipat(v(24.9, 6.2, 1), X, 0.36, 7);
    cyl(0.46, 0.46, 0.26, m.dark, 22.9, 6.2, 1, { r: HX });
    bar([22.9, 6.2, 1.3], [22.9, 6.2, 1.75], 0.06, m.bright);
    bar([22.9, 6.2, 1.7], [23.4, 6.75, 1.7], 0.06, m.red);
    bar([26, 6.5, 1], [26, 7.1, 1], 0.05, m.brass);
    gauge(26, 7.3, 1.05, 0.26);
    // jalur air limbah: katup dan pengukur aliran
    valve(-14, 0.9, 18, "z", 1.35);
    cyl(0.46, 0.46, 0.7, m.blue, -14, 0.9, 19.9, { r: HZ });
    for (const e of [-1, 1]) cyl(0.55, 0.55, 0.1, m.steel, -14, 0.9, 19.9 + e * 0.4, { r: HZ });
    box(0.5, 0.4, 0.4, m.white, -14, 1.65, 19.9);
    for (const z of [17.1, 20.8]) {
      box(1, 0.12, 0.3, m.frame, -14, 0.42, z);
      for (const e of [-1, 1]) post(-14 + e * 0.4, z, 0.45, 0.12, m.frame, 0.02);
    }
    // saluran debu: pelat pengatur dan tiang
    cyl(0.46, 0.46, 0.26, m.dark, 24.7, 4.1, -13.2);
    bar([24.7, 4.1, -12.9], [24.7, 4.1, -12.4], 0.06, m.bright);
    bar([24.7, 4.1, -12.45], [25.2, 4.55, -12.45], 0.06, m.red);
    post(24.7, -13.2, 1.8, 0.2, m.frame, 0.02);
    box(0.5, 0.1, 0.5, m.frame, 24.7, 1.85, -13.2);
  }
  // ---- kendaraan: truk kontainer, truk bak terbuka, forklift ----
  const yard = new T.Group();
  scene.add(yard);
  const gerak = (f) => {
    grp = yard;
    const g = new T.Group();
    g.userData.dyn = 1;
    within(g, f);
    return g;
  };
  const redup = new T.MeshBasicMaterial({
    color: 0x1c1206,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  }); // bayangan sederhana di bawah kendaraan
  const aspal = M(0x78838f, {
    roughness: 0.95,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  function jalan(x0, x1, z, w) {
    grp = yard;
    box(x1 - x0, 0.06, w, aspal, (x0 + x1) / 2, 0.03, z, { ns: 1 });
    for (const e of [-1, 1])
      box(x1 - x0, 0.02, 0.12, m.bag, (x0 + x1) / 2, 0.07, z + e * (w / 2 - 0.3), { ns: 1 });
  }
  const roda = (x, z, r = 0.72) => {
    cyl(r, r, 0.5, m.rubber, x, r, z, { r: HZ, seg: 26 });
    cyl(r * 0.55, r * 0.55, 0.54, m.bright, x, r, z, { r: HZ, seg: 16 });
    cyl(r * 0.2, r * 0.2, 0.6, m.dark, x, r, z, { r: HZ });
  };
  // kabin menghadap +x, ujung depan di x0+3
  function kabin(x0, mat) {
    box(2.9, 2.5, 3.3, mat, x0 + 1.5, 2.75, 0);
    box(2.3, 0.9, 3.1, mat, x0 + 1.25, 4.4, 0);
    box(0.08, 1.15, 2.9, m.dark, x0 + 2.93, 3.35, 0);
    for (const e of [-1, 1]) {
      box(1.3, 1, 0.06, m.dark, x0 + 1.9, 3.35, e * 1.66);
      box(0.12, 1.9, 0.06, m.steel, x0 + 1.1, 2.75, e * 1.66);
      box(0.08, 0.8, 0.3, m.dark, x0 + 2.8, 3.4, e * 2);
      box(0.06, 0.34, 0.6, m.bag, x0 + 2.97, 1.95, e * 1.15);
      box(1, 0.16, 0.4, m.frame, x0 + 1.9, 0.95, e * 1.6);
    }
    box(0.1, 0.7, 1.5, m.frame, x0 + 2.96, 2.15, 0);
    box(0.3, 0.45, 3.4, m.frame, x0 + 2.95, 1.2, 0);
    cyl(0.14, 0.14, 2.6, m.bright, x0 - 0.15, 4, 1.4);
  }
  const sasis = (x0, x1) => {
    for (const e of [-1, 1]) box(x1 - x0, 0.4, 0.3, m.frame, (x0 + x1) / 2, 1.35, e * 0.75);
  };
  // muatan satu palet: 40 karung
  const muatan = (geo) => {
    const im = new T.InstancedMesh(geo, sackMat, 40),
      q = new T.Object3D();
    let k = 0;
    for (let l = 0; l < 8; l++) {
      const f = l % 2 ? -1 : 1;
      for (let i = 0; i < 5; i++) {
        const a = i < 3;
        q.position.set(
          f * (a ? -0.37 : 0.65),
          0.46 + TH * (l + 0.42),
          a ? (i - 1) * 0.68 : i - 3.5,
        );
        q.rotation.set(0, a ? 0 : PI / 2, 0);
        q.scale.set(a ? 1 : 0.78, 1, a ? 0.95 : 1);
        q.updateMatrix();
        im.setMatrixAt(k++, q.matrix);
      }
    }
    const g = new T.Group();
    g.userData.dyn = 1;
    within(g, () => {
      pallet(0, 0, 2.05, 2);
      grp.add(im);
    });
    im.frustumCulled = false;
    return g;
  };
  jalan(8, 130, 25.7, 5.2);
  jalan(-130, -24.3, 24.5, 5);
  jalan(-130, -33.6, -13.65, 6);
  // tanjakan ke pintu kontainer
  {
    grp = yard;
    const l = Math.hypot(5.2, 1.75),
      a = Math.atan2(1.75, 5.2);
    box(l, 0.14, 2.9, m.steel, 16, 0.93, 25.7, { r: [0, 0, a] });
    for (const e of [-1, 1]) {
      box(l, 0.3, 0.1, m.yellow, 16, 1.08, 25.7 + e * 1.45, { r: [0, 0, a] });
      bar([18.2, 0, 25.7 + e * 1.2], [18.2, 1.65, 25.7 + e * 1.2], 0.1, m.frame);
    }
    for (let i = 0; i < 12; i++) {
      const f = (i + 0.5) / 12;
      box(0.06, 0.05, 2.7, m.frame, 13.4 + f * 5.2, 0.1 + f * 1.75, 25.7, { r: [0, 0, a] });
    }
  }
  const kontainer = gerak(() => {
    sasis(-6.8, 7);
    box(10, 0.2, 3.8, m.frame, -1.8, 1.7, 0);
    for (const e of [-1, 1]) {
      box(10, 3.7, 0.1, m.teal, -1.8, 3.65, e * 1.88);
      for (let x = -6.5; x < 3.1; x += 0.42) box(0.2, 3.4, 0.08, m.teal, x, 3.65, e * 1.95);
      for (const y of [1.85, 5.5]) box(10.1, 0.2, 0.16, m.teal, -1.8, y, e * 1.92);
      for (const x of [-6.8, 3.2]) box(0.2, 3.8, 0.2, m.frame, x, 3.65, e * 1.9);
      box(3.6, 0.9, 0.03, m.bag, -1.8, 3.9, e * 2);
    }
    box(10, 0.1, 3.8, m.teal, -1.8, 5.5, 0);
    for (let x = -6.4; x < 3.1; x += 0.6) box(0.24, 0.06, 3.5, m.teal, x, 5.57, 0);
    box(0.1, 3.7, 3.7, m.teal, 3.2, 3.65, 0);
    for (const x of [-5.6, -4.1]) for (const e of [-1, 1]) roda(x, e * 1.5);
    for (const e of [-1, 1]) roda(5.6, e * 1.45);
    for (const e of [-1, 1]) box(3.6, 0.7, 0.08, m.frame, -0.4, 1.1, e * 1.7);
    kabin(3.9, m.white);
    box(18, 0.01, 4.4, redup, 1, 0.08, -0.8, { ns: 1 });
  });
  const pintu = [-1, 1].map((e) => {
    let d;
    within(kontainer, () => {
      d = new T.Group();
      d.position.set(-6.85, 3.65, e * 1.9);
      d.userData.dyn = 1;
      within(d, () => {
        box(0.1, 3.6, 1.88, m.teal, 0, 0, -e * 0.94);
        for (const q of [0.5, 1.4])
          bar([-0.09, -1.7, -e * q], [-0.09, 1.7, -e * q], 0.05, m.bright);
      });
    });
    return { d, e };
  });
  const bak = gerak(() => {
    sasis(-5, 6);
    box(7.8, 0.2, 3.5, m.frame, -1.2, 1.7, 0);
    for (let i = 0; i < 9; i++) box(0.8, 0.05, 3.3, m.shell, -4.7 + i * 0.87, 1.82, 0);
    box(7.8, 0.85, 0.1, m.blue, -1.2, 2.25, -1.72);
    box(0.1, 0.85, 3.5, m.blue, -5.1, 2.25, 0);
    box(0.14, 1.6, 3.5, m.blue, 2.72, 2.6, 0);
    box(7.8, 0.1, 0.85, m.blue, -1.2, 1.35, 1.8, { r: [PI / 2 - 0.12, 0, 0] });
    for (let x = -4.6; x < 2.6; x += 1.2) {
      box(0.1, 0.8, 0.08, m.steel, x, 2.25, -1.8);
      box(0.1, 0.8, 0.08, m.steel, x, 1.35, 1.88);
    }
    for (const e of [-1, 1]) {
      roda(-3.4, e * 1.4);
      roda(4.5, e * 1.4);
    }
    kabin(2.95, m.yellow);
    box(12.4, 0.01, 4, redup, -0.2, 0.08, 0.8, { ns: 1 });
  });
  const petak = [-3.4, -0.6].map((x) => {
    let g;
    within(bak, () => {
      g = muatan(POW);
      g.position.set(x, 1.65, 0.4);
    });
    return g;
  });
  // truk jungkit pemasok biochar: bak berengsel di ujung belakang, pintu belakang, silinder pengangkat, muatan
  const curah = {};
  curah.g = gerak(() => {
    const g2 = (o, x, y, f) => {
      const g = new T.Group();
      g.position.set(x, y, 0);
      g.userData.dyn = 1;
      curah[o] = g;
      return within(g, f);
    };
    sasis(-4.9, 6);
    for (const e of [-1, 1]) {
      roda(-3.6, e * 1.4);
      roda(-1.9, e * 1.4);
      roda(4.5, e * 1.4);
      box(1.5, 0.6, 0.08, m.frame, 1.2, 1.1, e * 1.5);
    }
    kabin(2.95, m.teal);
    box(11.6, 0.01, 4, redup, 0.4, 0.19, 0.8, { ns: 1 });
    g2("bak", -5, 1.8, () => {
      box(7.7, 0.16, 3.4, m.frame, 3.85, 0, 0);
      for (const e of [-1, 1]) {
        box(7.7, 1.5, 0.1, m.red, 3.85, 0.8, e * 1.7);
        box(7.8, 0.14, 0.2, m.red, 3.85, 1.58, e * 1.72);
        for (let x = 0.3; x < 7.6; x += 1.2) box(0.14, 1.5, 0.1, m.frame, x, 0.8, e * 1.78);
      }
      box(0.12, 2, 3.5, m.red, 7.7, 1, 0);
      box(1.1, 0.1, 3.5, m.red, 8.1, 2, 0);
      for (const e of [-1, 1]) box(0.1, 1.9, 0.12, m.frame, 7.8, 1, e * 1);
      g2("pintu", 0, 1.6, () => {
        box(0.1, 1.55, 3.4, m.red, 0, -0.8, 0);
        for (const z of [-1.2, 0, 1.2]) box(0.1, 1.4, 0.12, m.frame, -0.08, -0.8, z);
        cyl(0.08, 0.08, 3.6, m.steel, 0, 0, 0, { r: HZ });
      });
      g2("isi", 0.1, 0.08, () => {
        const g = new T.PlaneGeometry(7.4, 3.24, 60, 28),
          p = g.attributes.position,
          H = (x, z) =>
            0.95 +
            0.75 * Math.max(0, 1 - (x / 3.7) ** 2) * Math.max(0, 1 - (z / 1.62) ** 2) +
            0.05 * Math.sin(x * 3 + z * 2) * Math.sin(z * 5 - x);
        g.rotateX(-PI / 2);
        for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
        g.computeVertexNormals();
        const l = [[g, new T.Matrix4()]],
          o = new T.Object3D(),
          q = (i, n) => {
            const v = Math.sin(i * n + 2) * 43758.5453;
            return v - Math.floor(v) - 0.5;
          };
        for (let i = 0; i < 500; i++) {
          const x = q(i, 12.9898) * 7.1,
            z = q(i, 78.233) * 3;
          o.position.set(x, H(x, z), z);
          o.rotation.set(i, i * 2, 0);
          o.scale.setScalar(0.06 + ((i * 0.382) % 1) * 0.06);
          o.updateMatrix();
          l.push([new T.IcosahedronGeometry(1), o.matrix.clone()]);
        }
        add(fuse(l), m.black, 3.7, 0, 0);
        add(new T.PlaneGeometry(3.24, 1), m.black, 7.4, 0.5, 0, { r: [0, PI / 2, 0] });
      });
    });
    g2("silinder", 1.9, 1.05, () => {
      cyl(0.17, 0.17, 0.75, m.yellow, 0, 0.37, 0);
      g2("batang", 0, 0, () => cyl(0.1, 0.1, 1, m.bright, 0, 0.5, 0));
    });
  });
  curah.hujan = new T.InstancedMesh(new T.IcosahedronGeometry(0.11), m.black, 700);
  curah.hujan.frustumCulled = false;
  curah.hujan.visible = false;
  scene.add(curah.hujan);
  const garpu = (geo) => {
    let naik, isi;
    const g = gerak(() => {
      box(1.9, 0.8, 1.5, m.yellow, -0.3, 0.85, 0);
      box(0.7, 1.1, 1.5, m.dark, -1.1, 1.15, 0);
      box(0.7, 0.2, 0.8, m.dark, -0.35, 1.4, 0);
      box(0.18, 0.8, 0.8, m.dark, -0.72, 1.8, 0);
      for (const x of [-0.95, 0.6])
        for (const e of [-1, 1]) bar([x, 1.2, e * 0.68], [x * 0.8, 3.1, e * 0.62], 0.06, m.dark);
      box(1.7, 0.1, 1.5, m.dark, -0.12, 3.12, 0);
      bar([0.35, 1.3, 0], [0.1, 1.95, 0], 0.04, m.dark);
      add(new T.TorusGeometry(0.24, 0.035, 6, 16), m.dark, 0.08, 1.97, 0, { r: [PI / 2, 0.4, 0] });
      for (const e of [-1, 1]) {
        box(0.16, 3.2, 0.14, m.frame, 1, 1.75, e * 0.5);
        roda(0.62, e * 0.72, 0.42);
        roda(-0.95, e * 0.7, 0.36);
      }
      box(0.12, 0.14, 1.1, m.frame, 1, 3.3, 0);
      cyl(0.09, 0.09, 0.2, m.hot, -0.6, 3.26, 0);
      box(3.4, 0.01, 2, redup, 0.4, 0.18, -0.3, { ns: 1 });
      naik = new T.Group();
      naik.userData.dyn = 1;
      within(naik, () => {
        box(0.1, 0.9, 1.3, m.dark, 1.14, 0.75, 0);
        for (const e of [-1, 1]) box(2, 0.08, 0.2, m.dark, 2.15, 0.33, e * 0.42);
        isi = muatan(geo);
        isi.position.set(2.3, 0.02, 0);
        isi.visible = false;
      });
    });
    return { g, naik, isi };
  };
  const fGran = garpu(GRAN),
    fPow = garpu(POW);
  bake(yard);
  yard.traverse((e) => {
    if (e.material === aspal) e.renderOrder = -1;
    if (e.isMesh && e.material !== aspal) {
      let q = e;
      while (q && q.parent !== yard) q = q.parent;
      if (q !== e) e.castShadow = false;
    }
  });
  const kendaraan = { curah, kontainer, pintu, bak, petak, fGran, fPow };
  return {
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
    selesai: () => {
      perlengkapan();
      bake(belts);
    },
  };
}
