import { APIRequestContext } from '@playwright/test';
import { logService } from '../utils/mockLogService';
import { Logger, Config } from '../utils/config.js';

export class HighLevelClient {
    private request: APIRequestContext;
    constructor(request: APIRequestContext) { this.request = request; }

    /** POST: Real API Call - Lead Chat */
    async sendInboundMessage(text: string, contactId: string) {
        Logger.info(`[API] POST ${Config.BASE_URL}/conversations/inbound { query: "${text}" }`);
        
        try {
            const response = await this.request.post(`${Config.BASE_URL}/conversations/inbound`, {
                data: {
                    query: text,
                    contactId: contactId
                },
                headers: {
                    'Authorization': `Bearer ${process.env.API_TOKEN || ''}`,
                    'Content-Type': 'application/json'
                }
            });

            const responseData = await response.json();
            
            // Log the response
            logService.writeLog("INFO", "Inbound Message Processed", {
                contactId, 
                intent: responseData.intent, 
                workflow_id: responseData.workflow_id || null
            });

            return { 
                status: response.status(), 
                data: responseData 
            };
        } catch (error: any) {
            Logger.error(`[API] Error calling /conversations/inbound:`, error);
            throw error;
        }
    }

    /** DELETE: Real API Call - GDPR Cleanup */
    async deleteContact(contactId: string) {
        Logger.info(`[API] DELETE ${Config.BASE_URL}/contacts/${contactId}`);
        
        try {
            const response = await this.request.delete(`${Config.BASE_URL}/contacts/${contactId}`, {
                headers: {
                    'Authorization': `Bearer ${process.env.API_TOKEN || ''}`
                }
            });

            return { status: response.status() };
        } catch (error: any) {
            Logger.error(`[API] Error deleting contact:`, error);
            throw error;
        }
    }
}

export class VoiceAIClient {
    private request: APIRequestContext;
    constructor(request: APIRequestContext) { this.request = request; }

    /** POST: Real API Call - Start Async Voice Job */
    async startVoiceAnalysis(audioFile: string, leadPhone: string) {
        Logger.info(`[API] POST ${Config.BASE_URL}/voice/analyze { file: "${audioFile}" }`);
        
        try {
            // Read audio file as buffer
            const fs = require('fs');
            const audioBuffer = fs.readFileSync(audioFile);
            
            const response = await this.request.post(`${Config.BASE_URL}/voice/analyze`, {
                multipart: {
                    file: {
                        name: audioFile,
                        mimeType: 'audio/wav',
                        buffer: audioBuffer
                    },
                    phone: leadPhone
                },
                headers: {
                    'Authorization': `Bearer ${process.env.API_TOKEN || ''}`
                }
            });

            const responseData = await response.json();
            
            logService.writeLog("INFO", "Voice Call Initiated", {
                callId: responseData.callId,
                source: "PSTN_Gateway",
                timestamp: new Date().toISOString()
            });

            return { 
                status: response.status(), 
                data: responseData 
            };
        } catch (error: any) {
            Logger.error(`[API] Error starting voice analysis:`, error);
            throw error;
        }
    }

    /** GET: Real API Call - Poll Call Status */
    async getCallStatus(callId: string, mockScenario?: 'happy' | 'angry') {
        Logger.info(`[API] GET ${Config.BASE_URL}/voice/calls/${callId}`);
        
        try {
            const response = await this.request.get(`${Config.BASE_URL}/voice/calls/${callId}`, {
                headers: {
                    'Authorization': `Bearer ${process.env.API_TOKEN || ''}`
                }
            });

            const responseData = await response.json();
            
            // Log STT completion if available
            if (responseData.transcript) {
                logService.writeLog("INFO", "STT Transcription Completed", {
                    callId,
                    transcript_text: responseData.transcript,
                    engine: responseData.engine || "Unknown"
                });
            }
            
            // Log metrics if available
            if (responseData.duration_ms) {
                logService.writeLog("METRIC", "Voice Latency Recorded", {
                    callId,
                    duration_ms: responseData.duration_ms,
                    sla_met: responseData.duration_ms < 1000
                });
            }

            return {
                status: response.status(),
                data: responseData
            };
        } catch (error: any) {
            Logger.error(`[API] Error getting call status:`, error);
            throw error;
        }
    }
}

