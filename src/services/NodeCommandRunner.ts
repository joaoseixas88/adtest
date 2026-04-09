import { spawn } from 'node:child_process';

import type { CommandRunner } from '@/contracts/CommandRunner';
import type { CommandExecutionResult } from '@/models/CommandExecutionResult';
import type { GeneratedCommand } from '@/models/GeneratedCommand';

export class NodeCommandRunner implements CommandRunner {
  public run(command: GeneratedCommand, projectRoot: string): Promise<CommandExecutionResult> {
    return new Promise((resolve) => {
      const childProcess = spawn(command.executable, command.args, {
        cwd: projectRoot,
        stdio: 'inherit',
      });

      childProcess.on('error', () => {
        resolve({
          command,
          exitCode: 1,
          succeeded: false,
        });
      });

      childProcess.on('close', (exitCode) => {
        resolve({
          command,
          exitCode: exitCode ?? 1,
          succeeded: exitCode === 0,
        });
      });
    });
  }
}
