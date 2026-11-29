import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { FullConfig, Reporter, TestCase, TestResult } from '@playwright/test/reporter'
import { flowWalkPage, screenshotAnnotation, type WalkShot } from './flow-walk-page'

/** Writes flow-walk-results/index.html after every walk, also when a step failed, from the screenshots the steps took. */
export default class FlowWalkReporter implements Reporter {
  private outputDir = ''
  private readonly shots: WalkShot[] = []

  onBegin(config: FullConfig) {
    this.outputDir = config.projects[0]?.outputDir ?? ''
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const project = test.parent.project()?.name ?? ''
    for (const annotation of result.annotations) {
      if (annotation.type !== screenshotAnnotation || !annotation.description) continue
      const { step, file } = JSON.parse(annotation.description) as Pick<WalkShot, 'step' | 'file'>
      this.shots.push({ test: test.title, line: test.location.line, project, step, file })
    }
  }

  onEnd() {
    if (!this.outputDir) return
    writeFileSync(join(this.outputDir, 'index.html'), flowWalkPage(this.shots))
  }
}
