import { useCallback, useEffect, useRef, useState } from "react";
import { LogoMuat } from "@/components/LogoMuat";
import type { Teks } from "@/lib/beranda-teks";

// Ukuran (byte) dipakai untuk bilah pemuatan bila server tidak menyebutkannya.
const lebar = { url: "/video/hero-lebar.mp4", ukuran: 6915346 };
const tegak = { url: "/video/hero-tegak.mp4", ukuran: 2851736 };

// Animasi logo tampil paling sedikit selama ini, supaya tidak hanya berkedip.
const MINIMAL_MS = 1400;
// Pada internet yang sangat lambat, foto dan teks tampil setelah ini sambil video terus dimuat.
const MAKSIMAL_MS = 20000;

const tunggu = (ms: number) => new Promise((selesai) => setTimeout(selesai, ms));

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

type Props = {
  t: Teks["video"];
  /** Pemuatan selesai, jadi teks hero boleh mulai muncul. */
  siap: boolean;
  onSiap: () => void;
};

/**
 * Video latar hero. Selama dimuat hanya animasi logo yang tampil. Foto dipakai bila video
 * gagal atau terlalu lama dimuat, bila peramban menolak memutarnya, dan bagi pengunjung
 * yang memilih gerak minimal atau hemat data.
 */
export function HeroVideo({ t, siap, onSiap }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [kemajuan, setKemajuan] = useState(0);
  const [main, setMain] = useState(false);
  const [foto, setFoto] = useState(false);

  const pakaiFoto = useCallback(() => {
    setFoto(true);
    onSiap();
  }, [onSiap]);

  useEffect(() => {
    const el = video.current;
    const hemat = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const diam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!el || hemat || diam) {
      pakaiFoto();
      return;
    }
    const kendali = new AbortController();
    let alamat: string | undefined;
    const muat = async () => {
      const sempit = window.matchMedia("(width < 800px)").matches;
      try {
        const [isi] = await Promise.all([
          unduh(sempit ? tegak : lebar, kendali.signal, setKemajuan),
          tunggu(MINIMAL_MS),
        ]);
        if (kendali.signal.aborted) return;
        alamat = URL.createObjectURL(isi);
        el.src = alamat;
        // React tidak menulis atribut muted; tanpa ini peramban menolak putar otomatis.
        el.muted = true;
        await el.play();
      } catch {
        if (!kendali.signal.aborted) pakaiFoto();
      }
    };
    void muat();
    return () => {
      kendali.abort();
      if (alamat) URL.revokeObjectURL(alamat);
    };
  }, [pakaiFoto]);

  useEffect(() => {
    if (siap) return;
    const batas = setTimeout(pakaiFoto, MAKSIMAL_MS);
    return () => clearTimeout(batas);
  }, [siap, pakaiFoto]);

  // Hentikan sementara selama hero tidak terlihat supaya hemat baterai.
  useEffect(() => {
    const el = video.current;
    if (!el || !main) return;
    const amati = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) el.play().catch(() => undefined);
      else el.pause();
    });
    amati.observe(el);
    return () => amati.disconnect();
  }, [main]);

  const persen = Math.round(kemajuan * 100);

  return (
    <>
      {foto && (
        <img
          src="/images/hero-carbon.webp"
          alt=""
          width={2458}
          height={842}
          className="hero-foto"
        />
      )}
      <video
        ref={video}
        muted
        loop
        playsInline
        aria-hidden
        tabIndex={-1}
        onPlaying={() => {
          setMain(true);
          onSiap();
        }}
        className={`hero-video ${main ? "opacity-100" : "opacity-0"}`}
      />
      <div className="hero-tirai" aria-hidden />
      <div className={`hero-muat ${siap ? "hero-muat-selesai" : ""}`}>
        <LogoMuat kemajuan={kemajuan} />
        <p
          role="progressbar"
          aria-label={t.loading}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={persen}
        >
          {persen}%
        </p>
      </div>
    </>
  );
}
