# SyncSquad — Siap Deploy di Railway (1 Service + 1 PostgreSQL)

Paket ini sudah dikonfigurasi agar **Frontend + Backend berjalan dalam 1 service Railway** dan **9 tabel + data dummy otomatis terisi ke PostgreSQL saat pertama kali menyala**.

## Cara Deploy ke Railway (4 Langkah)
1. Upload isi folder ini ke repository baru di GitHub.
2. Di **railway.app**, klik **New Project** -> **Database** -> **Add PostgreSQL**.
3. Di project yang sama, klik **+ Create** -> **GitHub Repo** -> pilih repo ini.
4. Klik service repo tersebut -> tab **Variables** -> tambah 1 variabel:
   - Name: `DATABASE_URL`
   - Value: `${{Postgres.DATABASE_URL}}`
5. Tunggu deploy selesai (Online) -> tab **Settings** -> **Networking** -> klik **Generate Domain** -> selesai!
