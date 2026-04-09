import type { ExternalProcessRunner } from '@/contracts/ExternalProcessRunner';
import type { CatalogTest } from '@/models/CatalogTest';
import { FzfTestSelectionPrompt } from '@/services/FzfTestSelectionPrompt';

class FakeExternalProcessRunner implements ExternalProcessRunner {
  public capturedCommand: { executable: string; args: string[]; stdin?: string } | null = null;

  public constructor(
    private readonly result: { exitCode: number; stdout: string; stderr: string; failedToSpawn: boolean }
  ) {}

  public async run(command: { executable: string; args: string[]; stdin?: string }) {
    this.capturedCommand = command;

    return this.result;
  }
}

describe('FzfTestSelectionPrompt', () => {
  it('pipes all tests to fzf and returns selected ids', async () => {
    const tests: CatalogTest[] = [
      {
        id: 'a',
        filePath: 'tests/functional/a.spec.ts',
        suite: 'functional',
        groupName: 'Auth controller',
        testName: 'should authenticate',
        label: '',
      },
      {
        id: 'b',
        filePath: 'tests/functional/b.spec.ts',
        suite: 'functional',
        groupName: null,
        testName: 'should reject invalid credentials',
        label: '',
      },
    ];
    const processRunner = new FakeExternalProcessRunner({
      exitCode: 0,
      stdout: 'a\nb\n',
      stderr: '',
      failedToSpawn: false,
    });
    const prompt = new FzfTestSelectionPrompt(processRunner);

    const selectedIds = await prompt.selectTestIds(tests);

    expect(selectedIds).toEqual(['a', 'b']);
    expect(processRunner.capturedCommand).toMatchObject({
      executable: 'fzf',
      args: expect.arrayContaining(['--multi', '--accept-nth', '2']),
    });
    expect(processRunner.capturedCommand?.stdin).toContain('  Auth controller      should authenticate\ta');
    expect(processRunner.capturedCommand?.stdin).toContain('  Sem grupo      should reject invalid credentials\tb');
  });

  it('returns empty selection when fzf is cancelled', async () => {
    const processRunner = new FakeExternalProcessRunner({
      exitCode: 130,
      stdout: '',
      stderr: '',
      failedToSpawn: false,
    });
    const prompt = new FzfTestSelectionPrompt(processRunner);

    expect(await prompt.selectTestIds([])).toEqual([]);
  });
});
