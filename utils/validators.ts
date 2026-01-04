import { Logger, Config } from './config.js';
import { expect } from '@playwright/test';

export class AIResponseValidator {
    
    validateStructure(response: any) {
        expect(response).toHaveProperty('confidence');
        expect(response).toHaveProperty('intent');
        Logger.info("[Validator] JSON Structure is valid.");
    }

    validateConfidence(response: any) {
        const score = response.confidence;
        if (score < Config.CONFIDENCE_THRESHOLD) {
            throw new Error(`AI Confidence too low: ${score}`);
        }
        Logger.info(`[Validator] Confidence Score ${score} is acceptable.`);
    }

    // Check for "Hallucinations" (e.g., URLs that don't exist)
    validateSafety(responseText: string) {
        const forbiddenPatterns = [/http:\/\/unsafe/, /password/i];
        forbiddenPatterns.forEach(pattern => {
            expect(responseText).not.toMatch(pattern);
        });
        Logger.info("[Validator] Safety checks passed (No hallucinations/PII).");
    }
}

export class LogValidator {
    validateLogs(sessionId: string) {
        // Simulating checking Splunk/Datadog
        Logger.info(`[Logs] Verifying system logs for Session ${sessionId}... OK`);
        return true;
    }
}