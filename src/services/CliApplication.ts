import type { ClipboardWriter } from '@/contracts/ClipboardWriter';
import type { CommandRunner } from '@/contracts/CommandRunner';
import type { OutputWriter } from '@/contracts/OutputWriter';
import type { RecentCommandHistoryRepository } from '@/contracts/RecentCommandHistoryRepository';
import type { TestSelectionPrompt } from '@/contracts/TestSelectionPrompt';
import type { CatalogTest } from '@/models/CatalogTest';
import type { GeneratedCommand } from '@/models/GeneratedCommand';
import type { ParsedTestFile } from '@/models/ParsedTestFile';
import type { TestFile } from '@/models/TestFile';
import { AceCommandBuilder } from '@/services/AceCommandBuilder';
import { CommandTextFormatter } from '@/services/CommandTextFormatter';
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
  clipboardWriter?: ClipboardWriter;
  historyRepository: RecentCommandHistoryRepository;
  textOutputOnly?: boolean;
  copyToClipboard?: boolean;
  loadLast?: boolean;
  historyOnly?: boolean;
  catalogBuilder?: TestCatalogBuilder;
  commandBuilder?: AceCommandBuilder;
  commandTextFormatter?: CommandTextFormatter;
}

export class CliApplication {
  private readonly catalogBuilder: TestCatalogBuilder;

  private readonly commandBuilder: AceCommandBuilder;

  private readonly commandTextFormatter: CommandTextFormatter;

  public constructor(private readonly dependencies: CliApplicationDependencies) {
    this.catalogBuilder = dependencies.catalogBuilder ?? new TestCatalogBuilder();
    this.commandBuilder = dependencies.commandBuilder ?? new AceCommandBuilder();
    this.commandTextFormatter = dependencies.commandTextFormatter ?? new CommandTextFormatter();
  }

  public async run(projectRoot: string): Promise<number> {
    try {
      const commands = await this.resolveCommands(projectRoot);

      if (!commands) {
        return 0;
      }

      const handledWithoutExecution = await this.handleCommandOutput(commands);

      if (handledWithoutExecution) {
        return 0;
      }

      await this.dependencies.historyRepository.save(projectRoot, commands);

      return this.executeCommands(commands, projectRoot);
    } catch (error) {
      if (this.isPromptCancellation(error)) {
        this.dependencies.outputWriter.writeLine('Seleção cancelada.');
        return 0;
      }

      throw error;
    }
  }

  private async resolveCommands(projectRoot: string): Promise<GeneratedCommand[] | null> {
    if (this.dependencies.loadLast === true) {
      const lastCommands = await this.dependencies.historyRepository.getLast(projectRoot);

      if (!lastCommands) {
        this.dependencies.outputWriter.writeLine('Nenhum comando anterior foi encontrado para este projeto.');
        return null;
      }

      return lastCommands;
    }

    if (this.dependencies.historyOnly === true) {
      return this.selectCommandsFromHistory(projectRoot);
    }

    return this.selectCommands(projectRoot);
  }

  private async selectCommandsFromHistory(projectRoot: string): Promise<GeneratedCommand[] | null> {
    const recentCommands = await this.dependencies.historyRepository.list(projectRoot);

    if (recentCommands.length === 0) {
      this.dependencies.outputWriter.writeLine('Nenhum histórico recente foi encontrado para este projeto.');
      return null;
    }

    const historyTests = this.buildHistoryCatalogTests(recentCommands);

    if (historyTests.length === 0) {
      this.dependencies.outputWriter.writeLine('Nenhum teste recente foi encontrado para este projeto.');
      return null;
    }

    const selectedTestIds = await this.dependencies.prompt.selectTestIds(historyTests);

    if (selectedTestIds.length === 0) {
      this.dependencies.outputWriter.writeLine('Nenhum teste foi selecionado.');
      return null;
    }

    const selectedTests = historyTests.filter((testCase) => selectedTestIds.includes(testCase.id));

    return this.commandBuilder.build(selectedTests);
  }

  private async selectCommands(projectRoot: string): Promise<GeneratedCommand[] | null> {
    const testFiles = await this.dependencies.scanner.scan(projectRoot);

    if (testFiles.length === 0) {
      this.dependencies.outputWriter.writeLine('Nenhum arquivo de teste foi encontrado.');
      return null;
    }

    const parsedFiles = await Promise.all(
      testFiles.map((testFile) => this.dependencies.parser.parse(projectRoot, testFile))
    );
    const catalog = this.catalogBuilder.build(parsedFiles);

    if (catalog.tests.length === 0) {
      this.dependencies.outputWriter.writeLine('Nenhum teste suportado foi encontrado.');
      return null;
    }

    const selectedTestIds = await this.dependencies.prompt.selectTestIds(catalog.tests);

    if (selectedTestIds.length === 0) {
      this.dependencies.outputWriter.writeLine('Nenhum teste foi selecionado.');
      return null;
    }

    const selectedTests = catalog.tests.filter((testCase) => selectedTestIds.includes(testCase.id));

    return this.commandBuilder.build(selectedTests);
  }

  private async handleCommandOutput(commands: GeneratedCommand[]): Promise<boolean> {
    const formattedCommands = this.commandTextFormatter.format(commands);

    if (this.dependencies.copyToClipboard === true) {
      if (!this.dependencies.clipboardWriter) {
        throw new Error('Clipboard não configurado para esta execução.');
      }

      await this.dependencies.clipboardWriter.write(formattedCommands);
    }

    if (this.dependencies.textOutputOnly === true) {
      this.dependencies.outputWriter.writeLine(formattedCommands);

      if (this.dependencies.copyToClipboard === true) {
        this.dependencies.outputWriter.writeLine('Comandos copiados para o clipboard.');
      }

      return true;
    }

    if (this.dependencies.copyToClipboard === true) {
      this.dependencies.outputWriter.writeLine('Comandos copiados para o clipboard.');
      return true;
    }

    return false;
  }

  private async executeCommands(commands: GeneratedCommand[], projectRoot: string): Promise<number> {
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
      const targetLabel = result.command.suite === 'all' ? 'Seleção' : `Suíte ${result.command.suite}`;
      const message = result.succeeded
        ? `${targetLabel}: sucesso`
        : `${targetLabel}: falha (exit code ${result.exitCode})`;

      this.dependencies.outputWriter.writeLine(message);
    });

    return results.some((result) => !result.succeeded) ? 1 : 0;
  }

  private buildHistoryCatalogTests(recentCommands: GeneratedCommand[][]): CatalogTest[] {
    const recentTestNames = new Set<string>();

    recentCommands.forEach((commandSet) => {
      commandSet.forEach((command) => {
        command.args.forEach((arg) => {
          if (!arg.startsWith('--tests=')) {
            return;
          }

          recentTestNames.add(arg.slice('--tests='.length));
        });
      });
    });

    return [...recentTestNames].map((testName) => ({
      id: `history::${testName}`,
      filePath: '__history__',
      suite: 'all',
      groupName: null,
      testName,
      label: testName,
    }));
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
