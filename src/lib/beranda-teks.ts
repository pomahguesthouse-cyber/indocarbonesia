export type Bahasa = "en" | "id";

const en = {
  nav: { home: "Home", products: "Products", applications: "Applications", about: "About Us" },
  menu: "Menu",
  quote: "Request a Quote",
  language: "Language",
  eyebrow: "Made from PKS biochar",
  title: ["Activated Carbon", "from Indonesia."],
  lead: [
    "Made from palm kernel shell (PKS) biochar for",
    "water treatment, air purification and industrial processes.",
  ],
  explore: "Explore Products",
  video: { loading: "Loading video" },
  productsLabel: "Our products",
  productsTitle: "Choose your carbon grade",
  productsText:
    "Our activated carbon is made from palm kernel shell (PKS) biochar that is activated with steam. The biochar is also available on its own, without activation.",
  pack: "Packaging: 25 kg bag",
  slides: ["Show the packaging", "Show the product"] as [string, string],
  details: "View details",
  close: "Close",
  products: {
    granular: {
      name: ["Granular", "Activated", "Carbon"],
      source: "Raw material: palm kernel shell (PKS) biochar",
      text: "Hard, irregular granules that stay in place while water or gas flows through them. They are packed into a filter bed and replaced once the carbon is spent.",
      usesTitle: "Commonly used in",
      uses: ["Fixed-bed water filters", "Air and gas filters", "Continuous industrial processes"],
    },
    powdered: {
      name: ["Powdered", "Activated", "Carbon"],
      source: "Raw material: palm kernel shell (PKS) biochar",
      text: "Fine powder that is mixed directly into a liquid, then removed by settling or filtration. The dose can be adjusted from one batch to the next.",
      usesTitle: "Commonly used in",
      uses: ["Dosing in water treatment", "Decolorizing liquids", "Batch processes"],
    },
    biochar: {
      name: ["PKS Biochar", "Unactivated", "Carbon"],
      source: "Raw material: palm kernel shell (PKS)",
      text: "Palm kernel shell that has been heated with little oxygen until it becomes carbon. It has not been activated with steam, so it adsorbs far less than activated carbon and does not replace it in filters.",
      usesTitle: "Commonly used as",
      uses: [
        "Raw material for making activated carbon",
        "Soil and compost amendment",
        "Solid fuel for industry",
      ],
    },
  },
  spec: "Ask us for the current specification and test results before you order.",
  applicationsLabel: "Applications",
  applicationsTitle: "Where activated carbon works",
  applications: [
    {
      title: "Water treatment",
      text: "Helps reduce organic matter, odor and certain tastes in filtered water.",
    },
    {
      title: "Air purification",
      text: "Adsorbs certain compounds that cause odor in air filtration systems.",
    },
    {
      title: "Industrial processes",
      text: "Supports purification and separation steps, matched to the material and the process.",
    },
  ],
  aboutLabel: "About us",
  aboutTitle: "From PKS biochar to activated carbon",
  about:
    "Indocarbonesia makes activated carbon from PKS biochar. PKS is palm kernel shell, a by-product of palm oil mills. The shell is first heated with little oxygen until it becomes biochar. Steam at high temperature then opens the fine pores that let the carbon adsorb substances from water and air.",
  quoteTitle: "Tell us what you need",
  quoteText: "Share the grade, the quantity and how you plan to use it.",
  form: {
    name: "Name",
    company: "Company",
    grade: "Carbon grade",
    grades: [
      "Granular activated carbon",
      "Powdered activated carbon",
      "PKS biochar (unactivated carbon)",
      "Not sure yet",
    ],
    quantity: "Quantity",
    quantityHint: "For example, 5 tonnes per month",
    message: "Intended use",
    whatsapp: "Send via WhatsApp",
    email: "Send via email",
    pending: "Our contact details will be available here soon.",
    subject: "Quote request",
  },
  simulation: "Simulation login",
};

export type Teks = typeof en;

const id: Teks = {
  nav: { home: "Beranda", products: "Produk", applications: "Kegunaan", about: "Tentang Kami" },
  menu: "Menu",
  quote: "Minta Penawaran",
  language: "Bahasa",
  eyebrow: "Dibuat dari biochar PKS",
  title: ["Karbon Aktif", "dari Indonesia."],
  lead: [
    "Dibuat dari biochar cangkang sawit (PKS) untuk",
    "pengolahan air, pemurnian udara, dan proses industri.",
  ],
  explore: "Lihat Produk",
  video: { loading: "Memuat video" },
  productsLabel: "Produk kami",
  productsTitle: "Pilih jenis karbon Anda",
  productsText:
    "Karbon aktif kami dibuat dari biochar cangkang sawit (PKS) yang diaktivasi dengan uap. Biochar itu juga tersedia tersendiri, tanpa aktivasi.",
  pack: "Kemasan: karung 25 kg",
  slides: ["Tampilkan kemasan", "Tampilkan produk"],
  details: "Lihat rincian",
  close: "Tutup",
  products: {
    granular: {
      name: ["Karbon", "Aktif", "Butiran"],
      source: "Bahan baku: biochar cangkang sawit (PKS)",
      text: "Butiran keras yang tetap di tempatnya saat air atau gas mengalir melewatinya. Butiran diisikan ke dalam tabung filter dan diganti setelah jenuh.",
      usesTitle: "Umumnya dipakai untuk",
      uses: ["Filter air", "Filter udara dan gas", "Proses industri yang berjalan terus-menerus"],
    },
    powdered: {
      name: ["Karbon", "Aktif", "Serbuk"],
      source: "Bahan baku: biochar cangkang sawit (PKS)",
      text: "Serbuk halus yang dicampurkan langsung ke cairan, lalu dipisahkan dengan pengendapan atau penyaringan. Takarannya dapat disesuaikan setiap kali proses.",
      usesTitle: "Umumnya dipakai untuk",
      uses: ["Pembubuhan di pengolahan air", "Penghilangan warna cairan", "Proses per batch"],
    },
    biochar: {
      name: ["PKS Biochar", "Karbon Tanpa", "Aktivasi"],
      source: "Bahan baku: cangkang sawit (PKS)",
      text: "Cangkang sawit yang dipanaskan dengan sedikit oksigen sampai menjadi karbon. Biochar ini belum diaktivasi dengan uap, sehingga daya serapnya jauh di bawah karbon aktif dan tidak menggantikannya di dalam filter.",
      usesTitle: "Umumnya dipakai sebagai",
      uses: [
        "Bahan baku pembuatan karbon aktif",
        "Campuran tanah dan kompos",
        "Bahan bakar padat untuk industri",
      ],
    },
  },
  spec: "Mintalah spesifikasi dan hasil uji terbaru sebelum memesan.",
  applicationsLabel: "Kegunaan",
  applicationsTitle: "Tempat karbon aktif bekerja",
  applications: [
    {
      title: "Pengolahan air",
      text: "Membantu mengurangi zat organik, bau, dan rasa tertentu pada air yang disaring.",
    },
    {
      title: "Pemurnian udara",
      text: "Menyerap senyawa tertentu penyebab bau di sistem penyaringan udara.",
    },
    {
      title: "Proses industri",
      text: "Membantu tahap pemurnian dan pemisahan, disesuaikan dengan bahan dan prosesnya.",
    },
  ],
  aboutLabel: "Tentang kami",
  aboutTitle: "Dari biochar PKS menjadi karbon aktif",
  about:
    "Indocarbonesia membuat karbon aktif dari biochar PKS. PKS (palm kernel shell) adalah cangkang sawit, hasil samping pabrik kelapa sawit. Cangkang lebih dulu dipanaskan dengan sedikit oksigen sampai menjadi biochar. Uap bersuhu tinggi lalu membuka pori halus yang membuat karbon mampu menyerap zat dari air dan udara.",
  quoteTitle: "Sampaikan kebutuhan Anda",
  quoteText: "Tuliskan jenis karbon, jumlah, dan rencana pemakaiannya.",
  form: {
    name: "Nama",
    company: "Perusahaan",
    grade: "Jenis karbon",
    grades: [
      "Karbon aktif butiran",
      "Karbon aktif serbuk",
      "PKS biochar (karbon tanpa aktivasi)",
      "Belum yakin",
    ],
    quantity: "Jumlah",
    quantityHint: "Contoh: 5 ton per bulan",
    message: "Rencana pemakaian",
    whatsapp: "Kirim lewat WhatsApp",
    email: "Kirim lewat email",
    pending: "Kontak kami akan segera tersedia di sini.",
    subject: "Permintaan penawaran",
  },
  simulation: "Masuk ke simulasi",
};

export const teks: Record<Bahasa, Teks> = { en, id };
