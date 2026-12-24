// Pengiriman: truk dan forklift bergerak berulang. Jumlah ton yang diambil ditentukan app.js lewat ambil(jenis, sisaRit).
const PI = Math.PI;
const PARKIR = [
  { x: 25.8, z: 25.7, ry: 0, luar: 75 },
  { x: -28.9, z: 24.5, ry: PI, luar: -75 },
];
// Letak palet harus sama dengan tumpukan di alat.js
const RAK = [
  { x: [24.4, 26.7, 29], z: [12.6, 16] },
  { x: [-34, -31.8], z: [15] },
];
const LAJU = 11; // satuan gambar per detik

const PASOK = { x: -37.9, z: -13.65, luar: -78, miring: 0.82, muat: 12 }; // truk jungkit; muat = ton terbanyak per rit pada gambar bak

// Truk jungkit pengisi bak. Stok tetap dihitung model; di sini hanya waktu masuknya ke gambar bak yang mengikuti tuangan.
function buatPasok({ g, bak, pintu, isi, silinder, batang, hujan }, permukaan) {
  const LAMA = { naik: 2, tuang: 3.4, turun: 1.8, jeda: 1 };
  let fase, w, u, v, a, kini, baru, lalu, jam;
  const acak = (i, n) => {
    const q = Math.sin(i * n + 1) * 43758.5453;
    return q - Math.floor(q);
  };
  const letak = () => {
    g.position.set(PASOK.luar + (PASOK.x - PASOK.luar) * u, 0, PASOK.z);
    g.rotation.y = PI;
  };
  const halus = (k) => k * k * (3 - 2 * k);
  function miring(k) {
    // 0 rata, 1 terangkat penuh
    a = PASOK.miring * k;
    bak.rotation.z = a;
    pintu.rotation.z = -a - 0.35 * Math.min(1, k * 3);
    const dx = -5 + 6.4 * Math.cos(a) + 0.1 * Math.sin(a) - 1.9,
      dy = 1.8 + 6.4 * Math.sin(a) - 0.1 * Math.cos(a) - 1.05;
    silinder.rotation.z = Math.atan2(-dx, dy);
    batang.scale.y = Math.hypot(dx, dy);
  }
  function muatan(k) {
    isi.visible = k > 0.01;
    isi.scale.set(Math.max(0.01, Math.min(1, k * 1.25)), Math.max(0.01, Math.min(1, 0.25 + k)), 1);
  }
  function curahan() {
    // butiran jatuh dari bibir bak truk ke permukaan biochar
    const m = hujan.instanceMatrix.array,
      y0 = 1.75,
      y1 = permukaan(),
      T = Math.sqrt((y0 - y1) / 5) + 0.12,
      mulai = 0.05,
      akhir = LAMA.tuang - 0.3;
    let ada = false;
    for (let i = 0; i < hujan.count; i++) {
      const t = (jam + acak(i, 12.9898) * T) % T,
        e = w - t,
        on = fase === "tuang" ? e > mulai && e < akhir : fase === "turun" && e + LAMA.tuang < akhir,
        k = on ? 0.6 + acak(i, 3.17) * 0.8 : 0,
        o = i * 16;
      m[o] = m[o + 5] = m[o + 10] = k;
      m[o + 15] = 1;
      if (on) ada = true;
      m[o + 12] = -33 + t * (1.5 + acak(i, 7.7) * 1.3);
      m[o + 13] = y0 - 5 * t * t + acak(i, 5.3) * 0.35 * (1 - t / T);
      m[o + 14] = PASOK.z + (acak(i, 78.233) - 0.5) * (2.9 + t * 0.8);
    }
    hujan.visible = ada;
    hujan.instanceMatrix.needsUpdate = true;
  }
  const ganti = (f) => {
    fase = f;
    w = 0;
  };
  function ulang() {
    fase = "tunggu";
    w = v = kini = baru = lalu = jam = 0;
    u = 1;
    letak();
    miring(0);
    muatan(1);
    hujan.visible = false;
  }
  function maju(dt, masuk) {
    baru = fase === "tuang" ? 0 : Math.min(PASOK.muat, baru + Math.max(0, masuk - lalu));
    const jalan = masuk > lalu;
    lalu = masuk;
    w += dt;
    jam += dt;
    const k = Math.min(1, w / (LAMA[fase] || 1));
    if (fase === "tunggu") {
      if (jalan) ganti("naik");
    } else if (fase === "naik") {
      miring(halus(k));
      if (k >= 1) {
        ganti("tuang");
        kini = baru;
        baru = 0;
      }
    } else if (fase === "tuang") {
      muatan(1 - k);
      if (k >= 1) {
        ganti("turun");
        kini = 0;
      }
    } else if (fase === "turun") {
      miring(1 - halus(k));
      if (k >= 1) {
        ganti("pergi");
        v = 0;
      }
    } else if (fase === "pergi") {
      v = Math.min(1, v + dt * 0.6);
      u = Math.max(0, u - dt * v * 0.5);
      letak();
      if (!u) {
        muatan(1);
        ganti("jeda");
      }
    } else if (fase === "jeda") {
      if (k >= 1 && jalan) ganti("datang");
    } else {
      u = Math.min(1, u + dt * Math.max(0.06, Math.min(0.5, (1 - u) * 1.4)));
      letak();
      if (u >= 1) ganti("tunggu");
    }
    if (fase === "tuang" || fase === "turun") curahan();
    else hujan.visible = false;
  }
  // ton yang sudah dihitung model tetapi belum dituang
  return {
    maju,
    ulang,
    tertunda: () => baru + (fase === "tuang" ? kini * (1 - Math.min(1, w / LAMA.tuang)) : 0),
    fase: () => fase,
  };
}

export function buatKirim(
  { curah, kontainer, pintu, bak, petak, fGran, fPow },
  stok,
  ambil,
  permukaan,
) {
  const pasok = buatPasok(curah, permukaan);
  const jalur = [
    { truk: kontainer, f: fGran, rit: 4, diam: [11.5, 19.8, 0] },
    { truk: bak, f: fPow, rit: 2, diam: [-28.6, 19.6, PI / 2] },
  ].map((o, i) => ({ ...o, i, ...PARKIR[i] }));

  // pose: [x, y, z, arah, tinggi garpu, aksi]. Arah 0 menghadap +x, PI/2 menghadap -z
  function rute(j) {
    const r = RAK[j.i],
      n = r.x.length * r.z.length,
      k = Math.max(1, Math.min(2 * n, Math.ceil(stok(j.i)))) - 1,
      atas = k >= n,
      px = r.x[k % r.x.length];
    const pz = (atas ? r.z[r.z.length - 1] : r.z[Math.floor(k / r.x.length)]) + 2.3,
      h = atas ? 2.28 : 0,
      ke = j.rit - j.sisa;
    if (j.i) {
      const dx = [-25.5, -28.3][ke];
      return [
        [px, 0, 19.6, PI / 2, h],
        [px, 0, pz, PI / 2, h, "ambil"],
        [px, 0, 19.6, PI / 2, h],
        [dx, 0, 19.6, -PI / 2, 1.75],
        [dx, 0, 21.75, -PI / 2, 1.75, "taruh"],
        [dx, 0, 19.6, -PI / 2, 1.75],
      ];
    }
    const dalam = 24.5 - ke * 1.3;
    return [
      [px, 0, 19.8, PI / 2, h],
      [px, 0, pz, PI / 2, h, "ambil"],
      [px, 0, 19.8, PI / 2, h],
      [px - 2.5, 0, 19.8, PI, 0.2],
      [12, 0, 19.8, PI, 0.2],
      [9.6, 0, 22.8, 1.5 * PI, 0.2],
      [11.2, 0, 25.7, 2 * PI, 0.2],
      [13.4, 0.05, 25.7, 2 * PI, 0.2],
      [18.7, 1.8, 25.7, 2 * PI, 0.2],
      [dalam, 1.8, 25.7, 2 * PI, 0.2, "taruh"],
      [18.7, 1.8, 25.7, 2 * PI, 0],
      [13.4, 0.05, 25.7, 2 * PI, 0],
      [10.6, 0, 23, 1.75 * PI, 0],
      [12, 0, 19.8, 2 * PI, 0],
    ];
  }
  const taruh = (j) => {
    const [x, y, z, a, h] = j.p;
    j.f.g.position.set(x, y, z);
    j.f.g.rotation.set(0, a, j.miring || 0);
    j.f.naik.position.y = h;
  };
  function ulang() {
    pasok.ulang();
    for (const j of jalur) {
      j.fase = "tunggu";
      j.sisa = j.rit;
      j.u = 1;
      j.r = [];
      j.p = [j.diam[0], 0, j.diam[1], j.diam[2], 0];
      j.f.isi.visible = false;
      truk(j, 1);
      taruh(j);
    }
    petak.forEach((g) => {
      g.visible = false;
    });
  }
  // u = 1 terparkir, 0 di luar layar
  function truk(j, u) {
    j.truk.position.set(j.luar + (j.x - j.luar) * u, 0, j.z);
    j.truk.rotation.y = j.ry;
    if (!j.i)
      pintu.forEach(({ d, e }) => {
        d.rotation.y = e * Math.min(1, Math.max(0, (u - 0.9) * 10)) * 1.5 * PI * 0.98;
      });
  }
  function gerak(j, dt) {
    while (dt > 0 && j.r.length) {
      const t = j.r[0],
        p = j.p;
      if (!j.d) {
        j.d = Math.max(
          0.12,
          Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]) / LAJU,
          Math.abs(t[3] - p[3]) / 4.5,
          Math.abs(t[4] - p[4]) / 5,
        );
        j.a = p.slice();
        j.w = 0;
      }
      const s = Math.min(dt, j.d - j.w);
      j.w += s;
      dt -= s;
      const k = j.w / j.d;
      j.p = j.a.map((v, i) => v + (t[i] - v) * k);
      j.miring = t[1] !== j.a[1] ? 0.325 : 0;
      if (j.w >= j.d - 1e-9) {
        j.d = 0;
        j.miring = 0;
        j.r.shift();
        if (t[5] === "ambil") j.f.isi.visible = ambil(j.i, j.sisa) > 0;
        if (t[5] === "taruh") {
          if (j.i && j.f.isi.visible) petak[j.rit - j.sisa].visible = true;
          j.f.isi.visible = false;
          j.sisa--;
        }
      }
    }
    taruh(j);
  }
  function maju(dt, masuk = 0) {
    pasok.maju(dt, masuk);
    for (const j of jalur) {
      if (j.fase === "tunggu" && stok(j.i) >= j.rit) j.fase = "muat";
      if (j.fase === "muat") {
        gerak(j, dt);
        if (!j.r.length) {
          j.p[3] = Math.atan2(Math.sin(j.p[3]), Math.cos(j.p[3]));
          if (j.sisa > 0) {
            if (stok(j.i) >= 1) j.r = rute(j);
          } else {
            j.fase = "pergi";
            j.u = 1;
            j.r = [[j.diam[0], 0, j.diam[1], j.diam[2], 0]];
          }
        }
      } else if (j.fase === "pergi") {
        gerak(j, dt);
        j.v = Math.min(1, (j.v || 0) + dt * 0.6);
        j.u -= dt * j.v * 0.45;
        truk(j, Math.max(0, j.u));
        if (j.u <= 0) {
          j.fase = "datang";
          j.u = 0;
          j.v = 0;
          j.sisa = j.rit;
          if (j.i)
            petak.forEach((g) => {
              g.visible = false;
            });
        }
      } else if (j.fase === "datang") {
        gerak(j, dt);
        j.u = Math.min(1, j.u + dt * Math.max(0.06, Math.min(0.45, (1 - j.u) * 1.4)));
        truk(j, j.u);
        if (j.u >= 1) j.fase = "tunggu";
      }
    }
  }
  ulang();
  return { maju, ulang, jalur, pasok };
}
