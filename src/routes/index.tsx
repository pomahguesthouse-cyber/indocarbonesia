import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Globe, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

import { FormPenawaran } from "@/components/FormPenawaran";
import { Logo } from "@/components/Logo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { teks, type Bahasa } from "@/lib/beranda-teks";

const title = "Indocarbonesia | Activated Carbon from Indonesia";
const description =
  "Activated carbon from Indonesian palm kernel shell for water treatment, air purification and industrial processes.";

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
  component: Beranda,
});

const bagian = ["home", "products", "applications", "about"] as const;
const produk = [
  { id: "granular", gambar: "/images/granular.webp" },
  { id: "powdered", gambar: "/images/powdered.webp" },
] as const;
const KUNCI = "bahasa";
const wadah = "mx-auto w-full max-w-[1520px] px-5 md:px-12";

function Beranda() {
  const [bahasa, setBahasa] = useState<Bahasa>("en");
  const [aktif, setAktif] = useState<string>("home");
  const [menu, setMenu] = useState(false);
  const [rinci, setRinci] = useState<(typeof produk)[number]["id"] | null>(null);
  const [jenis, setJenis] = useState(0);
  const t = teks[bahasa];

  useEffect(() => {
    if (localStorage.getItem(KUNCI) === "id") setBahasa("id");
  }, []);

  useEffect(() => {
    document.documentElement.lang = bahasa;
    return () => {
      document.documentElement.lang = "id";
    };
  }, [bahasa]);

  // Tandai menu sesuai bagian yang sedang melewati sepertiga atas layar.
  useEffect(() => {
    const amati = new IntersectionObserver(
      (isi) => isi.forEach((e) => e.isIntersecting && setAktif(e.target.id)),
      { rootMargin: "-33% 0px -66% 0px" },
    );
    bagian.forEach((id) => {
      const el = document.getElementById(id);
      if (el) amati.observe(el);
    });
    return () => amati.disconnect();
  }, []);

  function pilihBahasa(b: Bahasa) {
    setBahasa(b);
    localStorage.setItem(KUNCI, b);
  }

  const tautan = bagian.map((id) => (
    <a
      key={id}
      href={`#${id}`}
      aria-current={aktif === id ? "location" : undefined}
      onClick={() => setMenu(false)}
      className="tautan-menu"
    >
      {t.nav[id]}
    </a>
  ));

  const pilihan = (
    <div role="group" aria-label={t.language} className="flex items-center gap-3">
      <Globe aria-hidden className="size-7" strokeWidth={1.6} />
      {(["en", "id"] as const).map((b) => (
        <button
          key={b}
          type="button"
          aria-pressed={bahasa === b}
          onClick={() => pilihBahasa(b)}
          className="min-h-11 px-1 font-semibold uppercase aria-pressed:text-primary [&+&]:border-l"
        >
          {b}
        </button>
      ))}
    </div>
  );

  const detail = rinci && t.products[rinci];

  return (
    <div className="beranda min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-white">
        <div className={`${wadah} flex h-[72px] items-center justify-between gap-6 xl:h-[85px]`}>
          <a href="#home" aria-label="Indocarbonesia" className="shrink-0">
            <Logo className="h-10 w-auto shrink-0 sm:h-12 2xl:h-[58px]" />
          </a>
          <nav
            aria-label={t.menu}
            className="hidden items-center gap-8 whitespace-nowrap xl:flex 2xl:gap-14"
          >
            {tautan}
          </nav>
          <div className="hidden items-center gap-6 xl:flex 2xl:gap-9">
            {pilihan}
            <a href="#quote" className="tombol-gelap">
              {t.quote} <ArrowUpRight aria-hidden className="size-5" />
            </a>
          </div>
          <button
            type="button"
            aria-label={t.menu}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
            className="grid size-11 place-items-center xl:hidden"
          >
            {menu ? <X className="size-7" /> : <Menu className="size-7" />}
          </button>
        </div>
        {menu && (
          <div className={`${wadah} grid justify-items-start gap-5 border-t pb-7 pt-5 xl:hidden`}>
            {tautan}
            {pilihan}
            <a href="#quote" onClick={() => setMenu(false)} className="tombol-gelap">
              {t.quote} <ArrowUpRight aria-hidden className="size-5" />
            </a>
          </div>
        )}
      </header>

      <main>
        <section
          id="home"
          className="relative scroll-mt-24 overflow-hidden bg-[#010b0c] text-white"
        >
          <img
            src="/images/hero-carbon.webp"
            alt=""
            width={2458}
            height={842}
            fetchPriority="high"
            className="h-64 w-full object-cover object-[78%_50%] sm:h-96 xl:absolute xl:inset-0 xl:h-full xl:object-right"
          />
          {/* Menjaga teks tetap terbaca saat foto terpotong di layar laptop kecil. */}
          <div
            aria-hidden
            className="absolute inset-0 hidden bg-linear-to-r from-[#010b0c] from-35% to-transparent to-65% xl:block 2xl:hidden"
          />
          <div
            className={`${wadah} relative flex flex-col justify-center py-10 xl:min-h-[528px] xl:py-16 min-[1800px]:min-h-[620px]`}
          >
            <p className="flex items-center gap-5 text-sm font-semibold uppercase tracking-[0.18em] text-[#66f3ce] md:text-xl">
              {t.eyebrow}
              <span aria-hidden className="hidden h-0.5 w-[200px] bg-current sm:block" />
            </p>
            <h1 className="mt-5 text-[2.6rem] font-extrabold leading-[1] tracking-[-0.02em] sm:text-6xl xl:text-[4.5rem]">
              {t.title[0]}
              <br />
              {t.title[1]}
            </h1>
            <p className="mt-6 max-w-[640px] text-lg leading-snug md:text-2xl md:leading-[1.28]">
              {t.lead}
            </p>
            <a href="#products" className="tombol-mint mt-8 self-start">
              {t.explore} <ArrowRight aria-hidden className="size-7" />
            </a>
          </div>
        </section>

        <section id="products" className={`${wadah} scroll-mt-20 pb-20 pt-10`}>
          <p className="label-bagian">{t.productsLabel}</p>
          <h2 className="judul-bagian">{t.productsTitle}</h2>
          <div className="mt-7 grid gap-7 lg:grid-cols-2">
            {produk.map(({ id, gambar }) => (
              <article key={id} className="relative overflow-hidden rounded-md bg-[#f0efeb]">
                <img
                  src={gambar}
                  alt=""
                  width={1412}
                  height={478}
                  loading="lazy"
                  className="h-[170px] w-full object-cover object-right sm:h-[240px] xl:h-auto"
                />
                <div className="flex flex-col justify-center px-5 pb-3 pt-5 sm:absolute sm:inset-0 sm:py-5 sm:pl-10 xl:pl-12">
                  <h3 className="text-[1.6rem] font-bold leading-[1.02] tracking-[-0.01em] sm:text-4xl xl:text-[2.4rem]">
                    {t.products[id].name.map((baris) => (
                      <span key={baris} className="sm:block">
                        {baris}{" "}
                      </span>
                    ))}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setRinci(id)}
                    aria-label={`${t.details}: ${t.products[id].name.join(" ")}`}
                    className="mt-2 inline-flex min-h-11 items-center gap-2 self-start text-lg font-semibold text-primary xl:text-xl"
                  >
                    <span className="border-b border-current">{t.details}</span>
                    <ArrowUpRight aria-hidden className="size-6" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="applications" className="scroll-mt-20 bg-white">
          <div className={`${wadah} py-20`}>
            <p className="label-bagian">{t.applicationsLabel}</p>
            <h2 className="judul-bagian">{t.applicationsTitle}</h2>
            <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-12">
              {t.applications.map((a) => (
                <div key={a.title} className="border-t-2 border-primary pt-5">
                  <h3 className="text-2xl font-bold">{a.title}</h3>
                  <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{a.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="about" className={`${wadah} scroll-mt-20 py-20`}>
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="label-bagian">{t.aboutLabel}</p>
              <h2 className="judul-bagian text-balance">{t.aboutTitle}</h2>
            </div>
            <p className="max-w-[65ch] text-xl leading-relaxed lg:pt-9">{t.about}</p>
          </div>
        </section>

        <section id="quote" className="scroll-mt-20 bg-[#02343b] text-white">
          <div className={`${wadah} grid gap-10 py-20 lg:grid-cols-[1fr_1.3fr] lg:gap-16`}>
            <div>
              <h2 className="judul-bagian text-balance">{t.quoteTitle}</h2>
              <p className="mt-4 max-w-md text-xl leading-relaxed text-white/80">{t.quoteText}</p>
            </div>
            <FormPenawaran t={t} jenis={jenis} onJenis={setJenis} />
          </div>
        </section>
      </main>

      <footer className="bg-white">
        <div
          className={`${wadah} flex flex-wrap items-center justify-between gap-5 py-8 text-muted-foreground`}
        >
          <p>© 2026 Indocarbonesia</p>
          <Link to="/simulasi" className="inline-flex min-h-11 items-center hover:text-primary">
            {t.simulation}
          </Link>
        </div>
      </footer>

      <Dialog open={rinci !== null} onOpenChange={(buka) => !buka && setRinci(null)}>
        <DialogContent className="beranda max-h-[90vh] max-w-xl overflow-y-auto bg-white p-0 text-foreground">
          {rinci && detail && (
            <>
              <img
                src={produk.find((p) => p.id === rinci)?.gambar}
                alt=""
                className="h-48 w-full object-cover object-right"
              />
              <div className="px-6 pb-7">
                <DialogHeader className="text-left">
                  <DialogTitle className="text-3xl font-bold">{detail.name.join(" ")}</DialogTitle>
                  <DialogDescription className="text-base leading-relaxed">
                    {detail.text}
                  </DialogDescription>
                </DialogHeader>
                <h3 className="mt-5 font-bold">{detail.usesTitle}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {detail.uses.map((u) => (
                    <li key={u}>{u}</li>
                  ))}
                </ul>
                <p className="mt-5 text-muted-foreground">{t.spec}</p>
                <a
                  href="#quote"
                  onClick={() => {
                    setJenis(rinci === "granular" ? 0 : 1);
                    setRinci(null);
                  }}
                  className="tombol-gelap mt-6"
                >
                  {t.quote} <ArrowUpRight aria-hidden className="size-5" />
                </a>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
