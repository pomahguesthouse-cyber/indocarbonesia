import { useEffect, useRef, useState } from "react";

const JEDA_MS = 4000;
const USAP_PX = 40;

type Props = {
  nama: string;
  gambar: string;
  karung: string;
  t: { pack: string; slides: readonly [string, string] };
  children: React.ReactNode;
};

/**
 * Isi kartu produk: gambar kemasan dan karbon aktif yang memudar bergantian, dengan nama produk
 * di sampingnya. Bisa diusap atau dipilih lewat titik. Berhenti saat ditunjuk atau difokus.
 */
export function SliderProduk({ nama, gambar, karung, t, children }: Props) {
  const [aktif, setAktif] = useState(0);
  const [tahan, setTahan] = useState(false);
  const awalUsap = useRef<number | null>(null);

  const ganti = () => setAktif((n) => (n + 1) % t.slides.length);

  // Bergantung pada `aktif` supaya hitungan mulai lagi setelah pengunjung memilih sendiri.
  useEffect(() => {
    if (tahan || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const jam = setInterval(() => {
      if (!document.hidden) setAktif((n) => (n + 1) % t.slides.length);
    }, JEDA_MS);
    return () => clearInterval(jam);
  }, [tahan, aktif, t.slides.length]);

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={nama}
      onPointerEnter={(e) => e.pointerType === "mouse" && setTahan(true)}
      onPointerLeave={() => setTahan(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setTahan(true)}
      onBlur={() => setTahan(false)}
      className="slider-produk"
    >
      <div
        className="slider-bingkai"
        onPointerDown={(e) => {
          awalUsap.current = e.clientX;
        }}
        onPointerUp={(e) => {
          const awal = awalUsap.current;
          awalUsap.current = null;
          if (awal !== null && Math.abs(e.clientX - awal) > USAP_PX) ganti();
        }}
      >
        <div
          className={`slider-gambar ${aktif === 0 ? "opacity-100" : "opacity-0"}`}
          aria-hidden={aktif !== 0}
        >
          <img
            src={karung}
            alt={`${nama}, ${t.pack}`}
            width={683}
            height={979}
            loading="lazy"
            draggable={false}
            className="slider-karung"
          />
        </div>
        <div
          className={`slider-gambar ${aktif === 1 ? "opacity-100" : "opacity-0"}`}
          aria-hidden={aktif !== 1}
        >
          <img
            src={gambar}
            alt={nama}
            width={1412}
            height={478}
            loading="lazy"
            draggable={false}
            className="slider-karbon"
          />
        </div>
      </div>
      <div className="slider-teks">
        {children}
        <div className="slider-titik">
          {t.slides.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              aria-current={aktif === i}
              onClick={() => setAktif(i)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
