import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect } from "react";

import { SimulasiApp } from "@/components/SimulasiApp";
import { supabase } from "@/integrations/supabase/client";
import { ambilSimulasi } from "@/lib/simulasi.functions";

const title = "PKS Biochar Activated Carbon Simulation";

export const Route = createFileRoute("/simulasi")({
  // Sesi login tersimpan di peramban, jadi pemeriksaan berjalan di sana, lalu diulang server.
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/masuk", replace: true });
  },
  loader: () => ambilSimulasi(),
  head: () => ({
    meta: [{ title }, { name: "robots", content: "noindex" }],
  }),
  pendingComponent: () => <p className="p-8">Memeriksa login…</p>,
  component: Simulasi,
});

function Simulasi() {
  const { markup } = Route.useLoaderData();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      // Muat ulang penuh supaya isi simulasi tidak tertinggal di memori halaman.
      if (event === "SIGNED_OUT") window.location.replace("/masuk");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const keluar = useCallback(() => {
    void supabase.auth.signOut({ scope: "local" });
  }, []);

  return <SimulasiApp markup={markup} onKeluar={keluar} />;
}
