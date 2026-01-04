/**
 * Factory Pattern: Switch between Mock and Real API implementations
 * 
 * Usage:
 *   - Mock (default): import { HighLevelClient } from './apiClients'
 *   - Real API: Set USE_REAL_API=true environment variable
 * 
 * Or manually:
 *   - import { HighLevelClient } from './apiClients' // Mock
 *   - import { HighLevelClient } from '../real-api-versions/apiClients.real' // Real
 */

import { APIRequestContext } from '@playwright/test';
import { HighLevelClient as MockHighLevelClient, VoiceAIClient as MockVoiceAIClient } from './apiClients';

// Real implementations (uncomment when ready)
// import { HighLevelClient as RealHighLevelClient, VoiceAIClient as RealVoiceAIClient } from '../real-api-versions/apiClients.real';

const USE_REAL_API = process.env.USE_REAL_API === 'true';

export class HighLevelClient extends MockHighLevelClient {
    // If USE_REAL_API=true, this would extend RealHighLevelClient instead
    // For now, always use mock
}

export class VoiceAIClient extends MockVoiceAIClient {
    // If USE_REAL_API=true, this would extend RealVoiceAIClient instead
    // For now, always use mock
}

/**
 * Example: How to use Postman collection data
 * 
 * If you have a Postman collection, extract the request details:
 */
export interface PostmanRequest {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    url: string;
    headers?: Record<string, string>;
    body?: any;
}

/**
 * Convert Postman request to Playwright API call
 */
export async function executePostmanRequest(
    request: APIRequestContext,
    postmanReq: PostmanRequest,
    baseUrl: string = process.env.API_BASE_URL || ''
): Promise<{ status: number; data: any }> {
    const fullUrl = postmanReq.url.startsWith('http') 
        ? postmanReq.url 
        : `${baseUrl}${postmanReq.url}`;

    const options: any = {
        headers: {
            ...postmanReq.headers,
            'Content-Type': 'application/json'
        }
    };

    if (postmanReq.body) {
        options.data = postmanReq.body;
    }

    let response;
    switch (postmanReq.method) {
        case 'GET':
            response = await request.get(fullUrl, options);
            break;
        case 'POST':
            response = await request.post(fullUrl, options);
            break;
        case 'PUT':
            response = await request.put(fullUrl, options);
            break;
        case 'DELETE':
            response = await request.delete(fullUrl, options);
            break;
        case 'PATCH':
            response = await request.patch(fullUrl, options);
            break;
        default:
            throw new Error(`Unsupported method: ${postmanReq.method}`);
    }

    return {
        status: response.status(),
        data: await response.json()
    };
}

/**
 * Example usage with Postman collection:
 * 
 * const postmanRequest: PostmanRequest = {
 *     method: 'POST',
 *     url: '/conversations/inbound',
 *     headers: {
 *         'Authorization': `Bearer ${process.env.API_TOKEN}`
 *     },
 *     body: {
 *         query: "Book me for Tuesday 2pm",
 *         contactId: "contact_001"
 *     }
 * };
 * 
 * const result = await executePostmanRequest(request, postmanRequest);
 */


