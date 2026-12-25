import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, Droplets, Factory, Wind } from "lucide-react";
import { Button } from "@/components/ui/button";
import carbonImage from "@/assets/karbon-aktif.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Indocarbonesia | Perusahaan karbon aktif" },
      {
        name: "description",
        content:
          "Kenali Indocarbonesia, perusahaan penghasil karbon aktif, dan manfaat karbon aktif untuk filtrasi serta kebutuhan industri.",
      },
      { property: "og:title", content: "Indocarbonesia" },
      {
        property: "og:description",
        content: "Mengenal karbon aktif dan perannya dalam kehidupan yang lebih bersih.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div id="beranda" className="beranda min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-7 md:px-12">
        <a href="#beranda" aria-label="Indocarbonesia, beranda">
          <img
            src="/logo-indocarbonesia.png"
            alt="Indocarbonesia"
            width={1016}
            height={180}
            className="h-7 w-auto md:h-9"
          />
        </a>
        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-5 text-xs sm:gap-9 sm:text-sm"
        >
          <a className="nav-link" href="#tentang">
            Tentang
          </a>
          <a className="nav-link" href="#manfaat">
            Manfaat
          </a>
          <Link className="nav-link" to="/simulasi">
            Simulasi
          </Link>
          <a
            className="hidden items-center gap-2 rounded-full border border-primary/25 px-5 py-2.5 text-primary transition-colors hover:bg-accent sm:flex"
            href="#karbon-aktif"
          >
            Kenali produk <ArrowRight className="size-4" />
          </a>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-16 pt-9 md:grid-cols-2 md:gap-14 md:px-12 md:pb-20 md:pt-12">
          <div className="pb-2">
            <p className="mb-7 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-primary">
              <span className="h-px w-7 bg-primary" /> Dari alam, untuk kehidupan
            </p>
            <h1 className="font-display text-6xl leading-[1.08] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
              Indo
              <br className="sm:hidden" />
              <span className="text-primary">carbonesia</span>
            </h1>
            <p className="mt-7 max-w-md text-lg leading-relaxed text-foreground/80">
              Karbon aktif untuk
              <br className="hidden lg:block" /> dunia yang lebih bersih.
            </p>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">
              Kami adalah perusahaan penghasil karbon aktif. Mengenalkan material dengan manfaat
              besar untuk filtrasi, pemurnian, dan berbagai kebutuhan industri.
            </p>
            <Button asChild className="mt-8 h-12 rounded-full px-6 text-sm font-medium shadow-none">
              <a href="#tentang">
                Mengenal Indocarbonesia <ArrowRight className="ml-4 size-4" />
              </a>
            </Button>
            <div className="mt-12 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-primary" /> Material sederhana. Manfaat yang
              berarti.
            </div>
          </div>
          <figure className="relative">
            <img
              src={carbonImage.url}
              alt="Ilustrasi butiran karbon aktif dalam mangkuk dengan latar alami"
              fetchPriority="high"
              className="aspect-[4/4.6] w-full rounded-t-[160px] rounded-b-2xl object-cover md:rounded-t-[210px]"
            />
            <figcaption className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-4 rounded-xl bg-background/95 px-5 py-4 text-sm backdrop-blur-sm">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Mengenal material
                </span>
                <span className="mt-1 block font-medium">Karbon aktif</span>
              </div>
              <span className="rounded-full border border-border px-3 py-1.5 text-[10px] text-muted-foreground">
                Ilustrasi produk
              </span>
            </figcaption>
          </figure>
        </section>

        <section id="tentang" className="scroll-mt-8 border-y border-border bg-secondary/60">
          <div className="mx-auto grid max-w-7xl gap-6 px-6 py-14 md:grid-cols-[1fr_1.5fr] md:gap-20 md:px-12 md:py-16">
            <div>
              <p className="section-label">01 / Tentang kami</p>
              <h2 className="mt-4 font-display text-4xl leading-tight">Mengenal Indocarbonesia.</h2>
            </div>
            <div className="self-center">
              <p className="text-lg leading-8">
                Bergerak dalam produksi karbon aktif, Indocarbonesia hadir untuk memperkenalkan
                potensi material ini kepada lebih banyak orang.
              </p>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                Melalui halaman ini, kenali apa itu karbon aktif dan bagaimana material berpori ini
                berperan dalam proses penyerapan zat tertentu.
              </p>
            </div>
          </div>
        </section>

        <section
          id="karbon-aktif"
          className="mx-auto grid max-w-7xl scroll-mt-8 gap-8 px-6 py-16 md:grid-cols-[1fr_1.5fr] md:gap-20 md:px-12 md:py-20"
        >
          <div>
            <p className="section-label">02 / Material kami</p>
            <h2 className="mt-4 font-display text-4xl leading-tight">
              Kecil bentuknya.
              <br />
              Besar perannya.
            </h2>
          </div>
          <div>
            <h3 className="text-xl font-medium">Apa itu karbon aktif?</h3>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              Karbon aktif adalah material berbasis karbon yang diproses untuk membentuk banyak pori
              kecil. Struktur ini memberikan permukaan yang luas untuk mengadsorpsi—atau mengikat
              pada permukaannya—zat tertentu dari air maupun udara.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["Struktur berpori", "Material adsorben", "Beragam aplikasi"].map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-border px-4 py-2 text-xs text-primary"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section id="manfaat" className="mx-auto max-w-7xl scroll-mt-8 px-6 pb-20 md:px-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="section-label">03 / Manfaat karbon aktif</p>
              <h2 className="mt-4 font-display text-4xl">Lebih dekat dengan keseharian.</h2>
            </div>
            <ArrowDown className="size-5 text-primary" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Droplets,
                title: "Pengolahan air",
                description:
                  "Digunakan pada sistem filtrasi untuk membantu mengurangi zat organik, bau, dan rasa tertentu dalam air.",
              },
              {
                icon: Wind,
                title: "Pemurnian udara",
                description:
                  "Membantu mengadsorpsi senyawa tertentu yang menyebabkan bau dalam sistem penyaringan udara.",
              },
              {
                icon: Factory,
                title: "Kebutuhan industri",
                description:
                  "Berperan dalam berbagai proses pemurnian dan pemisahan, sesuai karakteristik material serta aplikasinya.",
              },
            ].map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-border bg-card p-7">
                <div className="mb-7 flex size-11 items-center justify-center rounded-full bg-accent text-primary">
                  <Icon className="size-5" strokeWidth={1.5} />
                </div>
                <h3 className="text-lg font-medium">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p>
              </article>
            ))}
          </div>
          <p className="mt-5 text-xs leading-6 text-muted-foreground">
            Pemilihan dan penggunaan karbon aktif perlu disesuaikan dengan kebutuhan serta
            spesifikasi teknis aplikasinya.
          </p>
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-7 text-xs text-muted-foreground md:px-12">
          <p>© 2026 Indocarbonesia</p>
          <p>Karbon aktif. Potensi alami.</p>
          <a href="#beranda" className="nav-link">
            Kembali ke atas ↑
          </a>
        </div>
      </footer>
    </div>
  );
}
