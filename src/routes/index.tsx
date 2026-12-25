import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, ArrowUpRight, Globe, Menu, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { FormPenawaran } from "@/components/FormPenawaran";
import { HeroVideo } from "@/components/HeroVideo";
import { Logo } from "@/components/Logo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { teks, type Bahasa } from "@/lib/beranda-teks";

const title = "Indocarbonesia | Activated Carbon from PKS Biochar";
const description =
  "Activated carbon made from palm kernel shell (PKS) biochar in Indonesia, for water treatment, air purification and industrial processes.";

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
  { id: "granular", gambar: "/images/granular.webp", karung: "/images/karung-granular.webp" },
  { id: "powdered", gambar: "/images/powdered.webp", karung: "/images/karung-powdered.webp" },
] as const;
const KUNCI = "bahasa";
const wadah = "wadah";

function Beranda() {
  const [bahasa, setBahasa] = useState<Bahasa>("en");
  const [aktif, setAktif] = useState<string>("home");
  const [diAtasHero, setDiAtasHero] = useState(true);
  const [heroSiap, setHeroSiap] = useState(false);
  const tandaiSiap = useCallback(() => setHeroSiap(true), []);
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

  // Kaca gelap selama header menutupi hero, kaca terang di atas bagian lain.
  useEffect(() => {
    const periksa = () => {
      const hero = document.getElementById("home");
      const header = document.querySelector("header");
      if (hero && header) {
        setDiAtasHero(hero.getBoundingClientRect().bottom > header.offsetHeight);
      }
    };
    periksa();
    window.addEventListener("scroll", periksa, { passive: true });
    window.addEventListener("resize", periksa);
    return () => {
      window.removeEventListener("scroll", periksa);
      window.removeEventListener("resize", periksa);
    };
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
    <div role="group" aria-label={t.language} className="pilihan-bahasa">
      <Globe aria-hidden strokeWidth={1.7} />
      {(["en", "id"] as const).map((b) => (
        <button
          key={b}
          type="button"
          aria-pressed={bahasa === b}
          onClick={() => pilihBahasa(b)}
          className="tombol-bahasa"
        >
          {b}
        </button>
      ))}
    </div>
  );

  const detail = rinci && t.products[rinci];

  return (
    <div className="beranda min-h-screen bg-background text-foreground">
      <header className={`header-kaca ${diAtasHero ? "header-gelap" : ""}`}>
        <div className="kepala">
          <a href="#home" aria-label="Indocarbonesia" className="kepala-logo">
            <span className={diAtasHero ? "opacity-0" : ""} aria-hidden={diAtasHero}>
              <Logo className="h-full w-auto" />
            </span>
            <span className={diAtasHero ? "" : "opacity-0"} aria-hidden={!diAtasHero}>
              <Logo terang className="h-full w-auto" />
            </span>
          </a>
          <nav aria-label={t.menu} className="kepala-menu">
            {tautan}
          </nav>
          <div className="kepala-kanan">
            {pilihan}
            <a href="#quote" className="tombol-gelap">
              {t.quote} <ArrowUpRight aria-hidden />
            </a>
          </div>
          <button
            type="button"
            aria-label={t.menu}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
            className="kepala-tombol"
          >
            {menu ? <X className="size-7" /> : <Menu className="size-7" />}
          </button>
        </div>
        {menu && (
          <div className="menu-buka">
            {tautan}
            {pilihan}
            <a href="#quote" onClick={() => setMenu(false)} className="tombol-gelap">
              {t.quote} <ArrowUpRight aria-hidden />
            </a>
          </div>
        )}
      </header>

      <main>
        <section id="home" className={`hero ${heroSiap ? "" : "hero-memuat"}`}>
          <HeroVideo t={t.video} siap={heroSiap} onSiap={tandaiSiap} />
          <div className="hero-isi">
            <p className="hero-label">
              {t.eyebrow}
              <span aria-hidden />
            </p>
            <h1>
              {t.title[0]}
              <br />
              {t.title[1]}
            </h1>
            <p className="hero-teks">
              {t.lead[0]} <br className="hidden min-[800px]:block" />
              {t.lead[1]}
            </p>
            <a href="#products" className="tombol-mint">
              {t.explore} <ArrowRight aria-hidden />
            </a>
          </div>
          <a href="#products" aria-label={t.explore} className="hero-panah">
            <ArrowDown aria-hidden />
          </a>
        </section>

        <section id="products" className={`${wadah} scroll-mt-20 pb-20 pt-10`}>
          <p className="label-bagian">{t.productsLabel}</p>
          <h2 className="judul-bagian">{t.productsTitle}</h2>
          <p className="mt-2 text-lg leading-relaxed text-muted-foreground">{t.productsText}</p>
          <div className="mt-7 grid gap-7 min-[1000px]:grid-cols-2">
            {produk.map(({ id, gambar, karung }) => (
              <article key={id} className="relative overflow-hidden rounded-md bg-[#f0efeb]">
                <div className="relative h-[290px] min-[600px]:h-[340px] min-[1000px]:h-[calc(var(--u)*410)]">
                  <img
                    src={gambar}
                    alt=""
                    width={1412}
                    height={478}
                    loading="lazy"
                    className="absolute inset-x-0 bottom-0 h-[62%] w-full object-cover object-right [mask-image:linear-gradient(transparent,black_25%)]"
                  />
                  <img
                    src={karung}
                    alt={`${t.products[id].name.join(" ")}, ${t.pack}`}
                    width={683}
                    height={979}
                    loading="lazy"
                    className="absolute bottom-[4%] left-1/2 h-[91%] w-auto -translate-x-1/2 drop-shadow-[0_10px_12px_rgb(1_26_28/0.35)] min-[600px]:left-auto min-[600px]:right-[8%] min-[600px]:translate-x-0"
                  />
                </div>
                <div className="flex flex-col justify-center px-5 pb-3 pt-5 min-[600px]:absolute min-[600px]:inset-0 min-[600px]:py-5 min-[600px]:pl-10 min-[1000px]:pl-[calc(var(--u)*48)]">
                  <h3 className="judul-produk">
                    {t.products[id].name.map((baris) => (
                      <span key={baris} className="min-[600px]:block">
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
        <DialogContent className="beranda max-h-[92svh] max-w-xl overflow-y-auto bg-white p-0 min-[600px]:max-w-[min(56rem,94vw)] text-foreground">
          {rinci && detail && (
            <div className="grid min-[600px]:grid-cols-[2fr_3fr]">
              <div className="grid place-items-center bg-[#e6e8e5] p-6">
                <img
                  src={produk.find((p) => p.id === rinci)?.karung}
                  alt={`${detail.name.join(" ")}, ${t.pack}`}
                  width={683}
                  height={979}
                  className="h-auto max-h-[42svh] w-auto max-w-full drop-shadow-[0_10px_14px_rgb(1_26_28/0.28)] min-[600px]:max-h-[70svh]"
                />
              </div>
              <div className="self-center px-6 py-7 min-[600px]:pr-10">
                <DialogHeader className="text-left">
                  <DialogTitle className="text-3xl font-bold">{detail.name.join(" ")}</DialogTitle>
                  <DialogDescription className="text-base leading-relaxed">
                    {detail.text}
                  </DialogDescription>
                </DialogHeader>
                <p className="mt-4 font-semibold text-primary">
                  {t.source}
                  <br />
                  {t.pack}
                </p>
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
                  {t.quote} <ArrowUpRight aria-hidden />
                </a>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
