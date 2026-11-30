import { useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type ConsumeOutcome, type ExpiryAdvice, type Item, type StorageLocation, type Urgency } from '../../api'
import { strings, unitLabel } from '../../strings'
import { AlarmIcon, KnifeAndForkIcon, PlusIcon, TrashIcon, locationIcon, locationTone, urgencyTone } from '../../icons'
import { kitchenRows } from '../../lib/kitchenRows'
import { nameMatches } from '../../lib/search'
import { TonightCard } from '../suggestions/TonightCard'
import { useSuggestions } from '../suggestions/useSuggestions'
import { ConfirmButton } from './ConfirmButton'
import { SearchField } from './InventorySearch'

const locations: StorageLocation[] = ['Fridge', 'Freezer', 'Cupboard', 'Counter']

type InventoryPageProps = { search: string; onSearchChange: (search: string) => void }

export function InventoryPage({ search, onSearchChange }: InventoryPageProps) {
  const [location, setLocation] = useState<StorageLocation | null>(null)
  // Kept on the page, not the row: after a 409 the refreshed list no longer has the row.
  const [consumeError, setConsumeError] = useState<Error | null>(null)
  const items = useQuery({ queryKey: ['items'], queryFn: () => api.items() })
  const topSuggestion = useSuggestions().data?.[0]

  if (items.isPending) return null
  if (items.isError) return <p className="text-danger">{items.error.message}</p>

  const visible = items.data.filter((i) => (location === null || i.location === location) && nameMatches(i.name, search))
  const urgent = items.data.filter((i) => i.urgency === 'Today' || i.urgency === 'Soon')
  // The Tonight card is desktop-only, so on a phone the row is hidden when it would hold nothing else.
  const nudgeRowDisplay = urgent.length > 0 ? 'flex' : 'hidden lg:flex'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted lg:text-[15px]">{strings.inventory.today(new Date())}</p>
          <h1 className="page-title mt-0.5">{strings.inventory.heading}</h1>
          <svg viewBox="0 0 190 10" aria-hidden="true" className="mt-0.5 block h-2.5 w-[190px] lg:w-[300px]" preserveAspectRatio="none">
            <path d="M2 6 L188 4" stroke="var(--color-accent)" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </div>
        <div className="hidden items-center gap-3 lg:flex">
          <SearchField query={search} onQueryChange={onSearchChange} className="w-72" />
          <Link to="/items/new" className="btn-primary h-[50px] text-[17px]">
            <PlusIcon /> {strings.inventory.add}
          </Link>
        </div>
      </div>

      {(urgent.length > 0 || topSuggestion) && (
        <div className={`${nudgeRowDisplay} flex-col gap-5 lg:flex-row lg:items-start lg:gap-7`}>
          {urgent.length > 0 && <UrgentBanner urgent={urgent} />}
          {topSuggestion && <TonightCard suggestion={topSuggestion} className="hidden lg:flex lg:max-w-md lg:flex-1" />}
        </div>
      )}

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-2 pb-1.5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
        <button className={`chip ${location === null ? 'chip-on' : 'chip-off'}`} onClick={() => setLocation(null)}>
          {strings.inventory.all} · {items.data.length}
        </button>
        {locations.map((l) => {
          const Icon = locationIcon[l]
          return (
            <button key={l} className={`chip ${location === l ? 'chip-on' : locationTone[l]}`} onClick={() => setLocation(l)}>
              <Icon size={16} />
              {strings.location[l]}
            </button>
          )
        })}
      </div>

      {consumeError && <p role="alert" className="text-sm text-danger">{consumeError.message}</p>}

      {visible.length === 0 && <p className="py-8 text-center text-muted">{emptyMessage(search)}</p>}

      {kitchenRows.map((urgencies) => (
        <GroupRow key={urgencies[0]} urgencies={urgencies} items={visible} onConsumeSettled={setConsumeError} />
      ))}

      <Link
        to="/items/new"
        className="btn-primary fixed right-4 bottom-[104px] z-10 h-[54px] text-[17px] sm:right-[calc(50%-15rem)] lg:hidden"
      >
        <PlusIcon /> {strings.inventory.add}
      </Link>
    </div>
  )
}

function UrgentBanner({ urgent }: { urgent: Item[] }) {
  return (
    <div className="card flex -rotate-1 items-center gap-3 bg-fridge p-3.5 pl-4 lg:max-w-xl lg:flex-1 lg:-rotate-[0.6deg]">
      <AlarmIcon size={30} className="flex-none" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{strings.inventory.urgentBanner(urgent.length)}</p>
        <p className="mt-0.5 text-[13px] break-words">{strings.inventory.urgentNames(urgent.map((i) => i.name))}</p>
      </div>
      <Link to="/cook" className="flex-none rounded border-2 border-ink bg-white px-3 py-2.5 text-sm font-bold">
        {strings.inventory.seeIdeas}
      </Link>
    </div>
  )
}

type GroupRowProps = { urgencies: Urgency[]; items: Item[]; onConsumeSettled: (error: Error | null) => void }

function GroupRow({ urgencies, items, onConsumeSettled }: GroupRowProps) {
  const groups = urgencies
    .map((urgency) => ({ urgency, items: items.filter((i) => i.urgency === urgency) }))
    .filter((group) => group.items.length > 0)
  if (groups.length === 0) return null

  return (
    <div className="grid gap-[18px] lg:grid-cols-[repeat(auto-fill,minmax(280px,1fr))] lg:items-start lg:gap-7">
      {groups.map((group) => <UrgencyGroup key={group.urgency} {...group} onConsumeSettled={onConsumeSettled} />)}
    </div>
  )
}

type UrgencyGroupProps = { urgency: Urgency; items: Item[]; onConsumeSettled: (error: Error | null) => void }

function UrgencyGroup({ urgency, items, onConsumeSettled }: UrgencyGroupProps) {
  return (
    // min-w-0: on a narrow phone a long name or a confirm label shouldn't widen the group past the screen.
    <section className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center gap-2.5">
        <h2 className="font-display text-[28px] leading-none font-normal lg:text-[32px]">{strings.urgency[urgency]}</h2>
        <span className={`flex h-[26px] min-w-[26px] items-center justify-center rounded-full border-2 border-ink px-1.5 text-[13px] font-bold ${urgencyTone[urgency]}`}>
          {items.length}
        </span>
        <div className="flex-1 border-t-2 border-ink" />
      </div>
      <ul className={`${urgency === 'Expired' ? 'card-out' : 'card'} divide-y-2 divide-dashed divide-ink/25`}>
        {items.map((item) => <ItemRow key={item.id} item={item} onConsumeSettled={onConsumeSettled} />)}
      </ul>
    </section>
  )
}

function emptyMessage(search: string) {
  return search.trim() === '' ? strings.inventory.empty : strings.inventory.noResults(search)
}

type ItemRowProps = { item: Item; onConsumeSettled: (error: Error | null) => void }

function ItemRow({ item, onConsumeSettled }: ItemRowProps) {
  const queryClient = useQueryClient()
  const consume = useMutation({
    mutationFn: (outcome: ConsumeOutcome) => api.consume(item.id, outcome),
    // Also after a failure: a 409 means another tab or device already changed this item.
    onSettled: (_item, error) => {
      onConsumeSettled(error)
      queryClient.invalidateQueries()
    },
  })
  const Icon = locationIcon[item.location]

  return (
    <li className="flex items-center gap-2 py-3 pr-2.5 pl-3.5">
      <Link to={`/items/${item.id}`} className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[17px] font-bold break-words">{item.name}</span>
          <span className={`-rotate-2 rounded-[3px] border-[1.5px] border-ink px-2 py-0.5 text-xs font-bold ${urgencyTone[item.urgency]}`}>
            {expiryLabel(item)}
          </span>
        </span>
        <span className="flex items-center gap-1.5 text-[13px] text-muted">
          {item.quantity} {unitLabel(item.unit)}
          <span aria-hidden="true">·</span>
          <Icon size={14} />
          {strings.location[item.location]}
          {item.openedDate && ` · ${strings.inventory.opened}`}
        </span>
        {item.expiryEstimated && <span className="text-[13px] text-muted">{strings.inventory.estimated}</span>}
        <AdviceLine advice={item.advice} />
      </Link>
      <ConfirmButton className="icon-btn bg-later" armedClassName={armedRowButton} label={strings.inventory.markUsed(item.name)}
        confirmLabel={strings.confirm.eaten} disabled={consume.isPending} onConfirm={() => consume.mutate('Used')}>
        <KnifeAndForkIcon size={22} />
      </ConfirmButton>
      <ConfirmButton className="icon-btn" armedClassName={armedRowButton} label={strings.inventory.markTossed(item.name)}
        confirmLabel={strings.confirm.throwOut} disabled={consume.isPending} onConfirm={() => consume.mutate('Discarded')}>
        <TrashIcon />
      </ConfirmButton>
    </li>
  )
}

// Capped, so a long translation wraps onto two lines instead of squeezing out the food's name.
const armedRowButton = 'btn-confirm max-w-32 flex-none'

function expiryLabel(item: Item) {
  return item.advice === 'LookSmellTaste' ? strings.pastBestBefore(item.daysLeft) : strings.daysLeft(item.daysLeft)
}

function AdviceLine({ advice }: { advice: ExpiryAdvice }) {
  if (advice === 'None') return null
  const text = advice === 'LookSmellTaste' ? strings.inventory.lookSmellTaste : strings.inventory.checkPackage
  return <span className="text-[13px] leading-snug font-bold">{text}</span>
}
