import type { ReactNode } from 'react'

const P: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3',
  layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5M2 17.5 12 22l10-4.5',
  review: 'M9 11l2 2 4-4M5 4h14a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
  user: 'M12 3a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8zM10 20a2 2 0 0 0 4 0',
  alert: 'M12 3 2 20h20zM12 10v4M12 17.5v.01',
  check: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6',
  x: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9l6 6M15 9l-6 6',
  close: 'M6 6l12 12M18 6 6 18',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  ghost: 'M5 21V11a7 7 0 0 1 14 0v10l-3-2-2 2-2-2-2 2-2-2zM9.5 11v.01M14.5 11v.01',
  back: 'M19 12H5M11 6l-6 6 6 6',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.5 3-6 7-6s7 2.5 7 6M17 3.2a4 4 0 0 1 0 7.6M22 21c0-3-2-5-5-5.7',
  zap: 'M13 2 4 14h7l-1 8 9-12h-7z',
  plus: 'M12 5v14M5 12h14',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  download: 'M12 3v12M7 10l5 5 5-5M4 20h16',
  star: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.3l1-6.2L3 9.7l6.2-.9z',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  mail: 'M4 5h16v14H4zM4 7l8 6 8-6',
  school: 'M12 3 2 8l10 5 10-5zM6 10.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-5.5',
  verified: 'M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2zM8.5 12l2.5 2.5 4.5-5',
  chevron: 'M9 6l6 6-6 6',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  trash: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  db: 'M4 6c0 1.7 3.6 3 8 3s8-1.3 8-3-3.6-3-8-3-8 1.3-8 3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
}

export function Icon({ n, size = 20, className = '' }: { n: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={P[n]} />
    </svg>
  )
}

export const press = 'transition-all duration-100 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none'

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const base = 'bg-white border-[1.5px] border-ink rounded-2xl'
  if (onClick)
    return (
      <button onClick={onClick} className={`${base} shadow-[3px_3px_0_#141413] ${press} text-left w-full ${className}`}>
        {children}
      </button>
    )
  return <div className={`${base} ${className}`}>{children}</div>
}

export function Btn({ children, onClick, tone = 'primary', className = '', disabled, icon }: { children: ReactNode; onClick?: () => void; tone?: 'primary' | 'amber' | 'white' | 'danger'; className?: string; disabled?: boolean; icon?: string }) {
  const tones = {
    primary: 'bg-cobalt text-white',
    amber: 'bg-amber text-ink',
    white: 'bg-white text-ink',
    danger: 'bg-[#FEE2E2] text-[#B91C1C]',
  }
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border-[1.5px] border-ink text-[13px] font-bold shadow-[3px_3px_0_#141413] ${press} ${tones[tone]} disabled:opacity-50 disabled:shadow-none ${className}`}
    >
      {icon && <Icon n={icon} size={16} />}
      {children}
    </button>
  )
}

export function Pts({ v, done }: { v: number; done?: boolean }) {
  return (
    <span className={`font-mono font-bold text-[11px] uppercase tracking-wide px-2 py-0.5 rounded-md border ${done ? 'bg-[#DCFCE7] text-[#15803D] border-[#15803D]/30' : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'}`}>
      +{v} PTS
    </span>
  )
}

export function Avatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
  const ini = name.split(' ').map((s) => s[0]).slice(0, 2).join('')
  return (
    <span
      style={{ background: color, width: size, height: size, fontSize: size * 0.36, color: color === '#F59E0B' ? '#141413' : '#fff' }}
      className="rounded-full border-[1.5px] border-ink inline-flex items-center justify-center font-display font-bold shrink-0"
    >
      {ini}
    </span>
  )
}

export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={close}>
      <div onClick={(e) => e.stopPropagation()} className="pop w-full max-w-[540px] max-h-[90vh] overflow-y-auto no-scrollbar bg-white border-[1.5px] border-ink rounded-3xl p-5 pb-7 shadow-[6px_6px_0_#141413]">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-[17px]">{title}</h2>
          <button onClick={close} aria-label="Tutup" className="w-10 h-10 rounded-full border-[1.5px] border-ink flex items-center justify-center bg-white"><Icon n="close" size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Logo({ size = 56 }: { size?: number }) {
  return (
    <div style={{ width: size, height: size }} className="rounded-2xl bg-white border-[1.5px] border-ink shadow-[3px_3px_0_#141413] flex items-end justify-center gap-1 p-2.5">
      {[['#2563EB', '85%'], ['#16A34A', '55%'], ['#F59E0B', '70%']].map(([c, h]) => (
        <span key={c} style={{ background: c, height: h }} className="flex-1 rounded-sm border-[1.5px] border-ink" />
      ))}
    </div>
  )
}

export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: string; error?: string }) {
  return (
    <div className="mt-4">
      <label className="block text-[13px] font-bold mb-1.5">{label}</label>
      {children}
      {error ? <p className="text-[12px] text-[#B91C1C] font-medium mt-1.5 flex items-center gap-1"><Icon n="x" size={14} />{error}</p> : hint ? <p className="text-[12px] text-muted mt-1.5">{hint}</p> : null}
    </div>
  )
}

export const inputCls = 'w-full h-11 px-3 bg-white border-[1.5px] border-ink rounded-xl text-[14px] outline-none focus:border-cobalt focus:shadow-[3px_3px_0_#2563EB] placeholder:text-muted'

export function Chip({ on, children, onClick }: { on: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`h-10 px-3.5 rounded-full border-[1.5px] border-ink text-[12px] font-bold ${on ? 'bg-cobalt text-white' : 'bg-white text-ink'}`}>{children}</button>
  )
}

export function downloadPdf(filename: string, title: string, lines: string[]) {
  const esc = (s: string) => s.replace(/[^\x20-\x7E]/g, '').replace(/([\\()])/g, '\\$1')
  let y = 790
  let c = `BT /F2 18 Tf 50 ${y} Td (${esc(title)}) Tj ET\n`
  y -= 32
  for (const l of lines) {
    c += `BT /F1 11 Tf 50 ${y} Td (${esc(l)}) Tj ET\n`
    y -= 19
  }
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
    `<< /Length ${c.length} >>\nstream\n${c}endstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ]
  let out = '%PDF-1.4\n'
  const off: number[] = []
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const x = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`
  const url = URL.createObjectURL(new Blob([out], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
