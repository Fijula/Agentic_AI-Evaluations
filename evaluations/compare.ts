/**
 * Comparison script to run all evaluations and compare results
 * Shows how deepeval, ragas, and promptfoo behave on the same data
 */

import { execSync } from 'child_process';
import { getConversationTestData, getVoiceTestData } from './shared/dataExtractor';

interface EvaluationSummary {
    framework: string;
    testType: 'conversation' | 'voice';
    testName: string;
    metrics: Record<string, number>;
    passed: boolean;
}

/**
 * Run all evaluations and collect results
 */
async function runAllEvaluations(): Promise<void> {
    console.log('='.repeat(80));
    console.log('Running All Evaluation Frameworks on Same Test Data');
    console.log('='.repeat(80));
    console.log('\n');

    const conversationTests = getConversationTestData();
    const voiceTests = getVoiceTestData();

    console.log('📊 Test Data Overview:');
    console.log(`   Conversation Tests: ${conversationTests.length}`);
    conversationTests.forEach(test => {
        console.log(`     - ${test.description}: "${test.query}"`);
    });
    console.log(`   Voice Tests: ${voiceTests.length}`);
    voiceTests.forEach(test => {
        console.log(`     - ${test.scenario}: "${test.expectedTranscript}"`);
    });
    console.log('\n');

    console.log('🔍 Available Evaluation Commands:');
    console.log('   npm run eval:deepeval:conversation  - DeepEval for conversations');
    console.log('   npm run eval:deepeval:voice         - DeepEval for voice');
    console.log('   npm run eval:ragas:conversation     - RAGAS for conversations');
    console.log('   npm run eval:ragas:voice           - RAGAS for voice');
    console.log('   npm run eval:promptfoo:conversation - Promptfoo for conversations');
    console.log('   npm run eval:promptfoo:voice        - Promptfoo for voice');
    console.log('   npm run eval:all                   - Run all evaluations');
    console.log('\n');

    console.log('💡 Framework Comparison:');
    console.log('\n   DeepEval:');
    console.log('     - Focus: AI response quality and grounding');
    console.log('     - Metrics: Faithfulness, Answer Relevance, Contextual Precision');
    console.log('     - Best for: Evaluating AI model outputs');
    console.log('\n   RAGAS:');
    console.log('     - Focus: RAG pipeline quality');
    console.log('     - Metrics: Faithfulness, Answer Relevancy, Context Precision, Context Recall');
    console.log('     - Best for: Evaluating RAG systems');
    console.log('\n   Promptfoo:');
    console.log('     - Focus: Prompt testing and validation');
    console.log('     - Metrics: Contains checks, JavaScript assertions, Latency');
    console.log('     - Best for: Rule-based validation and prompt engineering');
    console.log('\n');

    console.log('📝 To run evaluations:');
    console.log('   1. Install dependencies (if needed):');
    console.log('      npm install deepeval ragas promptfoo');
    console.log('   2. Run individual evaluations:');
    console.log('      npm run eval:deepeval:conversation');
    console.log('   3. Or run all at once:');
    console.log('      npm run eval:all');
    console.log('\n');
}

// Run the comparison overview
runAllEvaluations().catch(console.error);


