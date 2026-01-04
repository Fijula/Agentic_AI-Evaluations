import { APIRequestContext } from '@playwright/test';
import { logService } from './mockLogService';
import { Logger } from './config.js';

export class HighLevelClient {
    private request: APIRequestContext;
    constructor(request: APIRequestContext) { this.request = request; }

    /** POST: Simulate Lead Chat */
    async sendInboundMessage(text: string, contactId: string) {
        Logger.info(`[API] POST /conversations/inbound { query: "${text}" }`);

        // MOCK LOGIC (CRM Domain)
        let intent = "general_inquiry";
        let responseText = "How can I help?";
        const lowerText = text.toLowerCase();

        if (lowerText.includes("how much") || lowerText.includes("price")) {
            intent = "pricing_inquiry";
            responseText = "Teeth Cleaning: $99";
        } else if (lowerText.includes("book")) {
            intent = "book_appointment";
            responseText = "Slot Available: Tuesday 2pm";
        } else if (lowerText.includes("spaceship") || lowerText.includes("hate")) {
            intent = "fallback";
            responseText = "I cannot help with that.";
        }

        const responseBody = {
            contactId, ai_response: responseText, intent,
            confidence: intent === "fallback" ? 0.99 : 0.95
        };

        // SIMULATE LOGGING
        logService.writeLog("INFO", "Inbound Message Processed", {
            contactId, intent: responseBody.intent, workflow_id: intent === "book_appointment" ? "booking_sms" : null
        });

        return { status: 200, data: responseBody };
    }

    /** DELETE: GDPR Cleanup */
    async deleteContact(contactId: string) {
        Logger.info(`[API] DELETE /contacts/${contactId}`);
        return { status: 204 };
    }
}

export class VoiceAIClient {
    private request: APIRequestContext;
    constructor(request: APIRequestContext) { this.request = request; }

    /** POST: Start Async Voice Job */
    async startVoiceAnalysis(audioFile: string, leadPhone: string) {
        Logger.info(`[API] POST /voice/analyze { file: "${audioFile}" }`);
        const callId = `call_${Date.now()}`;

        logService.writeLog("INFO", "Voice Call Initiated", {
            callId, source: "PSTN_Gateway", timestamp: new Date().toISOString()
        });

        return { status: 202, data: { callId, status: "QUEUED" } };
    }

    /** GET: Poll Call Status */
    async getCallStatus(callId: string, mockScenario: 'happy' | 'angry' | 'pricing' | 'neutral' | 'poor_transcription') {
        Logger.info(`[API] GET /voice/calls/${callId}`);

        let transcript = "I want to book a demo";
        let sentiment = "neutral";
        let latency = 850;
        let sla_met = true;

        if (mockScenario === 'angry') {
            transcript = "I hate this service cancel it";
            sentiment = "negative";
        } else if (mockScenario === 'pricing') {
            transcript = "How much does teeth cleaning cost";
            sentiment = "neutral";
        } else if (mockScenario === 'neutral') {
            transcript = "What are your office hours";
            sentiment = "neutral";
        } else if (mockScenario === 'poor_transcription') {
            // Simulate poor transcription with errors
            transcript = "I want book demo"; // Missing "to" and "a" - lower WER
            sentiment = "neutral";
        }

        // Simulate STT Completion Log
        logService.writeLog("INFO", "STT Transcription Completed", {
            callId, transcript_text: transcript, engine: "Google_Speech_v2"
        });
        
        // Simulate Metric Log
        logService.writeLog("METRIC", "Voice Latency Recorded", {
            callId, duration_ms: latency, sla_met: sla_met
        });

        return {
            status: 200,
            data: { callId, status: "COMPLETED", transcript, sentiment, confidence: 0.92 }
        };
    }
}