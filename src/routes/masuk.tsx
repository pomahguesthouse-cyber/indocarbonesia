import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/masuk")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/simulasi", replace: true });
  },
  head: () => ({
    meta: [{ title: "Masuk | Indocarbonesia" }, { name: "robots", content: "noindex" }],
  }),
  component: Masuk,
});

function pesanGagal(status: number | undefined, code: string | undefined) {
  if (code === "invalid_credentials") return "Email atau kata sandi salah.";
  if (status === 429) return "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.";
  return "Belum bisa masuk. Periksa koneksi internet, lalu coba lagi.";
}

function Masuk() {
  const navigate = useNavigate();
  const [memuat, setMemuat] = useState(false);
  const [gagal, setGagal] = useState("");

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const isi = new FormData(e.currentTarget);
    setMemuat(true);
    setGagal("");
    const { error } = await supabase.auth.signInWithPassword({
      email: String(isi.get("email")).trim(),
      password: String(isi.get("password")),
    });
    if (error) {
      setGagal(pesanGagal(error.status, error.code));
      setMemuat(false);
      return;
    }
    await navigate({ to: "/simulasi", replace: true });
  }

  return (
    <main className="beranda grid min-h-screen place-items-center bg-background px-6 py-12 text-foreground">
      <div className="w-full max-w-sm">
        <Link to="/" aria-label="Kembali ke halaman depan">
          <img
            src="/logo-indocarbonesia.png"
            alt="Indocarbonesia"
            width={1016}
            height={180}
            className="h-9 w-auto"
          />
        </Link>
        <h1 className="mt-10 text-2xl font-semibold">Masuk ke simulasi</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Halaman ini hanya untuk akun yang sudah didaftarkan pengelola.
        </p>
        <form method="post" onSubmit={kirim} className="mt-8 grid gap-5">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className="h-11 bg-card"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Kata sandi</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="h-11 bg-card"
            />
          </div>
          {gagal && (
            <p role="alert" className="text-sm text-destructive">
              {gagal}
            </p>
          )}
          <Button type="submit" disabled={memuat} className="h-11">
            {memuat ? "Memeriksa…" : "Masuk"}
          </Button>
        </form>
        <p className="mt-6 text-sm text-muted-foreground">
          Lupa kata sandi? Hubungi pengelola akun.
        </p>
      </div>
    </main>
  );
}
