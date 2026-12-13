<div align="center">
<img width="100%" alt="WGWAnime Preview" src="https://github.com/user-attachments/assets/cc661dfe-95cb-4eaa-9a2f-b0c6dc9eead3" />

<br/>

[![SvelteKit](https://img.shields.io/badge/SvelteKit-FF3E00?style=flat-square&logo=svelte&logoColor=white)](https://svelte.dev/docs/kit)
[![Svelte](https://img.shields.io/badge/Svelte_5-FF3E00?style=flat-square&logo=svelte&logoColor=white)](https://svelte.dev)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com)

**[Live site](https://we-go-watch-anime.vercel.app/)** · **[Backend repo](https://github.com/JOSIAHTHEPROGRAMMER/Anime-App-server)**

</div>

---

## Overview

WGWAnime is an anime discovery and tracking site. It is a SvelteKit app that talks to the [WGWAnime API](https://github.com/JOSIAHTHEPROGRAMMER/Anime-App-server).

- **Discover:** browse and search with filters (genre, theme, type, status, score, season, year), seasonal charts, and quick lists such as top rated and most popular.
- **Explore:** anime pages with characters, voice actors, staff, related titles, recommendations and trailers, plus directories for characters, people and studios.
- **Track:** a personal watchlist with status and progress, one-tap hearts on every card, and reviews with likes.
- **Social:** public profiles, follows, and an activity feed from people you follow.
- **AI picks:** recommendations based on your watchlist, with "Not interested" and Undo.

This repo replaces the earlier vanilla JS client.

---

## Design notes

- **The session token never reaches browser code.** The JWT lives in an httpOnly cookie. Every authenticated call goes through server-only modules in `src/lib/server/`, using form actions and server loads.
- **Provider independence.** Pages consume the backend's normalized objects only. No data-provider names or response shapes appear in the frontend, and public URLs are keyed on the MyAnimeList id.
- **Fixed error messages.** Backend wording never reaches a page. Details stay in server logs.
- **Plain text only.** User and AI text is never rendered as HTML.
- **Failed is not empty.** Every section reports a failed load separately from "nothing to show".
- **Fast pages.** Slower sections stream in after the main content, and a progress bar and skeletons cover navigation.
- **Accessible controls.** A custom dropdown and a combobox search with full keyboard support, a skip link, and toasts with live regions.

---

## Tech Stack

![SvelteKit](https://img.shields.io/badge/SvelteKit_3-FF3E00?style=for-the-badge&logo=svelte&logoColor=white)
![Svelte](https://img.shields.io/badge/Svelte_5-FF3E00?style=for-the-badge&logo=svelte&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

Plain JavaScript with JSDoc types, checked by `svelte-check`. Styling is hand-written CSS with a few shared variables (`--surface`, `--border`, `--muted`, `--accent`).

---

## Project Structure

```
src/
├── hooks.server.js           - reads the session cookie, loads the user
├── app.html, app.d.ts
├── lib/
│   ├── components/           - AnimeCard, Dropdown, SearchBox, ReviewCard, Toasts, ...
│   ├── server/               - server-only API clients (profile, reviews, social, watchlist, ...)
│   ├── services/             - api.js (the one HTTP client), anime.js, auth.js, presets.js
│   ├── stores/               - toast.svelte.js
│   ├── styles/               - interactions.css
│   └── utils/
└── routes/
    ├── +layout.*, +error.svelte, layout.css
    ├── +page.*               - home
    ├── anime/[malId]/        - details, characters, staff, recommendations
    ├── browse/, seasonal/
    ├── characters/, people/, producers/   (studios/ redirects to producers/)
    ├── watchlist/, recommendations/, feed/
    ├── profile/[username]/   - profile, connections, reviews
    └── login/, register/, logout/, settings/
```

---

## Getting Started

You need Node.js and a running copy of the [backend](https://github.com/JOSIAHTHEPROGRAMMER/Anime-App-server).

```bash
git clone https://github.com/JOSIAHTHEPROGRAMMER/Anime-App
cd Anime-App
npm install
npm run dev
```

The app expects the API at `http://localhost:3000/api` by default. To point it elsewhere, create a `.env` file:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

`VITE_API_BASE_URL` must end in `/api`.

### Scripts

| Script                | What it does                   |
| --------------------- | ------------------------------ |
| `npm run dev`         | Start the dev server           |
| `npm run build`       | Build for production           |
| `npm run preview`     | Preview the production build   |
| `npm run check`       | Type-check with `svelte-check` |
| `npm run check:watch` | Type-check in watch mode       |
| `npm run lint`        | Check formatting with Prettier |
| `npm run format`      | Format the code with Prettier  |

---

## Deployment

The app is deployed on Vercel at [we-go-watch-anime.vercel.app](https://we-go-watch-anime.vercel.app/), using SvelteKit's `adapter-auto`.

1. Set `VITE_API_BASE_URL` in the Vercel project settings to your backend's URL, ending in `/api`.
2. **Rebuild after changing it.** Vite bakes the value in at build time, so a redeploy is needed for a new value to take effect. A production build without it logs a clear error and every request fails.
3. On the backend, add this site's origin to `CORS_ORIGINS`.

---

## Related

- [WGWAnime API](https://github.com/JOSIAHTHEPROGRAMMER/Anime-App-server): the backend this app talks to
