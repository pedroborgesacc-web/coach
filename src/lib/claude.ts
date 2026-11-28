import { useEffect, useState } from 'react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any
const cache: Record<string, Promise<Any>> = {}

/** Capacidade do Claude (db, sample, assets…) ou null fora do Claude */
export function capability(name: string): Promise<Any> {
  const c = (window as Any).claude
  if (!c?.use) return Promise.resolve(null)
  return (cache[name] ??= Promise.resolve(c.use(name)).catch(() => null))
}

/** undefined enquanto carrega, null se não existir */
export function useCapability(name: string): Any {
  const [v, setV] = useState<Any>(undefined)
  useEffect(() => {
    let on = true
    capability(name).then((x) => on && setV(() => x)) // x pode ser uma função (sample)
    return () => { on = false }
  }, [name])
  return v
}
