import { createFileRoute } from "@tanstack/react-router";

import { SimulasiApp } from "@/components/SimulasiApp";

const title = "PKS Biochar Activated Carbon Simulation";
const description =
  "Simulasi 3D pengolahan biochar cangkang sawit menjadi karbon aktif, lengkap dengan perhitungan bisnis.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SimulasiApp,
});
