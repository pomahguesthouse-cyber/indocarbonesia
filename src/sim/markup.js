// Kerangka halaman. Isinya diatur app.js, jadi React tidak menggambar ulang bagian ini.
export const markup = `<section id="hero">
<div id="view"><div id="tags"></div></div>
<header><div class="merek"><img src="/logo-indocarbonesia.png" alt="Indocarbonesia" width="1016" height="180"><h1>PKS Biochar Activated Carbon Simulation</h1></div><nav class="tabs" aria-label="Halaman"><button data-tab="simulasi">Simulasi 3D</button><button data-tab="bisnis">Perhitungan bisnis</button></nav></header>
<div id="clock"><div class="run"><button id="play" class="pri">Jalankan</button><button id="again">Ulang dari nol</button>
<select id="speed" aria-label="Kecepatan simulasi"><option value="0.5">30 menit per detik</option><option value="2" selected>2 jam per detik</option><option value="8">8 jam per detik</option><option value="24">1 hari per detik</option></select></div>
<div class="tools"><label for="preset">Skenario</label><select id="preset"></select><button id="reset">Setelan awal</button></div>
<div id="live"></div>
<div class="run ctl"><button id="zo" aria-label="Perkecil">−</button><button id="zi" aria-label="Perbesar">+</button><button id="pan" aria-pressed="false" title="Seret gambar untuk menggeser. Bisa juga dengan klik kanan lalu seret, atau tombol panah.">Geser</button><button id="all">Reset tampilan</button><button id="full">Layar penuh</button></div></div>
</section>
<main id="detail">
<div class="card" id="about"><div id="stage" aria-live="polite"></div><div class="run"><label class="ck"><input type="checkbox" id="onSupply" checked> Pasokan biochar</label><label class="ck"><input type="checkbox" id="onFeed" checked> Umpan kiln</label></div></div>
<form id="inputs" class="card" autocomplete="off"></form>
<aside class="card"><div id="result"></div></aside>
</main>
<div class="low" id="bawah">
<section class="wide"><h2>Makin lama di kiln, iodin naik tetapi hasil butiran turun</h2><div class="charts"><figure><figcaption>Iodin menurut waktu tinggal, mg/g</figcaption><svg id="c1" role="img" aria-label="Grafik iodin menurut waktu tinggal"></svg></figure><figure><figcaption>Butiran menurut waktu tinggal, ton/hari</figcaption><svg id="c2" role="img" aria-label="Grafik butiran menurut waktu tinggal"></svg></figure><figure><figcaption>Butiran terkumpul selama simulasi, ton</figcaption><svg id="c3" role="img" aria-label="Grafik butiran terkumpul"></svg></figure></div></section>
<section><h2>Aliran bahan per hari</h2><div id="mass"></div></section>
<section><h2>Laba atau rugi</h2><div id="money"></div></section>
<section class="wide"><h2>Bandingkan skenario</h2><div class="save"><label for="name">Nama skenario</label><input id="name" maxlength="40" value="Skenario 1"><button id="save" class="pri">Simpan setelan ini</button><button id="csv">Unduh CSV</button></div><div class="scroll" id="cmp"></div></section>
<section class="wide" id="basis"><h2>Dasar perhitungan</h2>
<div class="cols"><div><h3>Dari data uji dan laporan</h3><ul>
<li>Iodin cangkang sawit: sekitar 300 pada umpan 900 kg/jam dan 800 pada 600 kg/jam di kiln 1,5 × 14 m, serta sekitar 1.400 setelah 13–14 jam di tungku pilot. Di antaranya diinterpolasi.</li>
<li>Rendemen: 314 kg karbon aktif dari 600 kg arang. Angka ini dipasang pada waktu 6,5 jam, nilai tengah uji 5–8 jam.</li>
<li>Silika 46–67% abu cangkang sawit, dan hampir tidak larut dalam asam klorida.</li>
<li>Klaim keluaran kiln: Xingyuan, untuk tempurung kelapa pada iodin 1.000.</li>
</ul></div>
<div><h3>Asumsi yang perlu diganti dengan data Anda</h3><ul>
<li>Pengaruh suhu memakai energi aktivasi 150 kJ/mol. Waktu 4,3 jam pada titik iodin 300 dihitung dari laju umpannya.</li>
<li>Debu gilingan 5%, pecahan halus 15%, dan 90% abu selain silika larut.</li>
<li>Tebal bata kiln 0,2 m, berat curah biochar 0,55 ton/m³, dan isi kiln maksimum 15%.</li>
<li>Pendinginan 1 jam, pencucian 4 jam, dan pengeringan 3 jam.</li>
<li>Kebutuhan uap belum pasti. AGICO mencantumkan 1,5–3 ton/jam untuk lini 2,6–8 ton/hari, jauh di atas hitungan di sini.</li></ul></div></div>
<p><b>Pakai untuk membandingkan pilihan, bukan sebagai jaminan mutu atau dasar memesan mesin.</b> Hasil uji lab biochar dan uji aktivasi vendor harus menggantikan angka di atas.</p></section>
</div>
<section id="bisnis" hidden>
<header><div class="merek"><img src="/logo-indocarbonesia.png" alt="Indocarbonesia" width="1016" height="180"><h1>Perhitungan bisnis</h1></div><nav class="tabs" aria-label="Halaman"><button data-tab="simulasi">Simulasi 3D</button><button data-tab="bisnis">Perhitungan bisnis</button></nav></header>
<div class="card" id="bAtas"><div id="bProduksi"></div><div class="tools"><label for="preset2">Skenario produksi</label><select id="preset2"></select><button id="bReset">Kembalikan angka awal</button></div></div>
<div class="bgrid"><form id="bform" class="card" autocomplete="off"></form><aside class="card" id="bHasil" aria-live="polite"></aside></div>
<div class="low">
<section><h2>Biaya per bulan</h2><div id="bBiaya"></div></section>
<section><h2>Pemakaian per bulan</h2><div id="bPakai"></div></section>
<section class="wide"><h2>Laba per bulan menurut harga biochar dan harga jual</h2><p>Dalam juta rupiah. Semua angka lain mengikuti isian di atas.</p><div class="scroll" id="bTabel"></div></section>
<section class="wide"><h2>Yang perlu diingat</h2><ul>
<li>Angka bertanda "Asumsi" adalah perkiraan. Ganti dengan harga dan penawaran yang Anda punya, terutama harga biochar, harga jual, dan harga cangkang.</li>
<li>Jika biochar berasal dari mesin Anda sendiri, isi harga yang bisa Anda dapat bila biochar itu dijual langsung. Laba di sini lalu berarti tambahan untung dari mengolahnya menjadi karbon aktif.</li>
<li>Laba sudah dikurangi penyusutan alat, tetapi belum dikurangi pajak penghasilan, bunga bank, dan modal kerja. Harga gasifier hanya tercakup dalam "Alat lain", belum dari penawaran.</li>
<li>Bahan bakar dihitung dari neraca panas. Jika kiln butuh uap 1,5–3 ton/jam seperti klaim AGICO, biayanya jauh lebih besar.</li></ul></section>
</div></section>`;
