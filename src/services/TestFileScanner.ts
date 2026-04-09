import fg from 'fast-glob';
import { relative, sep } from 'node:path';

import type { TestFile } from '@/models/TestFile';

export class TestFileScanner {
  public async scan(projectRoot: string): Promise<TestFile[]> {
    const matchedFilePaths = await fg(['tests/**/*.spec.ts', 'tests/**/*.test.ts'], {
      cwd: projectRoot,
      onlyFiles: true,
      dot: false,
    });

    return matchedFilePaths
      .map((filePath) => this.createTestFile(filePath, projectRoot))
      .sort((left, right) => left.filePath.localeCompare(right.filePath));
  }

  private createTestFile(filePath: string, projectRoot: string): TestFile {
    const normalizedFilePath = this.normalizeFilePath(filePath, projectRoot);

    return {
      filePath: normalizedFilePath,
      suite: this.extractSuite(normalizedFilePath),
    };
  }

  private normalizeFilePath(filePath: string, projectRoot: string): string {
    const relativePath = relative(projectRoot, filePath);

    if (relativePath && !relativePath.startsWith('..')) {
      return this.toPosixPath(relativePath);
    }

    return this.toPosixPath(filePath);
  }

  private extractSuite(filePath: string): string {
    const [, suite = 'unknown'] = filePath.split('/');

    return suite;
  }

  private toPosixPath(filePath: string): string {
    return filePath.split(sep).join('/');
  }
}
