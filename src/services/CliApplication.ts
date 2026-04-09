import type { CommandRunner } from '@/contracts/CommandRunner';
import type { OutputWriter } from '@/contracts/OutputWriter';
import type { TestSelectionPrompt } from '@/contracts/TestSelectionPrompt';
import type { ParsedTestFile } from '@/models/ParsedTestFile';
import type { TestFile } from '@/models/TestFile';
import { AceCommandBuilder } from '@/services/AceCommandBuilder';
import { JapaStaticTestParser } from '@/services/JapaStaticTestParser';
import { TestCatalogBuilder } from '@/services/TestCatalogBuilder';
import { TestFileScanner } from '@/services/TestFileScanner';

interface TestFileParser {
  parse(projectRoot: string, testFile: TestFile): Promise<ParsedTestFile>;
}

interface CliApplicationDependencies {
  scanner: Pick<TestFileScanner, 'scan'>;
  parser: TestFileParser;
  prompt: TestSelectionPrompt;
  runner: CommandRunner;
  outputWriter: OutputWriter;
  catalogBuilder?: TestCatalogBuilder;
  commandBuilder?: AceCommandBuilder;
}

export class CliApplication {
  private readonly catalogBuilder: TestCatalogBuilder;

  private readonly commandBuilder: AceCommandBuilder;

  public constructor(private readonly dependencies: CliApplicationDependencies) {
    this.catalogBuilder = dependencies.catalogBuilder ?? new TestCatalogBuilder();
    this.commandBuilder = dependencies.commandBuilder ?? new AceCommandBuilder();
  }

  public async run(projectRoot: string): Promise<number> {
    try {
      const testFiles = await this.dependencies.scanner.scan(projectRoot);

      if (testFiles.length === 0) {
        this.dependencies.outputWriter.writeLine('Nenhum arquivo de teste foi encontrado.');
        return 0;
      }

      const parsedFiles = await Promise.all(
        testFiles.map((testFile) => this.dependencies.parser.parse(projectRoot, testFile))
      );
      const catalog = this.catalogBuilder.build(parsedFiles);

      if (catalog.files.length === 0) {
        this.dependencies.outputWriter.writeLine('Nenhum teste suportado foi encontrado.');
        return 0;
      }

      const selectedFilePaths = await this.dependencies.prompt.selectFilePaths(catalog.files);

      if (selectedFilePaths.length === 0) {
        this.dependencies.outputWriter.writeLine('Nenhum arquivo foi selecionado.');
        return 0;
      }

      const selectableTests = catalog.tests.filter((testCase) => selectedFilePaths.includes(testCase.filePath));

      if (selectableTests.length === 0) {
        this.dependencies.outputWriter.writeLine('Nenhum teste suportado foi encontrado nos arquivos selecionados.');
        return 0;
      }

      const selectedTestIds = await this.dependencies.prompt.selectTestIds(selectableTests);

      if (selectedTestIds.length === 0) {
        this.dependencies.outputWriter.writeLine('Nenhum teste foi selecionado.');
        return 0;
      }

      const selectedTests = selectableTests.filter((testCase) => selectedTestIds.includes(testCase.id));
      const commands = this.commandBuilder.build(selectedTests);

      this.dependencies.outputWriter.writeLine('Comandos gerados:');

      commands.forEach((command) => {
        this.dependencies.outputWriter.writeLine(command.displayCommand);
      });

      const results = [];

      for (const command of commands) {
        results.push(await this.dependencies.runner.run(command, projectRoot));
      }

      this.dependencies.outputWriter.writeLine('Resumo da execução:');

      results.forEach((result) => {
        const message = result.succeeded
          ? `Suíte ${result.command.suite}: sucesso`
          : `Suíte ${result.command.suite}: falha (exit code ${result.exitCode})`;

        this.dependencies.outputWriter.writeLine(message);
      });

      return results.some((result) => !result.succeeded) ? 1 : 0;
    } catch (error) {
      if (this.isPromptCancellation(error)) {
        this.dependencies.outputWriter.writeLine('Seleção cancelada.');
        return 0;
      }

      throw error;
    }
  }

  private isPromptCancellation(error: unknown): boolean {
    if (error === '') {
      return true;
    }

    if (!(error instanceof Error)) {
      return false;
    }

    return error.message.toLowerCase() === 'cancelled';
  }
}
