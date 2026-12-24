import { memo, useEffect } from "react";

import { markup } from "@/sim/markup.js";
import "@/sim/sim.css";

const html = { __html: markup };

/** Three.js needs a browser, so the engine is loaded only after mount. */
export const SimulasiApp = memo(function SimulasiApp() {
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

  return <div className="sim-app" dangerouslySetInnerHTML={html} />;
});
