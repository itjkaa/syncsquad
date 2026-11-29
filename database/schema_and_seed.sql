-- ============================================================================
-- SYNCSQUAD — DATABASE SCHEMA & SEED DATA (PostgreSQL / pgAdmin 4)
-- PJBL Basis Data | 9 Tabel Relasional Bentuk 3NF (Selaras 100% dengan ERD)
-- ============================================================================
-- Cara pakai di pgAdmin 4:
-- 1. Klik kanan "Databases" -> Create -> Database -> beri nama: syncsquad_db
-- 2. Klik kanan "syncsquad_db" -> Query Tool
-- 3. Buka/paste seluruh isi file ini, lalu tekan F5 (Execute/Refresh)
-- ============================================================================

DROP TABLE IF EXISTS notifikasi CASCADE;
DROP TABLE IF EXISTS peer_review CASCADE;
DROP TABLE IF EXISTS tugas CASCADE;
DROP TABLE IF EXISTS project_members CASCADE;
DROP TABLE IF EXISTS proyek CASCADE;
DROP TABLE IF EXISTS user_skills CASCADE;
DROP TABLE IF EXISTS skill CASCADE;
DROP TABLE IF EXISTS mahasiswa CASCADE;
DROP TABLE IF EXISTS program_studi CASCADE;

-- 1. Tabel program_studi (Hasil pemisahan Transitive Dependency pada 3NF)
CREATE TABLE program_studi (
    kode_prodi  VARCHAR(10)  PRIMARY KEY,
    nama_prodi  VARCHAR(100) NOT NULL,
    fakultas    VARCHAR(50)  NOT NULL
);

-- 2. Tabel mahasiswa
CREATE TABLE mahasiswa (
    user_id           VARCHAR(10)  PRIMARY KEY,
    nim               VARCHAR(15)  NOT NULL UNIQUE,
    nama_lengkap      VARCHAR(100) NOT NULL,
    email_kampus      VARCHAR(100) NOT NULL UNIQUE
                      CHECK (email_kampus LIKE '%@apps.ipb.ac.id'),
    kode_prodi        VARCHAR(10)  NOT NULL
                      REFERENCES program_studi(kode_prodi)
                      ON UPDATE CASCADE ON DELETE RESTRICT,
    reliability_score INT          NOT NULL DEFAULT 80
                      CHECK (reliability_score BETWEEN 0 AND 100),
    open_to_squad     BOOLEAN      NOT NULL DEFAULT TRUE
);

-- 3. Tabel skill
CREATE TABLE skill (
    skill_id    VARCHAR(10) PRIMARY KEY,
    nama_skill  VARCHAR(80) NOT NULL UNIQUE
);

-- 4. Tabel user_skills (Junction Table M:N antara mahasiswa dan skill)
CREATE TABLE user_skills (
    user_id           VARCHAR(10) NOT NULL
                      REFERENCES mahasiswa(user_id)
                      ON UPDATE CASCADE ON DELETE CASCADE,
    skill_id          VARCHAR(10) NOT NULL
                      REFERENCES skill(skill_id)
                      ON UPDATE CASCADE ON DELETE CASCADE,
    level_penguasaan  INT         NOT NULL
                      CHECK (level_penguasaan BETWEEN 1 AND 5),
    PRIMARY KEY (user_id, skill_id)
);

-- 5. Tabel proyek
CREATE TABLE proyek (
    project_id         VARCHAR(10)  PRIMARY KEY,
    judul_proyek       VARCHAR(150) NOT NULL,
    mata_kuliah_lomba  VARCHAR(120) NOT NULL,
    kategori           VARCHAR(10)  NOT NULL
                       CHECK (kategori IN ('kelas', 'lomba')),
    tenggat_proyek     DATE         NOT NULL,
    jam_kosong         VARCHAR(100),
    kuota_maks         INT          NOT NULL DEFAULT 4
                       CHECK (kuota_maks BETWEEN 2 AND 8),
    created_by         VARCHAR(10)  NOT NULL
                       REFERENCES mahasiswa(user_id)
                       ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 6. Tabel project_members (Junction Table M:N antara mahasiswa dan proyek)
CREATE TABLE project_members (
    project_id      VARCHAR(10) NOT NULL
                    REFERENCES proyek(project_id)
                    ON UPDATE CASCADE ON DELETE CASCADE,
    user_id         VARCHAR(10) NOT NULL
                    REFERENCES mahasiswa(user_id)
                    ON UPDATE CASCADE ON DELETE CASCADE,
    peran           VARCHAR(60) NOT NULL,
    tanggal_gabung  DATE        NOT NULL DEFAULT CURRENT_DATE,
    PRIMARY KEY (project_id, user_id)
);

-- 7. Tabel tugas (Task Contract & Proof of Work)
CREATE TABLE tugas (
    task_id        VARCHAR(10)  PRIMARY KEY,
    project_id     VARCHAR(10)  NOT NULL
                   REFERENCES proyek(project_id)
                   ON UPDATE CASCADE ON DELETE CASCADE,
    assignee_id    VARCHAR(10)  NULL
                   REFERENCES mahasiswa(user_id)
                   ON UPDATE CASCADE ON DELETE SET NULL,
    judul_tugas    VARCHAR(150) NOT NULL,
    deskripsi      TEXT,
    bobot_poin     INT          NOT NULL CHECK (bobot_poin > 0),
    tenggat_tugas  DATE         NOT NULL,
    link_bukti     VARCHAR(255) NULL,
    status_tugas   VARCHAR(15)  NOT NULL DEFAULT 'open'
                   CHECK (status_tugas IN ('open', 'in_progress', 'done')),
    CHECK (status_tugas <> 'done' OR link_bukti IS NOT NULL)
);

-- 8. Tabel peer_review (Penilaian Rekan Tim Anonim)
CREATE TABLE peer_review (
    review_id     VARCHAR(10)  PRIMARY KEY,
    project_id    VARCHAR(10)  NOT NULL
                  REFERENCES proyek(project_id)
                  ON UPDATE CASCADE ON DELETE CASCADE,
    reviewer_id   VARCHAR(10)  NOT NULL
                  REFERENCES mahasiswa(user_id)
                  ON UPDATE CASCADE ON DELETE CASCADE,
    reviewee_id   VARCHAR(10)  NOT NULL
                  REFERENCES mahasiswa(user_id)
                  ON UPDATE CASCADE ON DELETE CASCADE,
    rating        INT          NOT NULL CHECK (rating BETWEEN 1 AND 5),
    tag_objektif  VARCHAR(100) NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (reviewer_id <> reviewee_id),
    UNIQUE (project_id, reviewer_id, reviewee_id)
);

-- 9. Tabel notifikasi (Ghosting Radar / Colek & Aktivitas Sistem)
CREATE TABLE notifikasi (
    notif_id     VARCHAR(10)  PRIMARY KEY,
    project_id   VARCHAR(10)  NULL
                 REFERENCES proyek(project_id)
                 ON UPDATE CASCADE ON DELETE CASCADE,
    pengirim_id  VARCHAR(10)  NULL
                 REFERENCES mahasiswa(user_id)
                 ON UPDATE CASCADE ON DELETE SET NULL,
    penerima_id  VARCHAR(10)  NOT NULL
                 REFERENCES mahasiswa(user_id)
                 ON UPDATE CASCADE ON DELETE CASCADE,
    jenis        VARCHAR(20)  NOT NULL
                 CHECK (jenis IN ('nudge', 'deadline', 'applicant', 'proof')),
    judul        VARCHAR(120) NOT NULL,
    pesan        TEXT         NOT NULL,
    is_read      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- SEED DATA (DML) — Data Realistis SyncSquad IPB University
-- ============================================================================

INSERT INTO program_studi (kode_prodi, nama_prodi, fakultas) VALUES
('G64', 'Ilmu Komputer', 'FMIPA'),
('G54', 'Statistika', 'FMIPA'),
('I34', 'Komunikasi & Pengembangan Masyarakat', 'FEMA'),
('F34', 'Teknik Industri Pertanian', 'FATETA');

INSERT INTO mahasiswa (user_id, nim, nama_lengkap, email_kampus, kode_prodi, reliability_score, open_to_squad) VALUES
('U01', 'G6401211045', 'Raka Pratama',   'raka.pratama@apps.ipb.ac.id',   'G64', 87, TRUE),
('U02', 'G6401211012', 'Rani Putri',     'rani.putri@apps.ipb.ac.id',     'G64', 91, TRUE),
('U03', 'G5401211088', 'Dimas Aditya',   'dimas.aditya@apps.ipb.ac.id',   'G54', 78, TRUE),
('U04', 'G6401211099', 'Sari Wulandari', 'sari.wulandari@apps.ipb.ac.id', 'G64', 65, FALSE),
('U05', 'G6401211033', 'Bayu Santoso',   'bayu.santoso@apps.ipb.ac.id',   'G64', 84, TRUE),
('U06', 'I3401211021', 'Citra Maharani', 'citra.maharani@apps.ipb.ac.id', 'I34', 93, TRUE),
('U07', 'G6401211071', 'Tegar Wibowo',   'tegar.wibowo@apps.ipb.ac.id',   'G64', 89, TRUE),
('U08', 'G5401211052', 'Nadia Azzahra',  'nadia.azzahra@apps.ipb.ac.id',  'G54', 90, TRUE),
('U09', 'F3401211064', 'Fikri Ramadhan', 'fikri.ramadhan@apps.ipb.ac.id', 'F34', 86, TRUE);

INSERT INTO skill (skill_id, nama_skill) VALUES
('S01', 'Backend (Node/SQL)'),
('S02', 'Basis Data'),
('S03', 'Frontend (React)'),
('S04', 'UI/UX Figma'),
('S05', 'Dokumentasi'),
('S06', 'Public Speaking'),
('S07', 'Python & Pandas'),
('S08', 'QA Testing');

INSERT INTO user_skills (user_id, skill_id, level_penguasaan) VALUES
('U01', 'S01', 5),
('U01', 'S02', 5),
('U01', 'S03', 3),
('U01', 'S04', 2),
('U01', 'S05', 3),
('U01', 'S06', 2),
('U02', 'S04', 5),
('U02', 'S03', 3),
('U03', 'S05', 4),
('U03', 'S02', 3),
('U04', 'S05', 4),
('U04', 'S06', 4),
('U05', 'S03', 4),
('U05', 'S04', 3),
('U06', 'S04', 5),
('U06', 'S06', 5),
('U07', 'S01', 4),
('U08', 'S07', 5),
('U09', 'S05', 4);

INSERT INTO proyek (project_id, judul_proyek, mata_kuliah_lomba, kategori, tenggat_proyek, jam_kosong, kuota_maks, created_by) VALUES
('P01', 'Sistem Informasi Perpustakaan', 'Basis Data · Kelas B',                          'kelas', '2026-12-05', 'Sel & Kam 13.00-15.00', 4, 'U01'),
('P02', 'EcoBin: Smart Waste App',       'GEMASTIK XVIII · Pengembangan Perangkat Lunak', 'lomba', '2026-12-18', 'Senin & Jumat sore',    3, 'U06'),
('P03', 'Aplikasi Reservasi Lab',        'Pemrograman Web',                               'kelas', '2026-12-12', 'Sel & Kam 13.00-15.00', 5, 'U07'),
('P04', 'Analisis Sentimen Ulasan Kampus','Machine Learning',                             'kelas', '2026-12-15', 'Rabu 09.00-12.00',      4, 'U08'),
('P05', 'Tim PKM-KC: Alat Pemilah Sampah','PKM Karsa Cipta',                              'lomba', '2026-12-22', 'Senin & Jumat sore',    5, 'U09');

INSERT INTO project_members (project_id, user_id, peran, tanggal_gabung) VALUES
('P01', 'U01', 'Backend & DB',  '2026-11-01'),
('P01', 'U02', 'UI Designer',   '2026-11-01'),
('P01', 'U03', 'Analis',        '2026-11-02'),
('P01', 'U04', 'Dokumentasi',   '2026-11-02'),
('P02', 'U01', 'Backend',       '2026-11-10'),
('P02', 'U05', 'Mobile Dev',    '2026-11-10'),
('P02', 'U06', 'UI/UX',         '2026-11-10'),
('P03', 'U07', 'Backend Dev',   '2026-11-12'),
('P03', 'U02', 'UI/UX Designer','2026-11-13'),
('P04', 'U08', 'ML Engineer',   '2026-11-14'),
('P05', 'U09', 'Ketua Tim',     '2026-11-15'),
('P05', 'U06', 'Desainer Produk','2026-11-15');

INSERT INTO tugas (task_id, project_id, assignee_id, judul_tugas, deskripsi, bobot_poin, tenggat_tugas, link_bukti, status_tugas) VALUES
('T01', 'P01', 'U01', 'Rancang ERD & normalisasi', 'ERD notasi Chen + 3NF, 9 tabel final.',      30, '2026-11-25', 'https://github.com/syncsquad/basdat/erd.md',          'done'),
('T02', 'P01', 'U02', 'Mockup halaman peminjaman', 'Desain 6 layar utama di Figma.',             25, '2026-11-26', 'https://figma.com/file/perpus-mockup',                'done'),
('T03', 'P01', 'U01', 'Skrip SQL & data dummy',    'DDL, DML, dan data uji di pgAdmin 4.',       35, '2026-11-30', NULL,                                                  'in_progress'),
('T04', 'P01', 'U04', 'Laporan analisis kebutuhan','Bab 1-3 laporan akhir, format PDF.',         20, '2026-11-29', NULL,                                                  'in_progress'),
('T05', 'P01', NULL,  'Slide presentasi akhir',    '12 slide light mode, ringkas dan visual.',   15, '2026-12-01', NULL,                                                  'open'),
('E01', 'P02', 'U06', 'Riset & proposal ide',      'Proposal 5 halaman beserta analisis pasar.', 40, '2026-11-24', 'https://docs.google.com/document/d/ecobin-proposal',  'done'),
('E02', 'P02', 'U01', 'REST API pelaporan sampah', 'Endpoint CRUD laporan dan autentikasi.',     45, '2026-12-06', NULL,                                                  'in_progress'),
('E03', 'P02', 'U05', 'Prototipe aplikasi mobile', 'Alur lapor, peta, dan poin hadiah.',         50, '2026-12-10', NULL,                                                  'in_progress'),
('W01', 'P03', 'U07', 'Setup database reservasi',  'Skema jadwal ruang lab & peminjaman.',       30, '2026-12-03', 'https://github.com/syncsquad/lab-reservasi',          'done'),
('W02', 'P03', NULL,  'Halaman kalender booking',  'Antarmuka React pilih slot jadwal lab.',     35, '2026-12-08', NULL,                                                  'open');

INSERT INTO peer_review (review_id, project_id, reviewer_id, reviewee_id, rating, tag_objektif, created_at) VALUES
('R01', 'P01', 'U02', 'U01', 5, 'Komunikatif',  '2026-11-25 14:10:00'),
('R02', 'P01', 'U03', 'U02', 5, 'Tepat Waktu',  '2026-11-25 15:20:00'),
('R03', 'P02', 'U06', 'U01', 4, 'Banyak Membantu', '2026-11-25 16:00:00');

INSERT INTO notifikasi (notif_id, project_id, pengirim_id, penerima_id, jenis, judul, pesan, is_read, created_at) VALUES
('N01', 'P01', 'U03', 'U01', 'nudge',     'Dimas mencolekmu',      'Tugas "Skrip SQL & data dummy" belum disetor. Tenggat 30 Nov.', FALSE, '2026-11-26 09:10:00'),
('N02', 'P02', 'U05', 'U01', 'applicant', 'Anggota aktif di EcoBin','Bayu Santoso sedang mengerjakan prototipe aplikasi mobile.',   FALSE, '2026-11-26 08:30:00'),
('N03', 'P01', NULL,  'U01', 'deadline',  'Tenggat 4 hari lagi',   'Basis Data: Skrip SQL & data dummy (+35 PTS) jatuh tempo 30 Nov.', FALSE, '2026-11-26 07:00:00'),
('N04', 'P01', 'U02', 'U01', 'proof',     'Bukti tugas baru',      'Rani Putri menyetor "Mockup halaman peminjaman".',              TRUE,  '2026-11-25 19:45:00');

-- Cek cepat jumlah baris di seluruh 9 tabel:
SELECT 'program_studi'   AS tabel, COUNT(*) AS jumlah_baris FROM program_studi
UNION ALL SELECT 'mahasiswa',       COUNT(*) FROM mahasiswa
UNION ALL SELECT 'skill',           COUNT(*) FROM skill
UNION ALL SELECT 'user_skills',     COUNT(*) FROM user_skills
UNION ALL SELECT 'proyek',          COUNT(*) FROM proyek
UNION ALL SELECT 'project_members', COUNT(*) FROM project_members
UNION ALL SELECT 'tugas',           COUNT(*) FROM tugas
UNION ALL SELECT 'peer_review',     COUNT(*) FROM peer_review
UNION ALL SELECT 'notifikasi',      COUNT(*) FROM notifikasi;
