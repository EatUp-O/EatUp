import { mkdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter'
import { flowWalkPage, screenshotAnnotation, type WalkFailure, type WalkShot } from './flow-walk-page'

type ReportedStep = { title: string; category: string; error?: unknown; steps: ReportedStep[] }
type Where = Pick<WalkShot, 'test' | 'line' | 'project'>

/** Writes flow-walk-results/index.html after every walk, from the screenshots the steps took and the steps that failed. */
export default class FlowWalkReporter implements Reporter {
  private outputDir = ''
  private readonly shots: WalkShot[] = []
  private readonly failures: WalkFailure[] = []

  onBegin(config: FullConfig) {
    this.outputDir = config.projects[0]?.outputDir ?? ''
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const where = { test: test.title, line: test.location.line, project: test.parent.project()?.name ?? '' }
    this.shots.push(...screenshotsOf(result).map((shot) => ({ ...where, ...shot })))
    if (result.status !== 'passed' && result.status !== 'skipped') this.failures.push(this.failureOf(where, result))
  }

  onEnd(result: FullResult) {
    if (!this.outputDir) return
    // A walk that ran no test never creates the folder.
    mkdirSync(this.outputDir, { recursive: true })
    writeFileSync(join(this.outputDir, 'index.html'), flowWalkPage(this.shots, this.failures, result.status))
  }

  private failureOf(where: Where, result: TestResult): WalkFailure {
    const screen = result.attachments.find((attachment) => attachment.name === 'screenshot' && attachment.path)?.path
    return {
      ...where,
      step: failedStep(result.steps),
      message: result.error?.message ?? `The test ended as ${result.status}.`,
      file: screen && relative(this.outputDir, screen).split(sep).join('/'),
    }
  }
}

function screenshotsOf(result: TestResult): Pick<WalkShot, 'step' | 'file'>[] {
  return result.annotations
    .filter((annotation) => annotation.type === screenshotAnnotation && annotation.description)
    .map((annotation) => JSON.parse(annotation.description ?? '') as Pick<WalkShot, 'step' | 'file'>)
}

const noStep = 'before the first step'

/** The innermost `test.step` that failed, since that name tells the user what they were doing. */
export function failedStep(steps: ReportedStep[]): string {
  for (const step of steps) {
    if (step.category !== 'test.step' || !step.error) continue
    const inner = failedStep(step.steps)
    return inner === noStep ? step.title : inner
  }
  return noStep
}
