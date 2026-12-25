# Mystral Anime

Web katalog dan pemutar donghua: HTML, CSS, dan JavaScript murni (ES modules). Tanpa backend, framework, build step, atau database. Sumber data: Wajik Anime API (provider Otakudesu).

## Mulai

1. Jalankan Wajik API secara lokal (Node.js 20 atau 22+): `npm install`, lalu `npm run dev` dari folder Wajik API. Default-nya berjalan di `http://localhost:3001`.
2. Mystral memakai `http://localhost:3001/otakudesu` secara default; ubah `BASE_URL` di `config.js` bila API berada di host lain. Jika situs dibuka dari perangkat berbeda, gunakan alamat LAN komputer server (mis. `http://192.168.x.x:3001/otakudesu`), bukan `localhost`.
3. Jalankan Mystral lewat server statis. Membuka `index.html` langsung (`file://`) tidak bisa karena ES modules. Contoh: ekstensi **Live Server** di VS Code, atau `npx serve .`.

## Penting sebelum dipublikasikan

- **Izin konten.** Wajik API menyebut sumbernya tidak resmi; pastikan sendiri bahwa penggunaan sumber konten dan stream sesuai aturan yang berlaku. Pastikan sendiri sebelum situs dibuka untuk umum. Project ini tidak melewati DRM, autentikasi, atau pembatasan akses.
- **CORS.** Situs hanya bisa mengambil data bila server API mengizinkan origin situs Anda. JavaScript tidak bisa melewatinya.

## Integrasi Wajik API

Klien Mystral menggunakan respons JSON Wajik Otakudesu dan menormalisasikannya di `js/adapter.js`. API berjalan terpisah dari situs Mystral; endpoint lokal default adalah `http://localhost:3001/otakudesu`. Situs dan API harus sama-sama dapat dijangkau browser.

Wajik tidak menyediakan endpoint popularitas; tab lama “Populer” disesuaikan menjadi “Tamat” agar mencerminkan `/completed`. Endpoint Wajik yang digunakan: `/home`, `/ongoing`, `/completed`, `/anime`, `/genre`, `/genre/:genreId`, `/search`, `/schedule`, `/anime/:animeId`, `/episode/:episodeId`, dan `/server/:serverId`. Adaptasi respons untuk semua endpoint tersebut berada di `js/adapter.js`. API Wajik harus tetap berjalan di port yang dikonfigurasi saat Mystral dipakai.

## Batasan player

- URL `.mp4/.webm/.ogg` diputar dengan `<video>` (progres detik tersimpan, auto next aktif). `.m3u8` hanya di browser dengan HLS bawaan (mis. Safari).
- URL lain dimuat di `<iframe>` ber-sandbox. Browser tidak mengizinkan membaca progres iframe lintas domain, sehingga hanya episode terakhir yang dicatat.
- Jika player menolak sandbox, ubah `IFRAME_SANDBOX` di `config.js`.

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
index.html  config.js  netlify.toml  vercel.json
css/   variables, main, components, navigation, pages, responsive
js/    app, router, api, adapter, storage, utils
js/components/  navbar, anime-card, paged-grid, skeleton, toast
js/pages/       home, explore (katalog/terbaru/populer/genre), search,
                schedule, detail, watch, library
```
