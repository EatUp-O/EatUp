/** One screenshot from the flow walk; `file` is relative to the walk's output folder. */
export type WalkShot = { test: string; line: number; project: string; step: string; file: string }

export const screenshotAnnotation = 'flow-walk-screenshot'
const sizes = ['phone', 'desktop'] as const

type Step = { name: string; files: Map<string, string> }
type WalkTest = { title: string; line: number; steps: Map<string, Step> }

/** A page that opens from disk and shows every step's phone and desktop screenshots side by side. */
export function flowWalkPage(shots: WalkShot[]): string {
  const tests = groupByTest(shots)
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
</style>
</head>
<body>
<h1>EatUp flow walk</h1>
${body}
</body>
</html>
`
}

function groupByTest(shots: WalkShot[]): WalkTest[] {
  const tests = new Map<string, WalkTest>()
  for (const shot of shots) {
    const walkTest = tests.get(shot.test) ?? { title: shot.test, line: shot.line, steps: new Map<string, Step>() }
    const step = walkTest.steps.get(shot.step) ?? { name: shot.step, files: new Map<string, string>() }
    step.files.set(shot.project, shot.file)
    walkTest.steps.set(shot.step, step)
    tests.set(shot.test, walkTest)
  }
  return [...tests.values()].sort((a, b) => a.line - b.line)
}

function testSection(walkTest: WalkTest): string {
  const steps = [...walkTest.steps.values()].map(stepSection).join('\n')
  return `<section>\n<h2>${escapeHtml(walkTest.title)}</h2>\n${steps}\n</section>`
}

function stepSection(step: Step): string {
  const figures = sizes.map((size) => figure(size, step.files.get(size))).join('\n')
  return `<h3>${escapeHtml(step.name.replaceAll('-', ' '))}</h3>\n<div class="sizes">\n${figures}\n</div>`
}

function figure(size: string, file: string | undefined): string {
  if (!file) return `<p class="missing">No ${size} screenshot</p>`
  return `<figure><img src="${escapeHtml(encodeURI(file))}" alt="${size}" loading="lazy"><figcaption>${size}</figcaption></figure>`
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}
