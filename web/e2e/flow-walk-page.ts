import { stripVTControlCharacters } from 'node:util'

/** One screenshot from the flow walk; `file` is relative to the walk's output folder. */
export type WalkShot = { test: string; line: number; project: string; step: string; file: string }
/** A test that failed at one size: the step it failed in, its error and, when Playwright took one, the screen at that moment. */
export type WalkFailure = { test: string; line: number; project: string; step: string; message: string; file?: string }

/** How the whole walk ended, as Playwright reports it. */
export type RunStatus = 'passed' | 'failed' | 'timedout' | 'interrupted'

export const screenshotAnnotation = 'flow-walk-screenshot'
const sizes = ['phone', 'desktop'] as const

type Step = { name: string; files: Map<string, string> }
type WalkTest = { title: string; line: number; steps: Map<string, Step>; failures: WalkFailure[] }

/** A page that opens from disk and shows every step's phone and desktop screenshots side by side, and every failure. */
export function flowWalkPage(shots: WalkShot[], failures: WalkFailure[] = [], runStatus: RunStatus = 'passed'): string {
  const tests = groupByTest(shots, failures)
  const body = tests.length === 0 ? '<p>No screenshots: the walk took none.</p>' : tests.map(testSection).join('\n')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>EatUp flow walk</title>
<style>
  body { margin: 0 auto; max-width: 1400px; padding: 16px; font-family: system-ui, sans-serif; background: #f7f4ff; color: #1f1b2e; }
  h2 { margin-top: 40px; border-bottom: 2px solid #c9bdf2; }
  .sizes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2.5fr); gap: 16px; align-items: start; }
  figure { margin: 0; }
  img { width: 100%; border: 1px solid #c9bdf2; background: #fff; }
  figcaption, .missing { color: #5b5675; }
  .passed { color: #1b6e3a; font-weight: 600; }
  .failed, .failure h3 { color: #b3261e; font-weight: 600; }
  .failure { border-left: 4px solid #b3261e; padding-left: 12px; }
  pre { white-space: pre-wrap; background: #fff; padding: 8px; border: 1px solid #e6b8b5; }
  .failure img { max-width: 900px; }
</style>
</head>
<body>
<h1>EatUp flow walk</h1>
${summary(shots, failures, runStatus)}
${body}
</body>
</html>
`
}

// A green line only for a walk that ran to the end, took screenshots and had no failure.
function summary(shots: WalkShot[], failures: WalkFailure[], runStatus: RunStatus): string {
  const failedSteps = new Set(failures.map((failure) => `${failure.test} › ${failure.step}`)).size
  if (failedSteps > 0) return `<p class="failed">${failedSteps === 1 ? '1 step failed' : `${failedSteps} steps failed`}: see the red parts below.</p>`
  if (runStatus !== 'passed') return `<p class="failed">The walk stopped early (${runStatus}), so not everything was checked.</p>`
  if (shots.length === 0) return '<p class="failed">No steps ran, so nothing was checked.</p>'
  return '<p class="passed">Every step passed on phone and desktop.</p>'
}

function groupByTest(shots: WalkShot[], failures: WalkFailure[]): WalkTest[] {
  const tests = new Map<string, WalkTest>()
  const walkTest = (title: string, line: number) => {
    const found = tests.get(title) ?? { title, line, steps: new Map<string, Step>(), failures: [] }
    tests.set(title, found)
    return found
  }
  for (const shot of shots) {
    const steps = walkTest(shot.test, shot.line).steps
    const step = steps.get(shot.step) ?? { name: shot.step, files: new Map<string, string>() }
    step.files.set(shot.project, shot.file)
    steps.set(shot.step, step)
  }
  for (const failure of failures) walkTest(failure.test, failure.line).failures.push(failure)
  return [...tests.values()].sort((a, b) => a.line - b.line)
}

function testSection(walkTest: WalkTest): string {
  const steps = [...walkTest.steps.values()].map(stepSection)
  const failures = walkTest.failures.map(failureSection)
  return `<section>\n<h2>${escapeHtml(walkTest.title)}</h2>\n${[...steps, ...failures].join('\n')}\n</section>`
}

function stepSection(step: Step): string {
  const figures = sizes.map((size) => figure(size, step.files.get(size))).join('\n')
  return `<h3>${escapeHtml(step.name.replaceAll('-', ' '))}</h3>\n<div class="sizes">\n${figures}\n</div>`
}

function failureSection(failure: WalkFailure): string {
  const screen = failure.file ? figure(failure.project, failure.file) : ''
  return `<div class="failure">
<h3>✗ Failed on ${escapeHtml(failure.project)}: ${escapeHtml(failure.step)}</h3>
<pre>${escapeHtml(stripVTControlCharacters(failure.message))}</pre>
${screen}
</div>`
}

function figure(size: string, file: string | undefined): string {
  if (!file) return `<p class="missing">No ${size} screenshot</p>`
  return `<figure><img src="${escapeHtml(encodeURI(file))}" alt="${size}" loading="lazy"><figcaption>${size}</figcaption></figure>`
}


function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}
