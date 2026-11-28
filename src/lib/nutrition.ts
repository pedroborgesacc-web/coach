import { targets, type Day, type Meal } from '../data/plan'
import type { FoodEntry } from '../store/store'
import { itemKey } from './date'

export interface Macros { kcal: number; p: number; c: number; f: number }
export const ZERO: Macros = { kcal: 0, p: 0, c: 0, f: 0 }
export const add = (a: Macros, b: Macros): Macros => ({ kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f })
export const ofMeal = (m: Meal): Macros => ({ kcal: m.kcal, p: m.p, c: m.c ?? 0, f: m.f ?? 0 })
export const ofEntry = (e: FoodEntry): Macros => ({ kcal: e.kcal, p: e.p, c: e.c, f: e.f })

export const plannedMeals = (day: Day) =>
  day.timeline.filter((i) => i.meal).map((i) => ({ key: itemKey(i.t, i.title), item: i, meal: i.meal! }))

/** Totais do dia: o planeado e o que foi comido (refeições marcadas + registos) */
export function dayTotals(day: Day, checks: string[] = [], food: FoodEntry[] = []) {
  const meals = plannedMeals(day)
  const replaced = new Set(food.map((e) => e.replaces).filter(Boolean))
  const planned = meals.reduce((t, m) => add(t, ofMeal(m.meal)), ZERO)
  let eaten = meals.filter((m) => checks.includes(m.key) && !replaced.has(m.key)).reduce((t, m) => add(t, ofMeal(m.meal)), ZERO)
  eaten = food.reduce((t, e) => add(t, ofEntry(e)), eaten)
  return { planned, eaten, replaced }
}

/** Alvos do dia: kcal do dia (+ ajustes do coach), proteína, hidratos e gordura */
export function dayTargets(day: Day, adjust = 0) {
  const kcal = day.kcalTarget + adjust
  // a gordura fica perto de 70 g; os hidratos ajustam-se às kcal do dia
  const carbs = Math.round(targets.carbs + (kcal - 2600) / 4)
  return { kcal, pMin: targets.proteinMin, pMax: targets.proteinMax, c: carbs, f: targets.fat }
}

/** Reduz uma foto para enviar ao Claude e para miniatura */
export async function resizeImage(file: Blob, max: number, quality = 0.82): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = rej
      i.src = url
    })
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.round(img.naturalWidth * scale)
    const h = Math.round(img.naturalHeight * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/jpeg', quality))
  } finally {
    URL.revokeObjectURL(url)
  }
}
