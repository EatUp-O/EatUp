import { describe, expect, it } from 'vitest'
import { flowWalkPage, type WalkShot } from './flow-walk-page'

const shot = (overrides: Partial<WalkShot>): WalkShot => ({
  test: 'the main loop', line: 28, project: 'phone', step: 'kitchen', file: 'phone/0028-01-kitchen.png', ...overrides,
})

describe('flowWalkPage', () => {
  it('shows the phone and desktop screenshots of a step side by side under its name', () => {
    const page = flowWalkPage([
      shot({ step: 'add-milk', file: 'phone/0028-02-add-milk.png' }),
      shot({ project: 'desktop', step: 'add-milk', file: 'desktop/0028-02-add-milk.png' }),
    ])

    const step = page.slice(page.indexOf('add milk'))
    expect(step.indexOf('src="phone/0028-02-add-milk.png"')).toBeGreaterThan(0)
    expect(step.indexOf('src="desktop/0028-02-add-milk.png"')).toBeGreaterThan(step.indexOf('src="phone/0028-02-add-milk.png"'))
  })

  it('orders the tests as they stand in the walk file, not as they finished', () => {
    const page = flowWalkPage([shot({ test: 'later in the file', line: 120 }), shot({ test: 'first in the file', line: 10 })])

    expect(page.indexOf('first in the file')).toBeLessThan(page.indexOf('later in the file'))
  })

  it('keeps the steps of a test in the order they were taken', () => {
    const page = flowWalkPage([shot({ step: 'kitchen' }), shot({ step: 'cook-now' }), shot({ project: 'desktop', step: 'kitchen' })])

    expect(page.indexOf('>kitchen<')).toBeLessThan(page.indexOf('>cook now<'))
  })

  it('says when a size has no screenshot, so a step that failed on one size still shows', () => {
    const page = flowWalkPage([shot({ step: 'groups' })])

    expect(page).toContain('No desktop screenshot')
    expect(page).not.toContain('No phone screenshot')
  })

  it('escapes names, so a test title cannot break the page', () => {
    const page = flowWalkPage([shot({ test: 'the "eating soon" banner <b>' })])

    expect(page).toContain('the &quot;eating soon&quot; banner &lt;b&gt;')
  })

  it('says so when the walk took no screenshots', () => {
    expect(flowWalkPage([])).toContain('No screenshots')
  })
})
