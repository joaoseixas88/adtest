import type { CatalogTest } from '@/models/CatalogTest';
import { AceCommandBuilder } from '@/services/AceCommandBuilder';

describe('AceCommandBuilder', () => {
  it('builds a single command with all selected tests', () => {
    const selectedTests: CatalogTest[] = [
      {
        id: '1',
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groupName: 'Auth controller',
        testName: 'should authenticate',
        label: 'functional / Auth controller / should authenticate',
      },
      {
        id: '2',
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groupName: 'Auth controller',
        testName: 'should reject invalid credentials',
        label: 'functional / Auth controller / should reject invalid credentials',
      },
      {
        id: '3',
        filePath: 'tests/unit/helpers/string.test.ts',
        suite: 'unit',
        groupName: null,
        testName: 'should trim strings',
        label: 'unit / Sem grupo / should trim strings',
      },
    ];

    const builder = new AceCommandBuilder();

    const commands = builder.build(selectedTests);

    expect(commands).toEqual([
      {
        suite: 'all',
        executable: 'node',
        args: [
          'ace',
          'test',
          '--tests=should authenticate',
          '--tests=should reject invalid credentials',
          '--tests=should trim strings',
        ],
        displayCommand:
          'node ace test --tests="should authenticate" --tests="should reject invalid credentials" --tests="should trim strings"',
        multilineDisplayCommand: [
          'node ace test',
          '  --tests="should authenticate"',
          '  --tests="should reject invalid credentials"',
          '  --tests="should trim strings"',
        ].join(' \\\n'),
      },
    ]);
  });
});
