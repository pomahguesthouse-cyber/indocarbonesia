# Mesin simulasi

Jangan diubah tanpa diminta. Kode di sini JavaScript biasa, bukan komponen React.

- `model.js`: rumus proses (iodin, abu, rendemen, neraca massa).
- `bisnis.js`: perhitungan biaya, laba, dan titik impas per bulan.
- `scene.js`, `alat.js`, `kirim.js`: kamera, bentuk alat, dan animasi truk. Memakai `three` versi tepat 0.147.0; jangan dinaikkan.
- `app.js`, `markup.js`, `sim.css`: tampilan. `pasang()` dipanggil sekali di peramban oleh `src/components/SimulasiApp.tsx`.
