import { Logger } from './config.js';

export class MockDbClient {
    /** Validate CRM State */
    async getContactRecord(contactId: string) {
        Logger.info(`[DB] Querying 'contacts' table for ID: ${contactId}`);
        return {
            contact_id: contactId,
            pipeline_stage: "booking_requested",
            tags: ["ai_bot_conversing"]
        };
    }
    
    /** Validate Call State */
    async getVoiceCallRecord(callId: string) {
        Logger.info(`[DB] Querying 'calls' table for ID: ${callId}`);
        return { call_id: callId, status: "COMPLETED", duration: 12 };
    }
}