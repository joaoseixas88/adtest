import type { CliOptions, SelectionEngine } from '@/models/CliOptions';

export class CliOptionsParser {
  public parse(argv: string[]): CliOptions {
    const textOutputOnly = argv.includes('-t') || argv.includes('--text-output');
    const copyToClipboard = argv.includes('-c') || argv.includes('--copy');
    const loadLast = this.parseLoadLast(argv);
    const historyOnly = argv.includes('-h') || argv.includes('--history');
    const engineIndex = argv.findIndex((argument) => argument === '-e' || argument === '--engine');

    if (loadLast && historyOnly) {
      throw new Error('Use apenas um entre `-l last` e `-h`.');
    }

    if (engineIndex === -1) {
      return { engine: 'fzf', textOutputOnly, copyToClipboard, loadLast, historyOnly };
    }

    const engine = argv[engineIndex + 1];

    if (!this.isSelectionEngine(engine)) {
      throw new Error('Motor de seleção inválido. Use `fzf` ou `enquirer`.');
    }

    return { engine, textOutputOnly, copyToClipboard, loadLast, historyOnly };
  }

  private isSelectionEngine(value: string | undefined): value is SelectionEngine {
    return value === 'enquirer' || value === 'fzf';
  }

  private parseLoadLast(argv: string[]): boolean {
    if (argv.length === 1 && argv[0] === 'last') {
      return true;
    }

    const loadIndex = argv.findIndex((argument) => argument === '-l' || argument === '--load');

    if (loadIndex === -1) {
      return false;
    }

    const loadValue = argv[loadIndex + 1];

    if (loadValue === undefined || loadValue.startsWith('-')) {
      return true;
    }

    if (loadValue !== 'last') {
      throw new Error('Valor inválido para `-l/--load`. Use `last`.');
    }

    return true;
  }
}
