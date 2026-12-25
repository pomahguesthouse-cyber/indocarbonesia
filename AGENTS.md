<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project architecture

- Use TanStack Start with strict TypeScript and Tailwind semantic tokens for the app shell, keeping future additions compatible with the scaffold.
- `/` is the company page, `/masuk` the login, `/simulasi` the simulation. `/simulasi` requires a signed-in user: keep its markup behind `requireSupabaseAuth` in `src/lib/simulasi.functions.ts`, and keep public sign-up off.
- The company page texts (English and Indonesian) are in `src/lib/beranda-teks.ts`; the sales contact is in `src/lib/kontak.ts`. The quote form appears once a contact is set.
- The header and hero scale with the screen from 800px up, using `--u` (one pixel of the 1536px design) in `src/styles.css`. The full menu shows from 600px up (two rows below 800px) so it stays visible on the inner screens of foldable phones; below 600px it is the hamburger menu.
- The homepage header is glass and overlaps the top of the hero (`--tinggi-header`): dark glass with the light logo over the hero, light glass with the original logo below it.
- The hero video (`src/components/HeroVideo.tsx`) is downloaded while `LogoMuat` (the C and leaf of the logo) fills with the progress; the video, then the hero text about 2.5 s later, appear after loading. The photo is only the fallback. Files are in `public/video` (wide from 800px, square crop below), without sound, and fade from and to black so they loop. When replacing one, update its size in the component.
- The simulation lives in `src/sim/` (plain JavaScript, own scoped CSS). Do not rewrite it as React or react-three-fiber, and keep `three` at exactly 0.147.0.
