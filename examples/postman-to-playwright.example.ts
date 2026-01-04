/**
 * Example: Converting Postman Collection to Playwright Tests
 * 
 * This shows how to convert a Postman collection into Playwright API tests
 */

import { test, expect } from '@playwright/test';
import { APIRequestContext } from '@playwright/test';
import { Config } from '../utils/config';

/**
 * STEP 1: Extract from Postman Collection JSON
 * 
 * Postman Collection structure:
 * {
 *   "info": { "name": "HighLevel AI API" },
 *   "item": [
 *     {
 *       "name": "Send Inbound Message",
 *       "request": {
 *         "method": "POST",
 *         "url": "{{baseUrl}}/conversations/inbound",
 *         "header": [
 *           { "key": "Authorization", "value": "Bearer {{token}}" }
 *         ],
 *         "body": {
 *           "mode": "raw",
 *           "raw": "{\"query\": \"test\", \"contactId\": \"contact_001\"}"
 *         }
 *       }
 *     }
 *   ]
 * }
 */

test.describe('API Tests from Postman Collection', () => {
    let request: APIRequestContext;
    const baseUrl = process.env.API_BASE_URL || Config.BASE_URL;
    const apiToken = process.env.API_TOKEN || '';

    test.beforeEach(async ({ request: req }) => {
        request = req;
    });

    /**
     * STEP 2: Convert Postman Request to Playwright
     * 
     * Postman: POST /conversations/inbound
     * Headers: Authorization: Bearer {{token}}
     * Body: { "query": "...", "contactId": "..." }
     */
    test('Send Inbound Message (from Postman)', async () => {
        const response = await request.post(`${baseUrl}/conversations/inbound`, {
            data: {
                query: "Book me for Tuesday 2pm",
                contactId: "contact_001"
            },
            headers: {
                'Authorization': `Bearer ${apiToken}`,
                'Content-Type': 'application/json'
            }
        });

        expect(response.status()).toBe(200);
        
        const responseData = await response.json();
        expect(responseData).toHaveProperty('ai_response');
        expect(responseData).toHaveProperty('intent');
        expect(responseData).toHaveProperty('confidence');
    });

    /**
     * STEP 3: Convert Postman Environment Variables
     * 
     * Postman: {{baseUrl}}, {{token}}
     * Playwright: process.env.API_BASE_URL, process.env.API_TOKEN
     */
    test('Use Environment Variables (like Postman)', async () => {
        // Postman uses {{variable}}
        // Playwright uses process.env.VARIABLE
        
        const baseUrl = process.env.API_BASE_URL || 'https://api.example.com';
        const token = process.env.API_TOKEN || '';

        const response = await request.get(`${baseUrl}/contacts/contact_001`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        expect(response.status()).toBe(200);
    });

    /**
     * STEP 4: Convert Postman Pre-request Scripts
     * 
     * Postman:
     *   pm.environment.set("timestamp", Date.now());
     * 
     * Playwright:
     *   const timestamp = Date.now();
     */
    test('Pre-request Setup (like Postman scripts)', async () => {
        // Postman: pm.environment.set("callId", `call_${Date.now()}`);
        const callId = `call_${Date.now()}`;

        const response = await request.post(`${baseUrl}/voice/analyze`, {
            data: {
                callId: callId,
                audioFile: "test_data/audio/lead_booking.wav"
            },
            headers: {
                'Authorization': `Bearer ${apiToken}`
            }
        });

        expect(response.status()).toBe(202);
    });

    /**
     * STEP 5: Convert Postman Tests
     * 
     * Postman:
     *   pm.test("Status is 200", () => {
     *       pm.response.to.have.status(200);
     *   });
     * 
     * Playwright:
     *   expect(response.status()).toBe(200);
     */
    test('Assertions (like Postman tests)', async () => {
        const response = await request.post(`${baseUrl}/conversations/inbound`, {
            data: { query: "test", contactId: "contact_001" },
            headers: { 'Authorization': `Bearer ${apiToken}` }
        });

        // Postman: pm.response.to.have.status(200)
        expect(response.status()).toBe(200);

        // Postman: pm.expect(pm.response.json()).to.have.property('intent')
        const data = await response.json();
        expect(data).toHaveProperty('intent');

        // Postman: pm.expect(pm.response.json().confidence).to.be.above(0.7)
        expect(data.confidence).toBeGreaterThan(0.7);
    });

    /**
     * STEP 6: Convert Postman Collection Runner
     * 
     * Postman: Run collection with different data
     * Playwright: Use test.each() or data-driven tests
     */
    const testCases = [
        { query: "How much is teeth cleaning?", expectedIntent: "pricing_inquiry" },
        { query: "Book me for Tuesday 2pm", expectedIntent: "book_appointment" },
        { query: "What are your hours?", expectedIntent: "general_inquiry" }
    ];

    test.each(testCases)('Data-driven: $query', async ({ query, expectedIntent }) => {
        const response = await request.post(`${baseUrl}/conversations/inbound`, {
            data: { query, contactId: "contact_001" },
            headers: { 'Authorization': `Bearer ${apiToken}` }
        });

        const data = await response.json();
        expect(data.intent).toBe(expectedIntent);
    });
});

/**
 * HELPER: Parse Postman Collection JSON
 * 
 * If you have a Postman collection file, you can parse it:
 */
export function parsePostmanCollection(collectionJson: any) {
    const requests: Array<{
        name: string;
        method: string;
        url: string;
        headers: Record<string, string>;
        body?: any;
    }> = [];

    collectionJson.item?.forEach((item: any) => {
        if (item.request) {
            const headers: Record<string, string> = {};
            item.request.header?.forEach((h: any) => {
                headers[h.key] = h.value;
            });

            let body;
            if (item.request.body?.raw) {
                try {
                    body = JSON.parse(item.request.body.raw);
                } catch {
                    body = item.request.body.raw;
                }
            }

            requests.push({
                name: item.name,
                method: item.request.method,
                url: item.request.url?.raw || item.request.url,
                headers,
                body
            });
        }
    });

    return requests;
}

/**
 * Usage:
 * 
 * import fs from 'fs';
 * const collection = JSON.parse(fs.readFileSync('postman_collection.json', 'utf8'));
 * const requests = parsePostmanCollection(collection);
 * 
 * // Now use requests in your tests
 */


