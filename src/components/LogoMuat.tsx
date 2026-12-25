import { useId } from "react";

// Digambar ulang dari logo Indocarbonesia supaya tajam di semua ukuran.
const HURUF_C =
  "M79.3 1 116.8 22.4Q104.5 34.5 99.7 52L80.5 41.5 40.5 64V114.5L80.3 136.5 130.2 107 163 126 79.3 178.7 1.6 134.8V45.3Z";
const DAUN =
  "M184 2C164 13 153 9.5 137 17.5 114 28 102.5 48 104.3 82.5 113 59 129 42 161 29.7 137 43.5 123 54 114.7 78 130 74 139 77.5 153 72 175 63 187 38 184 2Z";
// Garis tengah huruf C, dari ujung kanan bawah memutar sampai dekat daun.
const JALUR_C = "M160 108 80.2 157.6 21 124.6V54.6L80 21.3 113 40";

/** Bilah pemuatan berbentuk logo: huruf C terisi mengikuti kemajuan (0 sampai 1), lalu daun tumbuh. */
export function LogoMuat({ kemajuan, className }: { kemajuan: number; className?: string }) {
  const id = useId();
  const isi = Math.min(kemajuan / 0.85, 1);
  const daun = Math.max((kemajuan - 0.8) / 0.2, 0);

  return (
    <svg viewBox="-4 -4 196 188" aria-hidden className={`logo-muat ${className ?? ""}`}>
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.5" stopColor="#e30613" />
          <stop offset="0.5" stopColor="#ffffff" />
        </linearGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="230" height="220">
          <path
            d={JALUR_C}
            pathLength={100}
            fill="none"
            stroke="#fff"
            strokeWidth={56}
            strokeDasharray="100 200"
            strokeDashoffset={100 - isi * 100}
          />
        </mask>
      </defs>
      <path d={HURUF_C} fill="#fff" opacity={0.16} />
      <path d={DAUN} fill="#fff" opacity={0.16} />
      <path d={HURUF_C} fill={`url(#${id}w)`} mask={`url(#${id}m)`} />
      <g className="logo-muat-daun">
        <path
          d={DAUN}
          fill="#35b83c"
          style={{ transform: `scale(${daun})`, opacity: Math.min(daun * 3, 1) }}
        />
      </g>
    </svg>
  );
}
