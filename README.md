# Astro Starter Kit: Basics

```sh
npm create astro@latest -- --template basics
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
│   └── favicon.svg
├── src
│   ├── assets
│   │   └── astro.svg
│   ├── components
│   │   └── Welcome.astro
│   ├── layouts
│   │   └── Layout.astro
│   └── pages
│       └── index.astro
└── package.json
```

To learn more about the folder structure of an Astro project, refer to [our guide on project structure](https://docs.astro.build/en/basics/project-structure/).

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## QA Hero 3D (cara menjalankan)

```bash
# 1. Build + preview server
npm run build
npx astro preview --port 4322

# 2. QA 14 skenario (di terminal kedua)
npm run qa:hero
```

`qa:hero` memakai `playwright-core` (devDependency) + Chromium lokal dari
`ms-playwright`. Override via env bila port / path Chromium berbeda:

```bash
QA_URL=http://localhost:4321/ QA_CHROMIUM="C:\\...\\chrome.exe" npm run qa:hero
```

Skenario yang diuji: render GLB 200, state aktif, fallback tidak diunduh,
canvas terisi, fallback tersembunyi, screenshot 1440, parallax tanpa error,
CTA desktop klik-able, layout tablet 768 & mobile 390, fallback WebGL
unsupported, fallback GLB gagal, reduced-motion, dan render berhenti saat
hero keluar viewport. Hasil tersimpan di `qa-hero-results.txt`.
