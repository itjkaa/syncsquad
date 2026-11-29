-- ============================================================================
-- BANK LATIHAN QUERY SQL INDIVIDU (pgAdmin 4) — TANPA AI SAAT TES!
-- Jalankan satu per satu di Query Tool pgAdmin 4 untuk latihan.
-- ============================================================================

-- 1. Hitung total poin & persentase kontribusi tiap anggota di Proyek P01 (Split Bar)
SELECT
    m.user_id,
    m.nama_lengkap,
    pm.peran,
    COALESCE(SUM(CASE WHEN t.status_tugas = 'done' THEN t.bobot_poin ELSE 0 END), 0) AS poin_selesai,
    ROUND(
        COALESCE(SUM(CASE WHEN t.status_tugas = 'done' THEN t.bobot_poin ELSE 0 END), 0) * 100.0
        / NULLIF(SUM(COALESCE(SUM(CASE WHEN t.status_tugas = 'done' THEN t.bobot_poin ELSE 0 END), 0)) OVER (), 0),
        1
    ) AS persen_kontribusi
FROM project_members pm
JOIN mahasiswa m ON pm.user_id = m.user_id
LEFT JOIN tugas t ON t.project_id = pm.project_id AND t.assignee_id = pm.user_id
WHERE pm.project_id = 'P01'
GROUP BY m.user_id, m.nama_lengkap, pm.peran
ORDER BY poin_selesai DESC;

-- 2. Ghosting Radar: Cari seluruh anggota proyek yang kontribusinya masih 0 poin
SELECT
    p.project_id,
    p.judul_proyek,
    m.nim,
    m.nama_lengkap,
    pm.peran
FROM project_members pm
JOIN proyek p ON pm.project_id = p.project_id
JOIN mahasiswa m ON pm.user_id = m.user_id
LEFT JOIN tugas t
    ON t.project_id = pm.project_id
   AND t.assignee_id = pm.user_id
   AND t.status_tugas = 'done'
GROUP BY p.project_id, p.judul_proyek, m.nim, m.nama_lengkap, pm.peran
HAVING COALESCE(SUM(t.bobot_poin), 0) = 0
ORDER BY p.project_id, m.nama_lengkap;

-- 3. Daftar mahasiswa beserta program studi, fakultas, dan jumlah skill yang dikuasai
SELECT
    m.nim,
    m.nama_lengkap,
    ps.nama_prodi,
    ps.fakultas,
    COUNT(us.skill_id) AS jumlah_skill,
    ROUND(AVG(us.level_penguasaan), 2) AS rata_level
FROM mahasiswa m
JOIN program_studi ps ON m.kode_prodi = ps.kode_prodi
LEFT JOIN user_skills us ON m.user_id = us.user_id
GROUP BY m.nim, m.nama_lengkap, ps.nama_prodi, ps.fakultas
ORDER BY jumlah_skill DESC;

-- 4. Daftar tugas yang belum selesai atau belum diklaim beserta nama PJ-nya
SELECT
    p.judul_proyek,
    t.task_id,
    t.judul_tugas,
    t.bobot_poin,
    t.tenggat_tugas,
    t.status_tugas,
    COALESCE(m.nama_lengkap, 'Belum diambil') AS penanggung_jawab
FROM tugas t
JOIN proyek p ON t.project_id = p.project_id
LEFT JOIN mahasiswa m ON t.assignee_id = m.user_id
WHERE t.status_tugas <> 'done'
ORDER BY t.tenggat_tugas ASC;

-- 5. Rata-rata rating Peer Review per mahasiswa yang dinilai
SELECT
    m.nama_lengkap,
    COUNT(pr.review_id) AS total_ulasan,
    ROUND(AVG(pr.rating), 2) AS rata_rating
FROM mahasiswa m
JOIN peer_review pr ON m.user_id = pr.reviewee_id
GROUP BY m.user_id, m.nama_lengkap
ORDER BY rata_rating DESC;

-- 6. Cek kapasitas tim di Squad Finder (anggota saat ini vs kuota_maks)
SELECT
    p.project_id,
    p.judul_proyek,
    p.kategori,
    COUNT(pm.user_id) AS anggota_sekarang,
    p.kuota_maks,
    (p.kuota_maks - COUNT(pm.user_id)) AS sisa_slot
FROM proyek p
LEFT JOIN project_members pm ON p.project_id = pm.project_id
GROUP BY p.project_id, p.judul_proyek, p.kategori, p.kuota_maks
HAVING COUNT(pm.user_id) < p.kuota_maks
ORDER BY sisa_slot DESC;
