import { useRef, useState } from 'react'
import { categories, profile, targets } from '../data/plan'
import { IconBell } from '../components/Icons'
import { fmtDate, planWeek, todayISO } from '../lib/date'
import { exportData, kcalAdjust, useStore, type Data, type Theme } from '../store/store'
import { useSync } from '../store/sync'
import { capability } from '../lib/claude'

export default function MorePage() {
  const s = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const week = planWeek(todayISO(), s.startDate)
  // o calendário continua publicado no GitHub Pages (o Calendário do iPhone precisa de um endereço público)
  const icsUrl = 'https://pedroborgesacc-web.github.io/coach/lembretes.ics'
  const mode = useSync((x) => x.mode)
  const note = useSync((x) => x.note)
  const [pending, setPending] = useState<Partial<Data> | null>(null)

  const doExport = async () => {
    const json = JSON.stringify({ app: 'coach-pedro', exportedAt: new Date().toISOString(), data: exportData() }, null, 2)
    const name = `coach-pedro-${todayISO()}.json`
    const dl = await capability('downloads')
    if (dl) {
      try { await dl.save({ filename: name, data: json }); setMsg('Cópia exportada ✓') } catch (e) { if ((e as { code?: string })?.code !== 'declined') setMsg('Não foi possível exportar aqui.') }
      return
    }
    const file = new File([json], name, { type: 'application/json' })
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return } catch { /* cancelado */ }
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const doImport = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text())
      const data = parsed.data ?? parsed
      if (typeof data !== 'object' || !('checks' in data || 'logs' in data)) throw new Error('formato')
      setPending(data)
      setMsg('')
    } catch {
      setMsg('Ficheiro inválido.')
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="h1">Mais</h1>

      <div className="card text-sm">
        <h2 className="text-lg font-bold">{profile.name} · semana {week >= 1 ? week : '—'}</h2>
        <p className="mt-1 muted">{profile.goal}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat k="Kcal" v={`2600 (dom 2400)${kcalAdjust(s.adjustments) ? ` ${kcalAdjust(s.adjustments) > 0 ? '+' : ''}${kcalAdjust(s.adjustments)}` : ''}`} />
          <Stat k="Proteína" v={`${targets.proteinMin}–${targets.proteinMax} g`} />
          <Stat k="Gordura / hidratos" v={`~${targets.fat} g / ~${targets.carbs} g`} />
          <Stat k="Água · creatina" v={`${targets.waterL} L · ${targets.creatineG} g`} />
          <Stat k="Deitar · dormir" v={`${targets.bed} · ${targets.sleep}`} />
          <Stat k="Início" v={fmtDate(s.startDate)} />
        </div>
      </div>

      <div className="card">
        <h2 className="flex items-center gap-2 text-lg font-bold"><IconBell width={20} height={20} /> Lembretes</h2>
        <p className="mt-1 text-sm muted">
          No iPhone, uma app web não consegue tocar alarmes com a app fechada. A solução é subscrever o calendário «Coach do Pedro», uma vez só: tem a rotina completa da semana (refeições, treinos, turnos, Portugal, sono…) e toca alerta só na hora de ir para a cama, ao preparar o dia seguinte, ao pesar (seg, qua, sex) e na cintura (sex).
        </p>
        <a className="btn-primary mt-3 w-full" href={icsUrl.replace(/^https?:/, 'webcal:')}>Subscrever no Calendário</a>
        <a className="btn-ghost mt-2 w-full" href={icsUrl} target="_blank" rel="noopener">Abrir o ficheiro do calendário</a>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm muted">
          <li>Toca no botão: o iPhone abre o Calendário e pergunta se queres subscrever. Toca em <b>Subscrever</b>.</li>
          <li>No ecrã seguinte, <b>desliga «Remover alertas»</b> (senão os lembretes não tocam) e toca em <b>Adicionar</b>.</li>
        </ol>
        <p className="mt-2 text-xs muted">Fica um calendário «Coach do Pedro», na hora de Miami, que se atualiza sozinho se o plano mudar. Para o tirar: Calendário → Calendários → «Coach do Pedro» → Apagar.</p>
        <details className="mt-2 text-xs muted">
          <summary className="cursor-pointer font-semibold">Não abriu o Calendário?</summary>
          <p className="mt-1">Copia o link, cola-o no <b>Safari</b> (não na app) e toca em «Adicionar tudo».</p>
          <button className="btn-ghost mt-2 w-full" onClick={() => navigator.clipboard?.writeText(icsUrl).then(() => setMsg('Link copiado ✓'), () => setMsg(icsUrl))}>Copiar link</button>
        </details>
      </div>

      <div className="card">
        <h2 className="text-lg font-bold">Os teus dados</h2>
        <p className="mt-1 text-sm muted">
          {mode === 'cloud' ? 'Guardados na tua conta do Claude: abres a app no telemóvel ou no computador e está tudo lá, mesmo que apagues o atalho.' : mode === 'loading' ? 'A ligar à tua conta…' : 'Guardados só neste dispositivo. Exporta de vez em quando para não os perder.'}
        </p>
        {note && <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">{note}</p>}
        {pending && (
          <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm dark:bg-amber-950">
            <p className="font-semibold">Substituir todos os dados atuais pelos do ficheiro?</p>
            <div className="mt-2 flex gap-2">
              <button className="btn-primary" onClick={() => { s.importData(pending); setPending(null); setMsg('Dados importados ✓') }}>Substituir</button>
              <button className="btn-ghost" onClick={() => setPending(null)}>Cancelar</button>
            </div>
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="btn-primary" onClick={doExport}>Exportar JSON</button>
          <button className="btn-ghost" onClick={() => fileRef.current?.click()}>Importar JSON</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
        {msg && <p className="mt-2 text-sm font-semibold">{msg}</p>}
      </div>

      <div className="card space-y-3">
        <h2 className="text-lg font-bold">Definições</h2>
        <div>
          <div className="mb-1 text-sm font-medium">Tema</div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(['auto', 'light', 'dark'] as Theme[]).map((t) => (
              <button key={t} onClick={() => s.setTheme(t)} className={`rounded-lg py-2 text-sm font-semibold ${s.theme === t ? 'bg-white shadow-sm dark:bg-slate-950' : 'muted'}`}>
                {{ auto: 'Automático', light: 'Claro', dark: 'Escuro' }[t]}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <div className="mb-1 text-sm font-medium">Data de início do plano</div>
          <input type="date" className="input" value={s.startDate} onChange={(e) => e.target.value && s.setStartDate(e.target.value)} />
        </label>
        {s.deloadWeeks.length > 0 && <p className="text-sm muted">Semanas de deload marcadas: {[...s.deloadWeeks].sort((a, b) => a - b).join(', ')}</p>}
      </div>

      <div className="card text-sm">
        <h2 className="text-lg font-bold">Categorias</h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {Object.values(categories).map((c) => (
            <div key={c.label} className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: c.color + '1f' }}>
              <span className="h-3 w-3 rounded-full" style={{ background: c.color }} />{c.label}
            </div>
          ))}
        </div>
      </div>

      <div className="card text-sm">
        <h2 className="text-lg font-bold">Instalar no iPhone</h2>
        <ol className="mt-1 list-decimal space-y-1 pl-5 muted">
          <li>Abre esta app no <b>Safari</b>, com sessão iniciada no claude.ai.</li>
          <li>Toca em <b>Partilhar</b> (o quadrado com a seta).</li>
          <li>Escolhe <b>Adicionar ao ecrã principal</b> e depois <b>Adicionar</b>.</li>
          <li>Abre-a pelo ícone. Precisa de internet; os dados ficam na tua conta.</li>
        </ol>
      </div>
      <p className="pb-4 text-center text-xs muted">Coach do Pedro · versão de {__BUILD__} (hora de Miami)<br />Os dados não saem do telemóvel</p>
    </div>
  )
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
      <div className="text-xs muted">{k}</div>
      <div className="font-semibold">{v}</div>
    </div>
  )
}
