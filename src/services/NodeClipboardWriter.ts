import type { ClipboardWriter } from '@/contracts/ClipboardWriter';
import type { ExternalProcessRunner } from '@/contracts/ExternalProcessRunner';
import { NodeExternalProcessRunner } from '@/services/NodeExternalProcessRunner';

interface ClipboardCommand {
  executable: string;
  args: string[];
}

export class NodeClipboardWriter implements ClipboardWriter {
  public constructor(private readonly processRunner: ExternalProcessRunner = new NodeExternalProcessRunner()) {}

  public async write(text: string): Promise<void> {
    for (const command of this.getClipboardCommands()) {
      const result = await this.processRunner.run({
        executable: command.executable,
        args: command.args,
        stdin: text,
      });

      if (!result.failedToSpawn && result.exitCode === 0) {
        return;
      }
    }

    throw new Error('Não foi possível copiar para o clipboard. Instale `wl-copy`, `xclip`, `xsel` ou `pbcopy`.');
  }

  private getClipboardCommands(): ClipboardCommand[] {
    return [
      { executable: 'wl-copy', args: ['--type', 'text/plain'] },
      { executable: 'xclip', args: ['-selection', 'clipboard'] },
      { executable: 'xsel', args: ['--clipboard', '--input'] },
      { executable: 'pbcopy', args: [] },
    ];
  }
}
