import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { Teks } from "@/lib/beranda-teks";

type Keadaan = "foto" | "memuat" | "main" | "jeda";

// Ukuran (byte) dipakai untuk bilah pemuatan bila server tidak menyebutkannya.
const lebar = { url: "/video/hero-lebar.mp4", ukuran: 6915346 };
const tegak = { url: "/video/hero-tegak.mp4", ukuran: 2851736 };

/** Unduh berkas sambil melaporkan kemajuannya (0 sampai 1). */
async function unduh(
  { url, ukuran }: typeof lebar,
  batal: AbortSignal,
  lapor: (n: number) => void,
) {
  const jawab = await fetch(url, { signal: batal });
  if (!jawab.ok || !jawab.body) throw new Error(`Video gagal dimuat: ${jawab.status}`);
  const total = Number(jawab.headers.get("content-length")) || ukuran;
  const pembaca = jawab.body.getReader();
  const potongan: BlobPart[] = [];
  let diterima = 0;
  for (;;) {
    const { done, value } = await pembaca.read();
    if (done) break;
    potongan.push(value);
    diterima += value.length;
    lapor(Math.min(diterima / total, 1));
  }
  return new Blob(potongan, { type: "video/mp4" });
}

/**
 * Video latar hero. Foto di belakangnya tampil lebih dulu dan tetap tampil bila video
 * gagal dimuat. Pengunjung yang memilih gerak minimal atau hemat data hanya melihat
 * foto, dan dapat memutar video lewat tombol.
 */
export function HeroVideo({ t }: { t: Teks["video"] }) {
  const video = useRef<HTMLVideoElement>(null);
  const unduhan = useRef<AbortController | null>(null);
  const alamat = useRef<string | null>(null);
  const [keadaan, setKeadaan] = useState<Keadaan>("foto");
  const [kemajuan, setKemajuan] = useState(0);
  const [tampil, setTampil] = useState(false);

  const mulai = useCallback(async () => {
    const el = video.current;
    if (!el) return;
    if (!alamat.current) {
      const kendali = new AbortController();
      unduhan.current = kendali;
      setKemajuan(0);
      setKeadaan("memuat");
      const sempit = window.matchMedia("(width < 800px)").matches;
      try {
        const isi = await unduh(sempit ? tegak : lebar, kendali.signal, setKemajuan);
        if (kendali.signal.aborted) return;
        alamat.current = URL.createObjectURL(isi);
        el.src = alamat.current;
      } catch {
        if (!kendali.signal.aborted) setKeadaan("foto");
        return;
      }
    }
    // React tidak menulis atribut muted; tanpa ini peramban menolak putar otomatis.
    el.muted = true;
    try {
      await el.play();
    } catch {
      setKeadaan("jeda");
    }
  }, []);

  useEffect(() => {
    const hemat = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const diam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!hemat && !diam) void mulai();
    return () => {
      unduhan.current?.abort();
      if (alamat.current) URL.revokeObjectURL(alamat.current);
      alamat.current = null;
    };
  }, [mulai]);

  // Hentikan sementara selama hero tidak terlihat supaya hemat baterai.
  useEffect(() => {
    const el = video.current;
    if (!el || keadaan !== "main") return;
    const amati = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) void el.play().catch(() => setKeadaan("jeda"));
      else el.pause();
    });
    amati.observe(el);
    return () => amati.disconnect();
  }, [keadaan]);

  const persen = Math.round(kemajuan * 100);

  return (
    <>
      <video
        ref={video}
        muted
        loop
        playsInline
        aria-hidden
        tabIndex={-1}
        onPlaying={() => {
          setTampil(true);
          setKeadaan("main");
        }}
        className={`hero-video ${tampil ? "opacity-100" : "opacity-0"}`}
      />
      <div className="hero-tirai" aria-hidden />
      {keadaan === "memuat" ? (
        <div
          role="progressbar"
          aria-label={t.loading}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={persen}
          className="hero-muat"
        >
          <span>
            {t.loading} {persen}%
          </span>
          <div>
            <div style={{ transform: `scaleX(${kemajuan})` }} />
          </div>
        </div>
      ) : (
        <button
          type="button"
          aria-label={keadaan === "main" ? t.pause : t.play}
          onClick={() => {
            if (keadaan === "main") {
              setKeadaan("jeda");
              video.current?.pause();
            } else {
              void mulai();
            }
          }}
          className="hero-putar"
        >
          {keadaan === "main" ? <Pause aria-hidden /> : <Play aria-hidden />}
        </button>
      )}
    </>
  );
}
