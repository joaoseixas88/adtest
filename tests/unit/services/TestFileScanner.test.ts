import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { TestFileScanner } from '@/services/TestFileScanner';

describe('TestFileScanner', () => {
  it('finds Adonis test files inside tests directory and identifies their suite', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'cli-test-adonis-'));

    try {
      await mkdir(join(projectRoot, 'tests/functional/auth'), { recursive: true });
      await mkdir(join(projectRoot, 'tests/unit/helpers'), { recursive: true });
      await mkdir(join(projectRoot, 'src/ignored'), { recursive: true });

      await writeFile(
        join(projectRoot, 'tests/functional/auth/auth-controller.spec.ts'),
        'test file'
      );
      await writeFile(
        join(projectRoot, 'tests/unit/helpers/string.test.ts'),
        'test file'
      );
      await writeFile(join(projectRoot, 'src/ignored/not-a-test.spec.ts'), 'ignored');

      const scanner = new TestFileScanner();

      const files = await scanner.scan(projectRoot);

      expect(files).toHaveLength(2);
      expect(files).toEqual(
        expect.arrayContaining([
          {
            filePath: 'tests/functional/auth/auth-controller.spec.ts',
            suite: 'functional',
          },
          {
            filePath: 'tests/unit/helpers/string.test.ts',
            suite: 'unit',
          },
        ])
      );
    } finally {
      await rm(projectRoot, { recursive: true, force: true });
    }
  });
});
