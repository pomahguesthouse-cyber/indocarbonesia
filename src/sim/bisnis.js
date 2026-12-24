// Perhitungan bisnis per bulan. Rumus listrik dan bahan bakar mengikuti hitungan-energi-karbon-aktif.xlsx.
import { steady, SIZES } from "./model.js";

export const BAKAR = { cangkang: "Cangkang lewat gasifier", solar: "Solar B40", lpg: "LPG" };
export const PATOKAN = { "KADIN Bengkulu 2022": 9000, "Tawaran China, abu 3–5%": 31000 };
// [kunci, label, satuan, min, maks, langkah, nilai awal, dasar angka, 1 = pakai penggeser]
export const GRUP = [
  [
    "Harga biochar dan produk",
    [
      [
        "hBio",
        "Harga biochar",
        "Rp/kg",
        0,
        15000,
        100,
        4000,
        "Asumsi. Cangkang Rp1.000/kg dengan rendemen 30% sudah Rp3.333/kg, ditambah ongkos olah.",
        1,
      ],
      "patokan",
      [
        "pGran",
        "Harga jual butiran",
        "Rp/kg",
        0,
        60000,
        500,
        9000,
        "KADIN Bengkulu 2022. Tawaran China Rp31.000–35.000 berlaku untuk abu 3–5%.",
        1,
      ],
      [
        "pPow",
        "Harga jual serbuk",
        "Rp/kg",
        0,
        60000,
        500,
        9000,
        "Asumsi: sama dengan patokan 2022.",
        1,
      ],
      ["pDust", "Harga jual debu biochar", "Rp/kg", 0, 20000, 100, 0, "Belum ada harga."],
    ],
  ],
  [
    "Bahan bakar dan listrik",
    [
      "bakar",
      [
        "hShell",
        "Harga cangkang",
        "Rp/kg",
        0,
        5000,
        50,
        1000,
        "Asumsi. Kisaran 750–1.350, sumbernya lemah.",
      ],
      [
        "hSolar",
        "Harga solar B40",
        "Rp/liter",
        0,
        50000,
        100,
        22477.5,
        "Harga industri 15–31 Des 2026, termasuk PPN. Pemanasan awal selalu memakai solar.",
      ],
      ["hLpg", "Harga LPG", "Rp/kg", 0, 50000, 100, 19333, "Tabung 12 kg di Sumatra."],
      [
        "gas",
        "Gas sisa kiln yang dibakar kembali",
        "%",
        0,
        90,
        5,
        70,
        "Asumsi. Angka ini sangat memengaruhi bahan bakar.",
      ],
      ["hPln", "Tarif listrik", "Rp/kWh", 0, 5000, 10, 1122, "PLN I-3/TM, rata-rata 24 jam."],
      [
        "kwh",
        "Listrik tanpa cuci asam",
        "kWh/ton umpan",
        0,
        1000,
        1,
        180,
        "Perkiraan daya motor, belum data vendor.",
      ],
      [
        "kwhCuci",
        "Tambahan listrik cuci asam",
        "kWh/ton umpan",
        0,
        500,
        1,
        50,
        "Perkiraan daya motor, belum data vendor.",
      ],
    ],
  ],
  [
    "Biaya lain",
    [
      [
        "bCuci",
        "Cuci asam",
        "Rp/ton butiran",
        0,
        2e7,
        50000,
        1850000,
        "Batas bawah satu pemasok China, US$100–450/ton.",
      ],
      ["bKemas", "Karung dan palet", "Rp/ton", 0, 5e6, 10000, 200000, "Asumsi."],
      [
        "bAngkut",
        "Angkut ke pembeli",
        "Rp/ton",
        0,
        1e7,
        10000,
        300000,
        "Asumsi. Bergantung pada jarak.",
      ],
      ["orang", "Pekerja tetap", "orang", 0, 500, 1, 16, "Asumsi, tiga regu."],
      ["orangKiln", "Tambahan pekerja per kiln", "orang", 0, 200, 1, 8, "Asumsi."],
      [
        "upah",
        "Biaya per pekerja",
        "juta Rp/bulan",
        0,
        50,
        0.1,
        5,
        "Asumsi. UMP 2026 Riau Rp3,78 juta, ditambah lembur, THR, dan BPJS.",
      ],
      ["lain", "Kantor, uji lab, izin", "juta Rp/bulan", 0, 1000, 5, 30, "Asumsi."],
      ["hari", "Hari operasi", "hari/bulan", 1, 31, 1, 30, "Sama dengan laporan mesin."],
    ],
  ],
  [
    "Investasi",
    [
      [
        "kiln",
        "Harga satu kiln",
        "US$",
        0,
        2e6,
        5000,
        200000,
        "Batas atas kisaran HojeeCarb untuk 2–5 ton/hari, FOB.",
      ],
      [
        "alat",
        "Alat lain",
        "% harga kiln",
        0,
        1000,
        10,
        200,
        "Asumsi. Totalnya US$600.000, dekat iklan lini lengkap Xuye US$596.000.",
      ],
      ["pasang", "Kirim, bea, pondasi, pasang", "% harga alat", 0, 300, 5, 40, "Asumsi."],
      ["kurs", "Kurs", "Rp/US$", 5000, 50000, 10, 18393, "Kurs 21 Desember 2026."],
      ["umur", "Umur alat", "tahun", 1, 30, 1, 8, "Asumsi, untuk penyusutan."],
      ["rawat", "Perawatan", "% investasi/tahun", 0, 30, 0.5, 4, "Asumsi."],
    ],
  ],
];
export const ISIAN = GRUP.flatMap((g) => g[1]).filter(Array.isArray);
export const AWAL = { bakar: "cangkang", ...Object.fromEntries(ISIAN.map((f) => [f[0], f[6]])) };

const SUHU_HARI = (72 * 600 * 3.6) / 1000; // GJ sekali pemanasan awal per kiln: 72 jam, 600 kW, sekali sebulan
// Bahan bakar tambahan satu kiln dalam kW. Neraca panas dari lembar "Neraca Panas".
export function panas({ umpan, hasil, uap, suhu, d, l, basah, gas }) {
  // umpan, hasil, uap, basah dalam kg/jam; gas 0..1
  const VOL = 0.09,
    CO2 = 0.3,
    reaksi = Math.max(0, umpan * (1 - VOL) - hasil);
  const perlu =
    ((reaksi / 12) * (131.3 - 41.2 * CO2) +
      (umpan * 1.5 * (suhu - 25)) / 1000 +
      umpan * 0.05 * 4.4) /
      3.6 +
    (uap * 2.1 * (suhu - 150)) / 3600 +
    Math.PI * (d * l + (d * d) / 2) * 2.3;
  const bakar = perlu / 0.55,
    sisa = ((reaksi / 12) * (283 * (1 - CO2) + 241.8 * (1 + CO2)) + umpan * VOL * 25) / 3.6;
  const lain = (uap * 2.64) / 3.6 + (basah * 4.3) / 3.6,
    tangkap = gas > 0 ? bakar * 0.45 * 0.6 : 0;
  return Math.max(0, bakar - sisa * gas) + Math.max(0, lain - tangkap) / 0.85;
}

export function bisnis(p, r = steady(p)) {
  const h = p.hari,
    kg = 1000 * h,
    s = SIZES[p.size],
    jalan = r.feed > 0,
    n = p.kilns,
    jam = (x) => (x * 1000) / 24 / n;
  const kw = jalan
    ? n *
      panas({
        umpan: jam(r.feed),
        hasil: jam(r.out),
        uap: jam(r.feed) * p.steam,
        suhu: p.temp,
        d: s.d,
        l: s.l,
        basah: p.wash ? jam(r.granIn) : 0,
        gas: p.gas / 100,
      })
    : 0;
  const gj = kw * 0.0864 * h,
    awal = jalan ? (n * SUHU_HARI * 1000) / 34.6 : 0;
  const cangkang = p.bakar === "cangkang" ? gj / 17.5 / 0.75 : 0,
    lpg = p.bakar === "lpg" ? (gj * 1000) / 46 : 0,
    solar = awal + (p.bakar === "solar" ? (gj * 1000) / 34.6 : 0);
  const kwh = r.feed * h * (p.kwh + (p.wash ? p.kwhCuci : 0)),
    ton = (r.gran + r.powder) * h,
    orang = p.orang + p.orangKiln * n;
  const investasi = p.kiln * n * (1 + p.alat / 100) * (1 + p.pasang / 100) * p.kurs;
  const biaya = {
    bio: r.used * kg * p.hBio,
    bakar: cangkang * 1000 * p.hShell + lpg * p.hLpg + solar * p.hSolar,
    listrik: kwh * p.hPln,
    cuci: p.wash ? r.gran * h * p.bCuci : 0,
    kemas: ton * (p.bKemas + p.bAngkut),
    orang: orang * p.upah * 1e6,
    rawat: (investasi * p.rawat) / 1200,
    lain: p.lain * 1e6,
    susut: investasi / p.umur / 12,
  };
  const total = Object.values(biaya).reduce((a, b) => a + b, 0),
    jual = {
      gran: r.gran * kg * p.pGran,
      pow: r.powder * kg * p.pPow,
      dust: r.dust * kg * p.pDust,
    },
    masuk = jual.gran + jual.pow + jual.dust;
  const laba = masuk - total,
    kas = laba + biaya.susut;
  return {
    biaya,
    total,
    jual,
    masuk,
    laba,
    kas,
    investasi,
    ton,
    orang,
    kwh,
    solar,
    lpg,
    cangkang,
    gran: r.gran * h,
    powder: r.powder * h,
    bio: r.used * h,
    perTon: ton ? total / ton : NaN,
    balik: kas > 0 ? investasi / kas / 12 : Infinity,
    impasJual: r.gran ? (total - jual.pow - jual.dust) / (r.gran * kg) : NaN,
    impasBio: r.used ? (masuk - total + biaya.bio) / (r.used * kg) : NaN,
  };
}
