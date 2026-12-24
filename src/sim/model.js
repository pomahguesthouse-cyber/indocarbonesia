// Model proses. Semua laju dalam ton/hari, waktu dalam jam, fraksi 0..1 kecuali disebut persen.
export const DEFAULT = {
  supply: 40,
  stock0: 20,
  ash: 8,
  silica: 57,
  grindLoss: 5,
  size: "2.4",
  kilns: 1,
  feed: 10,
  temp: 900,
  hours: 8,
  steam: 0.9,
  sieve: 15,
  wash: true,
  washEff: 90,
  tIod: 900,
  tAsh: 5,
};

// Ukuran dan klaim keluaran Xingyuan (tempurung kelapa, iodin 1.000)
export const SIZES = {
  1.5: { d: 1.5, l: 15, claim: 1 },
  "2.0": { d: 2.0, l: 17, claim: 3 },
  2.4: { d: 2.4, l: 20, claim: 5 },
};
export const LAG = { cool: 1, wash: 4, dry: 3 }; // jam, asumsi
const LINING = 0.2,
  BULK = 0.55; // tebal bata (m) dan berat curah (t/m3), asumsi
const EA = 150e3,
  RG = 8.314,
  TREF = 1173.15; // energi aktivasi (J/mol), asumsi
export const STEAM_MIN = 0.75; // kg uap per kg biochar = 1,5 t per t produk pada rendemen 50%
// Titik uji cangkang sawit: umpan 900 kg/jam (waktu dihitung), 600 kg/jam, dan tungku pilot
const CURVE = [
  [0, 0],
  [4.33, 300],
  [6.5, 800],
  [13.5, 1400],
];
// Laju susut dikalibrasi ke rendemen 314/600 kg pada 6,5 jam, abu 8%
const KB = -Math.log((314 / 600 - 0.08) / 0.92) / 6.5;

export function iodine(eff) {
  for (let i = 1; i < CURVE.length; i++) {
    const [x0, y0] = CURVE[i - 1],
      [x1, y1] = CURVE[i];
    if (eff <= x1) return y0 + ((y1 - y0) * (eff - x0)) / (x1 - x0);
  }
  return 1400;
}
function effFor(iod) {
  for (let i = 1; i < CURVE.length; i++) {
    const [x0, y0] = CURVE[i - 1],
      [x1, y1] = CURVE[i];
    if (iod <= y1) return x0 + ((x1 - x0) * (iod - y0)) / (y1 - y0);
  }
  return Infinity;
}
// Kecepatan aktivasi relatif terhadap 900 °C dengan uap cukup
export const rate = (p) =>
  Math.exp((-EA / RG) * (1 / (p.temp + 273.15) - 1 / TREF)) * Math.min(1, p.steam / STEAM_MIN);
export const hoursFor = (p, iod) => effFor(iod) / rate(p);
const ashLeft = (p) => (p.wash ? p.silica / 100 + (1 - p.silica / 100) * (1 - p.washEff / 100) : 1);

export function steady(p) {
  const a = p.ash / 100,
    want = p.feed * p.kilns,
    canFeed = p.supply * (1 - p.grindLoss / 100);
  const feed = Math.min(want, canFeed),
    used = feed / (1 - p.grindLoss / 100),
    dust = used - feed;
  const eff = p.hours * rate(p),
    org = feed * (1 - a) * Math.exp(-KB * eff),
    ash = feed * a,
    out = org + ash;
  const s = p.sieve / 100,
    powder = out * s,
    gOrg = org * (1 - s),
    gAsh0 = ash * (1 - s),
    gAsh = gAsh0 * ashLeft(p),
    gran = gOrg + gAsh;
  const size = SIZES[p.size],
    vol = (Math.PI / 4) * (size.d - 2 * LINING) ** 2 * size.l,
    perKiln = p.kilns ? feed / p.kilns : 0;
  const steamKg = (feed * p.steam * 1000) / 24;
  const r = {
    want,
    canFeed,
    feed,
    used,
    dust,
    surplus: p.supply - used,
    eff,
    out,
    yield: out / feed,
    gas: feed - out,
    powder,
    gran,
    granIn: gOrg + gAsh0,
    ashOff: gAsh0 - gAsh,
    iod: iodine(eff),
    ashRaw: (ash / out) * 100,
    ashGran: (gAsh / gran) * 100,
    steamKg,
    steamKw: steamKg * 0.75,
    steamPer: (feed * p.steam) / out,
    hold: (perKiln / 24) * p.hours,
    fill: (((perKiln / 24) * p.hours) / BULK / vol) * 100,
    claim: size.claim * p.kilns,
    ratio: used / gran,
  };
  return r;
}

// Peringatan: [tingkat, teks]
export function checks(p, r = steady(p)) {
  const L = [],
    n = (x, d = 0) => x.toLocaleString("id-ID", { maximumFractionDigits: d });
  if (r.want > r.canFeed + 1e-9)
    L.push([
      "bad",
      `Biochar kurang. Kiln meminta ${n(r.want, 1)} ton/hari, yang tersedia ${n(r.canFeed, 1)} ton/hari setelah penggilingan.`,
    ]);
  if (r.out > r.claim + 1e-9)
    L.push([
      "warn",
      `Keluaran ${n(r.out, 1)} ton/hari di atas klaim vendor ${n(r.claim, 1)} ton/hari.`,
    ]);
  if (r.fill > 15)
    L.push([
      "bad",
      `Isi kiln ${n(r.fill)}% volume, di atas batas wajar 15%. Kurangi umpan atau waktu tinggal, atau pakai kiln lebih besar.`,
    ]);
  if (p.steam < STEAM_MIN)
    L.push(["warn", "Uap di bawah 0,75 kg per kg biochar, jadi aktivasi melambat."]);
  if (p.temp < 850 || p.temp > 950) L.push(["warn", "Suhu di luar rentang data uji, 850–950 °C."]);
  if (r.eff > 13.5) L.push(["warn", "Aktivasi melewati data uji terlama. Iodin ditahan di 1.400."]);
  if (p.ash > p.tAsh && !p.wash)
    L.push(["warn", "Abu biochar sudah di atas target, dan pencucian asam dimatikan."]);
  return L;
}

// Simulasi waktu: biochar dilacak sebagai paket kecil dari stok sampai kemasan
export class Sim {
  constructor(p) {
    Object.assign(this, {
      t: 0,
      stock: p.stock0,
      stock0: p.stock0,
      supplied: 0,
      used: 0,
      dust: 0,
      gas: 0,
      ashOff: 0,
      steam: 0,
      powder: 0,
      gran: 0,
      granAsh: 0,
      granIod: 0,
      shipGran: 0,
      shipPow: 0,
      lastIod: 0,
      lastAsh: 0,
      feedNow: 0,
      kiln: [],
      cool: [],
      wash: [],
      dry: [],
      hist: [{ t: 0, gran: 0, powder: 0, dust: 0, stock: p.stock0 }],
      next: 1,
    });
  }
  step(dt, p, on = { supply: true, feed: true }) {
    if (on.supply) {
      this.stock += (p.supply * dt) / 24;
      this.supplied += (p.supply * dt) / 24;
    }
    const g = p.grindLoss / 100,
      need = on.feed ? (p.feed * p.kilns * dt) / 24 / (1 - g) : 0,
      take = Math.min(need, this.stock),
      f = take * (1 - g);
    this.stock -= take;
    this.used += take;
    this.dust += take - f;
    this.feedNow = (f / dt) * 24;
    this.steam += f * p.steam;
    const k = rate(p),
      a = p.ash / 100,
      keep = Math.exp(-KB * k * dt);
    for (const q of this.kiln) {
      const o = q.org;
      q.org *= keep;
      this.gas += o - q.org;
      q.eff += k * dt;
      q.age += dt;
    }
    if (f > 0) this.kiln.push({ org: f * (1 - a), ash: f * a, eff: 0, age: 0 });
    const move = (from, lag, fn) => {
      while (from.length && from[0].age >= lag - 1e-6) fn(from.shift());
    };
    for (const l of [this.cool, this.wash, this.dry]) for (const q of l) q.age += dt;
    move(this.dry, LAG.dry, (q) => {
      const m = q.org + q.ash;
      this.gran += m;
      this.granAsh += q.ash;
      this.granIod += q.iod * m;
      this.lastIod = q.iod;
      this.lastAsh = (q.ash / m) * 100;
    });
    move(this.wash, LAG.wash, (q) => {
      const n = q.ash * q.left;
      this.ashOff += q.ash - n;
      this.dry.push({ ...q, ash: n, age: 0 });
    });
    move(this.cool, LAG.cool, (q) => {
      const s = p.sieve / 100;
      this.powder += (q.org + q.ash) * s;
      const g = {
        org: q.org * (1 - s),
        ash: q.ash * (1 - s),
        iod: q.iod,
        left: ashLeft(p),
        age: 0,
      };
      if (p.wash) this.wash.push(g);
      else {
        const m = g.org + g.ash;
        this.gran += m;
        this.granAsh += g.ash;
        this.granIod += g.iod * m;
        this.lastIod = g.iod;
        this.lastAsh = (g.ash / m) * 100;
      }
    });
    move(this.kiln, p.hours, (q) =>
      this.cool.push({ org: q.org, ash: q.ash, iod: iodine(q.eff), age: 0 }),
    );
    this.t += dt;
    if (this.t >= this.next - 1e-6) {
      this.hist.push({
        t: this.next,
        gran: this.gran,
        powder: this.powder,
        dust: this.dust,
        stock: this.stock,
      });
      this.next++;
    }
  }
  // Stok barang jadi (0 = butiran, 1 = serbuk) dan pengambilan palet utuh 1 ton oleh forklift
  goods(i) {
    return i ? this.powder - this.shipPow : this.gran - this.shipGran;
  }
  ship(i, tripsLeft) {
    const have = Math.floor(this.goods(i) + 1e-9),
      t = Math.min(have, Math.max(1, Math.ceil(have / tripsLeft)));
    if (i) this.shipPow += t;
    else this.shipGran += t;
    return t;
  }
  held(name) {
    return this[name].reduce((s, q) => s + q.org + q.ash, 0);
  }
}
