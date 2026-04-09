import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { GeneratedCommand } from '@/models/GeneratedCommand';
import { JsonRecentCommandHistoryRepository } from '@/services/JsonRecentCommandHistoryRepository';

function createCommand(testName: string): GeneratedCommand[] {
  return [
    {
      suite: 'all',
      executable: 'node',
      args: ['ace', 'test', `--tests=${testName}`],
      displayCommand: `node ace test --tests="${testName}"`,
      multilineDisplayCommand: ['node ace test', `  --tests="${testName}"`].join(' \\\n'),
    },
  ];
}

describe('JsonRecentCommandHistoryRepository', () => {
  it('stores up to fifty recent command sets per project and keeps the latest first', async () => {
    const tempDirectory = await mkdtemp(join(tmpdir(), 'adtest-history-'));
    const repository = new JsonRecentCommandHistoryRepository(join(tempDirectory, 'history.json'));

    try {
      for (let index = 1; index <= 51; index += 1) {
        await repository.save('/project-a', createCommand(`test ${index}`));
      }

      const commands = await repository.list('/project-a');

      expect(commands).toHaveLength(50);
      expect(commands[0][0].args).toEqual(['ace', 'test', '--tests=test 51']);
      expect(commands[49][0].args).toEqual(['ace', 'test', '--tests=test 2']);
    } finally {
      await rm(tempDirectory, { recursive: true, force: true });
    }
  });

  it('returns the latest command set for the requested project only', async () => {
    const tempDirectory = await mkdtemp(join(tmpdir(), 'adtest-history-'));
    const repository = new JsonRecentCommandHistoryRepository(join(tempDirectory, 'history.json'));

    try {
      await repository.save('/project-a', createCommand('test a'));
      await repository.save('/project-b', createCommand('test b'));

      const lastProjectA = await repository.getLast('/project-a');
      const lastProjectB = await repository.getLast('/project-b');

      expect(lastProjectA?.[0].args).toEqual(['ace', 'test', '--tests=test a']);
      expect(lastProjectB?.[0].args).toEqual(['ace', 'test', '--tests=test b']);
    } finally {
      await rm(tempDirectory, { recursive: true, force: true });
    }
  });
});
