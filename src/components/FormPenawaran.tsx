import { useState, type FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Teks } from "@/lib/beranda-teks";
import { kontak } from "@/lib/kontak";

type Props = { t: Teks; jenis: number; onJenis: (jenis: number) => void };

const kolom = "h-12 rounded-sm border-white/25 bg-white/5 text-base text-white";

/** Isian tidak disimpan di situs, hanya disusun menjadi pesan WhatsApp atau email. */
export function FormPenawaran({ t, jenis, onJenis }: Props) {
  const f = t.form;
  const [isi, setIsi] = useState({ name: "", company: "", quantity: "", message: "" });
  const ubah = (k: keyof typeof isi) => (e: { target: { value: string } }) =>
    setIsi((lama) => ({ ...lama, [k]: e.target.value }));

  function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const tombol = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const pesan = [
      `${f.name}: ${isi.name}`,
      isi.company && `${f.company}: ${isi.company}`,
      `${f.grade}: ${f.grades[jenis]}`,
      isi.quantity && `${f.quantity}: ${isi.quantity}`,
      isi.message && `${f.message}: ${isi.message}`,
    ]
      .filter(Boolean)
      .join("\n");
    if (tombol?.value === "email") {
      window.location.href = `mailto:${kontak.email}?subject=${encodeURIComponent(f.subject)}&body=${encodeURIComponent(pesan)}`;
    } else if (kontak.whatsapp) {
      window.open(
        `https://wa.me/${kontak.whatsapp}?text=${encodeURIComponent(pesan)}`,
        "_blank",
        "noopener",
      );
    }
  }

  // Tanpa kontak, isian tidak bisa dikirim ke mana pun, jadi formulirnya tidak ditampilkan.
  if (!kontak.whatsapp && !kontak.email) return <p className="text-xl">{f.pending}</p>;

  return (
    <form onSubmit={kirim} className="grid gap-5 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor="q-name">{f.name}</Label>
        <Input
          id="q-name"
          autoComplete="name"
          required
          value={isi.name}
          onChange={ubah("name")}
          className={kolom}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="q-company">{f.company}</Label>
        <Input
          id="q-company"
          autoComplete="organization"
          value={isi.company}
          onChange={ubah("company")}
          className={kolom}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="q-grade">{f.grade}</Label>
        <select
          id="q-grade"
          value={jenis}
          onChange={(e) => onJenis(Number(e.target.value))}
          className={`${kolom} border px-3 [&>option]:text-black`}
        >
          {f.grades.map((g, i) => (
            <option key={g} value={i}>
              {g}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="q-quantity">{f.quantity}</Label>
        <Input
          id="q-quantity"
          placeholder={f.quantityHint}
          value={isi.quantity}
          onChange={ubah("quantity")}
          className={`${kolom} placeholder:text-white/60`}
        />
      </div>
      <div className="grid gap-2 sm:col-span-2">
        <Label htmlFor="q-message">{f.message}</Label>
        <Textarea
          id="q-message"
          rows={4}
          value={isi.message}
          onChange={ubah("message")}
          className="rounded-sm border-white/25 bg-white/5 text-base text-white"
        />
      </div>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        {kontak.whatsapp && (
          <button type="submit" value="whatsapp" className="tombol-mint">
            {f.whatsapp}
          </button>
        )}
        {kontak.email && (
          <button type="submit" value="email" className="tombol-mint">
            {f.email}
          </button>
        )}
      </div>
    </form>
  );
}
