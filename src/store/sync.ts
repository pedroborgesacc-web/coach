// Guardar os dados: na conta Claude (capacidade `db` do artifact) quando
// existe; senão só neste dispositivo (IndexedDB), como na versão PWA.
import { get as idbGet, set as idbSet } from 'idb-keyval'
import { create } from 'zustand'
import { exportData, initialData, useStore, type Data } from './store'

type Mode = 'loading' | 'cloud' | 'local'
export const useSync = create<{ hydrated: boolean; mode: Mode; note: string | null }>(() => ({ hydrated: false, mode: 'loading', note: null }))

type Doc = Record<string, unknown>
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any

const LOCAL_KEY = 'coach-pedro'
const DATED = ['checks', 'water', 'logs', 'runs', 'food'] as const // registos por data → um documento por mês
const BODY = ['weights', 'waists', 'readiness'] as const
const SETTINGS = ['startDate', 'theme', 'adjustments', 'coachDismissed', 'deloadWeeks', 'prepTimers', 'shopping'] as const

/** JSON com as chaves ordenadas, para comparar documentos */
const stable = (v: unknown): string => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null'
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']'
  const o = v as Doc
  return '{' + Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => JSON.stringify(k) + ':' + stable(o[k])).join(',') + '}'
}

/** Divide o estado em documentos: settings, body e m-AAAA-MM */
function split(d: Data): Record<string, Doc> {
  const docs: Record<string, Doc> = { settings: {}, body: {} }
  for (const k of SETTINGS) docs.settings[k] = d[k]
  for (const k of BODY) docs.body[k] = d[k]
  for (const k of DATED)
    for (const [date, v] of Object.entries(d[k] as Record<string, unknown>)) {
      const doc = (docs['m-' + date.slice(0, 7)] ??= {})
      ;((doc[k] ??= {}) as Doc)[date] = v
    }
  return docs
}

/** Aplica documentos recebidos ao estado atual */
function applyDocs(docs: Record<string, Doc>) {
  const cur = exportData() as unknown as Record<string, Any>
  const next: Record<string, Any> = {}
  for (const [id, body] of Object.entries(docs)) {
    if (id === 'settings') for (const k of SETTINGS) { if (body[k] !== undefined) next[k] = body[k] }
    else if (id === 'body') for (const k of BODY) { if (body[k] !== undefined) next[k] = body[k] }
    else if (id.startsWith('m-')) {
      const month = id.slice(2)
      for (const k of DATED) {
        const base = { ...(next[k] ?? cur[k]) }
        for (const date of Object.keys(base)) if (date.startsWith(month)) delete base[date]
        Object.assign(base, (body[k] as Doc) ?? {})
        next[k] = base
      }
    }
  }
  if (Object.keys(next).length) useStore.setState(next)
}

// ---------------------------------------------------------------------
let col: Any = null
const last: Record<string, string> = {} // o que a conta tem (confirmado)
const writing = new Set<string>()
let again = false
let timer: ReturnType<typeof setTimeout> | undefined

function schedule() {
  clearTimeout(timer)
  timer = setTimeout(flush, 700)
}

async function flush() {
  if (!col) return
  const docs = split(exportData())
  for (const id of new Set([...Object.keys(docs), ...Object.keys(last)])) {
    const body = docs[id] ?? {}
    const json = stable(body)
    if (last[id] === json) continue
    if (writing.has(id)) { again = true; continue }
    writing.add(id)
    const prev = last[id]
    last[id] = json
    col.doc(id).set(JSON.parse(JSON.stringify(body)))
      .catch((e: Any) => {
        if (prev === undefined) delete last[id]
        else last[id] = prev
        useSync.setState({ note: e?.code === 'quota_exceeded' ? 'A conta está cheia: apaga registos antigos.' : 'Não foi possível guardar na conta; tenta mais tarde.' })
      })
      .finally(() => {
        writing.delete(id)
        if (again) { again = false; schedule() }
      })
  }
}

let localTimer: ReturnType<typeof setTimeout> | undefined
function saveLocal() {
  clearTimeout(localTimer)
  localTimer = setTimeout(() => {
    idbSet(LOCAL_KEY, { version: 3, data: exportData() }).catch(() => {})
  }, 400)
}

async function loadLocal() {
  try {
    const raw = (await idbGet(LOCAL_KEY)) as Any
    const data = raw?.data ?? (typeof raw === 'string' ? JSON.parse(raw)?.state : raw?.state)
    if (data && typeof data === 'object') useStore.setState({ ...initialData, ...data })
  } catch { /* sem armazenamento local */ }
}

export async function startSync() {
  await Promise.race([loadLocal(), new Promise((r) => setTimeout(r, 1500))])
  useSync.setState({ hydrated: true })
  useStore.subscribe(() => {
    saveLocal()
    if (col) schedule()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && col) { clearTimeout(timer); flush() }
  })

  const claude = (window as Any).claude
  if (!claude?.use) return useSync.setState({ mode: 'local' })
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')])
  const uid: string | null = user ? await user.id().catch(() => null) : null
  if (!db || !uid) return useSync.setState({ mode: 'local' })

  const ref = db.collection('data/users/' + uid)
  let first = true
  const slow = setTimeout(() => useSync.setState({ note: 'Ainda sem ligação à tua conta: o que fizeres fica neste dispositivo até ligar.' }), 10000)
  ref.onSnapshot(
    (snap: Any) => {
      const incoming: Record<string, Doc> = {}
      for (const d of snap.docs) incoming[d.id] = d.data() ?? {}
      if (first) {
        // 1.ª leitura: o que está na conta manda; o que só existe aqui é enviado
        first = false
        col = ref
        for (const [id, body] of Object.entries(incoming)) last[id] = stable(body)
        applyDocs(incoming)
        if (!snap.metadata?.fromCache) { clearTimeout(slow); useSync.setState({ note: null }) }
        useSync.setState({ mode: 'cloud' })
        schedule()
        return
      }
      if (!snap.metadata?.fromCache) { clearTimeout(slow); useSync.setState({ note: null }) }
      const local = split(exportData())
      const changed: Record<string, Doc> = {}
      for (const [id, body] of Object.entries(incoming)) {
        const json = stable(body)
        const mine = stable(local[id] ?? {})
        // alterações ainda por guardar aqui não são apagadas pelo que chega
        if (writing.has(id) || (last[id] !== undefined && mine !== last[id])) continue
        last[id] = json
        if (json !== mine) changed[id] = body
      }
      applyDocs(changed)
    },
    () => {
      clearTimeout(slow)
      col = null
      useSync.setState({ mode: 'local', note: 'Ligação à conta perdida: a guardar neste dispositivo.' })
    },
  )
}
