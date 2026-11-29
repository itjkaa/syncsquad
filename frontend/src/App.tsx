import { useEffect, useMemo, useState } from 'react'
import { api, type BootstrapData, type FinderTeam, type Mahasiswa, type Member, type Project, type Task } from './api'
import { Avatar, Btn, Card, downloadPdf, Icon, Logo, Pts } from './ui'
import { ComposeEmail, Login, NewTaskModal, NewTeamModal, NotifPanel, Splash, type NewTaskPayload, type NewTeamPayload } from './screens'

const TAGS = ['Tepat Waktu', 'Komunikatif', 'Kualitas Bagus', 'Banyak Membantu', 'Sulit Dihubungi', 'Sering Telat', 'Perlu Diingatkan']
const BAD_TAGS = ['Sulit Dihubungi', 'Sering Telat', 'Perlu Diingatkan']

type Tab = 'home' | 'finder' | 'work' | 'review' | 'profile'

function calcSplit(p: Project) {
  const done = p.tasks.filter((t) => t.status === 'done' && t.link)
  const tot = done.reduce((s, t) => s + t.pts, 0)
  return p.members.map((m) => {
    const pts = done.filter((t) => t.owner === m.id).reduce((s, t) => s + t.pts, 0)
    return { m, pts, pct: tot ? Math.round((pts / tot) * 100) : 0 }
  })
}

function SplitBar({ p, h = 14 }: { p: Project; h?: number }) {
  const d = calcSplit(p)
  const empty = d.every((x) => x.pts === 0)
  return (
    <div style={{ height: h }} className="flex w-full overflow-hidden rounded-full border-[1.5px] border-ink bg-[#EFECE6]">
      {!empty && d.filter((x) => x.pts > 0).map((x) => (
        <div
          key={x.m.id}
          style={{ width: `${x.pct}%`, background: x.m.color }}
          className="h-full border-r-[1.5px] border-ink last:border-r-0 transition-all duration-500"
          title={`${x.m.name}: ${x.pct}%`}
        />
      ))}
    </div>
  )
}

export default function App() {
  const [stage, setStage] = useState<'splash' | 'login' | 'app'>(() =>
    localStorage.getItem('syncsquad_uid') ? 'app' : 'splash'
  )
  const [userId, setUserId] = useState<string>(() => localStorage.getItem('syncsquad_uid') || 'U01')
  const [demoUsers, setDemoUsers] = useState<Mahasiswa[]>([])
  const [data, setData] = useState<BootstrapData | null>(null)
  const [loading, setLoading] = useState(false)
  const [dbError, setDbError] = useState<string | null>(null)

  const [tab, setTab] = useState<Tab>('home')
  const [pid, setPid] = useState<string>('')
  const [showNotif, setShowNotif] = useState(false)
  const [newTeam, setNewTeam] = useState(false)
  const [newTask, setNewTask] = useState(false)
  const [compose, setCompose] = useState<{ projectId: string; member: Member } | null>(null)
  const [proofModal, setProofModal] = useState<{ pid: string; tid: string } | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const say = (m: string) => {
    setToast(m)
    setTimeout(() => setToast(null), 2600)
  }

  const refresh = async (uid = userId) => {
    setLoading(true)
    setDbError(null)
    try {
      const res = await api.bootstrap(uid)
      setData(res)
      setPid((prev) => (prev && res.projects.some((p) => p.id === prev) ? prev : res.projects[0]?.id || ''))
    } catch (e: any) {
      setDbError(e?.message || 'Tidak dapat terhubung ke backend PostgreSQL.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api.listUsers().then(setDemoUsers).catch(() => {})
  }, [])

  useEffect(() => {
    if (stage === 'app') refresh(userId)
  }, [stage, userId])

  const handleLogin = async (identifier: string) => {
    const { user } = await api.login(identifier)
    localStorage.setItem('syncsquad_uid', user.user_id)
    setUserId(user.user_id)
    setStage('app')
    say(`Selamat datang, ${user.nama_lengkap}!`)
  }

  const handleLogout = () => {
    localStorage.removeItem('syncsquad_uid')
    setData(null)
    setStage('login')
  }

  const projects = data?.projects || []
  const project = projects.find((p) => p.id === pid) || projects[0] || null
  const unread = (data?.notifs || []).filter((n) => !n.read).length

  const ghosts = useMemo(
    () =>
      projects.flatMap((p) =>
        calcSplit(p)
          .filter((x) => x.pts === 0 && x.m.id !== userId)
          .map((x) => ({ p, m: x.m }))
      ),
    [projects, userId]
  )

  const urgent = useMemo(
    () =>
      projects
        .flatMap((p) =>
          p.tasks
            .filter((t) => t.owner === userId && t.status !== 'done')
            .map((t) => ({ p, t }))
        )
        .sort((a, b) => a.p.days - b.p.days),
    [projects, userId]
  )

  if (stage === 'splash') return <Splash next={() => setStage('login')} />
  if (stage === 'login') return <Login back={() => setStage('splash')} onLogin={handleLogin} demoUsers={demoUsers} />

  if (dbError) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <Card className="max-w-[520px] p-7 shadow-[4px_4px_0_#141413]">
          <div className="flex items-center gap-3 text-[#B91C1C]">
            <Icon n="alert" size={24} />
            <h1 className="font-display font-bold text-[20px]">Koneksi PostgreSQL Belum Aktif</h1>
          </div>
          <p className="text-[14px] text-[#4A4842] mt-3">{dbError}</p>
          <p className="text-[12px] text-muted mt-2">
            Pastikan database <span className="font-mono font-bold">syncsquad_db</span> sudah dibuat di pgAdmin 4, file <span className="font-mono font-bold">schema_and_seed.sql</span> sudah dijalankan, dan server backend berjalan di port <span className="font-mono font-bold">4000</span>.
          </p>
          <div className="flex gap-3 mt-5">
            <Btn onClick={() => refresh(userId)}>Coba Hubungkan Lagi</Btn>
            <Btn tone="white" onClick={handleLogout}>Kembali ke Login</Btn>
          </div>
        </Card>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <p className="font-display font-bold text-[18px]">Memuat data dari PostgreSQL...</p>
      </div>
    )
  }

  const me = data.user

  const bell = (
    <button
      onClick={() => setShowNotif(true)}
      className="relative w-11 h-11 rounded-full bg-white border-[1.5px] border-ink shadow-[2px_2px_0_#141413] flex items-center justify-center shrink-0"
      aria-label="Notifikasi"
    >
      <Icon n="bell" size={20} />
      {unread > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 bg-[#DC2626] text-white font-mono font-bold text-[11px] rounded-full border-[1.5px] border-ink flex items-center justify-center">
          {unread}
        </span>
      )}
    </button>
  )

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Sidebar Light Mode (100% bebas dark mode sesuai syarat presentasi PJBL) */}
      <nav className="w-[268px] shrink-0 bg-white border-r-[1.5px] border-ink p-5 flex flex-col gap-2 min-h-screen sticky top-0 h-screen">
        <div className="flex items-center gap-3 mb-5 mt-1">
          <Logo size={44} />
          <div>
            <span className="font-display font-extrabold text-[22px] tracking-[-0.4px] block leading-none">
              Sync<span className="text-cobalt">Squad</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#15803D] mt-1">
              <Icon n="db" size={11} /> PostgreSQL Live
            </span>
          </div>
        </div>

        {([
          ['home', 'home', 'Home'],
          ['finder', 'search', 'Squad Finder'],
          ['work', 'layers', 'Workspace'],
          ['review', 'review', 'Peer Review'],
          ['profile', 'user', 'Profile'],
        ] as const).map(([k, ic, lb]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`flex items-center gap-3 px-4 h-11 rounded-xl font-semibold text-[14px] transition-all border-[1.5px] ${
              tab === k
                ? 'bg-cobalt text-white border-ink shadow-[3px_3px_0_#141413]'
                : 'bg-white text-ink border-transparent hover:bg-canvas hover:border-line'
            }`}
          >
            <Icon n={ic} size={19} />
            <span>{lb}</span>
          </button>
        ))}

        <div className="mt-auto pt-4 border-t border-line flex flex-col gap-2">
          <div className="flex items-center gap-3 rounded-2xl bg-canvas border-[1.5px] border-ink p-3">
            <Avatar name={me.nama_lengkap} color="#2563EB" size={38} />
            <div className="min-w-0">
              <p className="text-[13px] font-bold truncate">{me.nama_lengkap}</p>
              <p className="text-[11px] font-mono text-muted truncate">{me.nim}</p>
            </div>
          </div>
          <Btn tone="white" icon="logout" onClick={handleLogout} className="w-full !h-10 !text-[12px]">
            Ganti Akun / Keluar
          </Btn>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 px-10 py-8 overflow-y-auto">
        <div className="max-w-[1140px] mx-auto">
          {tab === 'home' && (
            <Home
              me={me}
              bell={bell}
              projects={projects}
              urgent={urgent}
              ghosts={ghosts}
              onOpenProject={(id: string) => { setPid(id); setTab('work') }}
              onNudge={(projectId: string, member: Member) => setCompose({ projectId, member })}
            />
          )}

          {tab === 'finder' && (
            <Finder
              bell={bell}
              teams={data.teams}
              openCreate={() => setNewTeam(true)}
              onApply={async (team: FinderTeam, role: string) => {
                await api.applyProject(team.id, me.user_id, role)
                say(`Berhasil bergabung ke "${team.title}"!`)
                await refresh()
              }}
              onOpenProject={(id: string) => { setPid(id); setTab('work') }}
            />
          )}

          {tab === 'work' && (
            <Work
              me={me}
              bell={bell}
              project={project}
              projects={projects}
              setPid={setPid}
              addTask={() => setNewTask(true)}
              onNudge={(projectId: string, member: Member) => setCompose({ projectId, member })}
              onOpenProof={(projectId: string, taskId: string) => setProofModal({ pid: projectId, tid: taskId })}
              onDeleteTask={async (taskId: string) => {
                await api.deleteTask(taskId)
                say('Tugas dihapus dari PostgreSQL')
                await refresh()
              }}
            />
          )}

          {tab === 'review' && (
            <Review
              me={me}
              bell={bell}
              project={project}
              projects={projects}
              setPid={setPid}
              log={data.activityLog}
              myReviews={data.myReviews}
              reviewStats={data.reviewStats}
              onSubmitReview={async (revieweeId: string, rating: number, tagObjektif: string) => {
                if (!project) return
                await api.submitReview({
                  projectId: project.id,
                  reviewerId: me.user_id,
                  revieweeId,
                  rating,
                  tagObjektif,
                })
                say('Penilaian anonim tersimpan di PostgreSQL!')
                await refresh()
              }}
              say={say}
            />
          )}

          {tab === 'profile' && (
            <Profile
              me={me}
              bell={bell}
              skills={data.skills}
              projects={projects}
              onToggleOpen={async () => {
                await api.toggleOpenToSquad(me.user_id, !me.open_to_squad)
                say(!me.open_to_squad ? 'Status Open to Squad aktif' : 'Status Open to Squad dimatikan')
                await refresh()
              }}
              onAddSkill={async (namaSkill: string, level: number) => {
                await api.addSkill(me.user_id, namaSkill, level)
                say(`Skill "${namaSkill}" tersimpan ke PostgreSQL`)
                await refresh()
              }}
              onDeleteSkill={async (skillId: string) => {
                await api.deleteSkill(me.user_id, skillId)
                say('Skill dihapus')
                await refresh()
              }}
            />
          )}
        </div>
      </main>

      {toast && (
        <div className="pop fixed top-5 right-6 z-[60] flex items-center gap-2 bg-white text-ink rounded-xl px-4 py-3 text-[13px] font-bold border-[1.5px] border-ink shadow-[4px_4px_0_#141413]">
          <Icon n="check" size={18} className="text-[#16A34A] shrink-0" /> {toast}
        </div>
      )}

      {loading && (
        <div className="fixed bottom-4 right-6 z-40 bg-white border-[1.5px] border-ink rounded-full px-3 py-1 text-[11px] font-mono font-bold shadow-[2px_2px_0_#141413]">
          Sinkronisasi PostgreSQL...
        </div>
      )}

      {compose && (
        <ComposeEmail
          to={compose.member.email}
          toName={compose.member.name}
          from={me.email_kampus}
          fromName={me.nama_lengkap}
          projectTitle={projects.find((p) => p.id === compose.projectId)?.title || ''}
          projectCourse={projects.find((p) => p.id === compose.projectId)?.course || ''}
          projectDeadline={projects.find((p) => p.id === compose.projectId)?.deadline || ''}
          close={() => setCompose(null)}
          send={async (subject, body) => {
            await api.sendNudge({
              projectId: compose.projectId,
              senderId: me.user_id,
              recipientId: compose.member.id,
              subject,
              body,
            })
            setCompose(null)
            say(`Colek terkirim ke ${compose.member.name} & tersimpan di DB!`)
            await refresh()
          }}
        />
      )}

      {showNotif && (
        <NotifPanel
          notifs={data.notifs}
          emails={data.emails}
          close={() => setShowNotif(false)}
          readAll={async () => {
            await api.readAllNotifs(me.user_id)
            await refresh()
          }}
          readOne={async (id) => {
            await api.readOneNotif(id)
            await refresh()
          }}
        />
      )}

      {newTeam && (
        <NewTeamModal
          close={() => setNewTeam(false)}
          create={async (payload: NewTeamPayload) => {
            const res = await api.createProject({ ...payload, createdBy: me.user_id })
            setNewTeam(false)
            setPid(res.project_id)
            say('Tim baru berhasil disimpan di PostgreSQL!')
            await refresh()
          }}
        />
      )}

      {newTask && project && (
        <NewTaskModal
          members={project.members}
          currentUserId={me.user_id}
          close={() => setNewTask(false)}
          create={async (payload: NewTaskPayload) => {
            await api.createTask(project.id, { ...payload, createdBy: me.user_id })
            setNewTask(false)
            say(`Tugas baru (+${payload.pts} PTS) tersimpan di PostgreSQL!`)
            await refresh()
          }}
        />
      )}

      {proofModal && (
        <ProofModal
          project={projects.find((p) => p.id === proofModal.pid)!}
          tid={proofModal.tid}
          currentUserId={me.user_id}
          close={() => setProofModal(null)}
          submit={async (link: string) => {
            const res = await api.submitProof(proofModal.tid, link, me.user_id)
            setProofModal(null)
            say(res.message)
            await refresh()
          }}
        />
      )}
    </div>
  )
}

function Header({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        {sub && <p className="text-[12px] font-medium text-muted mb-1">{sub}</p>}
        <h1 className="font-display font-extrabold text-[28px] leading-[34px] tracking-[-0.6px]">{title}</h1>
      </div>
      {right}
    </div>
  )
}

const H2 = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => (
  <div className="flex items-center justify-between mb-3 mt-6">
    <h2 className="font-display font-bold text-[17px] tracking-[-0.3px]">{children}</h2>
    {right}
  </div>
)

function Home({ me, bell, projects, urgent, ghosts, onOpenProject, onNudge }: any) {
  const u = urgent[0]
  return (
    <>
      <Header sub={`${me.nama_prodi} · ${me.fakultas}`} title={`Halo, ${me.nama_lengkap.split(' ')[0]}`} right={bell} />
      <div className="grid grid-cols-[1fr_360px] gap-8 items-start">
        <div>
          <Card className="p-5 flex items-center gap-4 bg-[#EEF2FF] shadow-[3px_3px_0_#141413]">
            <div className="w-16 h-16 rounded-2xl bg-white text-ink border-[1.5px] border-ink flex flex-col items-center justify-center">
              <span className="font-mono font-bold text-[24px] leading-none text-cobalt">{me.reliability_score}</span>
              <span className="font-mono text-[9px] font-bold mt-0.5">/100</span>
            </div>
            <div className="flex-1">
              <p className="text-[12px] font-semibold text-[#1E40AF]">Reliability Score</p>
              <p className="font-display font-bold text-[18px]">
                {me.reliability_score >= 85 ? 'Sangat Dapat Diandalkan' : me.reliability_score >= 70 ? 'Cukup Konsisten' : 'Perlu Ditingkatkan'}
              </p>
              <p className="text-[12px] text-muted">Otomatis +2 poin setiap menyetor bukti tugas valid</p>
            </div>
          </Card>

          {u && (
            <div className="mt-4">
              <Card onClick={() => onOpenProject(u.p.id)} className="p-4 !bg-[#FEF3C7]">
                <div className="flex items-center gap-2 text-[#B45309]">
                  <Icon n="alert" size={17} />
                  <span className="font-mono font-bold text-[11px] uppercase">Mendesak · {u.p.days} hari lagi</span>
                </div>
                <p className="font-display font-bold text-[15px] mt-1.5">{u.t.title}</p>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[12px] font-medium text-[#92400E]">{u.p.title} · tenggat {u.t.due}</span>
                  <Pts v={u.t.pts} />
                </div>
              </Card>
            </div>
          )}

          <H2 right={<span className="font-mono font-bold text-[11px] text-muted">{projects.length} AKTIF</span>}>
            Proyek Aktif
          </H2>
          <div className="grid grid-cols-2 gap-4">
            {projects.map((p: Project) => {
              const mine = calcSplit(p).find((x) => x.m.id === me.user_id)
              return (
                <Card key={p.id} onClick={() => onOpenProject(p.id)} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className={`text-[10px] font-bold font-mono uppercase px-2 py-0.5 rounded-md border ${p.kind === 'lomba' ? 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]' : 'bg-[#EEF2FF] text-[#1E40AF] border-[#C7D2FE]'}`}>
                        {p.kind === 'lomba' ? 'Lomba' : 'Proyek Kelas'}
                      </span>
                      <h3 className="font-display font-bold text-[15px] mt-1.5 leading-5">{p.title}</h3>
                      <p className="text-[12px] text-muted">{p.course}</p>
                    </div>
                    <Icon n="chevron" size={18} className="mt-1 shrink-0" />
                  </div>
                  <div className="mt-3"><SplitBar p={p} /></div>
                  <div className="flex items-center justify-between mt-2.5">
                    <div className="flex -space-x-2">
                      {p.members.map((m) => <Avatar key={m.id} name={m.name} color={m.color} size={26} />)}
                    </div>
                    <span className="text-[12px] text-muted">
                      Kontribusimu <b className="font-mono text-cobalt">{mine?.pct ?? 0}%</b>
                    </span>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>

        <div>
          <H2>Ghosting Radar (0%)</H2>
          <div className="flex flex-col gap-3">
            {ghosts.length === 0 && (
              <Card className="p-4 text-[13px] text-muted">Semua rekan tim sudah berkontribusi.</Card>
            )}
            {ghosts.map(({ p, m }: { p: Project; m: Member }) => (
              <div key={p.id + m.id} className="bg-[#FFFBEB] border-[1.5px] border-ink shadow-[3px_3px_0_#141413] rounded-2xl p-3.5 flex items-center gap-3">
                <Avatar name={m.name} color={m.color} />
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-[14px] truncate">{m.name}</p>
                  <p className="text-[12px] text-muted truncate">{p.title}</p>
                  <span className="inline-flex items-center gap-1 mt-1 font-mono font-bold text-[10px] uppercase bg-[#FEE2E2] text-[#B91C1C] border-[1.5px] border-dashed border-[#DC2626] px-2 py-0.5 rounded-md">
                    <Icon n="ghost" size={13} className="text-[#DC2626]" />Ghosting · 0%
                  </span>
                </div>
                <Btn tone="amber" className="!h-10 !px-3" icon="zap" onClick={() => onNudge(p.id, m)}>
                  Colek
                </Btn>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function Finder({ bell, teams, openCreate, onApply, onOpenProject }: any) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<'all' | 'kelas' | 'lomba'>('all')
  const [roleInput, setRoleInput] = useState<Record<string, string>>({})
  const list = teams.filter(
    (t: FinderTeam) =>
      (cat === 'all' || t.cat === cat) &&
      `${t.title} ${t.tag} ${t.by}`.toLowerCase().includes(q.toLowerCase())
  )

  return (
    <>
      <Header title="Squad Finder" sub="Cari tim satu frekuensi dari tabel proyek PostgreSQL" right={bell} />
      <div className="flex items-center gap-3">
        <div className="flex-1 flex items-center gap-2 h-11 px-3.5 bg-white border-[1.5px] border-ink rounded-xl">
          <Icon n="search" size={18} className="text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari proyek, mata kuliah, atau pembuat tim..."
            className="flex-1 bg-transparent outline-none text-[14px]"
          />
        </div>
        <Btn tone="amber" onClick={openCreate} icon="plus">Buat Tim / Open Recruitment</Btn>
      </div>
      <div className="flex gap-2 mt-3">
        {([['all', 'Semua'], ['kelas', 'Proyek Kelas'], ['lomba', 'Lomba & PKM']] as const).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setCat(k)}
            className={`h-10 px-4 rounded-full border-[1.5px] border-ink text-[12px] font-bold ${cat === k ? 'bg-cobalt text-white' : 'bg-white'}`}
          >
            {l}
          </button>
        ))}
      </div>

      <p className="font-mono font-bold text-[11px] text-muted mt-5 mb-3">{list.length} TIM TERSEDIA</p>
      <div className="grid grid-cols-3 gap-5 items-start">
        {list.map((t: FinderTeam) => (
          <Card key={t.id} className="p-4 shadow-[3px_3px_0_#141413]">
            <div className="flex justify-between items-start gap-2">
              <div>
                <p className="text-[12px] font-medium text-muted">{t.tag}</p>
                <h3 className="font-display font-bold text-[15px] leading-5">{t.title}</h3>
                <p className="text-[12px] text-muted mt-0.5">
                  Oleh {t.by} · <span className="font-mono font-bold">{t.size}</span> anggota
                </p>
              </div>
              <div className="text-center shrink-0 bg-[#EEF2FF] border-[1.5px] border-ink rounded-xl px-2.5 py-1">
                <p className="font-mono font-bold text-[14px] text-cobalt leading-none">{t.match}%</p>
                <p className="text-[9px] font-semibold text-[#1E40AF]">cocok</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 mt-3 text-[12px] font-medium text-[#15803D] bg-[#DCFCE7] rounded-lg px-2.5 py-1.5">
              <Icon n="calendar" size={14} /> Jam kosong: {t.slots}
            </div>
            <div className="mt-3 pt-3 border-t border-line">
              {t.joined ? (
                <Btn tone="white" className="w-full !h-10" onClick={() => onOpenProject(t.id)}>
                  {t.mine ? 'Tim Kamu · Buka Workspace' : 'Sudah Bergabung · Buka'}
                </Btn>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={roleInput[t.id] ?? 'Frontend / UI'}
                    onChange={(e) => setRoleInput({ ...roleInput, [t.id]: e.target.value })}
                    placeholder="Peran yang dilamar"
                    className="flex-1 h-10 px-2.5 bg-canvas border-[1.5px] border-ink rounded-xl text-[12px] outline-none"
                  />
                  <Btn
                    disabled={t.isFull}
                    onClick={() => onApply(t, roleInput[t.id] || 'Anggota Tim')}
                    className="!h-10 !px-3.5 shrink-0"
                  >
                    Gabung
                  </Btn>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}

function ProjectSwitch({ projects, pid, setPid }: { projects: Project[]; pid: string; setPid: (s: string) => void }) {
  return (
    <div className="flex gap-2 mb-4 flex-wrap">
      {projects.map((p) => (
        <button
          key={p.id}
          onClick={() => setPid(p.id)}
          className={`h-10 px-4 rounded-full border-[1.5px] border-ink text-[12px] font-bold ${pid === p.id ? 'bg-cobalt text-white shadow-[2px_2px_0_#141413]' : 'bg-white'}`}
        >
          {p.title}
        </button>
      ))}
    </div>
  )
}

function Work({ me, bell, project, projects, setPid, addTask, onNudge, onOpenProof, onDeleteTask }: any) {
  if (!project) {
    return (
      <>
        <Header title="Workspace" sub="Belum ada proyek aktif" right={bell} />
        <Card className="p-6 text-[14px] text-muted">Gabung tim atau buat proyek baru melalui menu Squad Finder.</Card>
      </>
    )
  }

  const d = calcSplit(project)
  const doneN = project.tasks.filter((t: Task) => t.status === 'done').length
  const totalDonePts = project.tasks.filter((t: Task) => t.status === 'done').reduce((a: number, t: Task) => a + t.pts, 0)
  const totalAllPts = project.tasks.reduce((a: number, t: Task) => a + t.pts, 0)
  const myPct = d.find((x: any) => x.m.id === me.user_id)?.pct ?? 0
  const byId = (id: string | null) => project.members.find((m: Member) => m.id === id)

  return (
    <>
      <ProjectSwitch projects={projects} pid={project.id} setPid={setPid} />
      <p className="text-[12px] font-medium text-muted">{project.course}</p>
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-display font-extrabold text-[28px] leading-[34px] tracking-[-0.5px]">{project.title}</h1>
        {bell}
      </div>
      <div className="flex gap-2 mt-3">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold bg-white border-[1.5px] border-ink rounded-lg px-2.5 py-1">
          <Icon n="clock" size={14} />Tenggat <span className="font-mono">{project.deadline}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold bg-white border-[1.5px] border-ink rounded-lg px-2.5 py-1">
          <Icon n="check" size={14} /><span className="font-mono">{doneN}/{project.tasks.length}</span> tugas selesai
        </span>
      </div>

      <div className="grid grid-cols-[430px_1fr] gap-8 items-start mt-5">
        <Card className="p-5 shadow-[3px_3px_0_#141413]">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-mono font-bold text-[11px] uppercase text-muted">Multi-Segment Split Bar</p>
              <p className="font-display font-bold text-[15px] mt-0.5">Kontribusimu</p>
            </div>
            <p className="font-mono font-bold text-[42px] leading-none text-cobalt">{myPct}<span className="text-[22px]">%</span></p>
          </div>
          <div className="mt-4"><SplitBar p={project} h={30} /></div>
          <div className="flex justify-between mt-1.5 font-mono text-[10px] font-bold text-muted">
            <span>0%</span>
            <span>Terverifikasi {totalDonePts} / {totalAllPts} PTS</span>
            <span>100%</span>
          </div>
          <div className="border-t border-line my-3" />
          <div className="flex flex-col gap-2.5">
            {d.map(({ m, pts, pct: pc }: any) => {
              const ghost = pts === 0
              return (
                <div
                  key={m.id}
                  className={`flex items-center gap-3 ${ghost ? 'bg-[#FEE2E2] border-[1.5px] border-dashed border-[#DC2626] rounded-xl p-2 -mx-1' : ''}`}
                >
                  <Avatar name={m.name} color={m.color} size={30} />
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-bold text-[13px] truncate">
                      {m.id === me.user_id ? `${m.name} (Kamu)` : m.name}
                    </p>
                    <p className="text-[11px] text-muted">
                      {m.role}
                      {ghost && <span className="font-mono font-bold text-[#B91C1C]"> · GHOSTING</span>}
                    </p>
                  </div>
                  {ghost && m.id !== me.user_id && (
                    <Btn tone="amber" icon="zap" className="!h-9 !px-2.5 !text-[12px]" onClick={() => onNudge(project.id, m)}>
                      Colek
                    </Btn>
                  )}
                  <span className="font-mono font-bold text-[14px] w-11 text-right" style={{ color: ghost ? '#B91C1C' : '#141413' }}>
                    {pc}%
                  </span>
                </div>
              )
            })}
          </div>
        </Card>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-[17px]">Task Contract ({project.tasks.length} Tugas)</h2>
            <Btn tone="white" onClick={addTask} icon="plus" className="!h-10 !text-[12px]">Bagi Tugas Baru</Btn>
          </div>
          <div className="flex flex-col gap-3">
            {project.tasks.map((t: Task) => {
              const o = byId(t.owner)
              const done = t.status === 'done'
              const mine = t.owner === me.user_id
              const canSubmit = !done && (mine || !t.owner)
              return (
                <Card key={t.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span className={`mt-0.5 shrink-0 ${done ? 'text-[#16A34A]' : mine ? 'text-[#D97706]' : 'text-[#969287]'}`}>
                        <Icon n={done ? 'check' : 'clock'} size={20} />
                      </span>
                      <div>
                        <p className="font-display font-bold text-[14px] leading-5">{t.title}</p>
                        <p className="text-[12px] text-muted mt-0.5">{t.desc}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Pts v={t.pts} done={done} />
                      <button
                        onClick={() => onDeleteTask(t.id)}
                        title="Hapus tugas"
                        className="w-8 h-8 rounded-lg border border-line hover:bg-[#FEE2E2] hover:text-[#B91C1C] flex items-center justify-center text-muted"
                      >
                        <Icon n="trash" size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-line gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {o ? <Avatar name={o.name} color={o.color} size={22} /> : <span className="w-[22px] h-[22px] rounded-full border-[1.5px] border-dashed border-ink" />}
                      <span className="text-[12px] font-medium truncate">
                        {o ? (o.id === me.user_id ? 'Kamu' : o.name) : 'Belum diambil'}
                      </span>
                      <span className="text-[11px] font-mono text-muted">· {t.due}</span>
                    </div>
                    {done && t.link ? (
                      <a
                        href={t.link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-cobalt underline underline-offset-2"
                      >
                        <Icon n="link" size={13} />Lihat bukti
                      </a>
                    ) : canSubmit ? (
                      <Btn onClick={() => onOpenProof(project.id, t.id)} className="!h-9 !px-3 !text-[12px]">
                        {mine ? 'Setor Bukti' : 'Klaim & Setor'}
                      </Btn>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#B45309] bg-[#FEF3C7] rounded-md px-2 py-1">
                        Dikerjakan {o?.name.split(' ')[0]}
                      </span>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}

function ProofModal({
  project,
  tid,
  currentUserId,
  close,
  submit,
}: {
  project: Project
  tid: string
  currentUserId: string
  close: () => void
  submit: (link: string) => Promise<void>
}) {
  const t = project.tasks.find((x) => x.id === tid)!
  const [link, setLink] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const before = calcSplit(project).find((x) => x.m.id === currentUserId)?.pct ?? 0
  const after = (() => {
    const tot = project.tasks.filter((k) => k.status === 'done').reduce((a, k) => a + k.pts, 0) + t.pts
    const mine = project.tasks.filter((k) => k.status === 'done' && k.owner === currentUserId).reduce((a, k) => a + k.pts, 0) + t.pts
    return tot ? Math.round((mine / tot) * 100) : 0
  })()

  const go = async () => {
    if (!/^https?:\/\/.+/i.test(link.trim())) {
      return setErr('Masukkan URL tautan bukti yang diawali https:// (GitHub, Figma, atau Google Docs).')
    }
    setBusy(true)
    try {
      await submit(link.trim())
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={close}>
      <div onClick={(e) => e.stopPropagation()} className="pop w-full max-w-[520px] bg-white border-[1.5px] border-ink rounded-3xl p-5 pb-7 shadow-[6px_6px_0_#141413]">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-display font-bold text-[17px]">Setor Bukti Tugas (Proof of Work)</h2>
          <button onClick={close} className="w-10 h-10 rounded-full border-[1.5px] border-ink flex items-center justify-center"><Icon n="close" size={16} /></button>
        </div>
        <div className="flex items-center justify-between bg-canvas border-[1.5px] border-ink rounded-xl p-3 mt-2">
          <p className="font-display font-bold text-[14px] pr-2">{t.title}</p>
          <Pts v={t.pts} />
        </div>
        <label className="block text-[13px] font-bold mt-4 mb-1.5">Tautan Deliverable (wajib agar status = done)</label>
        <div className="flex items-center gap-2 h-11 px-3 border-[1.5px] border-ink rounded-xl">
          <Icon n="link" size={17} className="text-muted" />
          <input
            autoFocus
            value={link}
            onChange={(e) => { setLink(e.target.value); setErr('') }}
            placeholder="https://github.com/..."
            className="flex-1 outline-none text-[14px] bg-transparent"
          />
        </div>
        {err && <p className="text-[12px] text-[#B91C1C] font-medium mt-1.5">{err}</p>}
        <div className="flex gap-2 mt-2.5">
          {[`https://github.com/syncsquad/${t.id.toLowerCase()}`, `https://figma.com/file/${t.id.toLowerCase()}`].map((s) => (
            <button key={s} type="button" onClick={() => setLink(s)} className="text-[11px] font-semibold bg-[#EEF2FF] text-[#1E40AF] border border-[#C7D2FE] rounded-md px-2 py-1">
              Isi contoh: {new URL(s).hostname.split('.')[0]}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between mt-4 bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl px-3 py-2.5">
          <span className="text-[12px] font-semibold text-[#1E40AF]">Estimasi kontribusimu</span>
          <span className="font-mono font-bold text-[14px]">{before}% → <span className="text-cobalt">{after}%</span></span>
        </div>
        <Btn onClick={go} disabled={busy} className="w-full mt-4" icon="send">
          {busy ? 'Menyimpan ke PostgreSQL...' : 'Setor Bukti & Tandai Selesai'}
        </Btn>
      </div>
    </div>
  )
}

function Review({ me, bell, project, projects, setPid, log, myReviews, reviewStats, onSubmitReview, say }: any) {
  const peers: Member[] = project ? project.members.filter((m: Member) => m.id !== me.user_id) : []
  const [who, setWho] = useState('')
  const [tag, setTag] = useState('')
  const [rate, setRate] = useState(0)
  const [busy, setBusy] = useState(false)

  const target = who && peers.find((p) => p.id === who) ? who : peers[0]?.id || ''
  const existing = myReviews.find((r: any) => project && r.project_id === project.id && r.reviewee_id === target)
  const stats = reviewStats.filter((s: any) => project && s.project_id === project.id)

  const handleSubmit = async () => {
    if (!target || !rate || !tag) return
    setBusy(true)
    try {
      await onSubmitReview(target, rate, tag)
      setRate(0)
      setTag('')
    } finally {
      setBusy(false)
    }
  }

  const exportPdf = () => {
    if (!project) return
    downloadPdf(`Laporan_Kontribusi_${project.id}.pdf`, 'Laporan Kontribusi SyncSquad (PostgreSQL)', [
      `Proyek: ${project.title}`,
      `Mata Kuliah / Ajang: ${project.course}`,
      `Tenggat: ${project.deadline}`,
      '',
      'Persentase Kontribusi Anggota:',
      ...calcSplit(project).map((x) => `- ${x.m.name} (${x.m.role}): ${x.pct}% (${x.pts} PTS)${x.pts === 0 ? ' [GHOSTING]' : ''}`),
      '',
      'Daftar Bukti Tugas:',
      ...project.tasks.map((t: Task) => `- ${t.title} (+${t.pts} PTS) [${t.status}]: ${t.link ?? 'belum disetor'}`),
    ])
    say(`Laporan_Kontribusi_${project.id}.pdf diunduh`)
  }

  return (
    <>
      <Header title="Peer Review & Ledger" sub="Penilaian anonim tersimpan di tabel peer_review" right={bell} />
      {project && <ProjectSwitch projects={projects} pid={project.id} setPid={(s) => { setPid(s); setRate(0); setTag('') }} />}

      <div className="grid grid-cols-2 gap-8 items-start">
        <div>
          <H2>Log Aktivitas Terbaru</H2>
          <Card className="p-4">
            {log.map((l: any, i: number) => (
              <div key={l.id} className={`flex gap-3 py-2.5 ${i ? 'border-t border-line' : ''}`}>
                <span className="w-2.5 h-2.5 rounded-full border border-ink mt-1.5 shrink-0" style={{ background: l.color }} />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] leading-[19px]"><b>{l.who}</b> — {l.text}</p>
                  <p className="text-[11px] text-muted">{l.time}</p>
                </div>
              </div>
            ))}
          </Card>

          <H2>Ringkasan Rating Tim (AVG dari peer_review)</H2>
          <Card className="p-4">
            {stats.length === 0 && <p className="text-[13px] text-muted">Belum ada ulasan pada proyek ini.</p>}
            {stats.map((s: any) => (
              <div key={s.reviewee_id} className="flex items-center justify-between py-2 border-b border-line last:border-b-0">
                <span className="font-semibold text-[13px]">{s.nama_lengkap}</span>
                <span className="font-mono font-bold text-[12px] bg-[#FEF3C7] text-[#B45309] px-2 py-0.5 rounded-md">
                  ★ {s.rata_rating} ({s.jumlah_ulasan} ulasan)
                </span>
              </div>
            ))}
          </Card>
        </div>

        <div>
          <H2>Nilai Rekan Tim (1 Tag Objektif Atomik)</H2>
          <Card className="p-4">
            <div className="flex items-center gap-1.5 text-[12px] font-medium bg-[#EEF2FF] text-[#1E40AF] rounded-lg px-2.5 py-1.5 mb-3">
              <Icon n="lock" size={14} />Identitas penilai disembunyikan di antarmuka
            </div>
            <div className="flex gap-2 flex-wrap">
              {peers.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { setWho(p.id); setRate(0); setTag('') }}
                  className={`flex items-center gap-2 h-10 pl-1.5 pr-3 rounded-full border-[1.5px] border-ink text-[12px] font-bold ${target === p.id ? 'bg-cobalt text-white' : 'bg-white'}`}
                >
                  <Avatar name={p.name} color={p.color} size={26} />{p.name.split(' ')[0]}
                </button>
              ))}
            </div>

            {existing && (
              <div className="mt-3 p-3 rounded-xl bg-[#DCFCE7] border border-[#16A34A] text-[12px] text-[#15803D]">
                Kamu sudah menilai rekan ini: <b>★ {existing.rating} ({existing.tag_objektif})</b>. Kirim ulang di bawah jika ingin memperbarui penilaian.
              </div>
            )}

            <p className="text-[13px] font-bold mt-4 mb-2">Rating Kontribusi (1–5)</p>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => setRate(n)}
                  className={`flex-1 h-10 rounded-xl border-[1.5px] border-ink flex items-center justify-center ${rate >= n ? 'bg-amber' : 'bg-white'}`}
                >
                  <Icon n="star" size={18} />
                </button>
              ))}
            </div>

            <p className="text-[13px] font-bold mt-4 mb-2">Pilih 1 Tag Objektif</p>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((t) => {
                const on = tag === t
                const bad = BAD_TAGS.includes(t)
                return (
                  <button
                    key={t}
                    onClick={() => setTag(t)}
                    className={`h-9 px-3 rounded-full border-[1.5px] text-[12px] font-semibold ${
                      on
                        ? bad
                          ? 'bg-[#FEE2E2] border-[#DC2626] text-[#B91C1C]'
                          : 'bg-[#DCFCE7] border-[#16A34A] text-[#15803D]'
                        : 'bg-white border-line text-[#4A4842]'
                    }`}
                  >
                    {t}
                  </button>
                )
              })}
            </div>

            <Btn onClick={handleSubmit} disabled={busy || !rate || !tag || !target} className="w-full mt-5" icon="send">
              {busy ? 'Menyimpan...' : 'Kirim Penilaian Anonim'}
            </Btn>
          </Card>

          <Btn tone="white" onClick={exportPdf} className="w-full mt-4" icon="download">
            Ekspor Laporan Kontribusi PDF
          </Btn>
        </div>
      </div>
    </>
  )
}

function Profile({ me, bell, skills, projects, onToggleOpen, onAddSkill, onDeleteSkill }: any) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [lvl, setLvl] = useState(3)

  const myPts = projects
    .flatMap((p: Project) => p.tasks.filter((t) => t.owner === me.user_id && t.status === 'done'))
    .reduce((a: number, t: Task) => a + t.pts, 0)

  const handleAdd = async () => {
    if (!name.trim()) return
    await onAddSkill(name.trim(), lvl)
    setName('')
    setLvl(3)
    setAdding(false)
  }

  return (
    <>
      <Header title="Profil Mahasiswa" sub="Data tersinkronisasi dengan tabel mahasiswa, program_studi, & user_skills" right={bell} />
      <div className="grid grid-cols-2 gap-8 items-start">
        <div>
          <Card className="p-5 shadow-[3px_3px_0_#141413]">
            <div className="flex items-center gap-4">
              <Avatar name={me.nama_lengkap} color="#2563EB" size={62} />
              <div>
                <h2 className="font-display font-bold text-[22px] leading-7">{me.nama_lengkap}</h2>
                <p className="text-[12px] text-muted">{me.nama_prodi} · {me.fakultas}</p>
                <p className="font-mono font-bold text-[12px] mt-0.5">NIM {me.nim}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 mt-3 text-[12px] font-bold text-[#1E40AF] bg-[#EEF2FF] border-[1.5px] border-ink rounded-full px-3 py-1">
              <Icon n="verified" size={15} className="text-cobalt" />{me.email_kampus}
            </span>
            <button
              onClick={onToggleOpen}
              className="mt-3 w-full flex items-center justify-between gap-3 min-h-[54px] px-3 rounded-xl border-[1.5px] border-ink bg-white text-left"
            >
              <span>
                <span className="block font-display font-bold text-[14px]">Open to Squad</span>
                <span className="block text-[12px] text-muted">{me.open_to_squad ? 'Tersedia diajak tim proyek & lomba' : 'Tidak tampil di rekomendasi tim'}</span>
              </span>
              <span className={`w-12 h-7 rounded-full border-[1.5px] border-ink p-0.5 flex transition-all ${me.open_to_squad ? 'bg-[#16A34A] justify-end' : 'bg-[#EFECE6] justify-start'}`}>
                <span className="w-5 h-5 rounded-full bg-white border-[1.5px] border-ink" />
              </span>
            </button>
          </Card>

          <div className="grid grid-cols-3 gap-3 mt-4">
            {[
              ['Poin Terverifikasi', `${myPts} PTS`, 'text-cobalt', 'bg-white'],
              ['Reliability Score', `${me.reliability_score}/100`, 'text-[#15803D]', 'bg-[#DCFCE7]'],
              ['Proyek Diikuti', `${projects.length} Tim`, 'text-ink', 'bg-[#FEF3C7]'],
            ].map(([l, v, c, bg]) => (
              <div key={l} className={`${bg} border-[1.5px] border-ink rounded-2xl p-3 shadow-[3px_3px_0_#141413]`}>
                <p className={`font-mono font-bold text-[19px] ${c}`}>{v}</p>
                <p className="text-[11px] font-semibold text-[#4A4842] mt-1">{l}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-[17px]">Skill Matrix (Tabel user_skills)</h2>
            <Btn tone="white" onClick={() => setAdding(!adding)} icon={adding ? 'close' : 'plus'} className="!h-9 !px-3 !text-[12px]">
              {adding ? 'Batal' : 'Tambah Skill'}
            </Btn>
          </div>

          {adding && (
            <Card className="p-4 mb-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                placeholder="mis. PostgreSQL / Machine Learning"
                className="w-full h-11 px-3 border-[1.5px] border-ink rounded-xl text-[14px] outline-none"
              />
              <p className="text-[12px] font-semibold mt-3 mb-2">Level penguasaan (1–5)</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setLvl(n)}
                    className={`flex-1 h-10 rounded-xl border-[1.5px] border-ink font-mono font-bold ${lvl === n ? 'bg-cobalt text-white' : 'bg-white'}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <Btn onClick={handleAdd} disabled={!name.trim()} className="w-full mt-4" icon="plus">
                Simpan ke PostgreSQL
              </Btn>
            </Card>
          )}

          <Card className="p-4 flex flex-col gap-3">
            {skills.length === 0 && <p className="text-[13px] text-muted">Belum ada skill tercatat.</p>}
            {skills.map((s: any) => (
              <div key={s.skill_id}>
                <div className="flex justify-between items-center text-[13px] mb-1">
                  <span className="font-semibold">{s.nama_skill}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[11px] text-cobalt">LV {s.level_penguasaan}/5</span>
                    <button
                      onClick={() => onDeleteSkill(s.skill_id)}
                      title="Hapus skill"
                      className="text-muted hover:text-[#B91C1C]"
                    >
                      <Icon n="trash" size={14} />
                    </button>
                  </div>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <span key={i} className={`flex-1 h-2.5 rounded-sm border border-ink ${i <= s.level_penguasaan ? 'bg-cobalt' : 'bg-[#EFECE6]'}`} />
                  ))}
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  )
}
