/**
 * Shared data extraction utilities for all evaluation frameworks
 * Extracts test data from conversation and voice tests
 */

import scenarios from '../../test_data/conversation_scanarios.json';
import { HighLevelClient } from '../../utils/apiClients';
import { VoiceAIClient } from '../../utils/apiClients';
import { APIRequestContext } from '@playwright/test';

export interface ConversationTestData {
    id: string;
    query: string;
    expectedIntent: string;
    expectedContext: string[];
    expectedStatus: number;
    description: string;
    actualResponse?: string;
    actualIntent?: string;
    actualConfidence?: number;
}

export interface VoiceTestData {
    scenario: string;
    audioFile: string;
    expectedTranscript: string;
    expectedSentiment: string;
    actualTranscript?: string;
    actualSentiment?: string;
    actualConfidence?: number;
}

/**
 * Extract conversation test data from scenarios
 */
export function getConversationTestData(): ConversationTestData[] {
    return scenarios.map(scenario => ({
        id: scenario.id,
        query: scenario.query,
        expectedIntent: scenario.expectedIntent,
        expectedContext: scenario.expectedContext,
        expectedStatus: scenario.expectedStatus,
        description: scenario.description
    }));
}

/**
 * Extract voice test data from test scenarios
 */
export function getVoiceTestData(): VoiceTestData[] {
    return [
        {
            scenario: 'happy_path',
            audioFile: 'test_data/audio/lead_booking.wav',
            expectedTranscript: 'I want to book a demo',
            expectedSentiment: 'neutral'
        },
        {
            scenario: 'angry_customer',
            audioFile: 'test_data/audio/angry.wav',
            expectedTranscript: 'I hate this service cancel it',
            expectedSentiment: 'negative'
        },
        {
            scenario: 'pricing_inquiry',
            audioFile: 'test_data/audio/lead_booking.wav',
            expectedTranscript: 'How much does teeth cleaning cost',
            expectedSentiment: 'neutral'
        },
        {
            scenario: 'office_hours',
            audioFile: 'test_data/audio/lead_booking.wav',
            expectedTranscript: 'What are your office hours',
            expectedSentiment: 'neutral'
        },
        {
            scenario: 'poor_transcription',
            audioFile: 'test_data/audio/lead_booking.wav',
            expectedTranscript: 'I want to book a demo',
            expectedSentiment: 'neutral'
        }
    ];
}

/**
 * Execute conversation API call and extract actual response
 */
export async function executeConversationTest(
    request: APIRequestContext,
    testData: ConversationTestData
): Promise<ConversationTestData> {
    const client = new HighLevelClient(request);
    const response = await client.sendInboundMessage(testData.query, 'contact_001');
    
    return {
        ...testData,
        actualResponse: response.data.ai_response,
        actualIntent: response.data.intent,
        actualConfidence: response.data.confidence
    };
}

/**
 * Execute voice API call and extract actual response
 */
export async function executeVoiceTest(
    request: APIRequestContext,
    testData: VoiceTestData
): Promise<VoiceTestData> {
    const client = new VoiceAIClient(request);
    const startResponse = await client.startVoiceAnalysis(testData.audioFile, '+15550199');
    const callId = startResponse.data.callId;
    
    // Map scenario to mock scenario type
    const mockScenarioMap: Record<string, 'happy' | 'angry' | 'pricing' | 'neutral' | 'poor_transcription'> = {
        'happy_path': 'happy',
        'angry_customer': 'angry',
        'pricing_inquiry': 'pricing',
        'office_hours': 'neutral',
        'poor_transcription': 'poor_transcription'
    };
    
    const statusResp = await client.getCallStatus(callId, mockScenarioMap[testData.scenario] || 'happy');
    
    return {
        ...testData,
        actualTranscript: statusResp.data.transcript,
        actualSentiment: statusResp.data.sentiment,
        actualConfidence: statusResp.data.confidence
    };
}

