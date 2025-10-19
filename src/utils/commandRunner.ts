// src/utils/commandRunner.ts

import * as vscode from 'vscode';
import { exec } from 'child_process';

/**
 * Belirtilen proje kök dizininde bir shell komutu çalıştırır.
 * @param command Çalıştırılacak komut (örn: 'make').
 * @param projectRoot Komutun çalıştırılacağı dizin.
 * @param outputChannel Komutun çıktısını ve hatalarını loglamak için VS Code output kanalı.
 * @returns Komutun stdout çıktısını içeren bir Promise.
 */
export function runCommandInProject(
  command: string,
  projectRoot: string,
  outputChannel: vscode.OutputChannel
): Promise<string> {
  return new Promise((resolve, reject) => {
    outputChannel.appendLine(`> Running "${command}" in: ${projectRoot}`);

    exec(command, { cwd: projectRoot }, (error, stdout, stderr) => {
      if (stdout) {
        outputChannel.appendLine(stdout);
      }
      if (stderr) {
        // stderr her zaman bir hata anlamına gelmez, bu yüzden sadece logluyoruz.
        outputChannel.appendLine(`Stderr: ${stderr}`);
      }
      if (error) {
        outputChannel.appendLine(`❌ Command "${command}" failed: ${error.message}`);
        return reject(error);
      }
      resolve(stdout.trim());
    });
  });
}