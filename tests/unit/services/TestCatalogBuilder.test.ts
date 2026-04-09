import type { ParsedTestFile } from '@/models/ParsedTestFile';
import { TestCatalogBuilder } from '@/services/TestCatalogBuilder';

describe('TestCatalogBuilder', () => {
  it('builds file and test labels from parsed test files', () => {
    const parsedFiles: ParsedTestFile[] = [
      {
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groups: [
          {
            name: 'Auth controller',
            tests: [{ name: 'should authenticate' }],
          },
        ],
        ungroupedTests: [{ name: 'should authenticate without group' }],
      },
      {
        filePath: 'tests/unit/helpers/string.test.ts',
        suite: 'unit',
        groups: [],
        ungroupedTests: [{ name: 'should trim strings' }],
      },
    ];

    const builder = new TestCatalogBuilder();

    const catalog = builder.build(parsedFiles);

    expect(catalog.files).toEqual([
      {
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        testCount: 2,
        label: 'functional / tests/functional/auth/auth-controller.spec.ts',
      },
      {
        filePath: 'tests/unit/helpers/string.test.ts',
        suite: 'unit',
        testCount: 1,
        label: 'unit / tests/unit/helpers/string.test.ts',
      },
    ]);

    expect(catalog.tests).toEqual([
      {
        id: 'tests/functional/auth/auth-controller.spec.ts::Auth controller::should authenticate',
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groupName: 'Auth controller',
        testName: 'should authenticate',
        label: 'functional / Auth controller / should authenticate',
      },
      {
        id: 'tests/functional/auth/auth-controller.spec.ts::::should authenticate without group',
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groupName: null,
        testName: 'should authenticate without group',
        label: 'functional / Sem grupo / should authenticate without group',
      },
      {
        id: 'tests/unit/helpers/string.test.ts::::should trim strings',
        filePath: 'tests/unit/helpers/string.test.ts',
        suite: 'unit',
        groupName: null,
        testName: 'should trim strings',
        label: 'unit / Sem grupo / should trim strings',
      },
    ]);
  });

  it('ignores parsed files without supported tests', () => {
    const parsedFiles: ParsedTestFile[] = [
      {
        filePath: 'tests/functional/empty.spec.ts',
        suite: 'functional',
        groups: [],
        ungroupedTests: [],
      },
    ];

    const builder = new TestCatalogBuilder();

    expect(builder.build(parsedFiles)).toEqual({ files: [], tests: [] });
  });
});
