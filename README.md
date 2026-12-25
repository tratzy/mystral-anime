# Mystral Anime

Web katalog dan pemutar donghua: HTML, CSS, dan JavaScript murni (ES modules). Tanpa backend, framework, build step, atau database. Katalog diambil dari [anime1v-api](https://github.com/FxxMorgan/anime1v-api) (provider AnimeAV1, sinopsis berbahasa Spanyol).

## Mulai

Jalankan lewat server statis. Membuka `index.html` langsung (`file://`) tidak bisa karena ES modules. Contoh: ekstensi **Live Server** di VS Code, atau `npx serve .`.

Katalog butuh anime1v-api yang berjalan. Di Railway, `Caddyfile` meneruskan permintaan katalog ke service `anime1v-api` lewat jaringan privat; isi variabel `ANIME_API_KEY` di service situs dengan `${{anime1v-api.API_KEYS}}`. Atur alamatnya di `API_BASE` pada `js/api.js`. Pemutar dan jadwal belum tersambung.

## Batasan player

- URL `.mp4/.webm/.ogg` diputar dengan `<video>` (progres detik tersimpan, auto next aktif). `.m3u8` hanya di browser dengan HLS bawaan (mis. Safari).
- URL lain dimuat di `<iframe>` ber-sandbox. Browser tidak mengizinkan membaca progres iframe lintas domain, sehingga hanya episode terakhir yang dicatat.
- Jika player menolak sandbox, ubah `IFRAME_SANDBOX` di `js/pages/watch.js`.

## Liquid Glass

Refraksi asli (SVG displacement map pada `backdrop-filter`) berjalan di browser berbasis Chromium. Safari dan Firefox mendapat versi blur, rim cahaya, dan kedalaman tanpa distorsi.

## Deploy

**GitHub Pages**
1. Buat repository, unggah seluruh isi folder (termasuk `.github` dan `.nojekyll`) ke root branch `main`.
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.
3. Situs tersedia di `https://USERNAME.github.io/NAMA-REPO/`.

**Netlify**: *Add new site* → *Import an existing project* (build command kosong, publish directory `.`), atau tarik folder ke Netlify Drop.

**Vercel**: *Add New Project* → impor repo → Framework Preset *Other*, tanpa build command → Deploy.

Workflow `.github/workflows/validate.yml` memeriksa struktur file, sintaks, dan jalur import pada setiap push.

## Struktur

```
index.html  netlify.toml  vercel.json
css/   variables, main, components, navigation, pages, responsive
js/    app, router, api, storage, utils
js/components/  navbar, anime-card, paged-grid, skeleton, toast
js/pages/       home, explore (katalog/terbaru/populer/genre), search,
                schedule, detail, watch, library
```
