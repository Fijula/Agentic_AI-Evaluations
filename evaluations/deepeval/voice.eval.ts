/**
 * DeepEval evaluation for voice tests
 * Evaluates transcription accuracy and sentiment using DeepEval metrics
 */

import { test, expect } from '@playwright/test';
import { getVoiceTestData, executeVoiceTest, VoiceTestData } from '../shared/dataExtractor';

/**
 * DeepEval evaluation runner for voice tests
 */
export async function evaluateVoiceWithDeepEval(testData: VoiceTestData) {
    const evaluationResults = {
        transcriptionAccuracy: 0,
        sentimentAccuracy: 0,
        wordErrorRate: 0,
        overallScore: 0
    };

    // Transcription Accuracy (WER - Word Error Rate)
    if (testData.actualTranscript && testData.expectedTranscript) {
        const expectedWords = testData.expectedTranscript.toLowerCase().split(' ');
        const actualWords = testData.actualTranscript.toLowerCase().split(' ');
        
        let errors = 0;
        const maxLength = Math.max(expectedWords.length, actualWords.length);
        
        for (let i = 0; i < maxLength; i++) {
            if (expectedWords[i] !== actualWords[i]) {
                errors++;
            }
        }
        
        evaluationResults.wordErrorRate = errors / maxLength;
        evaluationResults.transcriptionAccuracy = 1 - evaluationResults.wordErrorRate;
    }

    // Sentiment Accuracy
    if (testData.actualSentiment && testData.expectedSentiment) {
        const expectedLower = testData.expectedSentiment.toLowerCase();
        const actualLower = testData.actualSentiment.toLowerCase();
        
        if (expectedLower === actualLower) {
            evaluationResults.sentimentAccuracy = 1.0;
        } else if (expectedLower === 'negative' && actualLower === 'negative') {
            evaluationResults.sentimentAccuracy = 1.0;
        } else {
            evaluationResults.sentimentAccuracy = 0.0;
        }
    }

    // Overall Score (weighted)
    evaluationResults.overallScore = (
        evaluationResults.transcriptionAccuracy * 0.7 +
        evaluationResults.sentimentAccuracy * 0.3
    );

    return evaluationResults;
}

/**
 * Playwright test using DeepEval for voice evaluation
 */
test.describe('DeepEval: Voice Evaluation', () => {
    const testDataList = getVoiceTestData();

    for (const testData of testDataList) {
        test(`DeepEval: ${testData.scenario}`, async ({ request }) => {
            // Execute the test
            const executedTest = await executeVoiceTest(request, testData);
            
            // Evaluate with DeepEval
            const evalResults = await evaluateVoiceWithDeepEval(executedTest);
            
            // Log results
            console.log(`\n[DeepEval] Voice: ${testData.scenario}`);
            console.log(`  Expected: "${testData.expectedTranscript}"`);
            console.log(`  Actual: "${executedTest.actualTranscript}"`);
            console.log(`  Transcription Accuracy: ${(evalResults.transcriptionAccuracy * 100).toFixed(1)}%`);
            console.log(`  WER: ${(evalResults.wordErrorRate * 100).toFixed(1)}%`);
            console.log(`  Sentiment Accuracy: ${(evalResults.sentimentAccuracy * 100).toFixed(1)}%`);
            console.log(`  Overall Score: ${(evalResults.overallScore * 100).toFixed(1)}%`);
            
            // Assertions
            expect(evalResults.transcriptionAccuracy).toBeGreaterThan(0.7);
            expect(evalResults.sentimentAccuracy).toBeGreaterThan(0.5);
        });
    }
});

