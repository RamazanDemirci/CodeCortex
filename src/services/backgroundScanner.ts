// src/services/backgroundScanner.ts

import { exec } from 'child_process';
import { logInfo, logError } from '../logger';

/**
 * SonarScanner Docker komutunu arka planda çalıştırır.
 * @param projectPath Analiz edilecek projenin tam yolu.
 * @param projectKey SonarQube'daki proje anahtarı.
 * @param sonarToken Yetkilendirme için kullanılacak token.
 * @returns İşlemin başarılı olup olmadığını belirten bir Promise.
 */
export function runScannerInBackground(projectPath: string, projectKey: string, sonarToken: string): Promise<boolean> {
    logInfo(`[BackgroundScanner] Starting scanner for project '${projectKey}'...`);

    const hostUrl = 'http://host.docker.internal:9000';
    const volumeMount = `"${projectPath}":/usr/src`;
    const image = 'sonarsource/sonar-scanner-cli';

    const command = `docker run --rm -v ${volumeMount} ${image} sonar-scanner -Dsonar.projectKey=${projectKey} -Dsonar.host.url=${hostUrl} -Dsonar.token=${sonarToken}`;

    return new Promise((resolve, reject) => {
        exec(command, { cwd: projectPath }, (error, stdout, stderr) => {
            if (error) {
                logError(`[BackgroundScanner] Scanner execution failed: ${error.message}`);
                logError(`[BackgroundScanner] Stderr: ${stderr}`);
                return reject(error);
            }
            logInfo(`[BackgroundScanner] Scanner execution successful.`);
            logInfo(`[BackgroundScanner] Stdout: ${stdout}`);
            resolve(true);
        });
    });
}