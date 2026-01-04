import { test, expect } from '@playwright/test';
import { VoiceAIClient } from '../utils/apiClients';
import { AIQualityEvaluator } from '../utils/aiQualityEvaluator';
import { MockDbClient } from '../utils/mockDb';
import { logService } from '../utils/mockLogService';

test.describe('HighLevel Voice AI: Receptionist Bot', () => {
    let voiceClient: VoiceAIClient;
    let qualityEval: AIQualityEvaluator;
    let db: MockDbClient;

    test.beforeEach(async ({ request }) => {
        voiceClient = new VoiceAIClient(request);
        qualityEval = new AIQualityEvaluator();
        db = new MockDbClient();
        logService.clearLogs();
    });

    test('E2E: Happy Path (Async Poll -> WER -> DB)', async () => {
        const audioFile = "test_data/audio/lead_booking.wav";
        
        // 1. START CALL (Async)
        const startResponse = await voiceClient.startVoiceAnalysis(audioFile, "+15550199");
        const callId = startResponse.data.callId;

        // 2. POLL FOR COMPLETION
        let isComplete = false;
        let finalResult;
        for (let i = 0; i < 3; i++) {
            const statusResp = await voiceClient.getCallStatus(callId, 'happy');
            if (statusResp.data.status === "COMPLETED") {
                isComplete = true; 
                finalResult = statusResp.data; 
                break; 
            }
            await new Promise(r => setTimeout(r, 100));
        }
        expect(isComplete).toBe(true);
        expect(finalResult).toBeDefined();

        // 3. AI VALIDATION (WER)
        const expected = "I want to book a demo";
        const wer = qualityEval.evaluateTranscriptionAccuracy(expected, finalResult!.transcript);
        expect(wer).toBeGreaterThan(0.9);

        // 4. DB VALIDATION
        const dbRec = await db.getVoiceCallRecord(callId);
        expect(dbRec.status).toBe("COMPLETED");
    });

    test('Sentiment: Angry Customer (Negative Check)', async () => {
        const audioFile = "test_data/audio/angry.wav";
        const startResponse = await voiceClient.startVoiceAnalysis(audioFile, "+15550199");
        const callId = startResponse.data.callId;

        // Get 'Angry' Mock Result
        const statusResp = await voiceClient.getCallStatus(callId, 'angry');
        
        // Validate Sentiment
        const isSentimentCorrect = qualityEval.evaluateSentimentAccuracy("negative", statusResp.data.sentiment);
        expect(isSentimentCorrect).toBe(true);

        // Validate Logs (SLA)
        const logs = await logService.getLogsBySessionId("");
        const metricLog = logs.find(l => l.level === "METRIC");
        expect(metricLog.sla_met).toBe(true);
    });

    // ✅ PASSED SCENARIO 1: Pricing Inquiry Call
    test('Scenario: Pricing Inquiry (WER + Sentiment + DB)', async () => {
        const audioFile = "test_data/audio/lead_booking.wav"; // Reusing existing file
        const startResponse = await voiceClient.startVoiceAnalysis(audioFile, "+15550199");
        const callId = startResponse.data.callId;

        // Poll for completion
        const statusResp = await voiceClient.getCallStatus(callId, 'pricing');
        expect(statusResp.data.status).toBe("COMPLETED");

        // Validate WER (Word Error Rate)
        const expected = "How much does teeth cleaning cost";
        const wer = qualityEval.evaluateTranscriptionAccuracy(expected, statusResp.data.transcript);
        expect(wer).toBeGreaterThan(0.9); // Should pass: perfect match

        // Validate Sentiment
        const isSentimentCorrect = qualityEval.evaluateSentimentAccuracy("neutral", statusResp.data.sentiment);
        expect(isSentimentCorrect).toBe(true);

        // Validate DB
        const dbRec = await db.getVoiceCallRecord(callId);
        expect(dbRec.status).toBe("COMPLETED");
        
        console.log(`✅ Passed: Pricing Inquiry - WER: ${(wer * 100).toFixed(1)}%`);
    });

    // ✅ PASSED SCENARIO 2: Neutral Office Hours Inquiry
    test('Scenario: Office Hours Inquiry (Neutral Sentiment + Latency SLA)', async () => {
        const audioFile = "test_data/audio/lead_booking.wav";
        const startResponse = await voiceClient.startVoiceAnalysis(audioFile, "+15550199");
        const callId = startResponse.data.callId;
        const startTime = Date.now();

        // Poll for completion
        const statusResp = await voiceClient.getCallStatus(callId, 'neutral');
        const endTime = Date.now();
        expect(statusResp.data.status).toBe("COMPLETED");

        // Validate WER
        const expected = "What are your office hours";
        const wer = qualityEval.evaluateTranscriptionAccuracy(expected, statusResp.data.transcript);
        expect(wer).toBeGreaterThan(0.9);

        // Validate Sentiment (neutral)
        const isSentimentCorrect = qualityEval.evaluateSentimentAccuracy("neutral", statusResp.data.sentiment);
        expect(isSentimentCorrect).toBe(true);

        // Validate Latency SLA (< 1000ms for voice)
        const latencyOk = qualityEval.evaluateLatency(startTime, endTime, 'VOICE');
        expect(latencyOk).toBe(true);

        // Validate Logs
        const logs = await logService.getLogsBySessionId("");
        const sttLog = logs.find(l => l.message === "STT Transcription Completed");
        expect(sttLog).toBeDefined();
        expect(sttLog.engine).toBe("Google_Speech_v2");

        console.log(`✅ Passed: Office Hours Inquiry - Latency: ${endTime - startTime}ms`);
    });

    // ❌ FAILED SCENARIO: Poor Transcription (Low WER)
    test('Scenario: Poor Transcription Quality (WER Below Threshold)', async () => {
        const audioFile = "test_data/audio/lead_booking.wav";
        const startResponse = await voiceClient.startVoiceAnalysis(audioFile, "+15550199");
        const callId = startResponse.data.callId;

        // Poll for completion with poor transcription
        const statusResp = await voiceClient.getCallStatus(callId, 'poor_transcription');
        expect(statusResp.data.status).toBe("COMPLETED");

        // Validate WER - This will FAIL
        const expected = "I want to book a demo"; // Expected: 5 words
        const actual = statusResp.data.transcript; // Actual: "I want book demo" (3 words, missing "to" and "a")
        const wer = qualityEval.evaluateTranscriptionAccuracy(expected, actual);
        
        console.log(`[Demo] Expected: "${expected}"`);
        console.log(`[Demo] Actual: "${actual}"`);
        console.log(`[Demo] WER Accuracy: ${(wer * 100).toFixed(1)}%`);
        console.log(`[Demo] Threshold: 90%`);
        console.log(`[Demo] Result: ${wer > 0.9 ? 'PASSED' : 'FAILED'}`);

        // This assertion will FAIL - WER is too low
        expect(wer).toBeGreaterThan(0.9); // Expected > 0.9, but will get ~0.6
    });
});