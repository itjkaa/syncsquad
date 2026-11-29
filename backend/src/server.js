const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { pool } = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

// Helper: generate ID pendek yang cocok dengan VARCHAR(10), mis. P12, T45, N88
async function nextCode(table, pkCol, prefix) {
  const { rows } = await pool.query(
    `SELECT ${pkCol} AS id FROM ${table} WHERE ${pkCol} LIKE $1`,
    [`${prefix}%`]
  );
  let maxNum = 0;
  for (const r of rows) {
    const num = parseInt(String(r.id).slice(prefix.length), 10);
    if (!Number.isNaN(num) && num > maxNum) maxNum = num;
  }
  const next = maxNum + 1;
  return `${prefix}${String(next).padStart(2, '0')}`;
}

// Helper: format tanggal ke Bahasa Indonesia singkat (mis. "30 Nov")
function fmtShortDate(dateVal) {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function daysUntil(dateVal) {
  if (!dateVal) return 7;
  const now = new Date();
  const target = new Date(dateVal);
  return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
}

const PALETTE = ['#2563EB', '#16A34A', '#7C3AED', '#0891B2', '#F59E0B', '#C026D3'];
function colorForUser(userId) {
  const num = parseInt(String(userId || '1').replace(/\D/g, ''), 10) || 1;
  return PALETTE[(num - 1) % PALETTE.length];
}

// ============================================================================
// 1. HEALTH CHECK (Tes koneksi ke PostgreSQL / pgAdmin 4)
// ============================================================================
app.get('/api/health', async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM program_studi)::int   AS program_studi,
        (SELECT COUNT(*) FROM mahasiswa)::int       AS mahasiswa,
        (SELECT COUNT(*) FROM skill)::int           AS skill,
        (SELECT COUNT(*) FROM user_skills)::int     AS user_skills,
        (SELECT COUNT(*) FROM proyek)::int          AS proyek,
        (SELECT COUNT(*) FROM project_members)::int AS project_members,
        (SELECT COUNT(*) FROM tugas)::int           AS tugas,
        (SELECT COUNT(*) FROM peer_review)::int     AS peer_review,
        (SELECT COUNT(*) FROM notifikasi)::int      AS notifikasi
    `);
    res.json({ status: 'ok', database: 'postgresql', tables: rows[0] });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// ============================================================================
// 2. AUTENTIKASI KAMPUS (Login pakai Email @apps.ipb.ac.id atau NIM)
// ============================================================================
app.get('/api/users', async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT m.user_id, m.nim, m.nama_lengkap, m.email_kampus,
             m.kode_prodi, ps.nama_prodi, ps.fakultas,
             m.reliability_score, m.open_to_squad
      FROM mahasiswa m
      JOIN program_studi ps ON m.kode_prodi = ps.kode_prodi
      ORDER BY m.user_id ASC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier || !String(identifier).trim()) {
      return res.status(400).json({ error: 'Isi email mahasiswa atau NIM.' });
    }
    const key = String(identifier).trim().toLowerCase();
    const { rows } = await pool.query(
      `SELECT m.user_id, m.nim, m.nama_lengkap, m.email_kampus,
              m.kode_prodi, ps.nama_prodi, ps.fakultas,
              m.reliability_score, m.open_to_squad
       FROM mahasiswa m
       JOIN program_studi ps ON m.kode_prodi = ps.kode_prodi
       WHERE LOWER(m.email_kampus) = $1 OR LOWER(m.nim) = $1
       LIMIT 1`,
      [key]
    );
    if (rows.length === 0) {
      return res.status(404).json({
        error: 'Akun mahasiswa tidak ditemukan di database. Coba: raka.pratama@apps.ipb.ac.id atau G6401211045.',
      });
    }
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 3. BOOTSTRAP DATA LENGKAP UNTUK DASHBOARD SYNCSQUAD
// ============================================================================
app.get('/api/bootstrap/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    // 3a. Profil mahasiswa aktif
    const userRes = await pool.query(
      `SELECT m.user_id, m.nim, m.nama_lengkap, m.email_kampus,
              m.kode_prodi, ps.nama_prodi, ps.fakultas,
              m.reliability_score, m.open_to_squad
       FROM mahasiswa m
       JOIN program_studi ps ON m.kode_prodi = ps.kode_prodi
       WHERE m.user_id = $1`,
      [userId]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'Mahasiswa tidak ditemukan' });
    }
    const currentUser = userRes.rows[0];

    // 3b. Skill milik user + master skill
    const [mySkillsRes, allSkillsRes] = await Promise.all([
      pool.query(
        `SELECT s.skill_id, s.nama_skill, us.level_penguasaan
         FROM user_skills us
         JOIN skill s ON us.skill_id = s.skill_id
         WHERE us.user_id = $1
         ORDER BY us.level_penguasaan DESC, s.nama_skill ASC`,
        [userId]
      ),
      pool.query(`SELECT skill_id, nama_skill FROM skill ORDER BY nama_skill ASC`),
    ]);

    // 3c. Semua proyek, anggota, tugas
    const [proyekRes, membersRes, tugasRes] = await Promise.all([
      pool.query(
        `SELECT p.*, creator.nama_lengkap AS creator_name
         FROM proyek p
         JOIN mahasiswa creator ON p.created_by = creator.user_id
         ORDER BY p.tenggat_proyek ASC`
      ),
      pool.query(
        `SELECT pm.project_id, pm.user_id, pm.peran, pm.tanggal_gabung,
                m.nama_lengkap, m.email_kampus, m.nim
         FROM project_members pm
         JOIN mahasiswa m ON pm.user_id = m.user_id
         ORDER BY pm.tanggal_gabung ASC, pm.user_id ASC`
      ),
      pool.query(
        `SELECT t.*, m.nama_lengkap AS assignee_name
         FROM tugas t
         LEFT JOIN mahasiswa m ON t.assignee_id = m.user_id
         ORDER BY t.tenggat_tugas ASC, t.task_id ASC`
      ),
    ]);

    const membersByProj = {};
    for (const mb of membersRes.rows) {
      if (!membersByProj[mb.project_id]) membersByProj[mb.project_id] = [];
      membersByProj[mb.project_id].push({
        id: mb.user_id,
        name: mb.nama_lengkap,
        email: mb.email_kampus,
        nim: mb.nim,
        role: mb.peran,
        color: colorForUser(mb.user_id),
      });
    }

    const tasksByProj = {};
    for (const tk of tugasRes.rows) {
      if (!tasksByProj[tk.project_id]) tasksByProj[tk.project_id] = [];
      tasksByProj[tk.project_id].push({
        id: tk.task_id,
        project_id: tk.project_id,
        title: tk.judul_tugas,
        desc: tk.deskripsi || '',
        pts: tk.bobot_poin,
        owner: tk.assignee_id,
        ownerName: tk.assignee_name,
        due: tk.status_tugas === 'done' ? 'Selesai' : fmtShortDate(tk.tenggat_tugas),
        dueRaw: tk.tenggat_tugas,
        link: tk.link_bukti || undefined,
        status: tk.status_tugas,
      });
    }

    const activeProjects = [];
    const finderTeams = [];

    for (const p of proyekRes.rows) {
      const mList = membersByProj[p.project_id] || [];
      const tList = tasksByProj[p.project_id] || [];
      const isMember = mList.some((m) => m.id === userId);

      if (isMember) {
        activeProjects.push({
          id: p.project_id,
          title: p.judul_proyek,
          course: p.mata_kuliah_lomba,
          kind: p.kategori,
          deadline: fmtShortDate(p.tenggat_proyek),
          deadlineRaw: p.tenggat_proyek,
          days: daysUntil(p.tenggat_proyek),
          slots: p.jam_kosong || '-',
          quota: p.kuota_maks,
          createdBy: p.created_by,
          members: mList,
          tasks: tList,
        });
      }

      // Squad Finder: tampilkan semua proyek yang masih punya sisa slot atau dibuat oleh user sendiri
      if (mList.length < p.kuota_maks || p.created_by === userId) {
        finderTeams.push({
          id: p.project_id,
          title: p.judul_proyek,
          by: p.created_by === userId ? `${p.creator_name} (Kamu)` : p.creator_name,
          cat: p.kategori,
          tag: p.mata_kuliah_lomba,
          slots: p.jam_kosong || 'Fleksibel',
          size: `${mList.length}/${p.kuota_maks}`,
          isFull: mList.length >= p.kuota_maks,
          joined: isMember,
          mine: p.created_by === userId,
          match: p.kategori === 'kelas' ? 92 : 85,
        });
      }
    }

    // 3d. Notifikasi untuk user aktif + email terkirim (jenis nudge oleh user)
    const [notifRes, sentMailRes] = await Promise.all([
      pool.query(
        `SELECT n.*, p.judul_proyek, m.nama_lengkap AS pengirim_nama
         FROM notifikasi n
         LEFT JOIN proyek p ON n.project_id = p.project_id
         LEFT JOIN mahasiswa m ON n.pengirim_id = m.user_id
         WHERE n.penerima_id = $1
         ORDER BY n.created_at DESC
         LIMIT 30`,
        [userId]
      ),
      pool.query(
        `SELECT n.notif_id, n.judul, n.pesan, n.created_at,
                m.nama_lengkap AS penerima_nama, m.email_kampus AS penerima_email
         FROM notifikasi n
         JOIN mahasiswa m ON n.penerima_id = m.user_id
         WHERE n.pengirim_id = $1 AND n.jenis = 'nudge'
         ORDER BY n.created_at DESC
         LIMIT 20`,
        [userId]
      ),
    ]);

    // 3e. Peer review yang sudah dikirim user & ringkasan rating per proyek
    const [myReviewsRes, reviewStatsRes] = await Promise.all([
      pool.query(
        `SELECT project_id, reviewee_id, rating, tag_objektif, created_at
         FROM peer_review
         WHERE reviewer_id = $1`,
        [userId]
      ),
      pool.query(
        `SELECT pr.project_id, pr.reviewee_id, m.nama_lengkap,
                COUNT(*)::int AS jumlah_ulasan,
                ROUND(AVG(pr.rating), 2)::float AS rata_rating
         FROM peer_review pr
         JOIN mahasiswa m ON pr.reviewee_id = m.user_id
         GROUP BY pr.project_id, pr.reviewee_id, m.nama_lengkap`
      ),
    ]);

    // 3f. Log aktivitas dari tugas selesai & notifikasi terbaru
    const activityRes = await pool.query(
      `SELECT n.notif_id AS id,
              COALESCE(m.nama_lengkap, 'Sistem') AS who,
              n.judul || ' — ' || n.pesan AS text,
              n.created_at,
              n.jenis,
              n.pengirim_id
       FROM notifikasi n
       LEFT JOIN mahasiswa m ON n.pengirim_id = m.user_id
       ORDER BY n.created_at DESC
       LIMIT 10`
    );

    res.json({
      user: currentUser,
      skills: mySkillsRes.rows,
      allSkills: allSkillsRes.rows,
      projects: activeProjects,
      teams: finderTeams,
      notifs: notifRes.rows.map((n) => ({
        id: n.notif_id,
        kind: n.jenis,
        title: n.judul,
        body: n.pesan,
        time: fmtShortDate(n.created_at),
        read: n.is_read,
      })),
      emails: sentMailRes.rows.map((m) => ({
        id: m.notif_id,
        to: m.penerima_email,
        toName: m.penerima_nama,
        subject: m.judul,
        body: m.pesan,
        time: fmtShortDate(m.created_at),
        kind: 'nudge',
      })),
      myReviews: myReviewsRes.rows,
      reviewStats: reviewStatsRes.rows,
      activityLog: activityRes.rows.map((a) => ({
        id: a.id,
        who: a.who,
        text: a.text,
        time: fmtShortDate(a.created_at),
        color: a.pengirim_id ? colorForUser(a.pengirim_id) : '#DC2626',
      })),
    });
  } catch (err) {
    console.error('[GET /api/bootstrap]', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 4. PROYEK & SQUAD FINDER (CREATE PROYEK + APPLY / GABUNG TIM)
// ============================================================================
app.post('/api/projects', async (req, res) => {
  const { title, course, kategori, deadline, slots, quota, role, createdBy } = req.body;
  if (!title || !createdBy) {
    return res.status(400).json({ error: 'Judul proyek dan pembuat wajib diisi.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const projectId = await nextCode('proyek', 'project_id', 'P');
    const due = deadline || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

    await client.query(
      `INSERT INTO proyek (project_id, judul_proyek, mata_kuliah_lomba, kategori, tenggat_proyek, jam_kosong, kuota_maks, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        projectId,
        title.trim(),
        (course && course.trim()) || (kategori === 'lomba' ? 'Lomba & PKM' : 'Proyek Kelas'),
        kategori === 'lomba' ? 'lomba' : 'kelas',
        due,
        (slots && slots.trim()) || 'Fleksibel',
        Math.min(8, Math.max(2, Number(quota || 4))),
        createdBy,
      ]
    );

    await client.query(
      `INSERT INTO project_members (project_id, user_id, peran)
       VALUES ($1, $2, $3)`,
      [projectId, createdBy, (role && role.trim()) || 'Ketua Tim']
    );

    const notifId = await nextCode('notifikasi', 'notif_id', 'N');
    await client.query(
      `INSERT INTO notifikasi (notif_id, project_id, pengirim_id, penerima_id, jenis, judul, pesan)
       VALUES ($1, $2, $3, $3, 'applicant', 'Open recruitment diposting', $4)`,
      [notifId, projectId, createdBy, `"${title.trim()}" kini tampil di Squad Finder untuk mahasiswa IPB.`]
    );

    await client.query('COMMIT');
    res.status(201).json({ project_id: projectId, message: 'Proyek berhasil dibuat di PostgreSQL.' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.post('/api/projects/:projectId/apply', async (req, res) => {
  const { projectId } = req.params;
  const { userId, role } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId wajib diisi.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const pRes = await client.query(
      `SELECT p.judul_proyek, p.kuota_maks, p.created_by,
              (SELECT COUNT(*) FROM project_members WHERE project_id = p.project_id)::int AS curr_size
       FROM proyek p WHERE p.project_id = $1`,
      [projectId]
    );
    if (pRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
    }
    const proj = pRes.rows[0];
    if (proj.curr_size >= proj.kuota_maks) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Kuota tim sudah penuh.' });
    }

    await client.query(
      `INSERT INTO project_members (project_id, user_id, peran)
       VALUES ($1, $2, $3)
       ON CONFLICT (project_id, user_id) DO NOTHING`,
      [projectId, userId, (role && role.trim()) || 'Anggota Tim']
    );

    const uRes = await client.query(`SELECT nama_lengkap FROM mahasiswa WHERE user_id = $1`, [userId]);
    const applicantName = uRes.rows[0]?.nama_lengkap || userId;

    const notifId = await nextCode('notifikasi', 'notif_id', 'N');
    await client.query(
      `INSERT INTO notifikasi (notif_id, project_id, pengirim_id, penerima_id, jenis, judul, pesan)
       VALUES ($1, $2, $3, $4, 'applicant', 'Anggota baru bergabung', $5)`,
      [
        notifId,
        projectId,
        userId,
        proj.created_by,
        `${applicantName} bergabung ke "${proj.judul_proyek}" sebagai ${(role && role.trim()) || 'Anggota Tim'}.`,
      ]
    );

    await client.query('COMMIT');
    res.status(201).json({ message: 'Berhasil bergabung ke tim!' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// ============================================================================
// 5. TASK CONTRACT & PROOF OF WORK (CREATE, SUBMIT PROOF, DELETE)
// ============================================================================
app.post('/api/projects/:projectId/tasks', async (req, res) => {
  const { projectId } = req.params;
  const { title, desc, pts, owner, due, createdBy } = req.body;
  if (!title || !due) {
    return res.status(400).json({ error: 'Judul tugas dan tenggat wajib diisi.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const taskId = await nextCode('tugas', 'task_id', 'T');
    const status = owner ? 'in_progress' : 'open';

    await client.query(
      `INSERT INTO tugas (task_id, project_id, assignee_id, judul_tugas, deskripsi, bobot_poin, tenggat_tugas, link_bukti, status_tugas)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, $8)`,
      [
        taskId,
        projectId,
        owner || null,
        title.trim(),
        (desc && desc.trim()) || 'Tugas dalam Task Contract tim.',
        Math.max(1, Number(pts || 20)),
        due,
        status,
      ]
    );

    if (owner) {
      const notifId = await nextCode('notifikasi', 'notif_id', 'N');
      await client.query(
        `INSERT INTO notifikasi (notif_id, project_id, pengirim_id, penerima_id, jenis, judul, pesan)
         VALUES ($1, $2, $3, $4, 'deadline', 'Tugas baru dibagikan', $5)`,
        [notifId, projectId, createdBy || null, owner, `"${title.trim()}" (+${pts || 20} PTS) ditugaskan kepadamu, tenggat ${fmtShortDate(due)}.`]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ task_id: taskId, message: 'Tugas ditambahkan ke Task Contract.' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.patch('/api/tasks/:taskId/proof', async (req, res) => {
  const { taskId } = req.params;
  const { link, userId } = req.body;
  if (!link || !userId) {
    return res.status(400).json({ error: 'Tautan bukti dan userId wajib diisi.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const upd = await client.query(
      `UPDATE tugas
       SET link_bukti = $1, status_tugas = 'done', assignee_id = $2
       WHERE task_id = $3
       RETURNING task_id, project_id, judul_tugas, bobot_poin`,
      [link.trim(), userId, taskId]
    );
    if (upd.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Tugas tidak ditemukan.' });
    }
    const task = upd.rows[0];

    await client.query(
      `UPDATE mahasiswa
       SET reliability_score = LEAST(100, reliability_score + 2)
       WHERE user_id = $1`,
      [userId]
    );

    const notifId = await nextCode('notifikasi', 'notif_id', 'N');
    await client.query(
      `INSERT INTO notifikasi (notif_id, project_id, pengirim_id, penerima_id, jenis, judul, pesan)
       VALUES ($1, $2, $3, $3, 'proof', 'Bukti tugas terverifikasi', $4)`,
      [notifId, task.project_id, userId, `"${task.judul_tugas}" selesai (+${task.bobot_poin} PTS).`]
    );

    await client.query('COMMIT');
    res.json({ message: `Bukti diterima! +${task.bobot_poin} PTS masuk ke kontribusimu.`, task });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.delete('/api/tasks/:taskId', async (req, res) => {
  try {
    const { rowCount } = await pool.query(`DELETE FROM tugas WHERE task_id = $1`, [req.params.taskId]);
    if (rowCount === 0) return res.status(404).json({ error: 'Tugas tidak ditemukan.' });
    res.json({ message: 'Tugas dihapus dari database.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 6. GHOSTING RADAR (COLEK / NUDGE) & NOTIFIKASI
// ============================================================================
app.post('/api/notifications/nudge', async (req, res) => {
  const { projectId, senderId, recipientId, subject, body } = req.body;
  if (!recipientId || !body) {
    return res.status(400).json({ error: 'Penerima dan pesan pengingat wajib diisi.' });
  }
  try {
    const notifId = await nextCode('notifikasi', 'notif_id', 'N');
    await pool.query(
      `INSERT INTO notifikasi (notif_id, project_id, pengirim_id, penerima_id, jenis, judul, pesan)
       VALUES ($1, $2, $3, $4, 'nudge', $5, $6)`,
      [notifId, projectId || null, senderId || null, recipientId, (subject && subject.trim()) || 'Pengingat kontribusi', body.trim()]
    );
    res.status(201).json({ notif_id: notifId, message: 'Pengingat (Colek) tersimpan di database.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/read-all/:userId', async (req, res) => {
  try {
    await pool.query(`UPDATE notifikasi SET is_read = TRUE WHERE penerima_id = $1`, [req.params.userId]);
    res.json({ message: 'Semua notifikasi ditandai dibaca.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/:notifId/read', async (req, res) => {
  try {
    await pool.query(`UPDATE notifikasi SET is_read = TRUE WHERE notif_id = $1`, [req.params.notifId]);
    res.json({ message: 'Notifikasi ditandai dibaca.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 7. ANONYMOUS PEER REVIEW
// ============================================================================
app.post('/api/reviews', async (req, res) => {
  const { projectId, reviewerId, revieweeId, rating, tagObjektif } = req.body;
  if (!projectId || !reviewerId || !revieweeId || !rating || !tagObjektif) {
    return res.status(400).json({ error: 'Seluruh field peer review wajib diisi.' });
  }
  try {
    const reviewId = await nextCode('peer_review', 'review_id', 'R');
    await pool.query(
      `INSERT INTO peer_review (review_id, project_id, reviewer_id, reviewee_id, rating, tag_objektif)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (project_id, reviewer_id, reviewee_id)
       DO UPDATE SET rating = EXCLUDED.rating, tag_objektif = EXCLUDED.tag_objektif, created_at = CURRENT_TIMESTAMP`,
      [reviewId, projectId, reviewerId, revieweeId, Number(rating), tagObjektif.trim()]
    );
    res.status(201).json({ message: 'Penilaian anonim tersimpan di PostgreSQL.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 8. PROFIL MAHASISWA: SKILL MATRIX & OPEN TO SQUAD
// ============================================================================
app.post('/api/users/:userId/skills', async (req, res) => {
  const { userId } = req.params;
  const { namaSkill, level } = req.body;
  if (!namaSkill || !namaSkill.trim()) {
    return res.status(400).json({ error: 'Nama skill wajib diisi.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query(
      `SELECT skill_id FROM skill WHERE LOWER(nama_skill) = LOWER($1) LIMIT 1`,
      [namaSkill.trim()]
    );
    let skillId;
    if (existing.rows.length > 0) {
      skillId = existing.rows[0].skill_id;
    } else {
      skillId = await nextCode('skill', 'skill_id', 'S');
      await client.query(`INSERT INTO skill (skill_id, nama_skill) VALUES ($1, $2)`, [skillId, namaSkill.trim()]);
    }

    await client.query(
      `INSERT INTO user_skills (user_id, skill_id, level_penguasaan)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, skill_id)
       DO UPDATE SET level_penguasaan = EXCLUDED.level_penguasaan`,
      [userId, skillId, Math.min(5, Math.max(1, Number(level || 3)))]
    );

    await client.query('COMMIT');
    res.status(201).json({ skill_id: skillId, message: 'Skill tersimpan di Skill Matrix.' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.delete('/api/users/:userId/skills/:skillId', async (req, res) => {
  try {
    await pool.query(
      `DELETE FROM user_skills WHERE user_id = $1 AND skill_id = $2`,
      [req.params.userId, req.params.skillId]
    );
    res.json({ message: 'Skill dihapus dari profil.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/users/:userId/open-to-squad', async (req, res) => {
  try {
    const { open } = req.body;
    await pool.query(
      `UPDATE mahasiswa SET open_to_squad = $1 WHERE user_id = $2`,
      [Boolean(open), req.params.userId]
    );
    res.json({ open_to_squad: Boolean(open) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 9. SERVE FRONTEND REACT (Hasil Build Vite di frontend/dist)
// ============================================================================
const distDir = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// ============================================================================
// 10. AUTO-INIT DATABASE (Buat 9 tabel & seed otomatis jika DB masih kosong)
// ============================================================================
async function autoInitDatabase() {
  try {
    const check = await pool.query(`SELECT to_regclass('public.program_studi') AS tbl`);
    if (check.rows[0] && check.rows[0].tbl) {
      console.log('[DB] Tabel SyncSquad sudah tersedia di PostgreSQL.');
      return;
    }
    const sqlFile = path.join(__dirname, '..', '..', 'database', 'schema_and_seed.sql');
    if (!fs.existsSync(sqlFile)) {
      console.warn('[DB] File schema_and_seed.sql tidak ditemukan.');
      return;
    }
    const sql = fs.readFileSync(sqlFile, 'utf8');
    console.log('[DB] Database masih kosong. Menjalankan schema_and_seed.sql otomatis...');
    await pool.query(sql);
    console.log('[DB] 9 tabel & data awal SyncSquad berhasil dibuat!');
  } catch (err) {
    console.error('[DB Auto-Init Warning]', err.message);
  }
}

app.listen(PORT, '0.0.0.0', async () => {
  console.log(`SyncSquad berjalan di port ${PORT}`);
  await autoInitDatabase();
});

