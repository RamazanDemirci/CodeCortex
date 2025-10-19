// src/git.ts

import { exec } from 'child_process';
import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { logInfo, logError } from './logger';

// DÜZELTME: Bu fonksiyonu diğer dosyaların da kullanabilmesi için EXPORT ediyoruz.
export function runCommand(command: string, cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    exec(command, { cwd }, (error, stdout, stderr) => {
      if (error) {
        if (stderr && !stdout.includes('warning:')) {
            logError(`Command failed: ${command}\n${stderr}`);
            return reject(new Error(stderr.trim()));
        }
        const errorMessage = stdout.trim() || error.message;
        logError(`Command failed: ${command}\n${errorMessage}`);
        return reject(new Error(errorMessage));
      }
      resolve(stdout.trim());
    });
  });
}

function getProjectRoot(): string {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      throw new Error('Çalışma alanı bulunamadı. Lütfen bir klasör açın.');
    }
    return workspaceFolders[0].uri.fsPath;
}

export async function getCurrentBranchName(): Promise<string> {
  const projectRoot = getProjectRoot();
  try {
    return await runCommand('git rev-parse --abbrev-ref HEAD', projectRoot);
  } catch (error) {
    logError("Mevcut branch adı alınamadı. Projenin bir Git deposu olduğundan emin olun.");
    throw error;
  }
}

export async function switchToTempBranch(branchName: string): Promise<void> {
    const projectRoot = getProjectRoot();
    logInfo(`[Git] Running pre-switch checks for branch '${branchName}'...`);

    const status = await runCommand('git status --porcelain', projectRoot);
    if (status) {
        throw new Error('Uncommitted changes detected. Please commit or stash your changes before proceeding.');
    }

    const currentBranch = await getCurrentBranchName();
    if (currentBranch === branchName) {
        logInfo(`[Git] Already on the correct branch: ${branchName}`);
        return;
    }
    try {
        await runCommand(`git switch ${branchName}`, projectRoot);
        logInfo(`[Git] Successfully switched to existing branch: ${branchName}`);
    } catch (error) {
        logInfo(`[Git] Branch '${branchName}' not found. Creating and switching...`);
        await runCommand(`git switch -c ${branchName}`, projectRoot);
        logInfo(`[Git] Successfully created and switched to new branch: ${branchName}`);
    }
}

export async function performAutoCommit(): Promise<boolean> {
  const projectRoot = getProjectRoot();
  const status = await runCommand('git status --porcelain', projectRoot);
  if (!status) {
    logInfo('Otomatik commit için yeni değişiklik bulunamadı.');
    return false;
  }
  const commitMessage = `Auto-sync commit by CodeCortex at ${new Date().toISOString()}`;
  await runCommand('git add .', projectRoot);
  await runCommand(`git commit -m "${commitMessage}"`, projectRoot);
  logInfo(`Otomatik commit başarılı: "${commitMessage}"`);
  return true;
}

export async function getGitDiff(filePath: string): Promise<string> {
  const projectRoot = getProjectRoot();
  const safeFilePath = `"${path.join(projectRoot, filePath)}"`;
  return await runCommand(`git diff HEAD -- ${safeFilePath}`, projectRoot);
}

export async function getStagedDiff(): Promise<string | null> {
    const projectRoot = getProjectRoot();
    try {
        const diff = await runCommand('git diff --staged', projectRoot);
        return diff || null;
    } catch (error) {
        logError(`Error getting staged diff: ${error}`);
        return null;
    }
}

export async function createDiff(originalContent: string, newContent: string, originalFilePath: string): Promise<string> {
    const tempOriginalPath = path.join(os.tmpdir(), `original-${path.basename(originalFilePath)}-${Date.now()}`);
    const tempNewPath = path.join(os.tmpdir(), `new-${path.basename(originalFilePath)}-${Date.now()}`);

    await fs.writeFile(tempOriginalPath, originalContent);
    await fs.writeFile(tempNewPath, newContent);

    const command = `git diff --no-index -- "${tempOriginalPath}" "${tempNewPath}"`;
    
    try {
        const diffOutput = await new Promise<string>((resolve, reject) => {
            exec(command, (error, stdout, stderr) => {
                if (error && stderr && !stdout) {
                    return reject(new Error(stderr));
                }
                let finalDiff = stdout.replace(new RegExp(tempOriginalPath, 'g'), `a/${originalFilePath}`);
                finalDiff = finalDiff.replace(new RegExp(tempNewPath, 'g'), `b/${originalFilePath}`);
                resolve(finalDiff);
            });
        });
        return diffOutput;
    } finally {
        await fs.unlink(tempOriginalPath).catch(e => logError(`Could not delete temp file: ${tempOriginalPath}`));
        await fs.unlink(tempNewPath).catch(e => logError(`Could not delete temp file: ${tempNewPath}`));
    }
}

export async function applyGitPatch(patchContent: string): Promise<void> {
    const projectRoot = getProjectRoot();
    const tempPatchPath = path.join(os.tmpdir(), `codecortex-patch-${Date.now()}.patch`);
    await fs.writeFile(tempPatchPath, patchContent);
    
    try {
        await runCommand(`git apply --reject ${tempPatchPath}`, projectRoot);
        logInfo(`Patch applied successfully.`);
    } catch (error) {
        logError(`Failed to apply patch: ${error}`);
        throw error;
    } finally {
        await fs.unlink(tempPatchPath);
    }
}