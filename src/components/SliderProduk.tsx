import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";

const JEDA_MS = 4000;

type Props = {
  nama: string;
  gambar: string;
  karung: string;
  t: { pack: string; slides: readonly [string, string] };
  children: React.ReactNode;
};

/**
 * Isi kartu produk: gambar kemasan dan karbon aktif yang berganti terus, dengan nama produk
 * di sampingnya. Bisa diusap atau dipilih lewat titik. Berhenti saat ditunjuk atau difokus.
 */
export function SliderProduk({ nama, gambar, karung, t, children }: Props) {
  const [bingkai, slider] = useEmblaCarousel({ loop: true, duration: 32 });
  const [aktif, setAktif] = useState(0);
  const [tahan, setTahan] = useState(false);

  useEffect(() => {
    if (!slider) return;
    const catat = () => setAktif(slider.selectedScrollSnap());
    slider.on("select", catat);
    return () => {
      slider.off("select", catat);
    };
  }, [slider]);

  // Bergantung pada `aktif` supaya hitungan mulai lagi setelah pengunjung menggeser sendiri.
  useEffect(() => {
    if (!slider || tahan) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const jam = setInterval(() => {
      if (!document.hidden) slider.scrollNext();
    }, JEDA_MS);
    return () => clearInterval(jam);
  }, [slider, tahan, aktif]);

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
      <div ref={bingkai} className="slider-bingkai">
        <div className="slider-jalur">
          <div className="slider-gambar" aria-hidden={aktif !== 0}>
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
          <div className="slider-gambar" aria-hidden={aktif !== 1}>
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
              onClick={() => slider?.scrollTo(i)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
