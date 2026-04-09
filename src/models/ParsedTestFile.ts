import type { TestGroup } from '@/models/TestGroup';
import type { TestCase } from '@/models/TestCase';

export interface ParsedTestFile {
  filePath: string;
  suite: string;
  groups: TestGroup[];
  ungroupedTests: TestCase[];
}
