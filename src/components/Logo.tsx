type Props = { className?: string };

/** Logo beranimasi. Versi diam dipakai bila pengunjung mematikan animasi di perangkatnya. */
export function Logo({ className }: Props) {
  return (
    <picture>
      <source srcSet="/logo-indocarbonesia-diam.webp" media="(prefers-reduced-motion: reduce)" />
      <img
        src="/logo-indocarbonesia-animasi.webp"
        alt="Indocarbonesia"
        width={600}
        height={106}
        className={className}
      />
    </picture>
  );
}
