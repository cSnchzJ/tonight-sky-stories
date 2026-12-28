# Tonight Sky Stories

Find something you can really see in tonight's sky, hear how cultures around the world saw it, then go outside and find it.

Tonight Sky Stories is a web app for families and students in Mexico (piloted in Mexico City). It draws tonight's real sky for where you are, lets you tap a star, planet or the Moon, and tells you a short story about it from a culture that watched it: Mexica, Greek, Chinese, Maori, Seri, Babylonian and more. Every fact in every story is checked against its source, and the source is shown right under the story. When you find the object outside, you tap **"¡Lo encontré!"** and earn a seal for that culture's campaign.

Built with **AWS Amplify (Gen 3)** for the *Amplify Your Ideas* competition, using the Agent Toolkit for AWS and its `aws-amplify` skill.

- **Live site:** <https://tonight-sky-stories.amplify.app>
- **License:** MIT (see [LICENSE](LICENSE)); third-party data and fonts keep their own licenses (see [Credits and licenses](#credits-and-licenses))

## What it does

- **Tonight's real sky.** An illustrated map of the sky over your place, computed in the browser: stars with their real colour and brightness, constellation lines with Spanish names, the Milky Way, the Moon with its phase and the planets where they really are. An hour slider runs from 7 pm to 5 am.
- **Pick from the sky.** Tap what you want to know about, or use the "Esta noche puedes ver" chips (which also serve keyboards and screen readers). Only objects that are up tonight are offered.
- **Verified stories in two reading levels** (ages 8-12, and 13 and up), told in illustrated chapters. What we know today is always on the same blue background, so readers can tell the myth from the science. Each story has a "¿De dónde sale esto?" panel listing every claim, its source and where in the source to check it.
- **Where to look.** Each story says where the object is tonight from your place, and on a computer shows a QR code to take the story outside on a phone.
- **"Esta semana en el cielo".** Moon phases, conjunctions, oppositions, solstices and equinoxes for the next seven nights, computed from the ephemeris.
- **Anywhere in Mexico.** Choose any of the 32 state capitals, or your own location (rounded and kept on the phone). Each place keeps its own time zone.
- **Campaigns.** Stories are grouped into civilization campaigns; finding an object stamps that campaign's seal, kept only on the visitor's phone.

## Privacy

Many visitors are minors, so the app has **no accounts and stores no personal data**.

- Level, place, stories read and seals are kept only in the browser (`localStorage`). Your location never leaves the phone.
- The backend only receives anonymous usage events (a story was opened, an object was found, an optional borough). There are no ids, IPs or free text.
- Visitors can **only insert** events: the table has row level security, column grants and `CHECK` constraints, and no read, update or delete policy. See [`migrations/`](migrations/).
- If the backend is unreachable, the site works the same; only the count is lost.

## Tech stack

| Part | What it uses |
| --- | --- |
| Site | [Astro](https://astro.build) 7, static output in `dist/` |
| Sky math | [astronomy-engine](https://github.com/cosinekitty/astronomy) for the Moon and planets; J2000 coordinates for fixed stars |
| Star catalog | Reduced from [d3-celestial](https://github.com/ofrohn/d3-celestial) by `scripts/build-sky-data.py` |
| Backend | AWS Amplify Gen 3 backend: managed Postgres + Data API, used only for the anonymous events table |
| Hosting | AWS Amplify Gen 3 (Basic plan) |
| Local dev | Docker only: Node never runs on the host |

## Run it locally

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (Docker Desktop on Windows or macOS), running.
- Git.
- Optional, only for the local backend: the [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) with the `amplifygen3` commands, and a POSIX shell to run `scripts/local-backend.sh` (macOS, Linux, or Git Bash/WSL on Windows).

You do **not** need Node installed: it runs inside the `node:22-slim` container.

### 1. Clone

```sh
git clone https://github.com/cSnchzJ/tonight-sky-stories.git
cd tonight-sky-stories
```

### 2. (Optional) Start the local backend

The site works without a backend; only the anonymous event counter is off. To run it with one:

```sh
sh scripts/local-backend.sh
```

This starts **only** the local Amplify backend (Postgres, Data API, auth) in Docker on `http://localhost:3001` and applies every migration in `migrations/`. It builds a small backend-only project in `.local-backend/` (gitignored) so that `aws amplifygen3 local run` does not start Node on the host.

To stop it and keep the data:

```sh
cd .local-backend && aws amplifygen3 local stop
```

### 3. Start the site

```sh
docker compose up
```

Open <http://localhost:4321>. The container installs dependencies, then runs `astro dev`. It already points at the local backend (`AMPLIFY_BACKEND_URL=http://localhost:3001`, local publishable key `hpk_v1.local`).

### 4. Build

```sh
docker compose run --rm web npm run build
```

The build **validates every story**: a story with a missing source, a wrong reading level, an unknown sky object, or a claim that points to a source that is not listed fails the build.

## Deploy to AWS Amplify

Deployment uses the Amplify Gen 3 CLI (`aws amplifygen3`) with the settings in [`amplify.jsonc`](amplify.jsonc): `npm install`, `npm run build`, output in `dist/`.

```sh
aws amplifygen3 app list                 # check your credentials
aws amplifygen3 deploy                   # deploy to the preview environment
aws amplifygen3 deploy -e production     # deploy to production
```

- `deploy` uploads the working tree (minus `node_modules`, `.git` and anything in `.gitignore`), builds it on Amplify, applies new migrations to that environment's database and prints the site URL (`Visit:`).
- Amplify sets `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` for the build; `astro.config.mjs` inlines them. The publishable key only grants the `anon` role, which can insert events and nothing else.
- Check a schema change on `preview` before deploying it to `production`. A web rollback does not roll back the database.
- Sign-up is disabled (`disableSignUp: true`): visitors stay anonymous.

## Project layout

```text
amplify.jsonc            Amplify app, build and backend settings
migrations/              SQL migrations for the events table (RLS, grants, CHECKs)
scripts/
  local-backend.sh       Runs only the local Amplify backend in Docker
  build-sky-data.py      Rebuilds src/data/sky.json from d3-celestial
src/
  content/stories/       One Markdown file per story: <object>/<culture>-<level>.md
  content.config.ts      Story and object schemas, enforced at build time
  data/chapters.ts       How each story is cut into chapters, and the drawing of each one
  data/objects.json      Sky objects (fixed stars and constellations, Moon and planets)
  data/sky.json          Reduced star catalog (see sky.LICENSE)
  lib/                   Sky math, almanac, places, events, visitor state, campaigns
  components/, layouts/  Astro components (SceneArt.astro holds the drawings)
  styles/materials.css   Colours and textures of each culture
  pages/                 Home, campaigns and one page per story
```

## Adding a story

Create `src/content/stories/<object>/<culture>-<level>.md`. The `object` must exist in `src/data/objects.json`, and every claim must point to a listed source and say where in it the fact was checked. Write in your own words: facts are free, other people's wording and translations are not.

```markdown
---
title: La noche en que el mundo podía apagarse
object: pleyades
culture: Mexica
level: "8-12"            # "8-12" or "13-18"
sources:
  - title: Códice Florentino, edición digital del Getty
    author: Bernardino de Sahagún y colaboradores nahuas
    year: 1577
    url: https://florentinecodex.getty.edu
claims:
  - claim: Los mexicas contaban el tiempo en paquetes de 52 años.
    source: 0            # index into sources
    where: Libro 4, apéndice, f. 80r
verified: 2026-12-15     # day the claim-by-claim check passed
---

The story text, in Spanish, adapted to the reading level.
```

Then add its chapters to `src/data/chapters.ts`: which paragraphs go together, the drawing beside them (one of those in `src/components/SceneArt.astro`) and the colour of the band. Leave the last paragraph out: it closes the page, over the night sky.

Run the build afterwards: if anything is missing, or the chapters don't match the text, it fails and says what.

## Database

The only table is `public.events`, an anonymous usage counter. Schema changes are **new files** in `migrations/`; never edit one that was already applied. The local backend applies them on `sh scripts/local-backend.sh`, and `aws amplifygen3 deploy` applies them to the deployed environment.

Nobody reads rows through the Data API. The project owner reads totals with the Amplify CLI's admin database commands.

## Rebuilding the star catalog

Only needed to change the catalog. Download `stars.6.json`, `constellations.json`, `constellations.lines.json` and `mw.json` from [d3-celestial's `data/` folder](https://github.com/ofrohn/d3-celestial/tree/master/data) into a folder, then:

```sh
python3 -I scripts/build-sky-data.py <that folder>
```

It writes `src/data/sky.json` (stars to magnitude 5, constellation lines and Spanish names, and the Milky Way).

## Credits and licenses

- **Code:** MIT, © 2026 Christian Emmanuel Sanchez Jasso.
- **Star catalog:** reduced from [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn, BSD-3-Clause; see [`src/data/sky.LICENSE`](src/data/sky.LICENSE).
- **Ephemeris:** [astronomy-engine](https://github.com/cosinekitty/astronomy) by Don Cross, MIT.
- **Title font:** Fraunces, SIL Open Font License, self-hosted through `@fontsource-variable/fraunces`.
- **QR codes:** [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), MIT.
- **Stories:** written for this project; each lists its own sources and where every claim was checked.
