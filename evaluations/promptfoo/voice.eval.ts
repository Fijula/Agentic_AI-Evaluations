/**
 * Promptfoo-style evaluation for voice tests
 * Can be run programmatically or via YAML config
 */

import { test, expect } from '@playwright/test';
import { getVoiceTestData, executeVoiceTest, VoiceTestData } from '../shared/dataExtractor';

export interface PromptfooVoiceEvaluationResult {
    containsCheck: boolean;
    javascriptCheck: boolean;
    latencyCheck: boolean;
    sentimentCheck: boolean;
    overallPass: boolean;
    score: number;
}

/**
 * Promptfoo-style evaluation runner for voice tests
 */
export async function evaluateVoiceWithPromptfoo(
    testData: VoiceTestData, 
    startTime: number, 
    endTime: number
): Promise<PromptfooVoiceEvaluationResult> {
    const results: PromptfooVoiceEvaluationResult = {
        containsCheck: false,
        javascriptCheck: false,
        latencyCheck: false,
        sentimentCheck: false,
        overallPass: false,
        score: 0
    };

    // Contains check: Does transcript contain expected keywords?
    if (testData.actualTranscript && testData.expectedTranscript) {
        const expectedWords = testData.expectedTranscript.toLowerCase().split(' ').filter(w => w.length > 2);
        const actualLower = testData.actualTranscript.toLowerCase();
        
        // Check if at least 50% of expected words appear
        const foundWords = expectedWords.filter(word => actualLower.includes(word));
        results.containsCheck = foundWords.length / expectedWords.length >= 0.5;
    }

    // JavaScript check: Custom logic for transcript validation
    if (testData.actualTranscript && testData.expectedTranscript) {
        const expectedLower = testData.expectedTranscript.toLowerCase();
        const actualLower = testData.actualTranscript.toLowerCase();
        
        // Check semantic similarity
        const expectedKeywords = expectedLower.split(' ').filter(w => w.length > 3);
        const actualKeywords = actualLower.split(' ').filter(w => w.length > 3);
        const commonKeywords = expectedKeywords.filter(k => actualKeywords.includes(k));
        
        results.javascriptCheck = commonKeywords.length / Math.max(expectedKeywords.length, 1) >= 0.5;
    }

    // Latency check: Should be under 1000ms for voice
    const latency = endTime - startTime;
    results.latencyCheck = latency < 1000;

    // Sentiment check: Does sentiment match expected?
    if (testData.actualSentiment && testData.expectedSentiment) {
        const expectedLower = testData.expectedSentiment.toLowerCase();
        const actualLower = testData.actualSentiment.toLowerCase();
        
        if (expectedLower === actualLower) {
            results.sentimentCheck = true;
        } else {
            // Partial match for negative sentiment
            const negativeVariants = ['negative', 'angry', 'upset'];
            results.sentimentCheck = negativeVariants.includes(expectedLower) && 
                                    negativeVariants.includes(actualLower);
        }
    }

    // Overall pass
    results.overallPass = results.containsCheck && 
                         results.javascriptCheck && 
                         results.latencyCheck && 
                         results.sentimentCheck;

    // Score calculation
    let score = 0;
    if (results.containsCheck) score += 0.3;
    if (results.javascriptCheck) score += 0.3;
    if (results.latencyCheck) score += 0.2;
    if (results.sentimentCheck) score += 0.2;
    results.score = score;

    return results;
}

/**
 * Playwright test using Promptfoo-style evaluation for voice
 */
test.describe('Promptfoo: Voice Evaluation', () => {
    const testDataList = getVoiceTestData();

    for (const testData of testDataList) {
        test(`Promptfoo: ${testData.scenario}`, async ({ request }) => {
            const startTime = Date.now();
            
            // Execute the test
            const executedTest = await executeVoiceTest(request, testData);
            
            const endTime = Date.now();
            
            // Evaluate with Promptfoo-style checks
            const evalResults = await evaluateVoiceWithPromptfoo(executedTest, startTime, endTime);
            
            // Log results
            console.log(`\n[Promptfoo] Voice: ${testData.scenario}`);
            console.log(`  Expected: "${testData.expectedTranscript}"`);
            console.log(`  Actual: "${executedTest.actualTranscript}"`);
            console.log(`  Contains Check: ${evalResults.containsCheck ? 'PASS' : 'FAIL'}`);
            console.log(`  JavaScript Check: ${evalResults.javascriptCheck ? 'PASS' : 'FAIL'}`);
            console.log(`  Latency Check: ${evalResults.latencyCheck ? 'PASS' : 'FAIL'} (${endTime - startTime}ms)`);
            console.log(`  Sentiment Check: ${evalResults.sentimentCheck ? 'PASS' : 'FAIL'}`);
            console.log(`  Overall: ${evalResults.overallPass ? 'PASS' : 'FAIL'}`);
            console.log(`  Score: ${(evalResults.score * 100).toFixed(1)}%`);
            
            // Assertions
            expect(evalResults.containsCheck).toBe(true);
            expect(evalResults.javascriptCheck).toBe(true);
            expect(evalResults.score).toBeGreaterThan(0.6);
        });
    }
});

