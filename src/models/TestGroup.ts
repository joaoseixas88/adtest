import type { TestCase } from '@/models/TestCase';

export interface TestGroup {
  name: string;
  tests: TestCase[];
}
