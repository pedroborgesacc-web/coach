// =====================================================================
//  PLANO DO PEDRO — edita aqui. A app lê tudo deste ficheiro.
//  Horas no formato "HH:MM". Categorias: comida, treino, portugal,
//  turno, prep (preparação e carro), sono (sono e descanso).
//  Refeições: p = proteína (g), kcal = estimativa (pesos em cru).
//  ~ antes da hora (approx: true) = hora aproximada.
// =====================================================================

export type CategoryId = 'comida' | 'treino' | 'portugal' | 'turno' | 'prep' | 'sono'
export type DayId = 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom'
export type WorkoutId = 'push' | 'pull' | 'corrida' | 'pernas' | 'upper' | 'lower' | 'descanso'

export interface Meal { desc: string; p: number; kcal: number; c?: number; f?: number } // p proteína, c hidratos, f gordura (g)
export interface TimelineItem {
  t: string
  end?: string
  approx?: boolean
  title: string
  cat: CategoryId
  meal?: Meal
}
export interface Day {
  id: DayId
  name: string
  short: string
  type: string
  shift: string | null
  workout: WorkoutId
  sleep: { bed: string; wake: string } // sono desta noite
  kcalTarget: number
  water: string
  timeline: TimelineItem[]
  prepTitle: string
  prepTomorrow: string[]
  cardio?: string // cardio depois do treino de força
}
export interface Exercise {
  id: string
  name: string
  sets: number
  repMin: number
  repMax: number
  unit?: 'reps' | 's' | 'amrap'
  perSide?: boolean
  main: boolean // principal: descanso 2–3 min
  inc: number // kg a subir quando chega ao topo
  bodyweight?: boolean // kg = peso extra
  superset?: string
  note?: string
  chart?: boolean // aparece nos gráficos de progresso
}
export interface Workout { id: WorkoutId; name: string; note?: string; exercises: Exercise[] }
export interface PrepStep { t: string; text: string; min?: number }
export interface MealPrep { title: string; window: string; steps: PrepStep[] }

// ---------------------------------------------------------------------
export const profile = {
  name: 'Pedro',
  startDate: '2026-11-10', // terça-feira (a semana 1 conta a partir da segunda, 9/11)
  age: 27,
  heightCm: 179,
  startWeightKg: 72.5,
  goal: 'Recomposição: ~10–11% de gordura em 12–16 semanas, peso 72–74 kg',
}

export const targets = {
  proteinMin: 165,
  proteinMax: 180,
  fat: 70,
  carbs: 320,
  waterL: 3,
  creatineG: 5,
  bed: '23:15',
  sleep: '23:30',
}

export const categories: Record<CategoryId, { label: string; color: string }> = {
  comida: { label: 'Comida', color: '#22c55e' },
  treino: { label: 'Treino', color: '#3b82f6' },
  portugal: { label: 'Portugal e estudo', color: '#eab308' },
  turno: { label: 'Turno no Gymage', color: '#94a3b8' },
  prep: { label: 'Preparação e carro', color: '#f97316' },
  sono: { label: 'Sono e descanso', color: '#a855f7' },
}

// ---------------------------------------------------------------------
// Refeições repetidas (para não haver gralhas entre dias)
const M = {
  bananaCafe: { desc: 'Banana e café', p: 0, kcal: 110, c: 27, f: 0 },
  oats: { desc: 'Overnight oats (200 g skyr, 1 scoop proteína, 50 g aveia, ½ banana), 2 ovos cozidos, 5 g creatina', p: 50, kcal: 620, c: 54, f: 15 },
  almocoFrangoArroz: { desc: '180 g frango, 100 g arroz, legumes, 1 colher azeite', p: 45, kcal: 700, c: 86, f: 14 },
  wrap: { desc: 'Wrap integral com 120 g frango, queijo fresco e alface', p: 35, kcal: 420, c: 34, f: 12 },
  skyrBanana: { desc: '200 g skyr, 1 banana, 25 g amêndoas', p: 25, kcal: 385, c: 40, f: 13 },
  ceia: { desc: '200 g cottage com 1 tangerina', p: 25, kcal: 240, c: 18, f: 4 },
  ovosCasa: { desc: '3 ovos, 100 g claras, 1 bagel (de proteína se houver), ½ abacate, 1 fruta, 5 g creatina', p: 38, kcal: 730, c: 76, f: 32 },
  chili: { desc: 'Chili de carne magra com 100 g arroz e legumes', p: 40, kcal: 680, c: 95, f: 12 },
  lancheSkyr: { desc: 'Skyr, 40 g aveia, ½ banana, 1 scoop proteína, 1 colher manteiga de amendoim', p: 40, kcal: 520, c: 53, f: 11 },
  salmao: { desc: '150 g salmão, 300 g batata, legumes', p: 35, kcal: 590, c: 57, f: 20 },
}

const prepNoiteTurno = [
  'Overnight oats no frigorífico',
  '2 ovos cozidos',
  'Caixa do almoço',
  'Wrap embrulhado em alumínio',
  'Kit de skyr (pote 200 g, banana, 25 g amêndoas)',
  'Tudo na mala térmica no frigorífico e gelo no congelador',
  'Mochila: roupa de trabalho, toalha, chinelos, desodorizante, portátil, carregador, auscultadores',
  'Roupa de treino na cadeira e garrafa lavada',
]

// Manhã dos dias de turno da tarde (segunda, terça, quinta, sexta)
const manhaTurno = (treino: string): TimelineItem[] => [
  { t: '06:45', title: 'Acordar, copo de água, 10 min sem telemóvel', cat: 'sono' },
  { t: '06:50', title: 'Casa de banho e roupa de treino', cat: 'prep' },
  { t: '07:00', title: 'Pré-treino', cat: 'comida', meal: M.bananaCafe },
  { t: '07:10', title: 'Mala térmica do frigorífico com gelo, mochila e garrafa', cat: 'prep' },
  { t: '07:15', end: '08:05', title: 'Carro: chamadas para Portugal (12h15–13h em Lisboa) ou áudio do exame de real estate da Florida', cat: 'portugal' },
  { t: '08:15', end: '09:25', title: `Treino ${treino} no Gymage`, cat: 'treino' },
  { t: '09:25', end: '09:45', title: 'Duche e vestir', cat: 'prep' },
  { t: '09:50', title: 'Pequeno-almoço no café', cat: 'comida', meal: M.oats },
]

const tardeTurno = (almoco: Meal, almocoTitle = 'Almoço, aquecido no staff'): TimelineItem[] => [
  { t: '10:00', end: '11:30', title: 'Portugal: chamadas, clientes, equipa (15h–16h30 em Lisboa)', cat: 'portugal' },
  { t: '11:30', end: '12:45', title: 'Estudo do exame ou conteúdo para o Instagram', cat: 'portugal' },
  { t: '12:45', title: almocoTitle, cat: 'comida', meal: almoco },
  { t: '13:15', end: '13:50', title: 'Pausa: caminhar ou descansar', cat: 'sono' },
  { t: '14:00', end: '22:00', title: 'Turno no Gymage — beber 1 L de água', cat: 'turno' },
  { t: '16:30', approx: true, title: 'Refeição no turno', cat: 'comida', meal: M.wrap },
  { t: '19:30', approx: true, title: 'Refeição no turno', cat: 'comida', meal: M.skyrBanana },
  { t: '22:00', end: '22:35', title: 'Carro para casa, nada exigente', cat: 'prep' },
  { t: '22:35', title: 'Ceia', cat: 'comida', meal: M.ceia },
]

// ---------------------------------------------------------------------
// HORÁRIO ANTIGO (turnos à tarde) — até 30 de novembro de 2026
const daysNov: Day[] = [
  {
    id: 'seg', name: 'Segunda', short: 'Seg',
    type: 'Turno 14h–22h', shift: '14:00–22:00', workout: 'push',
    sleep: { bed: '23:30', wake: '06:45' }, kcalTarget: 2600, water: '3 L (1 L no turno)',
    timeline: [
      ...manhaTurno('Push'),
      ...tardeTurno(M.almocoFrangoArroz),
      { t: '22:45', end: '23:05', title: 'Preparar terça', cat: 'prep' },
      { t: '23:05', title: 'Higiene, telemóvel fora do quarto, alarme 6:45', cat: 'sono' },
      { t: '23:30', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para terça', prepTomorrow: prepNoiteTurno,
  },
  {
    id: 'ter', name: 'Terça', short: 'Ter',
    type: 'Turno 14h–22h', shift: '14:00–22:00', workout: 'pull',
    sleep: { bed: '23:30', wake: '07:30' }, kcalTarget: 2600, water: '3 L (1 L no turno)',
    timeline: [
      ...manhaTurno('Pull'),
      ...tardeTurno(M.chili),
      { t: '22:45', end: '23:00', title: 'Preparar quarta', cat: 'prep' },
      { t: '23:00', title: 'Higiene, telemóvel fora do quarto, alarme 7:30', cat: 'sono' },
      { t: '23:30', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para quarta',
    prepTomorrow: [
      'Passar a caixa congelada no sábado (almoço de quarta) para o frigorífico',
      'Roupa de corrida e ténis à porta',
      'Confirmar o que falta para o meal prep e as compras',
    ],
  },
  {
    id: 'qua', name: 'Quarta', short: 'Qua',
    type: 'Folga · corrida · meal prep', shift: null, workout: 'corrida',
    sleep: { bed: '23:30', wake: '06:45' }, kcalTarget: 2600, water: '3 L',
    timeline: [
      { t: '07:30', title: 'Acordar (8 h de sono), água, 10 min sem telemóvel', cat: 'sono' },
      { t: '07:35', title: 'Pré-corrida', cat: 'comida', meal: M.bananaCafe },
      { t: '08:00', end: '08:40', title: 'Corrida leve perto de casa e 5 min de alongamentos', cat: 'treino' },
      { t: '08:45', title: 'Duche', cat: 'prep' },
      { t: '09:15', title: 'Cozinhar e comer o pequeno-almoço (15 min)', cat: 'comida', meal: M.ovosCasa },
      { t: '10:00', end: '13:00', title: 'Portugal num café ou em casa da namorada (15h–18h Lisboa)', cat: 'portugal' },
      { t: '13:00', title: 'Almoço: caixa congelada no sábado', cat: 'comida', meal: { ...M.chili, desc: 'Chili com arroz (caixa congelada no sábado)' } },
      { t: '14:00', end: '15:00', title: 'Compras de reposição: frango, salmão, iogurte grego, cottage, fruta', cat: 'prep' },
      { t: '15:00', end: '16:30', title: 'Meal prep para quarta à noite, quinta e sexta', cat: 'prep' },
      { t: '17:00', title: 'Lanche', cat: 'comida', meal: M.lancheSkyr },
      { t: '17:30', end: '20:00', title: 'Livre', cat: 'sono' },
      { t: '20:00', title: 'Jantar', cat: 'comida', meal: { ...M.salmao, desc: '150 g salmão do prep, 300 g batata, legumes' } },
      { t: '21:00', end: '21:30', title: 'Preparar quinta', cat: 'prep' },
      { t: '22:30', title: 'Ceia', cat: 'comida', meal: M.ceia },
      { t: '23:00', title: 'Higiene, telemóvel fora do quarto, alarme 6:45', cat: 'sono' },
      { t: '23:30', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para quinta',
    prepTomorrow: [
      'Overnight oats',
      '2 ovos cozidos',
      'Caixa do almoço',
      'Lanche num pote (iogurte grego, 40 g aveia, 1 colher manteiga de amendoim)',
      'Caixa do jantar (salmão, batata, legumes)',
      '1 fruta e 25 g amêndoas',
      'Mala térmica no frigorífico',
      'Mochila e roupa de treino',
    ],
  },
  {
    id: 'qui', name: 'Quinta', short: 'Qui',
    type: 'Turno 18h–22h', shift: '18:00–22:00', workout: 'pernas',
    sleep: { bed: '23:30', wake: '06:45' }, kcalTarget: 2600, water: '3 L (0,5 L no turno)',
    timeline: [
      ...manhaTurno('Pernas'),
      { t: '10:00', end: '12:45', title: 'Portugal e estudo (15h–17h45 Lisboa)', cat: 'portugal' },
      { t: '12:45', title: 'Almoço', cat: 'comida', meal: M.almocoFrangoArroz },
      { t: '13:15', end: '15:00', title: 'Descanso: sesta de 20 min ou tempo livre', cat: 'sono' },
      { t: '15:00', end: '16:30', title: 'Bloco extra opcional de Portugal ou estudo', cat: 'portugal' },
      { t: '15:30', title: 'Lanche', cat: 'comida', meal: { desc: 'Iogurte grego, 40 g aveia, 1 colher manteiga de amendoim', p: 20, kcal: 340, c: 30, f: 9 } },
      { t: '17:00', title: 'Jantar', cat: 'comida', meal: M.salmao },
      { t: '17:30', end: '17:50', title: 'Ir para o turno', cat: 'prep' },
      { t: '18:00', end: '22:00', title: 'Turno — beber 0,5 L de água', cat: 'turno' },
      { t: '20:00', approx: true, title: 'Snack no turno', cat: 'comida', meal: { desc: '1 fruta e 25 g amêndoas', p: 5, kcal: 230, c: 25, f: 13 } },
      { t: '22:00', end: '22:35', title: 'Carro para casa', cat: 'prep' },
      { t: '22:35', title: 'Ceia', cat: 'comida', meal: M.ceia },
      { t: '22:45', end: '23:05', title: 'Preparar sexta', cat: 'prep' },
      { t: '23:05', title: 'Higiene, alarme 6:45', cat: 'sono' },
      { t: '23:30', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para sexta', prepTomorrow: prepNoiteTurno,
  },
  {
    id: 'sex', name: 'Sexta', short: 'Sex',
    type: 'Turno 14h–22h', shift: '14:00–22:00', workout: 'upper',
    sleep: { bed: '23:30', wake: '08:00' }, kcalTarget: 2600, water: '3 L (1 L no turno)',
    timeline: [
      ...manhaTurno('Upper'),
      ...tardeTurno({ desc: '180 g frango, 350 g batata, legumes, 1 colher azeite', p: 45, kcal: 610, c: 66, f: 14 }),
      { t: '22:45', end: '23:00', title: 'Preparar sábado', cat: 'prep' },
      { t: '23:00', title: 'Higiene, telemóvel fora do quarto, alarme 8:00', cat: 'sono' },
      { t: '23:30', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para sábado',
    prepTomorrow: [
      'Roupa de treino',
      'Esvaziar e lavar as caixas da semana',
      'Ver o que falta e ajustar a lista de compras',
    ],
  },
  {
    id: 'sab', name: 'Sábado', short: 'Sáb',
    type: 'Folga · compras e meal prep', shift: null, workout: 'lower',
    sleep: { bed: '22:00', wake: '06:15' }, kcalTarget: 2600, water: '3 L',
    timeline: [
      { t: '08:00', title: 'Acordar (8h30 de sono), água', cat: 'sono' },
      { t: '08:05', title: 'Pré-treino', cat: 'comida', meal: M.bananaCafe },
      { t: '09:00', end: '10:10', title: 'Treino Lower + core no condomínio ou no Gymage (se Gymage, sair às 8:10)', cat: 'treino' },
      { t: '10:10', title: 'Duche', cat: 'prep' },
      { t: '10:30', title: 'Cozinhar e comer o pequeno-almoço', cat: 'comida', meal: M.ovosCasa },
      { t: '11:00', end: '13:00', title: 'Livre, ou Portugal se precisar', cat: 'portugal' },
      { t: '13:00', title: 'Almoço', cat: 'comida', meal: { desc: '180 g bife magro, 100 g arroz, salada', p: 40, kcal: 620, c: 80, f: 12 } },
      { t: '13:45', end: '14:45', title: 'Compras da semana', cat: 'prep' },
      { t: '15:00', end: '17:00', title: 'Meal prep para domingo, segunda e terça', cat: 'prep' },
      { t: '17:15', title: 'Lanche', cat: 'comida', meal: M.lancheSkyr },
      { t: '17:30', end: '20:00', title: 'Livre', cat: 'sono' },
      { t: '20:00', title: 'Jantar', cat: 'comida', meal: { desc: '180 g frango do prep, 300 g batata, legumes', p: 40, kcal: 480, c: 57, f: 4 } },
      { t: '20:45', end: '21:15', title: 'Preparar domingo', cat: 'prep' },
      { t: '21:30', title: 'Ceia', cat: 'comida', meal: M.ceia },
      { t: '21:45', title: 'Higiene, telemóvel fora, alarme 6:15', cat: 'sono' },
      { t: '22:00', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para domingo',
    prepTomorrow: [
      'Bowl de chili com arroz e legumes',
      'Wrap',
      'Kit de skyr (pote 200 g, 1 fruta, 25 g frutos secos)',
      'Mala térmica no frigorífico',
      'Mochila: roupa de trabalho, desodorizante, carregador, auscultadores, garrafa',
    ],
  },
  {
    id: 'dom', name: 'Domingo', short: 'Dom',
    type: 'Turno 8h–20h · sem treino', shift: '08:00–20:00', workout: 'descanso',
    sleep: { bed: '23:00', wake: '06:45' }, kcalTarget: 2400, water: '3 L (1,5 L no turno)',
    timeline: [
      { t: '06:15', title: 'Acordar (8h15 de sono), água', cat: 'sono' },
      { t: '06:25', title: 'Cozinhar e comer o pequeno-almoço', cat: 'comida', meal: { desc: '4 ovos, 1 bagel (de proteína se houver), ½ abacate, 1 fruta, 5 g creatina', p: 33, kcal: 750, c: 76, f: 35 } },
      { t: '06:50', title: 'Mala térmica com gelo, mochila e garrafa', cat: 'prep' },
      { t: '07:00', end: '07:40', title: 'Carro: áudio do exame ou podcast', cat: 'portugal' },
      { t: '08:00', end: '20:00', title: 'Turno — beber 1,5 L de água', cat: 'turno' },
      { t: '11:00', approx: true, title: 'Refeição', cat: 'comida', meal: { desc: 'Bowl de chili com arroz e legumes', p: 40, kcal: 680, c: 95, f: 12 } },
      { t: '14:30', approx: true, title: 'Refeição', cat: 'comida', meal: M.wrap },
      { t: '17:30', approx: true, title: 'Refeição', cat: 'comida', meal: { desc: '200 g skyr, 1 fruta, 25 g frutos secos', p: 25, kcal: 360, c: 30, f: 13 } },
      { t: '20:00', end: '20:40', title: 'Carro para casa', cat: 'prep' },
      { t: '20:45', title: 'Jantar, aquecer a caixa', cat: 'comida', meal: { desc: '180 g frango, 300 g batata, legumes', p: 40, kcal: 480, c: 57, f: 4 } },
      { t: '21:15', end: '21:35', title: 'Preparar segunda', cat: 'prep' },
      { t: '21:35', end: '22:45', title: 'Livre, sem ecrãs na última meia hora', cat: 'sono' },
      { t: '22:45', title: 'Higiene, alarme 6:45', cat: 'sono' },
      { t: '23:00', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para segunda', prepTomorrow: prepNoiteTurno,
  },
]

// ---------------------------------------------------------------------
export const trainingRules = {
  rir: '1–2 repetições em reserva',
  restMainSec: 150, // 2–3 min
  restOtherSec: 75, // 60–90 s
  warmup: '5 min de mobilidade + 2 séries leves do primeiro exercício',
  returnWeeks: 2, // semanas 1–2: −1 série e 3 RIR
  deloadEvery: 7, // semana de deload (6–8)
  progression: 'Quando todas as séries chegam ao topo do intervalo, sobe a carga na sessão seguinte (+2,5 kg nos básicos, +1–2 kg nos restantes). Na calistenia, sobe reps e depois junta peso.',
}

export const workouts: Record<WorkoutId, Workout> = {
  push: {
    id: 'push', name: 'Push',
    exercises: [
      { id: 'supino-inclinado-halteres', name: 'Supino inclinado com halteres', sets: 4, repMin: 6, repMax: 10, main: true, inc: 2, chart: true, note: 'Pega neutra, cotovelos junto ao corpo. Se doer o ombro: chest press na máquina' },
      { id: 'dips', name: 'Dips', sets: 3, repMin: 8, repMax: 12, main: true, inc: 2.5, bodyweight: true, note: 'Só se não doer o ombro; senão, faz mais extensão de tríceps no cabo', chart: true },
      { id: 'press-ombros', name: 'Press de ombros sentado', sets: 3, repMin: 8, repMax: 10, main: true, inc: 2, chart: true, note: 'Se doer o ombro: troca por elevações laterais leves' },
      { id: 'crucifixo-cabo', name: 'Crucifixo no cabo', sets: 3, repMin: 12, repMax: 15, main: false, inc: 1 },
      { id: 'elevacoes-laterais', name: 'Elevações laterais', sets: 4, repMin: 12, repMax: 20, main: false, inc: 1 },
      { id: 'triceps-cabo', name: 'Extensão de tríceps no cabo', sets: 3, repMin: 10, repMax: 15, main: false, inc: 1 },
    ],
  },
  pull: {
    id: 'pull', name: 'Pull',
    exercises: [
      { id: 'pull-ups', name: 'Pull-ups', sets: 4, repMin: 5, repMax: 10, main: true, inc: 2.5, bodyweight: true, note: 'Com peso a partir de 10 reps', chart: true },
      { id: 'remada', name: 'Remada com barra ou halter', sets: 3, repMin: 8, repMax: 10, main: true, inc: 2.5, chart: true },
      { id: 'puxada-neutra', name: 'Puxada no cabo, pega neutra', sets: 3, repMin: 10, repMax: 12, main: false, inc: 2 },
      { id: 'face-pulls', name: 'Face pulls', sets: 3, repMin: 15, repMax: 15, main: false, inc: 1 },
      { id: 'curl-ez', name: 'Curl com barra EZ', sets: 3, repMin: 8, repMax: 12, main: false, inc: 1 },
      { id: 'curl-martelo', name: 'Curl martelo', sets: 2, repMin: 10, repMax: 15, main: false, inc: 1 },
    ],
  },
  corrida: {
    id: 'corrida', name: 'Corrida',
    note: '30–40 min em zona 2 + 5 min de alongamentos. De 15 em 15 dias: 6 sprints de 20 s no fim.',
    exercises: [],
  },
  pernas: {
    id: 'pernas', name: 'Pernas',
    exercises: [
      { id: 'agachamento', name: 'Agachamento com barra', sets: 4, repMin: 5, repMax: 8, main: true, inc: 2.5, chart: true },
      { id: 'peso-morto-romeno', name: 'Peso morto romeno', sets: 3, repMin: 8, repMax: 10, main: true, inc: 2.5, chart: true },
      { id: 'leg-press', name: 'Leg press', sets: 3, repMin: 10, repMax: 12, main: true, inc: 5 },
      { id: 'curl-pernas', name: 'Curl de pernas', sets: 3, repMin: 10, repMax: 15, main: false, inc: 2 },
      { id: 'gemeos-pe', name: 'Gémeos em pé', sets: 4, repMin: 10, repMax: 15, main: false, inc: 2 },
      { id: 'hanging-leg-raises', name: 'Hanging leg raises', sets: 3, repMin: 10, repMax: 15, main: false, inc: 1, bodyweight: true },
    ],
  },
  upper: {
    id: 'upper', name: 'Upper',
    exercises: [
      { id: 'chest-press-maquina', name: 'Chest press na máquina', sets: 4, repMin: 8, repMax: 12, main: true, inc: 2.5, chart: true, note: 'Em vez do supino com barra (dor no ombro). 100 lb ≈ 45 kg' },
      { id: 'chin-ups', name: 'Chin-ups', sets: 3, repMin: 6, repMax: 10, main: true, inc: 2.5, bodyweight: true },
      { id: 'remada-cabo', name: 'Remada no cabo sentado', sets: 3, repMin: 10, repMax: 12, main: false, inc: 2 },
      { id: 'flexoes-pes-elevados', name: 'Flexões com pés elevados', sets: 3, repMin: 0, repMax: 0, unit: 'amrap', main: false, inc: 0, bodyweight: true, note: 'Até 2 reps antes da falha' },
      { id: 'laterais-cabo', name: 'Elevações laterais no cabo', sets: 3, repMin: 12, repMax: 15, main: false, inc: 1 },
      { id: 'curl-inclinado', name: 'Curl inclinado', sets: 3, repMin: 10, repMax: 12, main: false, inc: 1, superset: 'A' },
      { id: 'triceps-overhead', name: 'Tríceps por cima da cabeça', sets: 3, repMin: 10, repMax: 12, main: false, inc: 1, superset: 'A' },
    ],
  },
  lower: {
    id: 'lower', name: 'Lower + core',
    exercises: [
      { id: 'hip-thrust', name: 'Hip thrust', sets: 4, repMin: 8, repMax: 10, main: true, inc: 2.5, chart: true },
      { id: 'bulgaro', name: 'Agachamento búlgaro', sets: 3, repMin: 8, repMax: 10, perSide: true, main: true, inc: 2, chart: true },
      { id: 'extensao-pernas', name: 'Extensão de pernas', sets: 3, repMin: 12, repMax: 15, main: false, inc: 2 },
      { id: 'peso-morto', name: 'Peso morto convencional (leve a moderado)', sets: 3, repMin: 5, repMax: 5, main: true, inc: 2.5 },
      { id: 'ab-wheel', name: 'Ab wheel', sets: 3, repMin: 8, repMax: 12, main: false, inc: 0, bodyweight: true },
      { id: 'prancha-lateral', name: 'Prancha lateral', sets: 3, repMin: 30, repMax: 45, unit: 's', perSide: true, main: false, inc: 0, bodyweight: true },
    ],
  },
  descanso: { id: 'descanso', name: 'Descanso total', exercises: [] },
}

// ---------------------------------------------------------------------
const mealPrepsNov: Partial<Record<DayId, MealPrep>> = {
  sab: {
    title: 'Meal prep de sábado', window: '15:00–17:00',
    steps: [
      { t: '15:00', text: 'Forno a 200 °C: 1,5 kg batata e 2 tabuleiros de legumes congelados + 2 pimentos e 1 cebola às tiras', min: 38 },
      { t: '15:10', text: '1,2 kg peito de frango temperado (sal, alho, paprika, limão) ao forno', min: 24 },
      { t: '15:15', text: 'Cozer 400 g arroz', min: 15 },
      { t: '15:20', text: 'Chili: 500 g carne picada magra, cebola, alho, 1 lata de feijão, 1 lata de tomate, especiarias', min: 25 },
      { t: '15:30', text: 'Cozer 8 ovos', min: 10 },
      { t: '16:15', text: 'Dividir: jantar de hoje, bowl de chili para domingo, almoço de segunda (frango), almoço de terça (chili), frango para os wraps de domingo a terça, ovos para segunda e terça' },
      { t: '16:30', text: 'Uma caixa de chili com arroz vai para o congelador (almoço de quarta)' },
      { t: '16:45', text: 'Limpeza' },
    ],
  },
  qua: {
    title: 'Meal prep de quarta', window: '15:00–16:30',
    steps: [
      { t: '15:00', text: 'Forno a 200 °C: 1 kg batata e 1 tabuleiro de legumes congelados + 1 pimento', min: 38 },
      { t: '15:10', text: '700 g peito de frango temperado (sal, alho, paprika, limão) ao forno', min: 24 },
      { t: '15:15', text: 'Cozer 250 g arroz', min: 15 },
      { t: '15:15', text: 'Cozer 4 ovos', min: 10 },
      { t: '15:35', text: '2 postas de salmão de 150 g ao forno', min: 15 },
      { t: '16:00', text: 'Arrefecer e dividir: almoços de quinta e sexta, salmão para hoje e quinta, frango para wraps, ovos para pequenos-almoços' },
      { t: '16:15', text: 'Limpeza' },
    ],
  },
}

// Lista SEMANAL (reinicia à segunda). usd = estimativa em Miami (Publix/Walmart, marca normal).
// extra: true = só comprar se já tiver acabado (dura mais de 1 semana).
export interface ShopItem { sec: string; item: string; usd: number; extra?: boolean }
export const shopping: ShopItem[] = [
  { sec: 'Talho e peixe', item: 'Peito de frango 2 kg (~4,4 lb)', usd: 15 },
  { sec: 'Talho e peixe', item: 'Carne picada 95% magra 500 g (1 lb)', usd: 7 },
  { sec: 'Talho e peixe', item: 'Bife magro / beef strips 400 g', usd: 9 },
  { sec: 'Talho e peixe', item: 'Salmão 4 postas (~600 g; congelado é mais barato)', usd: 12 },
  { sec: 'Ovos e lacticínios', item: 'Ovos 18', usd: 5 },
  { sec: 'Ovos e lacticínios', item: 'Claras líquidas 16 oz (~470 ml)', usd: 4 },
  { sec: 'Ovos e lacticínios', item: 'Skyr ou grego 0% — 3 potes de 32 oz (~2,7 kg)', usd: 18 },
  { sec: 'Ovos e lacticínios', item: 'Cottage low fat — 2 potes de 24 oz', usd: 8 },
  { sec: 'Ovos e lacticínios', item: 'Queijo fresco (queso fresco) 1', usd: 4 },
  { sec: 'Congelados', item: 'Legumes congelados — 4 sacos (brócolos, mistura, couve-flor, feijão-verde)', usd: 8 },
  { sec: 'Fruta e frescos', item: 'Bananas ~10', usd: 3 },
  { sec: 'Fruta e frescos', item: 'Tangerinas 1 saco (~2 lb)', usd: 5 },
  { sec: 'Fruta e frescos', item: 'Pimentos 3', usd: 4 },
  { sec: 'Fruta e frescos', item: 'Cebolas 2', usd: 2 },
  { sec: 'Fruta e frescos', item: 'Abacates 2', usd: 3 },
  { sec: 'Fruta e frescos', item: 'Alface 1', usd: 2 },
  { sec: 'Fruta e frescos', item: 'Limões 2', usd: 1 },
  { sec: 'Fruta e frescos', item: 'Batata 5 lb (~2,3 kg)', usd: 5 },
  { sec: 'Despensa', item: 'Tortilhas integrais 1 pacote', usd: 4 },
  { sec: 'Despensa', item: 'Bagels (de proteína se houver) 1 pacote', usd: 3 },
  { sec: 'Despensa', item: 'Feijão 1 lata + tomate 1 lata', usd: 3 },
  { sec: 'Só se já acabou', item: 'Arroz 2 lb (~900 g, dá ~1,5 semanas)', usd: 3, extra: true },
  { sec: 'Só se já acabou', item: 'Aveia 18 oz (~500 g, dá ~1,5 semanas)', usd: 4, extra: true },
  { sec: 'Só se já acabou', item: 'Amêndoas 1 saco pequeno', usd: 6, extra: true },
  { sec: 'Só se já acabou', item: 'Manteiga de amendoim 1', usd: 4, extra: true },
  { sec: 'Só se já acabou', item: 'Proteína em pó 2 lb (dá ~5 semanas)', usd: 35, extra: true },
  { sec: 'Só se já acabou', item: 'Azeite, alho, paprika, especiarias', usd: 8, extra: true },
  { sec: 'Só se já acabou', item: 'Atum em lata 2 (proteína de emergência)', usd: 3, extra: true },
]

export const swaps: string[] = [
  'Frango ↔ peru ↔ atum ↔ pescada',
  'Arroz ↔ massa / esparguete ↔ batata ↔ batata-doce (mesmo peso em cru)',
  'Skyr ↔ iogurte grego magro ↔ cottage',
  'Frutos vermelhos ↔ banana ↔ tangerina',
  'Legumes frescos ↔ legumes congelados (mesmo valor nutricional)',
]

export const measurements = {
  weighDays: ['seg', 'qua', 'sex'] as DayId[],
  waistDay: 'sex' as DayId,
  photosEveryWeeks: 4,
}

export const reminders = [
  { title: 'Pesar (em jejum)', days: ['seg', 'qua', 'sex'] as DayId[], time: 'wake+5' },
  { title: 'Medir a cintura ao nível do umbigo', days: ['sex'] as DayId[], time: 'wake+10' },
]

// =====================================================================
//  HORÁRIO NOVO — a partir de terça, 1 de dezembro de 2026
//  Turnos: seg/ter/qua 6:00–14:00 · qui 6:00–10:00 · sex folga
//          sáb 8:00–20:00 · dom folga
//  Treino logo a seguir ao turno, no Gymage. Lisboa = Miami + 5 h.
// =====================================================================

const MD = {
  banana: { desc: '1 banana', p: 1, kcal: 105, c: 27, f: 0 },
  posFrango: { desc: '180 g frango, 100 g arroz, legumes, 1 colher azeite', p: 45, kcal: 700, c: 86, f: 14 },
  posChili: { desc: 'Chili de carne magra com 100 g arroz e legumes', p: 40, kcal: 680, c: 95, f: 12 },
  jantarSalmao: { desc: '150 g salmão, 300 g batata, legumes', p: 35, kcal: 590, c: 57, f: 20 },
  jantarBife: { desc: '180 g beef strips na frigideira (10 min), 250 g batata-doce no micro-ondas, legumes', p: 40, kcal: 600, c: 56, f: 12 },
}

const prepNoiteCedo = [
  'Pequeno-almoço pronto: overnight oats + 2 ovos cozidos (comes ao chegar, às 5:45)',
  'Creatina 5 g já misturada nos oats',
  'Wrap embrulhado em alumínio (10:00)',
  'Banana para o pré-treino',
  'Caixa do pós-treino (do meal prep)',
  'Tudo na mala térmica no frigorífico; gelo no congelador',
  'Mochila: roupa de treino, toalha, chinelos, desodorizante, auscultadores, carregador',
  'Roupa de trabalho pronta a vestir e garrafa cheia',
  'Chaves, carteira e telemóvel a carregar junto à porta',
]

/** Segunda, terça e quarta: turno 6:00–14:00 e treino logo a seguir */
const diaCedo = (o: { treino: string; cardio: { t: string; end: string; title: string }; pos: Meal; jantar: Meal; jantarTitle: string; prepTitle: string }): TimelineItem[] => [
  { t: '04:40', title: 'Acordar, água, dentes e vestir (roupa já preparada)', cat: 'sono' },
  { t: '04:55', title: 'Mala térmica do frigorífico, mochila e garrafa (tudo pronto da véspera)', cat: 'prep' },
  { t: '05:00', end: '05:45', title: 'Carro: chamadas para Portugal (10h–10h45 em Lisboa) ou áudio do exame', cat: 'portugal' },
  { t: '05:45', title: 'Pequeno-almoço ao chegar, antes de abrir', cat: 'comida', meal: M.oats },
  { t: '06:00', end: '14:00', title: 'Turno no Gymage — beber 1 L de água', cat: 'turno' },
  { t: '10:00', approx: true, title: 'Refeição no turno', cat: 'comida', meal: M.wrap },
  { t: '13:15', approx: true, title: 'Pré-treino', cat: 'comida', meal: MD.banana },
  { t: '14:15', end: '15:20', title: `Treino ${o.treino} no Gymage`, cat: 'treino' },
  { t: o.cardio.t, end: o.cardio.end, title: o.cardio.title, cat: 'treino' },
  { t: '15:40', end: '16:00', title: 'Duche e vestir', cat: 'prep' },
  { t: '16:00', title: 'Almoço pós-treino, aquecido no staff', cat: 'comida', meal: o.pos },
  { t: '16:20', end: '17:05', title: 'Carro para casa: áudio do exame ou podcast', cat: 'prep' },
  { t: '17:15', end: '18:30', title: 'Estudo do exame, Instagram ou emails de Portugal', cat: 'portugal' },
  { t: '18:30', title: o.jantarTitle, cat: 'comida', meal: o.jantar },
  { t: '19:00', end: '20:00', title: 'Livre', cat: 'sono' },
  { t: '20:00', end: '20:30', title: o.prepTitle, cat: 'prep' },
  { t: '20:30', title: 'Ceia', cat: 'comida', meal: M.ceia },
  { t: '20:45', title: 'Higiene, telemóvel fora do quarto, alarme 4:40', cat: 'sono' },
  { t: '21:15', title: 'Dormir', cat: 'sono' },
]

const z2 = { t: '15:20', end: '15:40', title: 'Cardio zona 2: 20 min passadeira inclinada ou bicicleta (dá para falar)' }

const daysDez: Day[] = [
  {
    id: 'seg', name: 'Segunda', short: 'Seg',
    type: 'Turno 6h–14h', shift: '06:00–14:00', workout: 'push',
    sleep: { bed: '21:15', wake: '04:40' }, kcalTarget: 2600, water: '3 L (1 L no turno)',
    cardio: '20 min em zona 2 depois da força (passadeira inclinada 10–12 % a 5–6 km/h, ou bicicleta). Ritmo em que consegues falar.',
    timeline: diaCedo({ treino: 'Push', cardio: z2, pos: MD.posFrango, jantar: MD.jantarSalmao, jantarTitle: 'Jantar: salmão do prep, aquecer', prepTitle: 'Preparar terça' }),
    prepTitle: 'Preparar para terça', prepTomorrow: prepNoiteCedo,
  },
  {
    id: 'ter', name: 'Terça', short: 'Ter',
    type: 'Turno 6h–14h', shift: '06:00–14:00', workout: 'pull',
    sleep: { bed: '22:30', wake: '07:30' }, kcalTarget: 2600, water: '3 L (1 L no turno)',
    cardio: '20 min em zona 2 depois da força (passadeira inclinada ou bicicleta).',
    // quarta o turno é à tarde: terça à noite deita-se mais tarde e acorda às 7:30
    timeline: [
      ...diaCedo({ treino: 'Pull', cardio: z2, pos: MD.posChili, jantar: MD.jantarSalmao, jantarTitle: 'Jantar: salmão do prep, aquecer', prepTitle: 'Preparar quarta' }).filter((i) => i.t < '19:00'),
      { t: '19:00', end: '21:00', title: 'Livre', cat: 'sono' },
      { t: '21:00', end: '21:30', title: 'Preparar quarta', cat: 'prep' },
      { t: '21:45', title: 'Ceia', cat: 'comida', meal: M.ceia },
      { t: '22:00', title: 'Higiene, telemóvel fora do quarto, alarme 7:30', cat: 'sono' },
      { t: '22:30', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para quarta',
    prepTomorrow: [
      'Mala térmica: wrap (16:30), caixa do jantar no turno (19:30), banana e caixa do pós-treino (12:00)',
      'Ceia para levar, se dormires em casa da namorada (cottage + tangerina)',
      'Mochila: roupa de treino, roupa de trabalho, toalha, chinelos, desodorizante, carregador',
      'Se dormires em casa dela: pequeno-almoço de quinta (oats + 2 ovos) e roupa de trabalho de quinta',
      'Garrafa cheia; chaves e telemóvel a carregar',
    ],
  },
  {
    id: 'qua', name: 'Quarta', short: 'Qua',
    type: 'Turno 14h–22h · pernas de manhã', shift: '14:00–22:00', workout: 'pernas',
    sleep: { bed: '22:45', wake: '05:15' }, kcalTarget: 2600, water: '3 L (1 L no turno)',
    cardio: 'Depois das pernas: caminhada na praia de 20–30 min. Sem corrida.',
    timeline: [
      { t: '07:30', title: 'Acordar, água, 5 min sem telemóvel; pesar em jejum', cat: 'sono' },
      { t: '07:45', title: 'Cozinhar e comer o pequeno-almoço', cat: 'comida', meal: M.ovosCasa },
      { t: '08:15', title: 'Mala térmica, mochila (roupa de treino e de trabalho) e garrafa', cat: 'prep' },
      { t: '08:30', end: '09:20', title: 'Carro: chamadas para Portugal (13h30–14h20 em Lisboa) ou áudio do exame', cat: 'portugal' },
      { t: '09:30', title: 'Pré-treino', cat: 'comida', meal: MD.banana },
      { t: '09:45', end: '10:55', title: 'Treino Pernas no Gymage', cat: 'treino' },
      { t: '11:00', end: '11:30', title: 'Caminhada na praia (sem corrida a seguir às pernas)', cat: 'treino' },
      { t: '11:30', end: '11:50', title: 'Duche e vestir', cat: 'prep' },
      { t: '12:00', title: 'Almoço pós-treino, aquecido no staff', cat: 'comida', meal: MD.posChili },
      { t: '12:30', end: '13:45', title: 'Portugal ou estudo num café perto do Gymage (17h30–18h45 em Lisboa)', cat: 'portugal' },
      { t: '14:00', end: '22:00', title: 'Turno no Gymage — beber 1 L de água', cat: 'turno' },
      { t: '16:30', approx: true, title: 'Refeição no turno', cat: 'comida', meal: M.wrap },
      { t: '19:30', approx: true, title: 'Jantar no turno', cat: 'comida', meal: { desc: 'Caixa do prep: 180 g carne ou frango, batata ou arroz, legumes', p: 40, kcal: 600, c: 56, f: 12 } },
      { t: '22:00', end: '22:20', title: 'Ir para casa da namorada (15–20 min) ou para casa (35 min)', cat: 'prep' },
      { t: '22:20', title: 'Ceia', cat: 'comida', meal: M.ceia },
      { t: '22:30', title: 'Higiene, alarme 5:15 em casa dela (4:40 se fores para casa)', cat: 'sono' },
      { t: '22:45', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para quinta',
    prepTomorrow: [
      'Passar a caixa de chili congelada no domingo para o frigorífico (pós-treino de quinta)',
      'Passar o salmão do congelador para o frigorífico (meal prep de quinta)',
      'Pequeno-almoço pronto: overnight oats (com a creatina) + 2 ovos cozidos — fica na mala térmica',
      'Banana para o pré-treino de quinta',
      'Roupa de trabalho e de treino para quinta',
      'Ver o que falta para as compras de quinta',
    ],
  },
  {
    id: 'qui', name: 'Quinta', short: 'Qui',
    type: 'Turno 6h–10h · meal prep', shift: '06:00–10:00', workout: 'upper',
    sleep: { bed: '22:15', wake: '06:30' }, kcalTarget: 2600, water: '3 L (0,5 L no turno)',
    cardio: '20 min em zona 2 depois da força (passadeira inclinada ou bicicleta).',
    timeline: [
      { t: '04:40', title: 'Acordar, água, dentes e vestir (roupa já preparada)', cat: 'sono' },
      { t: '04:55', title: 'Mala térmica do frigorífico, mochila e garrafa (tudo pronto da véspera)', cat: 'prep' },
      { t: '05:00', end: '05:45', title: 'Carro: chamadas para Portugal (10h–10h45 em Lisboa) ou áudio do exame', cat: 'portugal' },
      { t: '05:45', title: 'Pequeno-almoço ao chegar, antes de abrir', cat: 'comida', meal: M.oats },
      { t: '06:00', end: '10:00', title: 'Turno — beber 0,5 L de água', cat: 'turno' },
      { t: '09:45', approx: true, title: 'Pré-treino', cat: 'comida', meal: MD.banana },
      { t: '10:15', end: '11:20', title: 'Treino Upper no Gymage', cat: 'treino' },
      { t: '11:20', end: '11:40', title: z2.title, cat: 'treino' },
      { t: '11:40', end: '12:00', title: 'Duche e vestir', cat: 'prep' },
      { t: '12:00', title: 'Almoço pós-treino: caixa de chili congelada no domingo', cat: 'comida', meal: MD.posChili },
      { t: '12:20', end: '13:00', title: 'Carro para casa', cat: 'prep' },
      { t: '13:00', end: '14:00', title: 'Portugal: chamadas e equipa (18h–19h em Lisboa)', cat: 'portugal' },
      { t: '14:00', end: '15:00', title: 'Compras de reposição: frango, salmão, iogurte grego, cottage, fruta', cat: 'prep' },
      { t: '15:00', end: '16:30', title: 'Meal prep para quinta à noite, sexta e sábado', cat: 'prep' },
      { t: '16:30', title: 'Lanche', cat: 'comida', meal: M.lancheSkyr },
      { t: '17:00', end: '19:00', title: 'Livre ou sesta de 20 min', cat: 'sono' },
      { t: '19:00', title: 'Jantar: salmão do prep', cat: 'comida', meal: MD.jantarSalmao },
      { t: '20:00', end: '21:00', title: 'Estudo do exame ou Instagram', cat: 'portugal' },
      { t: '21:15', end: '21:30', title: 'Preparar sexta', cat: 'prep' },
      { t: '21:30', title: 'Ceia', cat: 'comida', meal: M.ceia },
      { t: '21:45', title: 'Higiene, telemóvel fora do quarto, alarme 6:30', cat: 'sono' },
      { t: '22:15', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para sexta',
    prepTomorrow: [
      'Roupa de treino e ténis à porta (treino em casa ou no condomínio)',
      'Caixa do almoço de sexta no frigorífico',
      'Esvaziar e lavar as caixas da semana',
    ],
  },
  {
    id: 'sex', name: 'Sexta', short: 'Sex',
    type: 'Folga · Lower + core · Portugal', shift: null, workout: 'lower',
    sleep: { bed: '22:00', wake: '06:15' }, kcalTarget: 2600, water: '3 L',
    timeline: [
      { t: '06:30', title: 'Acordar (8h15 de sono), água, 5 min sem telemóvel', cat: 'sono' },
      { t: '06:35', title: 'Pré-treino', cat: 'comida', meal: M.bananaCafe },
      { t: '07:00', end: '08:10', title: 'Treino Lower + core no condomínio ou no Gymage', cat: 'treino' },
      { t: '08:10', title: 'Duche', cat: 'prep' },
      { t: '08:30', title: 'Cozinhar e comer o pequeno-almoço', cat: 'comida', meal: M.ovosCasa },
      { t: '09:00', end: '13:00', title: 'Portugal: clientes, chamadas e equipa (14h–18h em Lisboa)', cat: 'portugal' },
      { t: '13:00', title: 'Almoço: frango do prep', cat: 'comida', meal: { desc: '180 g frango, 350 g batata, legumes, 1 colher azeite', p: 45, kcal: 610, c: 66, f: 14 } },
      { t: '13:45', end: '15:00', title: 'Estudo do exame ou conteúdo para o Instagram', cat: 'portugal' },
      { t: '15:00', end: '19:30', title: 'Livre', cat: 'sono' },
      { t: '17:00', title: 'Lanche', cat: 'comida', meal: { desc: 'Iogurte grego, 40 g aveia, 1 colher manteiga de amendoim', p: 20, kcal: 340, c: 30, f: 9 } },
      { t: '19:30', title: 'Jantar: salmão do prep', cat: 'comida', meal: MD.jantarSalmao },
      { t: '21:00', end: '21:20', title: 'Preparar sábado', cat: 'prep' },
      { t: '21:20', title: 'Ceia', cat: 'comida', meal: M.ceia },
      { t: '21:35', title: 'Higiene, telemóvel fora do quarto, alarme 6:15', cat: 'sono' },
      { t: '22:00', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para sábado',
    prepTomorrow: [
      'Caixa de frango com arroz (refeição das 11:00)',
      'Wrap embrulhado em alumínio',
      'Kit de skyr (pote 200 g, 1 fruta, 25 g frutos secos)',
      'Mala térmica no frigorífico, gelo no congelador',
      'Mochila: roupa de trabalho, desodorizante, carregador, auscultadores, garrafa',
    ],
  },
  {
    id: 'sab', name: 'Sábado', short: 'Sáb',
    type: 'Turno 8h–20h · sem treino', shift: '08:00–20:00', workout: 'descanso',
    sleep: { bed: '22:30', wake: '07:00' }, kcalTarget: 2400, water: '3 L (1,5 L no turno)',
    timeline: [
      { t: '06:15', title: 'Acordar (8h15 de sono), água', cat: 'sono' },
      { t: '06:25', title: 'Cozinhar e comer o pequeno-almoço', cat: 'comida', meal: { desc: '4 ovos, 1 bagel (de proteína se houver), ½ abacate, 1 fruta, 5 g creatina', p: 33, kcal: 750, c: 76, f: 35 } },
      { t: '06:55', title: 'Mala térmica com gelo, mochila e garrafa', cat: 'prep' },
      { t: '07:10', end: '07:50', title: 'Carro: áudio do exame ou podcast', cat: 'portugal' },
      { t: '08:00', end: '20:00', title: 'Turno — beber 1,5 L de água', cat: 'turno' },
      { t: '11:00', approx: true, title: 'Refeição', cat: 'comida', meal: { desc: 'Caixa do prep: 180 g frango, 100 g arroz, legumes', p: 45, kcal: 650, c: 84, f: 5 } },
      { t: '14:30', approx: true, title: 'Refeição', cat: 'comida', meal: M.wrap },
      { t: '17:30', approx: true, title: 'Refeição', cat: 'comida', meal: { desc: '200 g skyr, 1 fruta, 25 g frutos secos', p: 25, kcal: 360, c: 30, f: 13 } },
      { t: '20:00', end: '20:40', title: 'Carro para casa', cat: 'prep' },
      { t: '20:45', title: 'Jantar rápido', cat: 'comida', meal: { desc: 'Omelete de 3 ovos + 100 g claras com legumes congelados', p: 30, kcal: 330, c: 6, f: 17 } },
      { t: '21:15', end: '22:00', title: 'Livre, sem ecrãs na última meia hora', cat: 'sono' },
      { t: '22:00', title: 'Higiene, alarme 7:00', cat: 'sono' },
      { t: '22:30', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para domingo',
    prepTomorrow: [
      'Roupa de corrida e ténis à porta',
      'Ver o que falta e ajustar a lista de compras',
    ],
  },
  {
    id: 'dom', name: 'Domingo', short: 'Dom',
    type: 'Folga · corrida · compras e meal prep', shift: null, workout: 'corrida',
    sleep: { bed: '21:15', wake: '04:40' }, kcalTarget: 2600, water: '3 L',
    timeline: [
      { t: '07:00', title: 'Acordar (8h30 de sono), água, 5 min sem telemóvel', cat: 'sono' },
      { t: '07:05', title: 'Pré-corrida', cat: 'comida', meal: M.bananaCafe },
      { t: '07:30', end: '08:15', title: 'Corrida zona 2 (30–40 min) e 5 min de alongamentos', cat: 'treino' },
      { t: '08:20', title: 'Duche', cat: 'prep' },
      { t: '08:45', title: 'Cozinhar e comer o pequeno-almoço', cat: 'comida', meal: M.ovosCasa },
      { t: '09:30', end: '12:30', title: 'Livre, estudo do exame ou Instagram', cat: 'portugal' },
      { t: '12:45', title: 'Almoço', cat: 'comida', meal: { desc: '180 g bife magro, 100 g arroz, salada', p: 40, kcal: 620, c: 80, f: 12 } },
      { t: '13:30', end: '14:45', title: 'Compras da semana (Aldi)', cat: 'prep' },
      { t: '15:00', end: '17:00', title: 'Meal prep para domingo à noite, segunda, terça e quarta', cat: 'prep' },
      { t: '17:15', title: 'Lanche', cat: 'comida', meal: M.lancheSkyr },
      { t: '17:30', end: '19:30', title: 'Livre', cat: 'sono' },
      { t: '19:30', title: 'Jantar: frango do prep', cat: 'comida', meal: { desc: '180 g frango, 300 g batata, legumes', p: 40, kcal: 480, c: 57, f: 4 } },
      { t: '20:00', end: '20:30', title: 'Preparar segunda', cat: 'prep' },
      { t: '20:30', title: 'Ceia', cat: 'comida', meal: M.ceia },
      { t: '20:45', title: 'Higiene, telemóvel fora do quarto, alarme 4:40', cat: 'sono' },
      { t: '21:15', title: 'Dormir', cat: 'sono' },
    ],
    prepTitle: 'Preparar para segunda', prepTomorrow: prepNoiteCedo,
  },
]

const mealPrepsDez: Partial<Record<DayId, MealPrep>> = {
  dom: {
    title: 'Meal prep de domingo', window: '15:00–17:00',
    steps: [
      { t: '15:00', text: 'Forno a 200 °C: 1,5 kg batata e 2 tabuleiros de legumes congelados + 2 pimentos e 1 cebola às tiras', min: 38 },
      { t: '15:10', text: '1,2 kg peito de frango temperado (sal, alho, paprika, limão) ao forno', min: 24 },
      { t: '15:15', text: 'Cozer 400 g arroz', min: 15 },
      { t: '15:20', text: 'Chili: 500 g carne picada magra, cebola, alho, 1 lata de feijão, 2 latas de tomate, especiarias', min: 25 },
      { t: '15:30', text: 'Cozer 8 ovos (pequenos-almoços de segunda a quinta)', min: 10 },
      { t: '15:40', text: '2 postas de salmão ao forno (jantares de segunda e terça)', min: 15 },
      { t: '16:15', text: 'Dividir: jantar de hoje (frango + batata), pós-treino de segunda (frango + arroz), pós-treino de terça e quarta (chili + arroz), jantares de segunda e terça (salmão + batata), frango para os wraps de segunda a quarta' },
      { t: '16:30', text: 'Uma caixa de chili com arroz vai para o congelador (pós-treino de quinta)' },
      { t: '16:45', text: 'Limpeza' },
    ],
  },
  qui: {
    title: 'Meal prep de quinta', window: '15:00–16:30',
    steps: [
      { t: '15:00', text: 'Forno a 200 °C: 1,3 kg batata e 1 tabuleiro de legumes congelados + 1 pimento', min: 38 },
      { t: '15:10', text: '700 g peito de frango temperado (sal, alho, paprika, limão) ao forno', min: 24 },
      { t: '15:15', text: 'Cozer 150 g arroz', min: 15 },
      { t: '15:15', text: 'Cozer 4 ovos (snacks)', min: 10 },
      { t: '15:35', text: '2 postas de salmão de 150 g ao forno (jantares de quinta e sexta)', min: 15 },
      { t: '16:00', text: 'Dividir: jantar de hoje e de sexta (salmão + batata), almoço de sexta (frango + batata), refeição das 11:00 de sábado (frango + arroz), frango para o wrap de sábado' },
      { t: '16:15', text: 'Limpeza' },
    ],
  },
}

/** Segunda, 30 de novembro: último turno da tarde antes do horário novo */
const transicao: Day = {
  ...daysNov[0],
  type: 'Turno 14h–22h · última noite antes do horário novo',
  sleep: { bed: '23:00', wake: '04:40' },
  timeline: ([
    ...daysNov[0].timeline.filter((i) => toMinutes(i.t) < toMinutes('12:00')).map((i) => (i.t === '11:30' ? { ...i, end: '12:00' } : i)),
    { t: '12:00', end: '12:40', title: 'Preparar terça já agora (oats, ovos, wrap, caixa do pós-treino, mochila)', cat: 'prep' },
    ...daysNov[0].timeline.filter((i) => toMinutes(i.t) >= toMinutes('12:45') && toMinutes(i.t) < toMinutes('22:35')),
    { t: '22:35', title: 'Ceia rápida', cat: 'comida', meal: M.ceia },
    { t: '22:45', title: 'Higiene, telemóvel fora do quarto, alarme 4:40', cat: 'sono' },
    { t: '23:00', title: 'Dormir (amanhã começa o turno das 6h)', cat: 'sono' },
  ] as TimelineItem[]),
  prepTitle: 'Confirmar para terça (já preparado ao meio-dia)',
  prepTomorrow: ['Mala térmica no frigorífico e gelo no congelador', 'Mochila e roupa de trabalho prontas', 'Alarme 4:40 (sair às 5:00)'],
}
function toMinutes(t: string) { const [h, m] = t.split(':').map(Number); return h * 60 + m }

// ---------------------------------------------------------------------
// Que horário vale em cada data
export interface Schedule { from: string; until?: string; days: Day[]; mealPreps: Partial<Record<DayId, MealPrep>> }
export const schedules: Schedule[] = [
  { from: '2026-11-09', until: '2026-11-30', days: daysNov, mealPreps: mealPrepsNov },
  { from: '2026-12-01', days: daysDez, mealPreps: mealPrepsDez },
]
/** Dias com um plano especial só nessa data */
export const overrides: Record<string, Day> = { '2026-11-30': transicao }
/** Meal prep especial numa data (substitui o do horário) */
export const prepOverrides: Record<string, MealPrep> = {
  '2026-11-28': {
    title: 'Meal prep de sábado (transição para o horário novo)', window: '15:00–17:00',
    steps: [
      { t: '15:00', text: 'Forno a 200 °C: 1,5 kg batata e 2 tabuleiros de legumes congelados + 2 pimentos e 1 cebola às tiras', min: 38 },
      { t: '15:10', text: '1,2 kg peito de frango temperado (sal, alho, paprika, limão) ao forno', min: 24 },
      { t: '15:15', text: 'Cozer 500 g arroz', min: 15 },
      { t: '15:20', text: 'Chili: 500–600 g carne picada magra, cebola, alho, feijão, 2 latas de tomate, especiarias', min: 25 },
      { t: '15:30', text: 'Cozer 8 ovos (pequenos-almoços de segunda a quinta)', min: 10 },
      { t: '16:15', text: 'Frigorífico: jantar de hoje (frango + batata); domingo: bowl de chili, wrap, jantar frango + batata; segunda: almoço frango + arroz e wrap; terça: wrap e pós-treino chili + arroz' },
      { t: '16:30', text: 'Congelador: 2 caixas de chili + arroz (pós-treinos de quarta e quinta) e 120 g de frango (wrap de quarta)' },
      { t: '16:45', text: 'Limpeza. Segunda de manhã: passar o salmão do congelador para o frigorífico (jantar de terça)' },
    ],
  },
}
/** Horário atual (o mais recente) */
export const days = daysDez
export const mealPreps = mealPrepsDez
