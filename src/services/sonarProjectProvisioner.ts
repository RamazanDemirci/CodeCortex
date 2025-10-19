// src/services/sonarProjectProvisioner.ts

import axios from 'axios';
import { logInfo, logError } from '../logger';

const SONARQUBE_URL = 'http://localhost:9000';

interface ProvisionResult {
    success: boolean;
    projectKey: string;
    isNew: boolean;
}

/**
 * SonarQube üzerinde belirli bir projenin var olduğundan emin olur.
 * Yoksa, API kullanarak projeyi oluşturur.
 * @param projectName Projenin adı (genellikle workspace klasör adı).
 * @param sonarToken Yetkilendirme için kullanılacak token.
 * @returns Başarı durumu, proje anahtarı ve projenin yeni olup olmadığı bilgisi.
 */
export async function ensureProjectExists(projectName: string, sonarToken: string): Promise<ProvisionResult> {
    // Proje adından, SonarQube için geçerli bir proje anahtarı oluştur.
    const projectKey = projectName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    logInfo(`[SonarProvisioner] Ensuring project exists with key: ${projectKey}`);

    try {
        // 1. Proje zaten var mı diye kontrol et.
        const searchResponse = await axios.get(`${SONARQUBE_URL}/api/projects/search`, {
            params: { projects: projectKey },
            auth: { username: sonarToken, password: '' }
        });

        if (searchResponse.data.components.length > 0) {
            logInfo(`[SonarProvisioner] Project '${projectKey}' already exists.`);
            return { success: true, projectKey, isNew: false };
        }

        // 2. Proje yoksa, oluştur.
        logInfo(`[SonarProvisioner] Project '${projectKey}' not found. Creating...`);
        const createResponse = await axios.post(`${SONARQUBE_URL}/api/projects/create`, 
            new URLSearchParams({
                name: projectName,
                project: projectKey,
                visibility: 'private'
            }), {
            auth: { username: sonarToken, password: '' },
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });

        if (createResponse.status === 200) {
            logInfo(`[SonarProvisioner] Project '${projectKey}' created successfully.`);
            return { success: true, projectKey, isNew: true };
        } else {
            throw new Error(`Failed to create project, status code: ${createResponse.status}`);
        }

    } catch (error: any) {
        logError(`[SonarProvisioner] Error ensuring project exists: ${error.message}`);
        throw error;
    }
}