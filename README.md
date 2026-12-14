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

The frontend is deployed on [Vercel](https://vercel.com) using SvelteKit's `adapter-auto`. Vercel automatically detects the SvelteKit application and configures the deployment.

### 1. Prepare the repository

Make sure the latest changes are committed and pushed to GitHub.

Before deploying, verify that the application passes its checks and builds successfully:

```bash
npm install
npm run check
npm run lint
npm run build
```

### 2. Import the project into Vercel

1. Visit the [Vercel Dashboard](https://vercel.com/dashboard).
2. Select **Add New → Project**.
3. Connect your GitHub account if necessary.
4. Find and import the `Anime-App` repository.
5. Configure the project settings:

| Setting | Value |
|---|---|
| Framework Preset | SvelteKit |
| Root Directory | `./` |
| Build Command | `npm run build` |
| Output Directory | Leave default |
| Install Command | `npm install` |

Vercel should automatically detect the SvelteKit configuration.

### 3. Configure environment variables

Before deploying, open **Project Settings → Environment Variables**.

Add the following variable:

| Variable | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://your-backend.vercel.app/api` |

Replace the example URL with the actual URL of your deployed backend.

**Important:**

- The URL must end in `/api`.
- Do not add quotation marks around the value.
- Select the appropriate deployment environments (Production, Preview and Development).
- This variable is exposed to client-side code because it uses the `VITE_` prefix. Only use it for the public API base URL, never for secrets or credentials.

Vite replaces this variable during the build process, so changing it requires a new deployment.

### 4. Deploy the application

Once the project settings and environment variables are configured:

1. Select **Deploy**.
2. Wait for Vercel to install dependencies and build the application.
3. Open the generated deployment URL.
4. Verify that the homepage loads correctly.

You can also deploy through the Vercel CLI:

```bash
npm install -g vercel
vercel login
vercel link
vercel --prod
```

For subsequent deployments, pushing changes to the connected GitHub repository automatically triggers a new deployment.

### 5. Connect the backend

The frontend requires a running instance of the [WGWAnime API](https://github.com/JOSIAHTHEPROGRAMMER/Anime-App-server).

Make sure the backend is deployed and accessible before testing authenticated features.

On the backend's Vercel project, configure:

```env
CORS_ORIGINS=https://we-go-watch-anime.vercel.app
```

Replace the origin if deploying under a different domain.

The frontend communicates with the backend through server-side API modules. Authentication uses an httpOnly session cookie managed by the SvelteKit server.

### 6. Verify the deployment

After deployment, test the following functionality:

| Feature | What to verify |
|---|---|
| Homepage | Anime sections and seasonal content load |
| Browse | Search and filters return results |
| Anime details | Details, characters, staff and recommendations load |
| Authentication | Registration, login and logout work |
| Watchlist | Entries can be added, updated and removed |
| Reviews | Reviews can be created and liked |
| Social | Profiles, follows and activity feed work |
| AI recommendations | Personalized recommendations load |

If the homepage loads but anime data does not, verify `VITE_API_BASE_URL` and check the backend's deployment logs.

### 7. Troubleshooting

| Problem | Possible cause | What to check |
|---|---|---|
| API requests fail | Incorrect API base URL | `VITE_API_BASE_URL` |
| Changes to API URL have no effect | Old production build | Trigger a redeployment |
| CORS errors | Frontend origin not allowed | Backend `CORS_ORIGINS` |
| Authentication fails | Session cookie or backend configuration | Browser network requests and backend logs |
| Page returns 404 | Incorrect route or deployment configuration | SvelteKit route structure |
| Build fails | Dependency or Svelte compilation errors | Vercel build logs |
| Preview works but production fails | Different environment variables | Production environment settings |

**Viewing deployment logs**

1. Open the project in Vercel.
2. Navigate to **Deployments**.
3. Select the deployment you want to inspect.
4. Open **Build Logs** for compilation issues or **Runtime Logs** for server-side errors.

### Deployment architecture

```mermaid
flowchart TD
    GH["GitHub Repository"] -->|"Push changes"| V["Vercel"]
    V --> BUILD["Install dependencies"]
    BUILD --> S["SvelteKit Application"]
    USER["Browser"] --> S
    S -->|"Server-side REST requests"| API["Fastify Backend"]
    API --> DB[("MongoDB Atlas")]
    API --> AI["Groq API"]
    API --> CL["Cloudinary"]
    API --> PROVIDER["Anime Data Provider"]
```

### Production considerations

- Keep API credentials and secrets exclusively on the backend.
- Never expose the JWT or authentication credentials through `VITE_` environment variables.
- Ensure the backend remains accessible from the deployed frontend.
- Configure the correct frontend origin in the backend's CORS settings.
- Redeploy after changing build-time environment variables.
- Test both production and preview deployments before merging major changes.

---

## Related

- [WGWAnime API](https://github.com/JOSIAHTHEPROGRAMMER/Anime-App-server): the backend this app talks to
