import { describe, expect, it } from 'vitest'
import { flowWalkPage, type WalkFailure, type WalkShot } from './flow-walk-page'
import { failedStep } from './flow-walk-reporter'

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

  it('says at the top that every step passed when nothing failed', () => {
    expect(flowWalkPage([shot({})])).toContain('Every step passed on phone and desktop')
  })

  it('shows a failed step with its size, error and screen, and says at the top that the walk failed', () => {
    const page = flowWalkPage([shot({ step: 'kitchen' })], [failure({})])

    expect(page).not.toContain('Every step passed')
    expect(page).toContain('1 step failed')
    const failed = page.slice(page.indexOf('Failed on desktop: the kitchen shows every urgency group'))
    expect(failed).toContain('Expected: visible')
    expect(failed).toContain('src="desktop/failure.png"')
  })

  it('counts a step that failed on both sizes once', () => {
    const page = flowWalkPage([], [failure({ project: 'phone' }), failure({ project: 'desktop' })], 'failed')

    expect(page).toContain('1 step failed')
    expect(page).not.toContain('2 steps failed')
  })

  it('never says every step passed when no step ran', () => {
    const page = flowWalkPage([], [], 'passed')

    expect(page).not.toContain('Every step passed')
    expect(page).toContain('No steps ran, so nothing was checked')
  })

  it('says the walk stopped early when it ended before every test ran, even without a failed step', () => {
    for (const status of ['interrupted', 'timedout', 'failed'] as const) {
      const page = flowWalkPage([shot({})], [], status)

      expect(page).not.toContain('Every step passed')
      expect(page).toContain('The walk stopped early')
    }
  })

  it('shows a test whose only step failed, so a failure never disappears from the page', () => {
    const page = flowWalkPage([], [failure({ test: 'a new test', line: 5 })])

    expect(page).toContain('a new test')
    expect(page).not.toContain('No screenshots')
  })

  it('shows the error as plain text, without terminal colour codes', () => {
    const page = flowWalkPage([], [failure({ message: '\u001b[31mExpected: visible\u001b[39m' })])

    expect(page).toContain('Expected: visible')
    expect(page).not.toContain('[31m')
  })
})

function failure(overrides: Partial<WalkFailure>): WalkFailure {
  return {
    test: 'the main loop', line: 28, project: 'desktop', step: 'the kitchen shows every urgency group',
    message: 'Expected: visible', file: 'desktop/failure.png', ...overrides,
  }
}

describe('failedStep', () => {
  const step = (title: string, error: unknown, steps: Parameters<typeof failedStep>[0] = []) => ({ title, category: 'test.step', error, steps })

  it('names the innermost test step that failed', () => {
    const steps = [step('opens the kitchen', undefined), step('adds milk', new Error('x'), [step('saves it', new Error('x'))])]

    expect(failedStep(steps)).toBe('saves it')
  })

  it('ignores the failing expect inside a step and names the step', () => {
    const steps = [step('adds milk', new Error('x'), [{ title: 'expect.toBeVisible', category: 'expect', error: new Error('x'), steps: [] }])]

    expect(failedStep(steps)).toBe('adds milk')
  })

  it('says the failure came before the first step when no step failed', () => {
    expect(failedStep([step('opens the kitchen', undefined)])).toBe('before the first step')
  })
})
