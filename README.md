<a id="top"></a>

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:7B2FF7,50:BC52EE,100:FF5D01&height=220&section=header&text=Astro%20Starter%20Kit&fontSize=52&fontColor=ffffff&fontAlignY=38&desc=Basics&descSize=22&descAlignY=58&animation=fadeIn" width="100%" alt="Banner Astro Starter Kit" />

# Astro Starter Kit: Basics

![Astro](https://img.shields.io/badge/Astro-BC52EE?style=for-the-badge&logo=astro&logoColor=white)
![Playwright](https://img.shields.io/badge/QA-playwright--core-2EAD33?style=for-the-badge)
![Skenario](https://img.shields.io/badge/Skenario_QA-14-FF5D01?style=for-the-badge)

<br>

<a href="#-project-structure"><img src="https://img.shields.io/badge/📁_Structure-1f2937?style=for-the-badge" alt="Project Structure" /></a>
<a href="#-commands"><img src="https://img.shields.io/badge/🧞_Commands-1f2937?style=for-the-badge" alt="Commands" /></a>
<a href="#-qa-hero-3d-cara-menjalankan"><img src="https://img.shields.io/badge/🧪_QA_Hero_3D-1f2937?style=for-the-badge" alt="QA Hero 3D" /></a>
<a href="#-want-to-learn-more"><img src="https://img.shields.io/badge/👀_Learn_More-1f2937?style=for-the-badge" alt="Learn More" /></a>

</div>

<br>

```sh
npm create astro@latest -- --template basics
```

> [!TIP]
> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

<br>

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
│   └── favicon.svg
├── src
│   ├── assets
│   │   └── astro.svg
│   ├── components
│   │   └── Welcome.astro
│   ├── layouts
│   │   └── Layout.astro
│   └── pages
│       └── index.astro
└── package.json
```

📖 To learn more about the folder structure of an Astro project, refer to [our guide on project structure](https://docs.astro.build/en/basics/project-structure/).

<div align="right"><a href="#top">⬆️ Kembali ke atas</a></div>

---

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                              |
| :------------------------ | :-------------------------------------------------- |
| `npm install`             | 📦 Installs dependencies                            |
| `npm run dev`             | 💻 Starts local dev server at `localhost:4321`      |
| `npm run build`           | 🏗️ Build your production site to `./dist/`          |
| `npm run preview`         | 🔍 Preview your build locally, before deploying     |
| `npm run astro ...`       | ⚙️ Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | 💡 Get help using the Astro CLI                     |

<div align="right"><a href="#top">⬆️ Kembali ke atas</a></div>

---

## 🧪 QA Hero 3D (cara menjalankan)

### 1️⃣ Build + preview server

```bash
npm run build
npx astro preview --port 4322
```

### 2️⃣ QA 14 skenario (di terminal kedua)

```bash
npm run qa:hero
```

> [!NOTE]
> `qa:hero` memakai `playwright-core` (devDependency) + Chromium lokal dari `ms-playwright`.

<details>
<summary>🔧 <b>Override via env bila port / path Chromium berbeda</b></summary>

<br>

```bash
QA_URL=http://localhost:4321/ QA_CHROMIUM="C:\\...\\chrome.exe" npm run qa:hero
```

</details>

### ✅ Skenario yang diuji

<table>
  <tr>
    <th width="33%">🎨 Render</th>
    <th width="33%">📱 Tampilan</th>
    <th width="33%">🖱️ Interaksi</th>
  </tr>
  <tr valign="top">
    <td>
      ✔️ Render GLB 200<br>
      ✔️ State aktif<br>
      ✔️ Fallback tidak diunduh<br>
      ✔️ Canvas terisi<br>
      ✔️ Fallback tersembunyi
    </td>
    <td>
      ✔️ Screenshot 1440<br>
      ✔️ Layout tablet 768<br>
      ✔️ Layout mobile 390
    </td>
    <td>
      ✔️ Parallax tanpa error<br>
      ✔️ CTA desktop klik-able
    </td>
  </tr>
  <tr>
    <th>🛟 Fallback</th>
    <th>♿ Aksesibilitas</th>
    <th>⚡ Performa</th>
  </tr>
  <tr valign="top">
    <td>
      ✔️ Fallback WebGL unsupported<br>
      ✔️ Fallback GLB gagal
    </td>
    <td>
      ✔️ Reduced-motion
    </td>
    <td>
      ✔️ Render berhenti saat hero keluar viewport
    </td>
  </tr>
</table>

📄 Hasil tersimpan di `qa-hero-results.txt`.

<div align="right"><a href="#top">⬆️ Kembali ke atas</a></div>

---

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:7B2FF7,50:BC52EE,100:FF5D01&height=120&section=footer" width="100%" alt="" />