import { DEFAULT, SIZES, steady, checks, hoursFor, Sim } from "./model.js";
import { AWAL, BAKAR, GRUP, ISIAN, PATOKAN, bisnis } from "./bisnis.js";
import { createScene } from "./scene.js";
// Memasang aplikasi pada markup di markup.js. Mengembalikan fungsi untuk melepasnya.
export function pasang() {
  const lepas = new AbortController(),
    listen = (el, type, fn) => el.addEventListener(type, fn, { signal: lepas.signal });
  const $ = (id) => document.getElementById(id);
  const num = (x, d = 1) =>
    Number.isFinite(x)
      ? x.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d })
      : "–";
  const rp = (x) =>
    Math.abs(x) >= 1e9
      ? `Rp${num(x / 1e9, 2)} miliar`
      : Math.abs(x) >= 1e6
        ? `Rp${num(x / 1e6, 1)} juta`
        : `Rp${num(x, 0)}`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem(k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {
        /* penyimpanan dimatikan */
      }
    },
  };

  // Masukan: [kunci, label, satuan, min, maks, langkah]
  const GROUPS = [
    [
      "Biochar",
      [
        ["supply", "Pasokan", "ton/hari", 0, 80, 1],
        ["stock0", "Stok awal", "ton", 0, 200, 5],
        ["ash", "Kadar abu", "%", 1, 15, 0.1],
        ["silica", "Silika dalam abu", "%", 40, 70, 1],
        ["grindLoss", "Debu dari penggilingan", "%", 0, 20, 1],
      ],
    ],
    [
      "Rotary kiln",
      [
        "size",
        ["kilns", "Jumlah kiln", "unit", 1, 8, 1],
        ["feed", "Umpan per kiln", "ton/hari", 1, 30, 0.5],
        ["temp", "Suhu", "°C", 800, 1000, 5],
        ["hours", "Waktu tinggal", "jam", 2, 16, 0.1],
        ["steam", "Uap per kg biochar", "kg", 0.2, 2, 0.05],
      ],
    ],
    [
      "Setelah kiln",
      [
        ["sieve", "Pecahan halus", "%", 0, 50, 1],
        "wash",
        ["washEff", "Abu selain silika larut", "%", 0, 100, 5],
      ],
    ],
    [
      "Target mutu butiran",
      [
        "target",
        ["tIod", "Iodin minimum", "mg/g", 300, 1300, 10],
        ["tAsh", "Abu maksimum", "%", 1, 15, 0.1],
      ],
    ],
  ];
  const FIELDS = GROUPS.flatMap((g) => g[1]).filter(Array.isArray),
    LIMIT = Object.fromEntries([...FIELDS, ...ISIAN].map((f) => [f[0], f]));
  const PRESETS = {
    "Tahap awal, satu kiln": {},
    "Biochar berabu 4%": { ash: 4 },
    "Biochar berabu 2%": { ash: 2 },
    "Kapasitas penuh, empat kiln": { kilns: 4, feed: 9.5 },
    "Tanpa cuci asam": { wash: false },
    "Aktivasi singkat": { hours: 5 },
  };
  const TARGETS = { "Pasar ekspor": [900, 5], "SNI butiran": [750, 2.5] };
  const S = [
    [
      "1",
      "Stok biochar",
      "Biochar dari BST-50 dituang truk jungkit ke bak penampungan di bawah lantai, lalu dinaikkan konveyor miring ke silo. Stok bertambah selama pasokan berjalan dan berkurang saat kiln diberi umpan.",
    ],
    [
      "2",
      "Giling dan ayak",
      "Biochar dipecah ke sekitar 4–7 mm. Debu halus diisap lewat pipa ke saringan debu (D) supaya tidak masuk kiln.",
    ],
    [
      "3",
      "Rotary kiln",
      "Uap mengikis karbon dan membuka pori. Makin panas dan makin lama, iodin naik, tetapi makin banyak karbon hilang sebagai gas dan kadar abu ikut naik.",
    ],
    ["4", "Pendingin", "Karbon aktif didinginkan sekitar satu jam tanpa kontak udara."],
    [
      "5",
      "Ayakan pemisah",
      "Memisahkan butiran dan serbuk. Butiran tertahan di atas saringan, keluar lewat corong kuning, lalu dicuci asam. Pecahan halus lolos ke bawah, lalu digiling menjadi serbuk.",
    ],
    ["6", "Cuci asam", "Asam melarutkan sebagian abu, tetapi hampir semua silika tertinggal."],
    ["7", "Pengering", "Butiran basah dikeringkan sekitar tiga jam."],
    [
      "8",
      "Karbon Aktif Jadi",
      "Butiran dikemas dalam karung 25 kg setelah mutunya diuji. Satu palet berisi 40 karung atau 1 ton. Gambar menampilkan sampai 12 palet. Forklift memuat palet ke truk kontainer, lalu truk berangkat dan datang lagi. Pada kecepatan tinggi, satu rit forklift mewakili beberapa palet.",
    ],
    ["A", "Boiler uap", "Gas panas dari kiln membuat uap untuk aktivasi."],
    [
      "B",
      "Penggiling serbuk",
      "Pecahan halus digiling menjadi karbon aktif serbuk, lalu dikemas dalam karung 25 kg. Satu palet berisi 1 ton. Gambar menampilkan sampai 4 palet. Serbuk diangkut dengan truk bak terbuka.",
    ],
    ["C", "Olah limbah", "Air asam dinetralkan dan mineral terlarut diendapkan."],
    [
      "D",
      "Debu untuk kompos",
      "Saringan menangkap debu dari alat 2. Debu dicampur dengan kompos supaya terisi hara, lalu dipakai sebagai pembenah tanah. Jumlah komposnya tidak dihitung.",
    ],
  ].map(([n, name, d], i) => ({
    n,
    name,
    d,
    id: [
      "biochar",
      "giling",
      "kiln",
      "dingin",
      "ayak",
      "cuci",
      "kering",
      "kemas",
      "boiler",
      "serbuk",
      "limbah",
      "debu",
    ][i],
  }));

  // Hanya nilai yang sah yang dipakai dari penyimpanan
  function clean(o) {
    const p = { ...DEFAULT, ...AWAL };
    for (const [k, , , a, b] of [...FIELDS, ...ISIAN])
      if (Number.isFinite(o?.[k])) p[k] = Math.min(b, Math.max(a, o[k]));
    if (SIZES[o?.size]) p.size = o.size;
    if (typeof o?.wash === "boolean") p.wash = o.wash;
    if (Object.hasOwn(BAKAR, o?.bakar)) p.bakar = o.bakar;
    return p;
  }
  let p = clean(store.get("ska-param")),
    saved = store.get("ska-saved", []),
    sim = new Sim(p),
    run = false,
    sel = 2,
    scene = null;
  if (!Array.isArray(saved)) saved = [];
  saved = saved
    .filter((s) => s && typeof s.name === "string")
    .map((s) => ({ name: s.name, p: clean(s.p) }));

  const opts = (list, v) =>
    list
      .map(([a, b]) => `<option value="${a}"${a === v ? " selected" : ""}>${b}</option>`)
      .join("");
  const special = {
    size: () =>
      `<div class="f"><label for="size">Ukuran kiln</label><select id="size">${opts(
        Object.entries(SIZES).map(([k, s]) => [k, `${num(s.d)} × ${s.l} m`]),
        p.size,
      )}</select></div>`,
    wash: () =>
      `<label class="ck" for="wash"><input type="checkbox" id="wash"> Pakai cuci asam</label>`,
    target: () =>
      `<div class="f"><label for="target">Patokan</label><select id="target">${opts([...Object.keys(TARGETS), "Sendiri"].map((k) => [k, k]))}</select></div>`,
  };
  $("inputs").innerHTML = GROUPS.map(
    ([t, fs]) =>
      `<fieldset><legend>${t}</legend>${fs.map((f) => (Array.isArray(f) ? `<div class="f"><label for="${f[0]}">${f[1]} <span>${f[2]}</span></label><input type="number" id="${f[0]}" min="${f[3]}" max="${f[4]}" step="${f[5]}"><input type="range" id="${f[0]}-r" aria-label="${f[1]}" min="${f[3]}" max="${f[4]}" step="${f[5]}"></div>` : special[f]())).join("")}</fieldset>`,
  ).join("");
  $("preset").innerHTML = $("preset2").innerHTML =
    `<option value="">Setelan sendiri</option>` + opts(Object.keys(PRESETS).map((k) => [k, k]));
  function fillInputs(skip) {
    for (const [k] of FIELDS) {
      if (skip !== k) $(k).value = p[k];
      $(k + "-r").value = p[k];
    }
    $("size").value = p.size;
    $("wash").checked = p.wash;
    $("washEff").disabled = $("washEff-r").disabled = !p.wash;
    $("target").value =
      Object.keys(TARGETS).find((k) => TARGETS[k][0] === p.tIod && TARGETS[k][1] === p.tAsh) ||
      "Sendiri";
    for (const [k] of ISIAN) {
      if (skip !== k) $(k).value = p[k];
      if ($(k + "-r")) $(k + "-r").value = p[k];
    }
    $("bakar").value = p.bakar;
    $("patokan").value = Object.keys(PATOKAN).find((k) => PATOKAN[k] === p.pGran) || "Sendiri";
    $("preset").value = $("preset2").value =
      Object.keys(PRESETS).find((k) => same(p, { ...DEFAULT, ...PRESETS[k] })) || "";
  }
  const same = (a, b) => Object.keys(DEFAULT).every((k) => a[k] === b[k]);
  function change(patch, skip) {
    p = { ...p, ...patch };
    if ("stock0" in patch && sim.t === 0) sim = new Sim(p);
    store.set("ska-param", p);
    fillInputs(skip);
    render();
  }
  $("bform").innerHTML = GRUP.map(
    ([t, fs]) =>
      `<fieldset><legend>${t}</legend>${fs
        .map((f) =>
          Array.isArray(f)
            ? `<div class="f"><label for="${f[0]}">${f[1]} <span>${f[2]}</span></label><input type="number" id="${f[0]}" min="${f[3]}" max="${f[4]}" step="any" aria-describedby="${f[0]}-d">${f[8] ? `<input type="range" id="${f[0]}-r" aria-label="${f[1]}" min="${f[3]}" max="${f[4]}" step="${f[5]}">` : ""}<small id="${f[0]}-d">${f[7]}</small></div>`
            : f === "bakar"
              ? `<div class="f"><label for="bakar">Bahan bakar utama</label><select id="bakar">${opts(Object.entries(BAKAR))}</select></div>`
              : `<div class="f"><label for="patokan">Patokan harga butiran</label><select id="patokan">${opts([...Object.entries(PATOKAN).map(([k]) => [k, k]), ["Sendiri", "Harga sendiri"]])}</select></div>`,
        )
        .join("")}</fieldset>`,
  ).join("");
  const BULAT = ["kilns", "orang", "orangKiln", "hari"],
    rapi = (id, v) => (BULAT.includes(id) ? Math.round(v) : v);
  for (const form of [$("inputs"), $("bform")]) {
    form.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("input", (e) => {
      const id = e.target.id.replace(/-r$/, ""),
        f = LIMIT[id];
      if (!f || e.target.value === "") return;
      const v = Number(e.target.value);
      if (v < f[3] || v > f[4]) return;
      change({ [id]: rapi(id, v) }, e.target.type === "number" ? id : null);
    });
    form.addEventListener("change", (e) => {
      const { id, value } = e.target;
      if (id === "size") change({ size: value });
      else if (id === "wash") change({ wash: e.target.checked });
      else if (id === "bakar") change({ bakar: value });
      else if (id === "target") {
        const t = TARGETS[value];
        if (t) change({ tIod: t[0], tAsh: t[1] });
      } else if (id === "patokan") {
        if (PATOKAN[value]) change({ pGran: PATOKAN[value] });
      } else if (LIMIT[id] && e.target.type === "number") {
        const f = LIMIT[id],
          v = value === "" ? p[id] : rapi(id, Math.min(f[4], Math.max(f[3], Number(value))));
        if (v !== p[id]) change({ [id]: v });
        else fillInputs();
      }
    });
  }
  const restart = () => {
    sim = new Sim(p);
    render();
  };
  // skenario hanya mengubah setelan proses; harga dan biaya tetap
  $("preset").onchange = $("preset2").onchange = (e) => {
    const k = e.target.value;
    if (k) {
      change({ ...DEFAULT, ...PRESETS[k] });
      restart();
    }
  };
  $("bReset").onclick = () => change({ ...AWAL });
  $("reset").onclick = () => {
    change({ ...DEFAULT });
    restart();
  };
  $("again").onclick = restart;
  const label = () => {
    $("play").textContent = run ? "Jeda" : sim.t ? "Lanjutkan" : "Jalankan";
  };
  $("play").onclick = () => {
    run = !run;
    label();
    live();
  };
  $("onSupply").onchange = $("onFeed").onchange = () => live();

  // Grafik garis tunggal dengan garis bantu saat disentuh
  function chart(id, { xs, ys, xf, yf, target, now, xmax, xt }) {
    const el = $(id),
      W = el.clientWidth,
      H = 230,
      l = 44,
      r = 14,
      t = 16,
      b = 26;
    if (!W) return;
    const x0 = xs[0],
      x1 = xmax ?? xs[xs.length - 1],
      hi = Math.max(...ys, target || 0) * 1.08 || 1;
    const mag = 10 ** Math.floor(Math.log10(hi / 4)),
      st = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => hi / s <= 4.5);
    const X = (v) => l + ((v - x0) / (x1 - x0 || 1)) * (W - l - r),
      Y = (v) => H - b - (v / hi) * (H - t - b);
    let g = "";
    for (let v = 0; v <= hi; v += st)
      g += `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l - 7}" y="${Y(v) + 4}" text-anchor="end">${v.toLocaleString("id-ID", { maximumFractionDigits: 2 })}</text>`;
    xt.forEach((v, i) => {
      g += `<text x="${X(v)}" y="${H - 6}" text-anchor="${i === xt.length - 1 ? "end" : i ? "middle" : "start"}">${xf(v)}</text>`;
    });
    if (target)
      g += `<line x1="${l}" x2="${W - r}" y1="${Y(target)}" y2="${Y(target)}" stroke="var(--ink)" stroke-dasharray="5 4"/><text x="${W - r}" y="${Y(target) + 17}" text-anchor="end" class="v">Target ${num(target, 0)}</text>`;
    g += `<path d="${xs.map((v, i) => (i ? "L" : "M") + X(v).toFixed(1) + " " + Y(ys[i]).toFixed(1)).join("")}" fill="none" stroke="var(--hot)" stroke-width="2"/>`;
    if (now) g += dot(now[0], now[1]);
    function dot(a, c) {
      const right = X(a) > W * 0.62;
      return `<circle cx="${X(a)}" cy="${Y(c)}" r="5" fill="var(--hot)" stroke="var(--card)" stroke-width="2"/><text class="v" x="${X(a) + (right ? -9 : 9)}" y="${Math.max(13, Y(c) - 9)}" text-anchor="${right ? "end" : "start"}">${yf(c)}</text>`;
    }
    el.innerHTML = g + '<g class="h"></g>';
    const h = el.lastChild;
    el.onpointermove = (e) => {
      const v = x0 + ((e.clientX - el.getBoundingClientRect().left - l) / (W - l - r)) * (x1 - x0);
      let i = 0;
      xs.forEach((q, k) => {
        if (Math.abs(q - v) < Math.abs(xs[i] - v)) i = k;
      });
      const right = X(xs[i]) > W * 0.62;
      h.innerHTML = `<line x1="${X(xs[i])}" x2="${X(xs[i])}" y1="${t}" y2="${H - b}" stroke="var(--soft)"/><rect x="${X(xs[i]) + (right ? -142 : 6)}" y="${H - b - 32}" width="136" height="26" rx="4" fill="var(--ink)"/><text x="${X(xs[i]) + (right ? -74 : 74)}" y="${H - b - 14}" text-anchor="middle" style="fill:var(--card);font-weight:600">${xf(xs[i])}: ${yf(ys[i])}</text>`;
    };
    el.onpointerleave = () => {
      h.innerHTML = "";
    };
  }

  const kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
  function render() {
    const r = steady(p),
      ok1 = r.iod >= p.tIod - 0.5,
      ok2 = r.ashGran <= p.tAsh + 0.005,
      msgs = checks(p, r),
      need = hoursFor(p, p.tIod),
      can = need >= 2 && need <= 16;
    $("result").innerHTML =
      `<h2>Hasil per hari</h2><p class="big">${num(r.gran)} <small>ton butiran</small></p>
    <p class="verdict">${r.feed ? (ok1 && ok2 ? '<span class="yes">Iodin dan abu memenuhi target.</span>' : `<span class="no">${!ok1 && !ok2 ? "Iodin dan abu belum" : ok1 ? "Abu belum" : "Iodin belum"} memenuhi target.</span>`) : "Tidak ada biochar yang masuk."}</p>
    <div class="gate"><p><span>Iodin</span><strong>${num(r.iod, 0)} mg/g</strong></p><p><span class="${ok1 ? "yes" : "no"}">${ok1 ? "Memenuhi" : "Belum memenuhi"}</span><span>target min. ${num(p.tIod, 0)}</span></p></div>
    <div class="gate"><p><span>Abu butiran</span><strong>${num(r.ashGran)}%</strong></p><p><span class="${ok2 ? "yes" : "no"}">${ok2 ? "Memenuhi" : "Belum memenuhi"}</span><span>target maks. ${num(p.tAsh)}%</span></p></div>
    ${kv("Serbuk", num(r.powder) + " ton")}${kv("Debu biochar untuk kompos", num(r.dust, 2) + " ton")}${kv("Rendemen kiln", num(r.yield * 100) + "%")}${kv("Biochar per ton butiran", num(r.ratio) + " ton")}${kv("Isi kiln", num(r.fill) + "% volume")}${kv("Uap", num(r.steamKg, 0) + " kg/jam")}${kv("Panas untuk uap", num(r.steamKw, 0) + " kW")}
    ${msgs.map((m) => `<p class="msg"><b>${m[0] === "bad" ? "Masalah:" : "Perhatian:"}</b> ${m[1]}</p>`).join("")}
    ${!ok2 ? `<p class="msg"><b>Abu:</b> ${ashHint(r)}</p>` : ""}
    <button type="button" id="solve"${can ? "" : " disabled"}>${can ? `Atur waktu tinggal ke ${num(Math.ceil(need * 10 - 1e-6) / 10)} jam untuk iodin ${num(p.tIod, 0)}` : "Iodin target tidak tercapai dalam 2–16 jam"}</button>`;
    $("solve").onclick = () => change({ hours: Math.ceil(need * 10 - 1e-6) / 10 });
    const bars = [
      ["Biochar terpakai", r.used],
      ["Debu biochar untuk kompos", r.dust],
      ["Umpan kiln setelah digiling", r.feed],
      ["Hilang sebagai gas di kiln", r.gas],
      ["Karbon aktif keluar kiln", r.out],
      ["Abu larut saat dicuci", r.ashOff],
      ["Serbuk", r.powder, 1],
      ["Butiran", r.gran, 1],
    ];
    $("mass").innerHTML =
      bars
        .map(
          ([a, v, k]) =>
            `<div class="bar${k ? " p" : ""}"><p><span>${a}</span><b>${num(v, 2)} ton</b></p><u style="width:${r.used ? (v / r.used) * 100 : 0}%"></u></div>`,
        )
        .join("") +
      `<p>${r.surplus >= 0 ? `Sisa biochar yang tidak terpakai: <b>${num(r.surplus)} ton/hari</b>.` : ""}</p>`;
    const b = bisnis(p, r);
    $("money").innerHTML =
      kv("Penjualan per bulan", rp(b.masuk)) +
      kv("Biaya per bulan", rp(b.total)) +
      kv(`<b>${b.laba < 0 ? "Rugi" : "Laba"} per bulan</b>`, rp(Math.abs(b.laba))) +
      `<p class="msg">Rincian dan harga ada di tab Perhitungan bisnis. Sebagian besar harganya masih asumsi.</p><p class="save"><button data-tab="bisnis">Buka perhitungan bisnis</button></p>`;
    usaha(r, b, ok1 && ok2);
    const xs = [];
    for (let h = 2; h <= 16.001; h += 0.25) xs.push(h);
    const at = xs.map((hours) => steady({ ...p, hours })),
      xf = (v) => `${v.toLocaleString("id-ID", { maximumFractionDigits: 1 })} jam`;
    chart("c1", {
      xs,
      ys: at.map((q) => q.iod),
      xf,
      yf: (v) => num(v, 0),
      target: p.tIod,
      now: [p.hours, r.iod],
      xt: [2, 6, 10, 16],
    });
    chart("c2", {
      xs,
      ys: at.map((q) => q.gran),
      xf,
      yf: (v) => num(v, 2) + " ton",
      now: [p.hours, r.gran],
      xt: [2, 6, 10, 16],
    });
    compare();
    stage();
    label();
    live(true);
  }
  // Tab perhitungan bisnis
  function usaha(r, b, lulus) {
    const s = SIZES[p.size],
      rugi = b.laba < 0,
      B = b.biaya,
      harga = (x) => `Rp${num(x, 0)}/kg`;
    $("bProduksi").innerHTML =
      `<b>${num(b.gran, 0)} ton butiran dan ${num(b.powder, 0)} ton serbuk per bulan</b> dari ${num(b.bio, 0)} ton biochar. ${p.kilns} kiln ${num(s.d)} × ${s.l} m, umpan ${num(p.feed)} ton/hari per kiln, ${p.wash ? "dengan" : "tanpa"} cuci asam. Setelan ini diubah di tab Simulasi 3D.`;
    $("bHasil").innerHTML =
      `<h2>${rugi ? "Rugi" : "Laba"} per bulan</h2><p class="big ${rugi ? "no" : "yes"}">${rp(Math.abs(b.laba))}</p><div class="verdict">${rugi ? "Dengan angka ini, penjualan belum menutup biaya." : "Dengan angka ini, penjualan menutup semua biaya."}</div>
    ${kv("Penjualan", rp(b.masuk))}${kv("Biaya, termasuk penyusutan", rp(b.total))}${kv("Biaya per kg produk", b.ton ? harga(b.perTon / 1000) : "–")}
    ${kv("<b>Harga jual butiran minimal agar impas</b>", Number.isFinite(b.impasJual) ? harga(Math.max(0, b.impasJual)) : "–")}
    ${kv("<b>Harga biochar tertinggi agar impas</b>", !Number.isFinite(b.impasBio) ? "–" : b.impasBio < 0 ? "Tidak ada" : harga(b.impasBio))}
    ${kv("Investasi awal", rp(b.investasi))}${kv("Balik modal", Number.isFinite(b.balik) ? (b.balik > 50 ? "lebih dari 50 tahun" : `${num(b.balik)} tahun`) : "Tidak tercapai")}
    ${b.impasBio < 0 ? '<p class="msg"><b>Perhatian:</b> tetap rugi walaupun biochar gratis.</p>' : ""}
    ${r.feed && !lulus ? `<p class="msg"><b>Mutu belum memenuhi target.</b> Iodin ${num(r.iod, 0)} dan abu ${num(r.ashGran)}%, sedangkan targetnya ${num(p.tIod, 0)} dan ${num(p.tAsh)}%. Harga jual tinggi belum tentu bisa didapat.</p>` : ""}
    <p class="msg">Sebagian besar biaya masih asumsi, jadi pakai hasil ini untuk membandingkan pilihan.</p>`;
    const L = [
        ["Biochar", B.bio],
        [`Bahan bakar (${BAKAR[p.bakar]})`, B.bakar],
        ["Listrik", B.listrik],
        ["Cuci asam", B.cuci],
        ["Kemasan dan angkut", B.kemas],
        ["Tenaga kerja", B.orang],
        ["Perawatan", B.rawat],
        ["Kantor, uji lab, izin", B.lain],
        ["Penyusutan alat", B.susut],
      ]
        .filter((a) => a[1] > 0)
        .sort((x, y) => y[1] - x[1]),
      top = L.length ? L[0][1] : 1;
    $("bBiaya").innerHTML =
      L.map(
        ([a, v]) =>
          `<div class="bar"><p><span>${a}</span><b>${rp(v)} (${num((v / b.total) * 100, 0)}%)</b></p><u style="width:${(v / top) * 100}%"></u></div>`,
      ).join("") + kv("<b>Jumlah biaya</b>", rp(b.total));
    $("bPakai").innerHTML =
      kv("Biochar", num(b.bio, 0) + " ton") +
      kv("Listrik", num(b.kwh, 0) + " kWh") +
      (b.cangkang ? kv("Cangkang untuk bahan bakar", num(b.cangkang, 0) + " ton") : "") +
      (b.lpg ? kv("LPG", num(b.lpg / 1000) + " ton") : "") +
      kv(p.bakar === "solar" ? "Solar" : "Solar untuk pemanasan awal", num(b.solar, 0) + " liter") +
      kv("Pekerja", num(b.orang, 0) + " orang") +
      kv("Penjualan butiran", rp(b.jual.gran)) +
      kv("Penjualan serbuk", rp(b.jual.pow)) +
      (b.jual.dust ? kv("Penjualan debu biochar", rp(b.jual.dust)) : "");
    const urut = (a, v) => [...new Set([...a, v])].sort((x, y) => x - y),
      jual = urut([9000, 15000, 20000, 25000, 31000], p.pGran),
      bio = urut([0, 2000, 4000, 6000, 8000], p.hBio);
    $("bTabel").innerHTML =
      `<table><thead><tr><th>Harga biochar</th>${jual.map((v) => `<th>Butiran Rp${num(v, 0)}/kg</th>`).join("")}</tr></thead><tbody>${bio
        .map(
          (h) =>
            `<tr><td>${h ? harga(h) : "Gratis"}</td>${jual
              .map((v) => {
                const x = bisnis({ ...p, hBio: h, pGran: v }, r).laba,
                  kini = h === p.hBio && v === p.pGran;
                return `<td class="${x < 0 ? "no" : "yes"}${kini ? " kini" : ""}"${kini ? ' title="Isian sekarang"' : ""}>${x < 0 ? "−" : ""}${num(Math.abs(x) / 1e6, 0)}</td>`;
              })
              .join("")}</tr>`,
        )
        .join(
          "",
        )}</tbody></table><p>Tanda minus berarti rugi. Kotak bergaris adalah isian Anda sekarang.</p>`;
  }
  function ashHint(r) {
    let lo = 0,
      hi = p.ash;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (steady({ ...p, ash: m }).ashGran > p.tAsh) hi = m;
      else lo = m;
    }
    return `dengan setelan ini, abu biochar harus sekitar ${num(lo)}% atau kurang. ${p.wash ? "Silika tidak ikut larut." : "Cuci asam sedang dimatikan."}`;
  }
  function stage() {
    const s = S[sel];
    $("stage").innerHTML = `<b>${s.n}. ${s.name}.</b> ${s.d}`;
  }
  let histKey = "";
  function live(force) {
    const t = sim.t,
      day = Math.floor(t / 24 + 1e-6),
      q = {
        kiln: sim.held("kiln"),
        cool: sim.held("cool"),
        wash: sim.held("wash"),
        dry: sim.held("dry"),
      };
    $("live").innerHTML = [
      ["Waktu simulasi", `${day} hari ${Math.floor(t - day * 24 + 1e-6)} jam`],
      ["Stok biochar", num(sim.stock) + " ton"],
      ["Di dalam kiln", num(q.kiln) + " ton"],
      ["Stok Karbon Aktif Jadi", num(sim.goods(0)) + " ton"],
      ["Debu terkumpul", num(sim.dust) + " ton"],
      [
        "Iodin / abu terakhir",
        sim.lastIod ? `${num(sim.lastIod, 0)} / ${num(sim.lastAsh)}%` : "Belum ada",
      ],
    ]
      .map(([a, b]) => `<div>${a}<strong>${b}</strong></div>`)
      .join("");
    const feeding = $("onFeed").checked && (t === 0 || sim.feedNow > 0.01),
      k = q.kiln > 0,
      c = q.cool > 0,
      w = q.wash > 0,
      d = q.dry > 0,
      dusty = feeding && p.grindLoss > 0;
    scene?.set({
      speed: run ? 1.2 + Math.sqrt(+$("speed").value) * 1.1 : 0,
      on:
        t === 0
          ? Array(14).fill(false)
          : [
              feeding,
              feeding,
              feeding,
              c,
              c,
              c && p.sieve > 0,
              c,
              d,
              d || (!p.wash && c),
              k,
              k,
              w,
              dusty,
              dusty,
            ],
      reset: t === 0,
      steam: (sim.feedNow * p.steam * 1000) / 24,
      dust: dusty ? (sim.feedNow * p.grindLoss) / (100 - p.grindLoss) : 0,
      temp: p.temp,
      fill: k ? Math.max(0.15, q.kiln / p.kilns / 5) : 0,
      stock: sim.stock,
      masuk: sim.supplied,
      gran: sim.goods(0),
      pow: sim.goods(1),
      kirim: [sim.shipGran, sim.shipPow],
    });
    const n = sim.hist.length,
      key = n + "|" + $("c3").clientWidth;
    if (force || key !== histKey) {
      histKey = key;
      const every = Math.max(1, Math.ceil(n / 240)),
        h = sim.hist.filter((_, i) => i % every === 0 || i === n - 1),
        end = Math.max(48, h[h.length - 1].t),
        xf = (v) => (v < 72 ? `${num(v, 0)} jam` : `${num(v / 24, 1)} hari`);
      const e = h[h.length - 1];
      chart("c3", {
        xs: h.map((a) => a.t),
        ys: h.map((a) => a.gran),
        xf,
        yf: (v) => num(v) + " ton",
        xmax: end,
        xt: [0, end / 2, end],
        now: n > 1 ? [e.t, e.gran] : null,
      });
    }
  }
  function compare() {
    const rows = [{ name: "Setelan sekarang", p }, ...saved];
    $("cmp").innerHTML =
      `<table><thead><tr><th>Skenario</th><th>Butiran, ton/hari</th><th>Iodin</th><th>Abu</th><th>Rendemen</th><th>Biochar, ton/hari</th><th>Uap, kg/jam</th><th>Laba/bulan</th><th></th></tr></thead><tbody>${rows
        .map((s, i) => {
          const r = steady(s.p);
          return `<tr><td><b>${esc(s.name)}</b></td><td>${num(r.gran, 2)}</td><td>${num(r.iod, 0)}</td><td>${num(r.ashGran)}%</td><td>${num(r.yield * 100)}%</td><td>${num(r.used)}</td><td>${num(r.steamKg, 0)}</td><td>${rp(bisnis(s.p, r).laba)}</td><td>${i ? `<button data-load="${i - 1}">Pakai</button> <button data-del="${i - 1}" aria-label="Hapus ${esc(s.name)}">Hapus</button>` : ""}</td></tr>`;
        })
        .join("")}</tbody></table>`;
  }
  $("cmp").onclick = (e) => {
    const { load, del } = e.target.dataset;
    if (load) {
      p = { ...saved[load].p };
      change({});
      restart();
    } else if (del) {
      saved.splice(del, 1);
      store.set("ska-saved", saved);
      compare();
    }
  };
  $("save").onclick = () => {
    const name = $("name").value.trim() || `Skenario ${saved.length + 1}`,
      i = saved.findIndex((s) => s.name === name);
    if (i < 0) saved.push({ name, p: { ...p } });
    else saved[i] = { name, p: { ...p } };
    store.set("ska-saved", saved);
    $("name").value = `Skenario ${saved.length + 1}`;
    compare();
  };
  $("csv").onclick = () => {
    const cell = (v) => {
      let s = typeof v === "number" ? String(+v.toFixed(3)).replace(".", ",") : String(v);
      if (typeof v === "string" && /^[=+\-@]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const all = [{ name: "Setelan sekarang", p }, ...saved],
      R = all.map((s) => {
        const r = steady(s.p),
          b = bisnis(s.p, r);
        return {
          ...r,
          penjualan: b.masuk,
          biaya: b.total,
          laba: b.laba,
          impasJual: b.impasJual,
          impasBio: b.impasBio,
          investasi: b.investasi,
        };
      }),
      rows = [
        ["Parameter", ...all.map((s) => s.name)],
        ["Ukuran kiln", ...all.map((s) => `${num(SIZES[s.p.size].d)} x ${SIZES[s.p.size].l} m`)],
        ["Cuci asam", ...all.map((s) => (s.p.wash ? "ya" : "tidak"))],
        ["Bahan bakar utama", ...all.map((s) => BAKAR[s.p.bakar])],
        ...[...FIELDS, ...ISIAN].map((f) => [`${f[1]} (${f[2]})`, ...all.map((s) => s.p[f[0]])]),
        [],
        ["Hasil"],
        ...[
          ["Butiran (ton/hari)", "gran"],
          ["Serbuk (ton/hari)", "powder"],
          ["Debu biochar (ton/hari)", "dust"],
          ["Iodin (mg/g)", "iod"],
          ["Abu butiran (%)", "ashGran"],
          ["Biochar terpakai (ton/hari)", "used"],
          ["Uap (kg/jam)", "steamKg"],
          ["Penjualan (Rp/bulan)", "penjualan"],
          ["Biaya (Rp/bulan)", "biaya"],
          ["Laba (Rp/bulan)", "laba"],
          ["Harga jual butiran impas (Rp/kg)", "impasJual"],
          ["Harga biochar impas (Rp/kg)", "impasBio"],
          ["Investasi (Rp)", "investasi"],
        ].map(([n, k]) => [n, ...R.map((r) => r[k])]),
        [],
        [
          "Riwayat simulasi: jam",
          "Butiran (ton)",
          "Serbuk (ton)",
          "Debu biochar (ton)",
          "Stok biochar (ton)",
        ],
        ...sim.hist.map((h) => [h.t, h.gran, h.powder, h.dust, h.stock]),
      ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n")], {
        type: "text/csv",
      }),
    );
    a.download = "simulasi-karbon-aktif.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  let panOn = false;
  const panning = (v) => {
    panOn = v;
    $("pan").setAttribute("aria-pressed", v);
    $("view").classList.toggle("pan", v);
    scene.pan(v);
  };
  const pick = (i) => {
    sel = i;
    scene?.select(i, true);
    stage();
  };
  try {
    scene = createScene(
      $("view"),
      $("tags"),
      S,
      pick,
      (i) => sim.goods(i),
      (i, n) => sim.ship(i, n),
    );
    $("zi").onclick = () => scene.zoom(0.75);
    $("zo").onclick = () => scene.zoom(1.33);
    $("pan").onclick = () => panning(!panOn);
    $("all").onclick = () => {
      panning(false);
      scene.home();
    };
  } catch (e) {
    console.error(e);
    scene = null;
    $("view").innerHTML =
      '<p class="card">Tampilan 3D tidak dapat dibuka di peramban ini. Perhitungan tetap berjalan.</p>';
  }
  $("full").onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else
      $("hero")
        .requestFullscreen?.()
        .catch(() => {});
  };
  listen(document, "fullscreenchange", () => {
    $("full").textContent = document.fullscreenElement ? "Keluar layar penuh" : "Layar penuh";
  });
  // Pindah tab; alamat #bisnis membuka tab bisnis langsung
  function buka(tab) {
    const b = tab === "bisnis";
    $("bisnis").hidden = !b;
    for (const id of ["hero", "detail", "bawah"]) $(id).hidden = b;
    document.querySelectorAll(".tabs button").forEach((e) => {
      if (e.dataset.tab === tab) e.setAttribute("aria-current", "page");
      else e.removeAttribute("aria-current");
    });
    scrollTo({ top: 0, behavior: "instant" });
  }
  listen(document, "click", (e) => {
    const t = e.target.closest?.("[data-tab]")?.dataset.tab;
    if (!t) return;
    history.replaceState(history.state, "", t === "bisnis" ? "#bisnis" : location.pathname);
    buka(t);
  });
  listen(window, "hashchange", () => buka(location.hash === "#bisnis" ? "bisnis" : "simulasi"));
  fillInputs();
  render();
  scene?.shadows();
  scene?.home(true);
  buka(location.hash === "#bisnis" ? "bisnis" : "simulasi");
  const ro = new ResizeObserver(() => render());
  ro.observe($("c1"));
  let last = performance.now(),
    owed = 0;
  const jam = setInterval(() => {
    const now = performance.now(),
      dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (!run) return;
    owed += dt * $("speed").value;
    const h = 0.1;
    while (owed >= h) {
      sim.step(h, p, { supply: $("onSupply").checked, feed: $("onFeed").checked });
      owed -= h;
    }
    live();
  }, 100);
  return () => {
    lepas.abort();
    clearInterval(jam);
    ro.disconnect();
    scene?.buang();
  };
}
