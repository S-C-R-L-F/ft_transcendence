// src/tests/Playwright/Resultat/colored-reporter.ts
import * as fs from 'fs';
import * as path from 'path';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

export default class ColoredTextFileReporter implements Reporter {
  private logs: string[] = [];

  onTestEnd(test: TestCase, result: TestResult) {
    const status = result.status === 'passed' 
      ? '\x1b[32m✔ PASSED\x1b[0m' 
      : '\x1b[31m✘ FAILED\x1b[0m';
      
    const logLine = `${status} - ${test.title} (${result.duration}ms)`;
    this.logs.push(logLine);

    if (result.error) {
      this.logs.push(`   \x1b[33mMessage d'erreur : ${result.error.message}\x1b[0m`);
    }
  }

  onEnd(result: { status: string }) {
    const dir = path.resolve('./src/tests/Playwright/Resultat');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const reportContent = [
      `=== RAPPORT D'EXÉCUTION PLAYWRIGHT ===`,
      `Statut global : ${result.status}`,
      ...this.logs,
      `======================================`
    ].join('\n');

    fs.writeFileSync(path.join(dir, 'resultat.txt'), reportContent, 'utf-8');
  }
}