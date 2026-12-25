import { memo, useEffect, useMemo, type MouseEvent } from "react";

import "@/sim/sim.css";

const TOMBOL_KELUAR = '<button type="button" data-keluar>Keluar</button></nav></header>';

type Props = {
  /** Dikirim server setelah login diperiksa, lihat src/lib/simulasi.functions.ts. */
  markup: string;
  onKeluar: () => void;
};

/** Three.js needs a browser, so the engine is loaded only after mount. */
export const SimulasiApp = memo(function SimulasiApp({ markup, onKeluar }: Props) {
  const html = useMemo(
    () => ({ __html: markup.replaceAll("</nav></header>", TOMBOL_KELUAR) }),
    [markup],
  );

  useEffect(() => {
    if (import.meta.env.SSR) return; // keeps three.js out of the server bundle
    let active = true;
    let detach: (() => void) | undefined;
    void import("@/sim/app.js").then(({ pasang }) => {
      if (active) detach = pasang();
    });
    return () => {
      active = false;
      detach?.();
    };
  }, []);

  const klik = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest("[data-keluar]")) onKeluar();
  };

  return <div className="sim-app" onClick={klik} dangerouslySetInnerHTML={html} />;
});
