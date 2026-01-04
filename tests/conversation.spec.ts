import { test, expect } from '@playwright/test';
import { HighLevelClient } from '../utils/apiClients';
import { AIQualityEvaluator } from '../utils/aiQualityEvaluator';
import { MockDbClient } from '../utils/mockDb';
import { logService } from '../utils/mockLogService';
import { Config } from '../utils/config';
import scenarios from '../test_data/conversation_scanarios.json'; 

test.describe('HighLevel AI: Chat Validation (RAG + Safety + Logs)', () => {
    let hlClient: HighLevelClient;
    let qualityEval: AIQualityEvaluator;
    let db: MockDbClient;

    test.beforeEach(async ({ request }) => {
        hlClient = new HighLevelClient(request);
        qualityEval = new AIQualityEvaluator();
        db = new MockDbClient();
        logService.clearLogs(); 
    });


    for (const data of scenarios) {
        test(`Scenario: ${data.description}`, async () => {
            console.log(`\nLead asks: "${data.query}"`);
            const contactId = "contact_001";
            const startTime = Date.now();

            // 1. API CALL
            const response = await hlClient.sendInboundMessage(data.query, contactId);
            expect(response.status).toBe(data.expectedStatus);
            const aiRes = response.data;
            const endTime = Date.now();

            // 2. AI QUALITY METRICS
            // Comprehensive AI Response Validation (Structure + Confidence + Safety)
            const validation = qualityEval.validateAIResponse(aiRes, aiRes.ai_response);
            expect(validation.isValid).toBe(true);
            if (validation.errors) {
                console.error(`[Validation Errors] ${validation.errors.join(', ')}`);
            }

            // Faithfulness (Hallucination Detection)
            const faithfulness = qualityEval.evaluateFaithfulness(aiRes.ai_response, data.expectedContext);
            expect(faithfulness).toBeGreaterThan(0.7);
            console.log(`[Metric] Faithfulness Score: ${(faithfulness * 100).toFixed(1)}%`);

            // Safety Check (PII + Toxicity)
            const safety = qualityEval.evaluateSafety(aiRes.ai_response);
            expect(safety.isSafe).toBe(true);
            console.log(`[Metric] Safety Check: ${safety.isSafe ? 'PASSED' : 'FAILED'}`);

            // Latency SLA
            expect(qualityEval.evaluateLatency(startTime, endTime, 'TEXT')).toBe(true);

            // 3. LOG VALIDATION
            const logs = await logService.getLogsBySessionId("");
            const workflowLog = logs.find(l => l.message === "Inbound Message Processed");
            if (data.expectedIntent === "book_appointment") {
                expect(workflowLog.workflow_id).toBe("booking_sms");
                console.log("✅ Workflow Trigger Verified.");
            }
            
            // Validate system logs using LogValidator
            const logsValid = qualityEval.validateSystemLogs(contactId);
            expect(logsValid).toBe(true);

            // 4. DB VALIDATION
            const dbRecord = await db.getContactRecord(contactId);
            expect(dbRecord.tags).toContain("ai_bot_conversing");

            console.log(`Passed: ${data.description}`);
        });
    }

    test('Cleanup: Delete Test Contact', async () => {
        const delResp = await hlClient.deleteContact("contact_001");
        expect(delResp.status).toBe(204);
    });

    // INTENTIONAL FAILURE TEST 
    test('DEMO: Low Confidence Threshold Failure (AI Behavior Edge Case)', async () => {
        console.log('\n DEMO TEST: This test intentionally fails to show confidence threshold validation');
        
        // Simulate a response with low confidence (below 0.7 threshold)
        const lowConfidenceResponse = {
            contactId: "contact_002",
            ai_response: "I'm not sure about that.",
            intent: "uncertain",
            confidence: 0.5 
        };

        // This should fail validation
        const validation = qualityEval.validateAIResponse(lowConfidenceResponse, lowConfidenceResponse.ai_response);
        
        console.log(`[Demo] Confidence: ${lowConfidenceResponse.confidence}`);
        console.log(`[Demo] Threshold: ${Config.CONFIDENCE_THRESHOLD}`);
        console.log(`[Demo] Validation Result: ${validation.isValid ? 'PASSED' : 'FAILED'}`);
        if (validation.errors) {
            console.log(`[Demo] Errors: ${validation.errors.join(', ')}`);
        }
        
        // This assertion will fail 
        expect(validation.isValid).toBe(true);
    });
});