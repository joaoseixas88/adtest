#!/usr/bin/env node

import { createCliApplication } from '@/factories/createCliApplication';

export async function main(): Promise<void> {
  try {
    const application = createCliApplication();
    const exitCode = await application.run(process.cwd());

    process.exitCode = exitCode;
  } catch (error) {
    console.error('Ocorreu um erro ao executar a CLI.');
    console.error(error);
    process.exitCode = 1;
  }
}

void main();
