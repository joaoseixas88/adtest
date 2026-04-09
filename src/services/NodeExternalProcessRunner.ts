import { spawn } from 'node:child_process';

import type { ExternalProcessRunner } from '@/contracts/ExternalProcessRunner';
import type { ExternalProcessCommand } from '@/models/ExternalProcessCommand';
import type { ExternalProcessResult } from '@/models/ExternalProcessResult';

export class NodeExternalProcessRunner implements ExternalProcessRunner {
  public run(command: ExternalProcessCommand): Promise<ExternalProcessResult> {
    return new Promise((resolve) => {
      const childProcess = spawn(command.executable, command.args, {
        stdio: 'pipe',
      });
      const stdoutChunks: Buffer[] = [];
      const stderrChunks: Buffer[] = [];

      childProcess.stdout.on('data', (chunk) => {
        stdoutChunks.push(Buffer.from(chunk));
      });

      childProcess.stderr.on('data', (chunk) => {
        stderrChunks.push(Buffer.from(chunk));
      });

      childProcess.on('error', () => {
        resolve({
          exitCode: 1,
          stdout: '',
          stderr: Buffer.concat(stderrChunks).toString('utf8'),
          failedToSpawn: true,
        });
      });

      childProcess.on('close', (exitCode) => {
        resolve({
          exitCode: exitCode ?? 1,
          stdout: Buffer.concat(stdoutChunks).toString('utf8'),
          stderr: Buffer.concat(stderrChunks).toString('utf8'),
          failedToSpawn: false,
        });
      });

      if (command.stdin) {
        childProcess.stdin.write(command.stdin);
      }

      childProcess.stdin.end();
    });
  }
}
