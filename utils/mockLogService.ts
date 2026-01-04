import { Logger } from './config.js';

export class MockLogService {
    private logStore: any[] = [];

    writeLog(level: string, message: string, meta: any) {
        const entry = { timestamp: new Date().toISOString(), level, message, ...meta };
        this.logStore.push(entry);
        console.log(`[BACKEND_LOG] ${level}: ${message}`, meta);
    }

    async getLogsBySessionId(sessionId: string) {
        // Just return all logs for interview simplicity, or filter if needed
        return this.logStore;
    }

    clearLogs() { this.logStore = []; }
}
export const logService = new MockLogService();