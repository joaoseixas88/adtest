import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { TestFile } from '@/models/TestFile';
import { JapaStaticTestParser } from '@/services/JapaStaticTestParser';

describe('JapaStaticTestParser', () => {
  it('extracts group names and test names from a Japa test file', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'cli-test-adonis-parser-'));

    try {
      const filePath = 'tests/functional/auth/auth-controller.spec.ts';
      const absoluteFilePath = join(projectRoot, filePath);

      await mkdir(join(projectRoot, 'tests/functional/auth'), { recursive: true });
      await writeFile(
        absoluteFilePath,
        [
          "import { test } from '@japa/runner'",
          '',
          "test.group('Auth controller', () => {",
          "  test('should authenticate', async () => {})",
          "  test('should reject invalid credentials', async () => {})",
          '})',
        ].join('\n')
      );

      const parser = new JapaStaticTestParser();
      const testFile: TestFile = {
        filePath,
        suite: 'functional',
      };

      const parsedFile = await parser.parse(projectRoot, testFile);

      expect(parsedFile).toEqual({
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groups: [
          {
            name: 'Auth controller',
            tests: [
              { name: 'should authenticate' },
              { name: 'should reject invalid credentials' },
            ],
          },
        ],
        ungroupedTests: [],
      });
    } finally {
      await rm(projectRoot, { recursive: true, force: true });
    }
  });

  it('extracts tests from multiple groups in the same file', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'cli-test-adonis-parser-'));

    try {
      const filePath = 'tests/functional/auth/multiple-groups.spec.ts';
      const absoluteFilePath = join(projectRoot, filePath);

      await mkdir(join(projectRoot, 'tests/functional/auth'), { recursive: true });
      await writeFile(
        absoluteFilePath,
        [
          "import { test } from '@japa/runner'",
          '',
          "test.group('Auth controller', () => {",
          "  test('should authenticate', async () => {})",
          '})',
          '',
          "test.group('Session controller', () => {",
          "  test('should revoke session', async () => {})",
          "  test('should return active sessions', async () => {})",
          '})',
        ].join('\n')
      );

      const parser = new JapaStaticTestParser();
      const testFile: TestFile = {
        filePath,
        suite: 'functional',
      };

      const parsedFile = await parser.parse(projectRoot, testFile);

      expect(parsedFile.groups).toEqual([
        {
          name: 'Auth controller',
          tests: [{ name: 'should authenticate' }],
        },
        {
          name: 'Session controller',
          tests: [
            { name: 'should revoke session' },
            { name: 'should return active sessions' },
          ],
        },
      ]);
    } finally {
      await rm(projectRoot, { recursive: true, force: true });
    }
  });

  it('extracts tests outside groups into ungrouped tests', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'cli-test-adonis-parser-'));

    try {
      const filePath = 'tests/functional/auth/ungrouped-tests.spec.ts';
      const absoluteFilePath = join(projectRoot, filePath);

      await mkdir(join(projectRoot, 'tests/functional/auth'), { recursive: true });
      await writeFile(
        absoluteFilePath,
        [
          "import { test } from '@japa/runner'",
          '',
          "test('should authenticate without group', async () => {})",
          '',
          "test.group('Auth controller', () => {",
          "  test('should authenticate with group', async () => {})",
          '})',
        ].join('\n')
      );

      const parser = new JapaStaticTestParser();
      const testFile: TestFile = {
        filePath,
        suite: 'functional',
      };

      const parsedFile = await parser.parse(projectRoot, testFile);

      expect(parsedFile.groups).toEqual([
        {
          name: 'Auth controller',
          tests: [{ name: 'should authenticate with group' }],
        },
      ]);
      expect(parsedFile.ungroupedTests).toEqual([
        { name: 'should authenticate without group' },
      ]);
    } finally {
      await rm(projectRoot, { recursive: true, force: true });
    }
  });

  it('ignores Japa variants outside the supported scope without breaking parsing', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'cli-test-adonis-parser-'));

    try {
      const filePath = 'tests/functional/auth/unsupported-variants.spec.ts';
      const absoluteFilePath = join(projectRoot, filePath);

      await mkdir(join(projectRoot, 'tests/functional/auth'), { recursive: true });
      await writeFile(
        absoluteFilePath,
        [
          "import { test } from '@japa/runner'",
          '',
          "test.only('should be ignored', async () => {})",
          "test.skip('should also be ignored', async () => {})",
          '',
          "test.group('Tapped group', () => {",
          "  test('should be ignored because group.tap is out of scope', async () => {})",
          '}).tap(() => {})',
          '',
          "test.group('Supported group', () => {",
          "  test('should still parse supported tests', async () => {})",
          '})',
          '',
          "test('should still parse supported ungrouped test', async () => {})",
        ].join('\n')
      );

      const parser = new JapaStaticTestParser();
      const testFile: TestFile = {
        filePath,
        suite: 'functional',
      };

      const parsedFile = await parser.parse(projectRoot, testFile);

      expect(parsedFile.groups).toEqual([
        {
          name: 'Supported group',
          tests: [{ name: 'should still parse supported tests' }],
        },
      ]);
      expect(parsedFile.ungroupedTests).toEqual([
        { name: 'should still parse supported ungrouped test' },
      ]);
    } finally {
      await rm(projectRoot, { recursive: true, force: true });
    }
  });
});
