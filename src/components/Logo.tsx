type Props = {
  className?: string;
  /** Versi untuk latar gelap: tulisan putih dan mint. */
  terang?: boolean;
};

/** Logo beranimasi. Versi diam dipakai bila pengunjung mematikan animasi di perangkatnya. */
export function Logo({ className, terang = false }: Props) {
  const berkas = terang ? "/logo-indocarbonesia-terang" : "/logo-indocarbonesia";
  return (
    <picture>
      <source srcSet={`${berkas}-diam.webp`} media="(prefers-reduced-motion: reduce)" />
      <img
        src={`${berkas}-animasi.webp`}
        alt="Indocarbonesia"
        width={600}
        height={106}
        className={className}
      />
    </picture>
  );
}
