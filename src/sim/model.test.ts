/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck: the engine is plain JavaScript without type declarations
import { test } from "vitest";
import assert from "node:assert/strict";
import { DEFAULT, steady, Sim, iodine, hoursFor, checks } from "./model.js";
import { AWAL, ISIAN, bisnis, panas } from "./bisnis.js";
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} bukan ${b} ±${tol}`);
const ref = { ...DEFAULT, supply: 100, grindLoss: 0, feed: 14.4, hours: 6.5, wash: false };
test("uji industri: 600 kg/jam menjadi 314 kg/jam, iodin 800", () => {
  const r = steady(ref);
  near((r.out * 1000) / 24, 314, 0.5);
  near(r.iod, 800, 1);
});
test("titik uji lain", () => {
  near(iodine(4.33), 300, 1);
  near(iodine(13.5), 1400, 1);
  near(iodine(99), 1400, 0);
});
test("abu 8% setelah cuci masuk kisaran laporan 8–11%", () => {
  const r = steady({ ...ref });
  const w = steady({ ...ref, wash: true });
  near(r.ashRaw, 16, 1.5);
  assert.ok(w.ashGran > 8 && w.ashGran < 11);
});
test("hoursFor mencapai iodin target", () => {
  for (const temp of [860, 900, 940]) {
    const p = { ...DEFAULT, temp };
    near(steady({ ...p, hours: hoursFor(p, 900) }).iod, 900, 0.01);
  }
});
test("neraca massa simulasi seimbang, juga saat parameter berubah", () => {
  let p = { ...DEFAULT };
  const s = new Sim(p);
  for (let i = 0; i < 1500; i++) {
    if (i === 500) p = { ...p, temp: 940, hours: 5, ash: 4 };
    if (i === 900) p = { ...p, wash: false };
    s.step(0.1, p, { supply: i < 1000, feed: i < 1300 });
  }
  const held = ["kiln", "cool", "wash", "dry"].reduce((a, k) => a + s.held(k), 0);
  near(s.stock0 + s.supplied, s.stock + s.dust + s.gas + s.ashOff + s.powder + s.gran + held, 1e-6);
});
test("simulasi menuju keadaan tetap", () => {
  const p = { ...DEFAULT },
    s = new Sim(p),
    r = steady(p);
  for (let i = 0; i < 2400; i++) s.step(0.1, p);
  const g = s.gran,
    w = s.powder;
  for (let i = 0; i < 240; i++) s.step(0.1, p);
  near(s.gran - g, r.gran, 0.03);
  near(s.powder - w, r.powder, 0.02);
  near(s.lastIod, r.iod, 12);
  near(s.lastAsh, r.ashGran, 0.2);
});
test("kekurangan biochar membatasi umpan", () => {
  const p = { ...DEFAULT, kilns: 5 };
  near(steady(p).feed, 38, 1e-9);
  assert.ok(checks(p).some((c) => /Biochar kurang/.test(c[1])));
});
test("debu biochar dihitung dan hanya dijual bila ada harga", () => {
  const r = steady(DEFAULT),
    s = new Sim(DEFAULT);
  near(r.dust, (10 / 0.95) * 0.05, 1e-9);
  near(r.used, r.feed + r.dust, 1e-9);
  for (let i = 0; i < 240; i++) s.step(0.1, DEFAULT);
  near(s.dust, r.dust, 1e-6);
  const q = { ...DEFAULT, ...AWAL };
  near(bisnis({ ...q, pDust: 500 }).masuk - bisnis(q).masuk, r.dust * 500000 * 30, 1e-3);
});
test("pengiriman mengambil palet utuh dan stok tidak pernah minus", () => {
  const s = new Sim(DEFAULT);
  s.gran = 10.7;
  s.powder = 0.4;
  let n = 0;
  for (let k = 4; k > 0; k--) n += s.ship(0, k);
  near(n, 10, 0);
  near(s.goods(0), 0.7, 1e-9);
  near(s.ship(0, 1), 0, 0);
  near(s.ship(1, 2), 0, 0);
  near(s.goods(1), 0.4, 1e-9);
});
// Pembanding dari hitungan-energi-karbon-aktif.xlsx: umpan 10 ton/hari, hasil 5 ton/hari
const X = {
  umpan: 1e4 / 24,
  hasil: 5e3 / 24,
  uap: 375,
  suhu: 900,
  d: 2.4,
  l: 20,
  basah: (5e3 / 24) * 0.85,
};
test("neraca panas sama dengan Excel", () => {
  near(panas({ ...X, gas: 0.7 }), 543.610435, 1e-4);
  near(panas({ ...X, gas: 0.9 }), 86.240837, 1e-4);
  near(panas({ ...X, gas: 0 }), 2716.776035, 1e-4);
  near(panas({ ...X, uap: 2000, gas: 0.7 }), 2718.798307, 1e-4);
});
test("listrik dan bahan bakar per bulan sama dengan Excel", () => {
  const p = { ...DEFAULT, ...AWAL },
    r = { feed: 10, out: 5, granIn: 4.25, gran: 4, powder: 0.75, used: 10, dust: 0 },
    solar = bisnis({ ...p, bakar: "solar" }, r),
    shell = bisnis(p, r),
    lpg = bisnis({ ...p, bakar: "lpg" }, r);
  near(solar.solar, 45218.446, 0.01);
  near(solar.biaya.bakar, 1016397631, 5);
  near(shell.cangkang, 107.355295, 1e-4);
  near(shell.biaya.bakar, 208387110, 5);
  near(lpg.biaya.bakar, 693236296, 2e4);
  near(shell.kwh, 68763.6, 300);
});
test("titik impas membuat laba nol", () => {
  const p = { ...DEFAULT, ...AWAL },
    b = bisnis(p);
  near(bisnis({ ...p, pGran: b.impasJual }).laba, 0, 1);
  near(bisnis({ ...p, hBio: b.impasBio }).laba, 0, 1);
  near(b.masuk - Object.values(b.biaya).reduce((x, y) => x + y, 0), b.laba, 1e-3);
  near(b.investasi, 200000 * 3 * 1.4 * 18393, 1);
});
test("nilai awal dalam batas isian dan umpan nol tidak merusak hitungan", () => {
  for (const f of ISIAN) assert.ok(f[6] >= f[3] && f[6] <= f[4], f[0]);
  const b = bisnis({ ...DEFAULT, ...AWAL, supply: 0 });
  assert.ok(b.laba < 0 && b.biaya.bakar === 0);
});
