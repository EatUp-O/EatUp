import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type MealPlan, type MealSlot, type PlannedMeal, type PlannedMealInput, type WeeklyFeedback } from '../../api'
import { strings } from '../../strings'
import { addDays, fromIsoDate, localIsoDate } from '../../lib/dates'
import { feedbackState, weekDays, weekStart } from '../../lib/planner'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PlusIcon } from '../../icons'

const slots: MealSlot[] = ['Breakfast', 'Lunch', 'Dinner']

const planKey = (monday: string) => ['meal-plan', monday]

export function PlannerPage() {
  const [monday, setMonday] = useState(() => weekStart(localIsoDate()))
  const plan = useQuery({ queryKey: planKey(monday), queryFn: () => api.mealPlan(monday) })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">{strings.planner.title}</h1>
        <p className="mt-1 text-muted">{strings.planner.intro}</p>
      </div>
      <WeekSwitcher monday={monday} onChange={setMonday} />
      {plan.isError && <p className="text-danger">{plan.error.message}</p>}
      {plan.data && <PlannedWeek monday={monday} plan={plan.data} />}
    </div>
  )
}

function WeekSwitcher({ monday, onChange }: { monday: string; onChange: (monday: string) => void }) {
  const thisWeek = weekStart(localIsoDate())
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="icon-btn" aria-label={strings.planner.previousWeek} onClick={() => onChange(addDays(monday, -7))}>
        <ChevronLeftIcon />
      </button>
      <p className="min-w-36 text-center font-bold">{strings.planner.week(fromIsoDate(monday), fromIsoDate(addDays(monday, 6)))}</p>
      <button type="button" className="icon-btn" aria-label={strings.planner.nextWeek} onClick={() => onChange(addDays(monday, 7))}>
        <ChevronRightIcon />
      </button>
      {monday !== thisWeek && (
        <button type="button" className="btn-secondary" onClick={() => onChange(thisWeek)}>{strings.planner.thisWeek}</button>
      )}
    </div>
  )
}

// Desktop keeps the feedback in view beside the days; a phone shows it first, above them.
function PlannedWeek({ monday, plan }: { monday: string; plan: MealPlan }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-7">
      <FeedbackCard plan={plan} />
      <div className="space-y-4 lg:col-start-1 lg:row-start-1">
        {weekDays(monday).map((date) => (
          <DayCard key={date} monday={monday} date={date} meals={plan.meals.filter((m) => m.date === date)} />
        ))}
      </div>
    </div>
  )
}

function FeedbackCard({ plan }: { plan: MealPlan }) {
  return (
    <section aria-labelledby="week-feedback" className="card bg-fridge p-4 lg:sticky lg:top-8">
      <h2 id="week-feedback" className="font-display text-2xl leading-none font-normal">{strings.planner.feedbackTitle}</h2>
      <FeedbackBody plan={plan} />
    </section>
  )
}

function FeedbackBody({ plan }: { plan: MealPlan }) {
  const state = feedbackState(plan)
  if (state !== 'feedback') return <p className="mt-2 text-sm">{strings.planner.verdict[state]}</p>
  return (
    <ul className="mt-2 space-y-2">
      {plan.feedback.map((f) => <FeedbackLine key={f.kind} feedback={f} />)}
    </ul>
  )
}

function FeedbackLine({ feedback: f }: { feedback: WeeklyFeedback }) {
  const t = strings.weeklyFeedback
  return (
    <li>
      <p className="text-sm font-bold">{t.kind[f.kind](f.count, f.swap)}</p>
      {f.suggestions.length > 0 && <p className="text-sm">{t.tryFoods(f.suggestions.map((s) => t.foods[s]))}</p>}
    </li>
  )
}

type DayCardProps = { monday: string; date: string; meals: PlannedMeal[] }

function DayCard({ monday, date, meals }: DayCardProps) {
  const day = strings.planner.day(fromIsoDate(date))
  return (
    <section aria-label={day} className="card p-4">
      <h2 className="font-display text-2xl leading-none font-normal first-letter:uppercase">{day}</h2>
      <div className="mt-2 divide-y-2 divide-dashed divide-ink/25">
        {slots.map((slot) => (
          <SlotRow key={slot} monday={monday} date={date} day={day} slot={slot} meals={meals.filter((m) => m.slot === slot)} />
        ))}
      </div>
    </section>
  )
}

type SlotRowProps = { monday: string; date: string; day: string; slot: MealSlot; meals: PlannedMeal[] }

function SlotRow({ monday, date, day, slot, meals }: SlotRowProps) {
  const [adding, setAdding] = useState(false)
  const slotName = strings.planner.slot[slot]
  return (
    <div className="py-2">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h3 className="text-sm font-bold">{slotName}</h3>
        {!adding && (
          <button type="button" className="btn-secondary flex-none" aria-label={strings.planner.addTo(slotName, day)} onClick={() => setAdding(true)}>
            <PlusIcon size={16} /> {strings.planner.add}
          </button>
        )}
      </div>
      {meals.length > 0 && (
        <ul className="mt-1 flex flex-col gap-1">
          {meals.map((meal) => <MealLine key={meal.id} monday={monday} meal={meal} />)}
        </ul>
      )}
      {adding && <MealForm monday={monday} date={date} slot={slot} onDone={() => setAdding(false)} />}
    </div>
  )
}

function mealName(meal: PlannedMeal): string {
  return meal.recipeTitle ?? meal.freeText ?? meal.recipeKey ?? ''
}

function MealLine({ monday, meal }: { monday: string; meal: PlannedMeal }) {
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: () => api.deleteMeal(monday, meal.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: planKey(monday) }),
  })
  const name = mealName(meal)
  return (
    <li className="flex items-center gap-2">
      <span className="min-w-0 flex-1 break-words">
        {name}
        {meal.fastFood && <span className="ml-2 text-xs text-muted">{strings.planner.fastFoodTag}</span>}
      </span>
      {remove.isError && <span role="alert" className="text-xs text-danger">{remove.error.message}</span>}
      <button type="button" className="icon-btn size-9" aria-label={strings.planner.remove(name)} disabled={remove.isPending}
        onClick={() => remove.mutate()}>
        <CloseIcon size={16} />
      </button>
    </li>
  )
}

type MealFormProps = { monday: string; date: string; slot: MealSlot; onDone: () => void }

function MealForm({ monday, date, slot, onDone }: MealFormProps) {
  const queryClient = useQueryClient()
  const recipes = useQuery({ queryKey: ['recipes'], queryFn: () => api.recipes() })
  const [recipeKey, setRecipeKey] = useState('')
  const [freeText, setFreeText] = useState('')
  const [fastFood, setFastFood] = useState(false)
  const add = useMutation({
    mutationFn: (input: PlannedMealInput) => api.addMeal(monday, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: planKey(monday) })
      onDone()
    },
  })
  const chosen = recipeKey !== '' || freeText.trim() !== ''
  const id = `${date}-${slot}`

  const submit = (e: FormEvent) => {
    e.preventDefault()
    add.mutate({ date, slot, recipeKey: recipeKey || null, freeText: recipeKey ? null : freeText, fastFood })
  }

  return (
    <form onSubmit={submit} className="mt-2 space-y-3 rounded border-2 border-dashed border-ink/40 p-3">
      <div>
        <label className="label" htmlFor={`${id}-recipe`}>{strings.planner.recipe}</label>
        <select id={`${id}-recipe`} className="input" value={recipeKey} onChange={(e) => { setRecipeKey(e.target.value); setFreeText('') }}>
          <option value="">{strings.planner.chooseRecipe}</option>
          {recipes.data?.map((r) => <option key={r.key} value={r.key}>{r.title}</option>)}
        </select>
        {recipes.isError && <p role="alert" className="mt-1 text-sm text-danger">{recipes.error.message}</p>}
      </div>
      <div>
        <label className="label" htmlFor={`${id}-text`}>{strings.planner.orWrite}</label>
        <input id={`${id}-text`} className="input" maxLength={200} placeholder={strings.planner.freeTextPlaceholder} value={freeText}
          onChange={(e) => { setFreeText(e.target.value); setRecipeKey('') }} />
      </div>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5 accent-ink" checked={fastFood} onChange={(e) => setFastFood(e.target.checked)} />
        {strings.planner.fastFood}
      </label>
      {add.isError && <p className="text-sm text-danger">{add.error.message}</p>}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary flex-1" disabled={!chosen || add.isPending}>
          {add.isPending ? strings.planner.saving : strings.planner.save}
        </button>
        <button type="button" className="btn-secondary" disabled={add.isPending} onClick={onDone}>{strings.planner.cancel}</button>
      </div>
    </form>
  )
}
