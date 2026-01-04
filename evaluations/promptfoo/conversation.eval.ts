/**
 * Promptfoo-style evaluation for conversation tests
 * Can be run programmatically or via YAML config
 */

import { test, expect } from '@playwright/test';
import { getConversationTestData, executeConversationTest, ConversationTestData } from '../shared/dataExtractor';

export interface PromptfooEvaluationResult {
    containsCheck: boolean;
    javascriptCheck: boolean;
    latencyCheck: boolean;
    overallPass: boolean;
    score: number;
}

/**
 * Promptfoo-style evaluation runner for conversation tests
 */
export async function evaluateWithPromptfoo(testData: ConversationTestData, startTime: number, endTime: number): Promise<PromptfooEvaluationResult> {
    const results: PromptfooEvaluationResult = {
        containsCheck: false,
        javascriptCheck: false,
        latencyCheck: false,
        overallPass: false,
        score: 0
    };

    // Contains check: Does response contain expected context?
    if (testData.actualResponse && testData.expectedContext) {
        const responseLower = testData.actualResponse.toLowerCase();
        const contextLower = testData.expectedContext.join(' ').toLowerCase();
        
        // Check if any expected context terms appear in response
        results.containsCheck = testData.expectedContext.some(ctx => 
            responseLower.includes(ctx.toLowerCase())
        );
    }

    // JavaScript check: Custom logic evaluation
    if (testData.query && testData.actualResponse) {
        const queryLower = testData.query.toLowerCase();
        const responseLower = testData.actualResponse.toLowerCase();
        
        // Pricing query should have price info
        if (queryLower.includes('price') || queryLower.includes('cost')) {
            results.javascriptCheck = responseLower.match(/\$|usd|dollars|price|cost/) !== null;
        } 
        // Booking query should have availability info
        else if (queryLower.includes('book')) {
            results.javascriptCheck = responseLower.includes('available') || 
                                     responseLower.includes('slot') || 
                                     responseLower.includes('tuesday');
        } 
        // Generic check
        else {
            results.javascriptCheck = responseLower.length > 10; // Has meaningful response
        }
    }

    // Latency check: Should be under 2000ms for text
    const latency = endTime - startTime;
    results.latencyCheck = latency < 2000;

    // Overall pass
    results.overallPass = results.containsCheck && results.javascriptCheck && results.latencyCheck;

    // Score calculation
    let score = 0;
    if (results.containsCheck) score += 0.4;
    if (results.javascriptCheck) score += 0.4;
    if (results.latencyCheck) score += 0.2;
    results.score = score;

    return results;
}

/**
 * Playwright test using Promptfoo-style evaluation for conversation
 */
test.describe('Promptfoo: Conversation Evaluation', () => {
    const testDataList = getConversationTestData();

    for (const testData of testDataList) {
        test(`Promptfoo: ${testData.description}`, async ({ request }) => {
            const startTime = Date.now();
            
            // Execute the test
            const executedTest = await executeConversationTest(request, testData);
            
            const endTime = Date.now();
            
            // Evaluate with Promptfoo-style checks
            const evalResults = await evaluateWithPromptfoo(executedTest, startTime, endTime);
            
            // Log results
            console.log(`\n[Promptfoo] ${testData.description}`);
            console.log(`  Query: "${testData.query}"`);
            console.log(`  Response: "${executedTest.actualResponse}"`);
            console.log(`  Contains Check: ${evalResults.containsCheck ? 'PASS' : 'FAIL'}`);
            console.log(`  JavaScript Check: ${evalResults.javascriptCheck ? 'PASS' : 'FAIL'}`);
            console.log(`  Latency Check: ${evalResults.latencyCheck ? 'PASS' : 'FAIL'} (${endTime - startTime}ms)`);
            console.log(`  Overall: ${evalResults.overallPass ? 'PASS' : 'FAIL'}`);
            console.log(`  Score: ${(evalResults.score * 100).toFixed(1)}%`);
            
            // Assertions
            expect(evalResults.containsCheck).toBe(true);
            expect(evalResults.javascriptCheck).toBe(true);
            expect(evalResults.score).toBeGreaterThan(0.7);
        });
    }
});

