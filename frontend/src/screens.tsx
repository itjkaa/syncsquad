import { useState } from 'react'
import { Avatar, Btn, Card, Chip, Field, Icon, inputCls, Logo, Pts, Sheet } from './ui'
import type { Email, Mahasiswa, Member, Notif } from './api'

export function Splash({ next }: { next: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-between gap-16 px-20 py-14 max-w-[1440px] mx-auto bg-canvas">
      <div className="max-w-[560px]">
        <Logo size={72} />
        <h1 className="font-display font-extrabold text-[68px] leading-[72px] tracking-[-1.6px] mt-7">
          Sync<span className="text-cobalt">Squad</span>
        </h1>
        <p className="font-display font-bold text-[28px] leading-[36px] mt-4 tracking-[-0.5px]">
          Zero Free-Riders.<br />Pure Collaboration.
        </p>
        <p className="text-[15px] leading-[24px] text-[#4A4842] mt-4">
          Cari rekan tim satu frekuensi, bagi tugas dengan bobot poin yang adil, dan lacak bukti kontribusi secara transparan — tersimpan real-time di PostgreSQL.
        </p>
        <div className="mt-8 flex items-center gap-4">
          <Btn onClick={next} className="!h-13 !px-8 !text-[15px]">Mulai Sekarang</Btn>
          <span className="text-[13px] text-muted">Mahasiswa terverifikasi IPB University</span>
        </div>
      </div>
      <div className="relative w-[460px] shrink-0">
        <Card className="p-6 shadow-[4px_4px_0_#141413]">
          <div className="flex justify-between items-center gap-3">
            <p className="font-display font-bold text-[18px]">Sistem Informasi Perpustakaan</p>
            <Pts v={35} done />
          </div>
          <p className="text-[13px] text-muted mt-1">Basis Data · Kelas B</p>
          <div className="flex h-9 mt-5 rounded-full overflow-hidden border-[1.5px] border-ink bg-[#EFECE6]">
            <div style={{ background: '#2563EB', width: '55%' }} className="border-r-[1.5px] border-ink" />
            <div style={{ background: '#16A34A', width: '45%' }} />
          </div>
          <div className="flex justify-between mt-2.5 font-mono font-bold text-[13px]">
            <span className="text-cobalt">Raka 55%</span>
            <span className="text-[#15803D]">Rani 45%</span>
          </div>
          <div className="flex items-center gap-3 bg-[#FEE2E2] border-[1.5px] border-dashed border-[#DC2626] rounded-xl p-3 mt-5">
            <Avatar name="Sari Wulandari" color="#0891B2" />
            <div className="flex-1">
              <p className="font-display font-bold text-[14px]">Sari Wulandari</p>
              <p className="font-mono font-bold text-[11px] text-[#B91C1C]">GHOSTING · 0%</p>
            </div>
            <span className="h-10 px-3 inline-flex items-center gap-1 rounded-xl bg-amber border-[1.5px] border-ink shadow-[2px_2px_0_#141413] text-[12px] font-bold">
              <Icon n="zap" size={14} />Colek
            </span>
          </div>
        </Card>
      </div>
    </div>
  )
}

const DOMAIN = 'apps.ipb.ac.id'

export function Login({
  onLogin,
  back,
  demoUsers,
}: {
  onLogin: (identifier: string) => Promise<void>
  back: () => void
  demoUsers: Mahasiswa[]
}) {
  const [id, setId] = useState('raka.pratama@apps.ipb.ac.id')
  const [pw, setPw] = useState('syncsquad123')
  const [err, setErr] = useState<string>('')
  const [busy, setBusy] = useState(false)

  const handleLogin = async (identifierOverride?: string) => {
    const val = (identifierOverride ?? id).trim()
    if (!val) return setErr('Isi email mahasiswa (@apps.ipb.ac.id) atau NIM.')
    if (!identifierOverride && pw.length < 6) return setErr('Password minimal 6 karakter.')
    setErr('')
    setBusy(true)
    try {
      await onLogin(val)
    } catch (e: any) {
      setErr(e?.message || 'Gagal masuk. Pastikan backend & PostgreSQL berjalan.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-canvas">
      <div className="w-[46%] bg-white border-r-[1.5px] border-ink p-14 flex flex-col justify-center">
        <Logo size={64} />
        <h1 className="font-display font-extrabold text-[44px] leading-[48px] tracking-[-1px] mt-6">
          Sync<span className="text-cobalt">Squad</span>
        </h1>
        <p className="font-display font-bold text-[20px] leading-7 mt-3">
          Zero Free-Riders.<br />Pure Collaboration.
        </p>
        <div className="mt-8 flex flex-col gap-3 max-w-[440px]">
          {[
            ['search', 'Cari partner satu frekuensi', 'Data tim & kuota langsung dari PostgreSQL'],
            ['link', 'Kontrak tugas & bukti nyata', 'Bobot poin + tautan deliverable tersimpan di tabel tugas'],
            ['shield', 'Anti free-rider & peer review', 'Ghosting Radar, Colek, dan penilaian anonim real-time'],
          ].map(([ic, t, d]) => (
            <div key={t} className="flex items-center gap-3 bg-white border-[1.5px] border-ink rounded-2xl p-3.5 shadow-[3px_3px_0_#141413]">
              <span className="w-10 h-10 rounded-xl bg-[#EEF2FF] border-[1.5px] border-ink flex items-center justify-center shrink-0">
                <Icon n={ic} size={18} />
              </span>
              <div>
                <p className="font-display font-bold text-[14px]">{t}</p>
                <p className="text-[12px] text-muted">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <Card className="w-full max-w-[460px] p-7 shadow-[4px_4px_0_#141413]">
          <button onClick={back} aria-label="Kembali" className="w-10 h-10 rounded-full bg-white border-[1.5px] border-ink shadow-[2px_2px_0_#141413] flex items-center justify-center">
            <Icon n="back" size={18} />
          </button>
          <h2 className="font-display font-extrabold text-[26px] leading-[32px] tracking-[-0.5px] mt-5">
            Masuk dengan akun kampus
          </h2>
          <p className="text-[13px] text-muted mt-1.5">
            Gunakan email <span className="font-mono">@{DOMAIN}</span> atau NIM yang terdaftar di tabel <span className="font-mono">mahasiswa</span>.
          </p>

          <Field label="Email Mahasiswa atau NIM" hint={`Contoh: raka.pratama@${DOMAIN} atau G6401211045`}>
            <div className="flex items-center gap-2 h-11 px-3 bg-white border-[1.5px] border-ink rounded-xl">
              <Icon n="mail" size={17} className="text-muted" />
              <input
                value={id}
                onChange={(e) => { setId(e.target.value); setErr('') }}
                placeholder={`nama@${DOMAIN}`}
                className="flex-1 bg-transparent outline-none text-[14px]"
              />
            </div>
          </Field>

          <Field label="Password SSO">
            <div className="flex items-center gap-2 h-11 px-3 bg-white border-[1.5px] border-ink rounded-xl">
              <Icon n="lock" size={17} className="text-muted" />
              <input
                type="password"
                value={pw}
                onChange={(e) => { setPw(e.target.value); setErr('') }}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="flex-1 bg-transparent outline-none text-[14px]"
              />
            </div>
          </Field>

          {err && (
            <p className="text-[12px] text-[#B91C1C] bg-[#FEE2E2] border border-[#DC2626] rounded-xl px-3 py-2 font-medium mt-3">
              {err}
            </p>
          )}

          <Btn onClick={() => handleLogin()} disabled={busy} className="w-full mt-5" icon="school">
            {busy ? 'Memverifikasi di PostgreSQL...' : 'Masuk'}
          </Btn>

          {demoUsers.length > 0 && (
            <div className="mt-5 pt-4 border-t border-line">
              <p className="text-[11px] font-mono font-bold uppercase text-muted mb-2">
                Login Cepat Akun Demo (dari tabel mahasiswa):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {demoUsers.slice(0, 4).map((u) => (
                  <button
                    key={u.user_id}
                    type="button"
                    onClick={() => handleLogin(u.email_kampus)}
                    className="text-[11px] font-semibold bg-[#EEF2FF] text-[#1E40AF] border border-[#C7D2FE] rounded-lg px-2.5 py-1.5 hover:bg-[#DBEAFE]"
                  >
                    {u.nama_lengkap} ({u.nim})
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

const nIcon = { nudge: 'zap', deadline: 'clock', applicant: 'users', proof: 'link' } as const
const nColor = { nudge: 'bg-amber', deadline: 'bg-[#FEE2E2]', applicant: 'bg-[#EEF2FF]', proof: 'bg-[#DCFCE7]' } as const

export function ComposeEmail({
  to,
  toName,
  from,
  fromName,
  projectTitle,
  projectCourse,
  projectDeadline,
  close,
  send,
}: {
  to: string
  toName: string
  from: string
  fromName: string
  projectTitle: string
  projectCourse: string
  projectDeadline: string
  close: () => void
  send: (subject: string, body: string) => Promise<void>
}) {
  const first = toName.split(' ')[0]
  const [subject, setSubject] = useState(`[SyncSquad] Pengingat kontribusi: ${projectTitle}`)
  const [body, setBody] = useState(
    `Halo ${first}, ini pengingat dari ${fromName} untuk proyek "${projectTitle}" (${projectCourse}). Sampai saat ini belum ada bukti tugas terverifikasi atas namamu (0%). Mohon setor tautan bukti sebelum tenggat ${projectDeadline}.`
  )
  const [busy, setBusy] = useState(false)

  const handleSend = async () => {
    setBusy(true)
    try {
      await send(subject.trim() || 'Pengingat kontribusi', body)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title="Kirim Pengingat (Colek)" close={close}>
      <div className="bg-canvas border-[1.5px] border-ink rounded-xl p-3 text-[13px] flex flex-col gap-1">
        <p className="flex gap-2"><span className="text-muted w-14 shrink-0">Dari</span><span className="font-mono font-bold text-[12px]">{from}</span></p>
        <p className="flex gap-2"><span className="text-muted w-14 shrink-0">Kepada</span><span className="font-mono font-bold text-[12px]">{to}</span></p>
      </div>
      <Field label="Subjek">
        <input value={subject} onChange={(e) => setSubject(e.target.value)} className={inputCls} />
      </Field>
      <Field label="Pesan (disimpan ke tabel notifikasi)">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={5}
          className="w-full p-3 bg-white border-[1.5px] border-ink rounded-xl text-[14px] leading-[21px] outline-none focus:border-cobalt resize-none"
        />
      </Field>
      <Btn tone="amber" onClick={handleSend} disabled={busy || !body.trim()} className="w-full mt-5" icon="send">
        {busy ? 'Mengirim...' : `Kirim Colek ke ${first}`}
      </Btn>
    </Sheet>
  )
}

export function NotifPanel({
  notifs,
  emails,
  readOne,
  readAll,
  close,
}: {
  notifs: Notif[]
  emails: Email[]
  readOne: (id: string) => void
  readAll: () => void
  close: () => void
}) {
  const [tab, setTab] = useState<'notif' | 'mail'>('notif')
  const unread = notifs.filter((n) => !n.read).length
  return (
    <Sheet title="Notifikasi" close={close}>
      <div className="flex gap-2 mb-4">
        <Chip on={tab === 'notif'} onClick={() => setTab('notif')}>Notifikasi{unread ? ` (${unread})` : ''}</Chip>
        <Chip on={tab === 'mail'} onClick={() => setTab('mail')}>Riwayat Colek ({emails.length})</Chip>
      </div>
      {tab === 'notif' ? (
        <>
          <div className="flex items-center justify-between mb-3 gap-2">
            <span className="font-mono font-bold text-[11px] text-muted uppercase">{unread} belum dibaca</span>
            <Btn tone="white" onClick={readAll} disabled={!unread} icon="check" className="!h-9 !px-3 !text-[12px]">
              Tandai Semua Dibaca
            </Btn>
          </div>
          <div className="flex flex-col gap-2.5">
            {notifs.length === 0 && <p className="text-center text-[13px] text-muted py-6">Belum ada notifikasi.</p>}
            {notifs.map((n) => (
              <button
                key={n.id}
                onClick={() => readOne(n.id)}
                className={`text-left flex gap-3 p-3 rounded-2xl border-[1.5px] border-ink ${n.read ? 'bg-white' : 'bg-[#EEF2FF] shadow-[2px_2px_0_#141413]'}`}
              >
                <span className={`w-10 h-10 rounded-xl border-[1.5px] border-ink flex items-center justify-center shrink-0 ${nColor[n.kind]}`}>
                  <Icon n={nIcon[n.kind]} size={18} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-[14px] leading-5">{n.title}</p>
                  <p className="text-[12px] text-[#4A4842] leading-[17px] mt-0.5">{n.body}</p>
                  <p className="text-[11px] text-muted mt-1">{n.time}</p>
                </div>
                {!n.read && <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] border border-ink mt-1 shrink-0" />}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-2.5">
          {emails.length === 0 && <p className="text-center text-[13px] text-muted py-8">Belum ada pengingat Colek yang dikirim.</p>}
          {emails.map((m) => (
            <div key={m.id} className="p-3 rounded-2xl border-[1.5px] border-ink bg-white">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display font-bold text-[13px] truncate">{m.subject}</p>
                <span className="font-mono font-bold text-[10px] uppercase bg-[#DCFCE7] text-[#15803D] px-1.5 py-0.5 rounded">Terkirim</span>
              </div>
              <p className="text-[11px] text-muted mt-0.5">Ke {m.toName} ({m.to}) · {m.time}</p>
              <p className="text-[12px] text-[#302F2B] mt-2 pt-2 border-t border-line">{m.body}</p>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  )
}

export type NewTeamPayload = {
  title: string
  course: string
  kategori: 'kelas' | 'lomba'
  deadline: string
  role: string
  slots: string
  quota: number
}

export function NewTeamModal({ close, create }: { close: () => void; create: (t: NewTeamPayload) => Promise<void> }) {
  const [title, setTitle] = useState('')
  const [course, setCourse] = useState('')
  const [kategori, setKategori] = useState<'kelas' | 'lomba'>('kelas')
  const [role, setRole] = useState('Ketua & Backend')
  const [slots, setSlots] = useState('Sel & Kam 13.00-15.00')
  const [deadline, setDeadline] = useState('2026-12-20')
  const [quota, setQuota] = useState(4)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const go = async () => {
    if (!title.trim()) return setErr('Nama proyek atau lomba wajib diisi.')
    if (!deadline) return setErr('Tanggal tenggat wajib diisi.')
    setBusy(true)
    try {
      await create({ title: title.trim(), course: course.trim(), kategori, deadline, role: role.trim(), slots: slots.trim(), quota })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title="Buat Tim / Open Recruitment" close={close}>
      <Field label="Nama Proyek / Lomba" error={err}>
        <input value={title} onChange={(e) => { setTitle(e.target.value); setErr('') }} placeholder="mis. Aplikasi Monitoring Kebun IPB" className={inputCls} />
      </Field>
      <Field label="Mata Kuliah / Ajang Lomba">
        <input value={course} onChange={(e) => setCourse(e.target.value)} placeholder="mis. Rekayasa Perangkat Lunak" className={inputCls} />
      </Field>
      <Field label="Kategori">
        <div className="flex gap-2">
          <Chip on={kategori === 'kelas'} onClick={() => setKategori('kelas')}>Proyek Kelas</Chip>
          <Chip on={kategori === 'lomba'} onClick={() => setKategori('lomba')}>Lomba & PKM</Chip>
        </div>
      </Field>
      <Field label="Peranmu di Tim">
        <input value={role} onChange={(e) => setRole(e.target.value)} className={inputCls} />
      </Field>
      <Field label="Jam Kosong Utama">
        <input value={slots} onChange={(e) => setSlots(e.target.value)} className={inputCls} />
      </Field>
      <Field label="Tenggat Proyek">
        <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={inputCls} />
      </Field>
      <Field label="Kuota Maksimal Anggota (2-8)">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setQuota(Math.max(2, quota - 1))} className="w-10 h-10 rounded-xl border-[1.5px] border-ink bg-white font-bold text-[18px]">-</button>
          <span className="font-mono font-bold text-[20px] w-8 text-center">{quota}</span>
          <button type="button" onClick={() => setQuota(Math.min(8, quota + 1))} className="w-10 h-10 rounded-xl border-[1.5px] border-ink bg-white font-bold text-[18px]">+</button>
        </div>
      </Field>
      <Btn onClick={go} disabled={busy} className="w-full mt-6" icon="send">
        {busy ? 'Menyimpan ke PostgreSQL...' : 'Posting Open Recruitment'}
      </Btn>
    </Sheet>
  )
}

export type NewTaskPayload = { title: string; desc: string; owner: string | null; pts: number; due: string }

export function NewTaskModal({
  members,
  currentUserId,
  close,
  create,
}: {
  members: Member[]
  currentUserId: string
  close: () => void
  create: (t: NewTaskPayload) => Promise<void>
}) {
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [owner, setOwner] = useState<string | null>(null)
  const [pts, setPts] = useState(20)
  const [due, setDue] = useState('2026-12-03')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const go = async () => {
    if (!title.trim()) return setErr('Judul tugas wajib diisi.')
    if (!due) return setErr('Pilih tenggat waktu.')
    setBusy(true)
    try {
      await create({ title: title.trim(), desc: desc.trim(), owner, pts, due })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title="Bagi Tugas Baru (Task Contract)" close={close}>
      <Field label="Judul Tugas" error={err}>
        <input value={title} onChange={(e) => { setTitle(e.target.value); setErr('') }} placeholder="mis. Implementasi endpoint login" className={inputCls} />
      </Field>
      <Field label="Deskripsi Singkat">
        <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="mis. Koneksi ke tabel mahasiswa di PostgreSQL" className={inputCls} />
      </Field>
      <Field label="Anggota PJ (bisa dibiarkan kosong agar diklaim nanti)">
        <div className="flex flex-wrap gap-2">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setOwner(m.id)}
              className={`flex items-center gap-2 h-10 pl-1.5 pr-3 rounded-full border-[1.5px] border-ink text-[12px] font-bold ${owner === m.id ? 'bg-cobalt text-white' : 'bg-white'}`}
            >
              <Avatar name={m.name} color={m.color} size={26} />
              {m.id === currentUserId ? 'Kamu' : m.name.split(' ')[0]}
            </button>
          ))}
          <Chip on={owner === null} onClick={() => setOwner(null)}>Belum ditentukan</Chip>
        </div>
      </Field>
      <Field label="Bobot Poin (+PTS)">
        <div className="flex flex-wrap gap-2">
          {[10, 15, 20, 25, 30, 40, 50].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPts(p)}
              className={`h-10 px-3 rounded-xl border-[1.5px] border-ink font-mono font-bold text-[13px] ${pts === p ? 'bg-amber shadow-[2px_2px_0_#141413]' : 'bg-white'}`}
            >
              +{p}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Tenggat Waktu">
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} />
      </Field>
      <Btn onClick={go} disabled={busy} className="w-full mt-6" icon="plus">
        {busy ? 'Menyimpan...' : 'Tambah ke Task Contract'}
      </Btn>
    </Sheet>
  )
}
