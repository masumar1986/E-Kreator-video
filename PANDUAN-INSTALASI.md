# Panduan Instalasi E-Kreator Video

## A. Backend (Google Apps Script)
1. Buka script.google.com, buat proyek baru, tempel seluruh isi `Kode.gs`.
2. Pilih fungsi `setupAppEnvironment`, klik Run, izinkan akses. Jalankan sekali.
3. Salin **KUNCI APLIKASI** dari log. Jangan dibagikan.
4. Buat API key di Google AI Studio. Di Project Settings → Script Properties, tambah `GEMINI_API_KEY`.
5. Deploy → New deployment → Web app. Execute as **Me**, access **Anyone**. Salin URL `/exec`.

## B. Frontend (GitHub Pages)
1. Ekstrak ZIP. Isi URL `/exec` di `js/config.js`. **Jangan** tulis kunci di file mana pun.
2. Pasang Git, buat repository **Public** kosong di github.com.
3. Buka terminal di folder hasil ekstrak (`index.html` harus terlihat), lalu:

       git init
       git add .
       git commit -m "Upload pertama"
       git branch -M main
       git remote add origin https://github.com/USERNAME/NAMA-REPO.git
       git push -u origin main

   Saat diminta password, pakai Personal Access Token (scope repo).
4. GitHub → Settings → Pages → Deploy from a branch → `main` / root.
5. Buka situsnya dan masukkan kunci aplikasi.

## Update
- Frontend: `git add .`, `git commit -m "update"`, `git push`.
- Backend: Deploy → Manage deployments → edit → New version.
