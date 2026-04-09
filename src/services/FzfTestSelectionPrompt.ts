import type { ExternalProcessRunner } from '@/contracts/ExternalProcessRunner';
import type { TestSelectionPrompt } from '@/contracts/TestSelectionPrompt';
import type { CatalogTest } from '@/models/CatalogTest';
import { ExternalSelectionEntryBuilder } from '@/services/ExternalSelectionEntryBuilder';
import { NodeExternalProcessRunner } from '@/services/NodeExternalProcessRunner';

export class FzfTestSelectionPrompt implements TestSelectionPrompt {
  public constructor(
    private readonly processRunner: ExternalProcessRunner = new NodeExternalProcessRunner(),
    private readonly entryBuilder: ExternalSelectionEntryBuilder = new ExternalSelectionEntryBuilder()
  ) {}

  public async selectTestIds(tests: CatalogTest[]): Promise<string[]> {
    const entries = this.entryBuilder.build(tests);
    const input = entries.map((entry) => `${entry.display}\t${entry.id}`).join('\n');
    const result = await this.processRunner.run({
      executable: 'fzf',
      args: [
        '--multi',
        '--delimiter',
        '\t',
        '--with-nth',
        '1',
        '--accept-nth',
        '2',
        '--bind',
        'ctrl-j:down,ctrl-k:up,tab:toggle',
        '--header',
        'Digite para filtrar. Tab marca, Ctrl+J/Ctrl+K navegam e Enter confirma.',
      ],
      stdin: input,
    });

    if (result.failedToSpawn) {
      throw new Error('Não foi possível executar o `fzf`. Verifique se ele está instalado.');
    }

    if (result.exitCode !== 0 || result.stdout.trim() === '') {
      return [];
    }

    return result.stdout
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }
}
