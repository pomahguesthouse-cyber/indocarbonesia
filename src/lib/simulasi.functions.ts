import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Isi halaman simulasi hanya dikirim server kepada pengguna yang sudah masuk. */
export const ambilSimulasi = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { markup } = await import("@/sim/markup.js");
    return { markup };
  });
