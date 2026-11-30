import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, type ItemInput } from './api'
import type { components } from './api-schema'
import { setLanguage } from './strings'

function respondWith(status: number, problem: unknown) {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(problem), { status })))
}

describe('API errors', () => {
  afterEach(() => {
    setLanguage('English')
    vi.unstubAllGlobals()
  })

  it('translate validation errors by field', async () => {
    setLanguage('Norwegian')
    respondWith(400, { title: 'One or more validation errors occurred.', errors: { name: ['Name is required.'] } })
    await expect(api.createItem({ name: '' } as ItemInput)).rejects.toThrow('Navn må fylles ut.')
  })

  it('translate other errors by status instead of showing the English title', async () => {
    setLanguage('Finnish')
    respondWith(502, { title: "Couldn't reach Open Food Facts. Fill in the details yourself." })
    await expect(api.product('12345678')).rejects.toThrow('Tuotetietokantaan ei saatu yhteyttä. Täytä tiedot itse.')
  })

  it('explain a conflict instead of showing its status code', async () => {
    setLanguage('Norwegian')
    respondWith(409, { title: 'Conflict', detail: 'This item is already used.' })
    await expect(api.consume(1, 'Used')).rejects.toThrow('Dette ble endret et annet sted.')
  })

  it('fall back to the status code for anything unknown', async () => {
    setLanguage('Finnish')
    respondWith(500, { title: 'Internal Server Error' })
    await expect(api.items()).rejects.toThrow('Pyyntö epäonnistui (500)')
  })
})

describe('API writes', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('send the X-EatUp header the backend requires', async () => {
    const fetchSpy = vi.fn<(request: Request) => Promise<Response>>(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchSpy)
    await api.deleteItem(1)
    expect(fetchSpy).toHaveBeenCalledOnce()
    expect(fetchSpy.mock.lastCall?.[0].headers.get('X-EatUp')).toBe('1')
  })
})

describe('API contract', () => {
  it('lets a planned meal leave out the fast-food mark, as the API does', () => {
    // The type is the test: tsc fails when the generated contract makes the optional mark required.
    const soup: components['schemas']['PlannedMealInput'] = { date: '2026-12-01', slot: 'Lunch', freeText: 'Soup' }
    expect(soup).not.toHaveProperty('fastFood')
  })
})
