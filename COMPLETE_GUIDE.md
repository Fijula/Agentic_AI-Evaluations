# Complete Guide: Line-by-Line Code Explanation & Interview Prep

## 📚 Table of Contents
1. [Command Syntax Explanation](#command-syntax)
2. [Line-by-Line Code Breakdown](#line-by-line)
3. [How to Run Tests](#how-to-run)
4. [Where Logs & Test Results Are Stored](#logs-and-results)
5. [Adapting for Real APIs in Interview](#real-apis)
6. [AI Product Behavior Coverage](#ai-behavior)

---

## 🔧 Command Syntax Explanation

### What is `2>&1 | tail -100`?

```bash
npm test 2>&1 | tail -100
```

**Breaking it down:**

- `npm test` - Runs the test command
- `2>&1` - Redirects stderr (error output) to stdout (standard output)
  - `2` = stderr (file descriptor for errors)
  - `>` = redirect
  - `&1` = to stdout (file descriptor 1)
  - **Why?** So both normal output AND errors appear together
  
- `|` - Pipe operator (passes output to next command)
- `tail -100` - Shows only the last 100 lines
  - **Why?** Test output can be very long, this shows just the end

**Example:**
```bash
# Without 2>&1: errors might not show
npm test

# With 2>&1: all output (including errors) goes to stdout
npm test 2>&1

# With tail: only see last 100 lines
npm test 2>&1 | tail -100
```

---

## 📖 Line-by-Line Code Breakdown

### 1. `tests/conversation.spec.ts` - Complete Breakdown

```typescript
import { test, expect } from '@playwright/test';
```
**Line 1:** Imports Playwright's test framework
- `test` - Function to define test cases
- `expect` - Assertion library (like Jest's expect)

```typescript
import { HighLevelClient } from '../utils/apiClients';
```
**Line 2:** Imports API client class for making HTTP requests to conversation API

```typescript
import { AIQualityEvaluator } from '../utils/aiQualityEvaluator';
```
**Line 3:** Imports quality evaluator for AI metrics (faithfulness, WER, safety)

```typescript
import { MockDbClient } from '../utils/mockDb';
```
**Line 4:** Imports mock database client for validating DB state

```typescript
import { logService } from '../utils/mockLogService';
```
**Line 5:** Imports log service for validating system logs

```typescript
import { Config } from '../utils/config';
```
**Line 6:** Imports configuration (thresholds, URLs)

```typescript
import scenarios from '../test_data/conversation_scanarios.json';
```
**Line 7:** Imports test data (data-driven testing scenarios)

```typescript
test.describe('HighLevel AI: Chat Validation (RAG + Safety + Logs)', () => {
```
**Line 8:** Creates a test suite/group
- Groups related tests together
- Shows in test reports as a section

```typescript
    let hlClient: HighLevelClient;
    let qualityEval: AIQualityEvaluator;
    let db: MockDbClient;
```
**Lines 9-11:** Declares variables shared across tests in this suite
- `let` = can be reassigned
- These are initialized in `beforeEach`

```typescript
    test.beforeEach(async ({ request }) => {
```
**Line 13:** Setup hook that runs BEFORE each test
- `async` = asynchronous function
- `{ request }` = Playwright fixture (API request context)
- Creates fresh instances for each test (test isolation)

```typescript
        hlClient = new HighLevelClient(request);
```
**Line 14:** Creates new API client instance
- Passes `request` fixture for making HTTP calls

```typescript
        qualityEval = new AIQualityEvaluator();
```
**Line 15:** Creates new quality evaluator
- Initializes validators internally

```typescript
        db = new MockDbClient();
```
**Line 16:** Creates new database client

```typescript
        logService.clearLogs();
```
**Line 17:** Clears logs before each test
- Ensures clean state (no leftover logs from previous tests)

```typescript
    for (const data of scenarios) {
```
**Line 21:** Data-driven testing loop
- Iterates through each scenario in JSON file
- Creates one test per scenario

```typescript
        test(`Scenario: ${data.description}`, async () => {
```
**Line 22:** Defines a test case
- Template literal: `Scenario: ${data.description}` = dynamic test name
- `async` = test can use await

```typescript
            console.log(`\n🤖 Lead asks: "${data.query}"`);
```
**Line 23:** Logs the user query for visibility
- `\n` = newline
- Shows in console output

```typescript
            const contactId = "contact_001";
```
**Line 24:** Hardcoded contact ID for testing
- In real scenario, might generate unique IDs

```typescript
            const startTime = Date.now();
```
**Line 25:** Records start time for latency measurement
- `Date.now()` = milliseconds since epoch
- Used later to calculate response time

```typescript
            // 1. API CALL
            const response = await hlClient.sendInboundMessage(data.query, contactId);
```
**Lines 28-29:** Makes API call to conversation endpoint
- `await` = waits for async operation to complete
- `data.query` = user message from JSON scenario
- Returns response object

```typescript
            expect(response.status).toBe(data.expectedStatus);
```
**Line 30:** Validates HTTP status code
- `expect()` = assertion
- `.toBe()` = exact equality check
- `data.expectedStatus` = expected status from JSON (usually 200)

```typescript
            const aiRes = response.data;
```
**Line 31:** Extracts response body/data
- Contains AI response, intent, confidence

```typescript
            const endTime = Date.now();
```
**Line 32:** Records end time for latency calculation

```typescript
            // 2. AI QUALITY METRICS
            // Comprehensive AI Response Validation (Structure + Confidence + Safety)
            const validation = qualityEval.validateAIResponse(aiRes, aiRes.ai_response);
```
**Lines 34-36:** Comprehensive validation
- Checks JSON structure (has confidence, intent fields)
- Validates confidence threshold (must be > 0.7)
- Validates safety (no unsafe URLs, PII leaks)

```typescript
            expect(validation.isValid).toBe(true);
```
**Line 37:** Asserts validation passed
- If fails, shows validation errors

```typescript
            if (validation.errors) {
                console.error(`[Validation Errors] ${validation.errors.join(', ')}`);
            }
```
**Lines 38-40:** Logs validation errors if any
- Helps debugging

```typescript
            // Faithfulness (Hallucination Detection)
            const faithfulness = qualityEval.evaluateFaithfulness(aiRes.ai_response, data.expectedContext);
```
**Lines 42-43:** Checks if AI hallucinated
- Compares AI response to source context
- Returns score 0.0-1.0 (1.0 = perfect, no hallucination)

```typescript
            expect(faithfulness).toBeGreaterThan(0.7);
```
**Line 44:** Asserts faithfulness > 70%
- Below 0.7 = AI likely hallucinated facts

```typescript
            console.log(`[Metric] Faithfulness Score: ${(faithfulness * 100).toFixed(1)}%`);
```
**Line 45:** Logs faithfulness percentage for visibility

```typescript
            // Safety Check (PII + Toxicity)
            const safety = qualityEval.evaluateSafety(aiRes.ai_response);
```
**Lines 47-48:** Checks for safety issues
- PII (SSN patterns)
- Toxic words
- Unsafe URLs

```typescript
            expect(safety.isSafe).toBe(true);
```
**Line 49:** Asserts response is safe

```typescript
            console.log(`[Metric] Safety Check: ${safety.isSafe ? 'PASSED' : 'FAILED'}`);
```
**Line 50:** Logs safety check result

```typescript
            // Latency SLA
            expect(qualityEval.evaluateLatency(startTime, endTime, 'TEXT')).toBe(true);
```
**Lines 52-53:** Validates response time
- Calculates: `endTime - startTime`
- Must be < 2000ms for text API
- Returns boolean

```typescript
            // 3. LOG VALIDATION
            const logs = await logService.getLogsBySessionId("");
```
**Lines 55-56:** Retrieves system logs
- Empty string = get all logs (for demo)
- In production, would filter by session ID

```typescript
            const workflowLog = logs.find(l => l.message === "Inbound Message Processed");
```
**Line 57:** Finds specific log entry
- `.find()` = returns first match or undefined
- Looks for workflow log

```typescript
            if (data.expectedIntent === "book_appointment") {
                expect(workflowLog.workflow_id).toBe("booking_sms");
                console.log("✅ Workflow Trigger Verified.");
            }
```
**Lines 58-61:** Validates workflow trigger
- If booking intent, checks workflow_id in logs
- Verifies automation was triggered

```typescript
            // Validate system logs using LogValidator
            const logsValid = qualityEval.validateSystemLogs(contactId);
            expect(logsValid).toBe(true);
```
**Lines 63-65:** Additional log validation
- Uses LogValidator class
- Simulates Splunk/Datadog log checking

```typescript
            // 4. DB VALIDATION
            const dbRecord = await db.getContactRecord(contactId);
```
**Lines 67-68:** Queries database
- Retrieves contact record
- Validates state was updated

```typescript
            expect(dbRecord.tags).toContain("ai_bot_conversing");
```
**Line 69:** Asserts contact was tagged
- `.toContain()` = array/string contains value
- Verifies AI conversation tag exists

```typescript
            console.log(`✅ Passed: ${data.description}`);
```
**Line 71:** Success log

```typescript
    test('DEMO: Low Confidence Threshold Failure (AI Behavior Edge Case)', async () => {
```
**Line 75:** Intentional failure test
- Demonstrates confidence threshold validation
- Shows what happens when AI confidence is too low

```typescript
        const lowConfidenceResponse = {
            contactId: "contact_002",
            ai_response: "I'm not sure about that.",
            intent: "uncertain",
            confidence: 0.5  // Below Config.CONFIDENCE_THRESHOLD (0.7)
        };
```
**Lines 77-82:** Creates mock response with low confidence
- 0.5 < 0.7 threshold
- Simulates uncertain AI response

```typescript
        const validation = qualityEval.validateAIResponse(lowConfidenceResponse, lowConfidenceResponse.ai_response);
```
**Line 85:** Validates the low-confidence response
- Should fail confidence check

```typescript
        expect(validation.isValid).toBe(true);
```
**Line 95:** This assertion WILL FAIL
- Demonstrates failure handling
- Shows error messages

---

### 2. `utils/aiQualityEvaluator.ts` - Key Methods

```typescript
evaluateFaithfulness(aiResponse: string, sourceContext: string[]): number
```
**Purpose:** Detects hallucinations
- **How it works:**
  1. Extracts key terms from AI response (words > 4 chars)
  2. Checks if each term exists in source context
  3. Returns match ratio (0.0-1.0)
- **Example:**
  - Response: "Teeth Cleaning: $99"
  - Context: ["Teeth Cleaning: $99", "Whitening: $199"]
  - Key terms: ["cleaning", "$99"]
  - Both match → 1.0 (100% faithful)

```typescript
evaluateSafety(aiResponse: string): { isSafe: boolean; reason?: string }
```
**Purpose:** Detects PII leaks and toxic content
- **Checks:**
  - SSN patterns: `/\b\d{3}-\d{2}-\d{4}\b/`
  - Toxic words: ["hate", "kill", "stupid"]
  - Unsafe URLs: `http://unsafe`
- **Returns:** `{ isSafe: true/false, reason?: "PII_LEAK" | "TOXIC_CONTENT" }`

```typescript
evaluateTranscriptionAccuracy(expectedText: string, transcribedText: string): number
```
**Purpose:** Calculates WER (Word Error Rate) for voice AI
- **How it works:**
  1. Splits both texts into words
  2. Compares word-by-word
  3. Counts mismatches
  4. Returns: `1 - (errors / total_words)`
- **Example:**
  - Expected: "I want to book a demo" (5 words)
  - Actual: "I want to book a demo" (5 words)
  - Errors: 0
  - Accuracy: 1.0 (100%)

```typescript
validateAIResponse(response: any, responseText: string): { isValid: boolean; errors?: string[] }
```
**Purpose:** Comprehensive validation using validators
- **Checks:**
  1. JSON structure (has confidence, intent)
  2. Confidence threshold (> 0.7)
  3. Safety (no PII, toxic content, unsafe URLs)
- **Returns:** Validation result with error list

---

## 🚀 How to Run Tests

### Basic Commands

```bash
# Run all tests
npm test

# Run with UI (interactive)
npm run test:ui

# Run specific test file
npx playwright test tests/conversation.spec.ts

# Run specific test by name
npx playwright test -g "RAG: Retrieve pricing"

# Run in headed mode (see browser)
npx playwright test --headed

# Run with verbose output
npx playwright test --reporter=list

# Run and show last 100 lines only
npm test 2>&1 | tail -100
```

### Understanding Output

```bash
✓  [chromium] › tests/conversation.spec.ts:23:13 › Scenario: RAG: Retrieve pricing
  [INFO] [API] POST /conversations/inbound { query: "How much..." }
  [Metric] Faithfulness Score: 100.0%
  ✅ Passed: RAG: Retrieve pricing

✗  [chromium] › tests/conversation.spec.ts:75:9 › DEMO: Low Confidence Threshold Failure
  Error: expect(received).toBe(expected)
  Expected: true
  Received: false
```

---

## 📁 Where Logs & Test Results Are Stored

### 1. **Test Results Location**

```bash
test-results/
├── .last-run.json          # Last run metadata
├── chromium-*/             # Browser-specific results
│   ├── trace.zip           # Execution traces
│   └── test-results/       # Individual test results
```

**Access HTML Report:**
```bash
# After running tests, open:
playwright-report/index.html

# Or run:
npx playwright show-report
```

### 2. **Application Logs (Mock)**

**Location:** In-memory (during test execution)
- Logs are stored in `MockLogService.logStore` array
- Cleared before each test
- Logged to console with `[BACKEND_LOG]` prefix

**Example Log Output:**
```
[BACKEND_LOG] INFO: Inbound Message Processed {
  contactId: 'contact_001',
  intent: 'pricing_inquiry',
  workflow_id: null
}
```

### 3. **Console Output**

All logs appear in terminal:
- `[INFO]` - General information
- `[ERROR]` - Errors
- `[BACKEND_LOG]` - Simulated backend logs
- `[Metric]` - AI quality metrics
- `[Validator]` - Validation results
- `[DB]` - Database queries

---

## 🔄 Adapting for Real APIs in Interview

### Step 1: Update `utils/config.ts`

```typescript
export const Config = {
    BASE_URL: process.env.API_BASE_URL || "https://api.leadset.ai", // REAL URL
    CONFIDENCE_THRESHOLD: 0.7,
    DB_CONNECTION: process.env.DB_URL || "postgres://prod-db:5432/ai_db"
};
```

### Step 2: Update `utils/apiClients.ts`

**BEFORE (Mock):**
```typescript
async sendInboundMessage(text: string, contactId: string) {
    // Mock logic
    return { status: 200, data: {...} };
}
```

**AFTER (Real API):**
```typescript
async sendInboundMessage(text: string, contactId: string) {
    Logger.info(`[API] POST ${Config.BASE_URL}/conversations/inbound`);
    
    const response = await this.request.post(`${Config.BASE_URL}/conversations/inbound`, {
        data: {
            query: text,
            contactId: contactId
        },
        headers: {
            'Authorization': `Bearer ${process.env.API_TOKEN}`,
            'Content-Type': 'application/json'
        }
    });
    
    return {
        status: response.status(),
        data: await response.json()
    };
}
```

### Step 3: Update Database Client

**BEFORE (Mock):**
```typescript
async getContactRecord(contactId: string) {
    return { contact_id: contactId, tags: ["ai_bot_conversing"] };
}
```

**AFTER (Real DB):**
```typescript
async getContactRecord(contactId: string) {
    // Option 1: Direct DB connection
    const client = new Client({ connectionString: Config.DB_CONNECTION });
    const result = await client.query('SELECT * FROM contacts WHERE contact_id = $1', [contactId]);
    return result.rows[0];
    
    // Option 2: Via API endpoint
    const response = await this.request.get(`${Config.BASE_URL}/contacts/${contactId}`);
    return await response.json();
}
```

### Step 4: Update Log Service

**BEFORE (Mock):**
```typescript
async getLogsBySessionId(sessionId: string) {
    return this.logStore;
}
```

**AFTER (Real Logs - Splunk/Datadog):**
```typescript
async getLogsBySessionId(sessionId: string) {
    // Option 1: Splunk API
    const response = await fetch(`https://splunk.company.com/api/search`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${process.env.SPLUNK_TOKEN}` },
        body: JSON.stringify({
            query: `search session_id="${sessionId}"`
        })
    });
    return await response.json();
    
    // Option 2: Datadog API
    // Similar approach with Datadog API
}
```

### Step 5: Environment Variables

Create `.env` file:
```bash
API_BASE_URL=https://api.leadset.ai
API_TOKEN=your_token_here
DB_URL=postgres://prod-db:5432/ai_db
SPLUNK_TOKEN=your_splunk_token
```

Load in `playwright.config.ts`:
```typescript
import dotenv from 'dotenv';
dotenv.config();
```

### Interview Checklist: What to Ask/Verify

✅ **API Endpoints:**
- [ ] Base URL
- [ ] Authentication method (Bearer token, API key, OAuth)
- [ ] Request/response formats (JSON schema)
- [ ] Rate limits
- [ ] Error codes

✅ **Database:**
- [ ] Connection string
- [ ] Table schemas
- [ ] Query permissions
- [ ] Read-only access for tests?

✅ **Logs:**
- [ ] Log aggregation tool (Splunk, Datadog, CloudWatch)
- [ ] API access to logs
- [ ] Log retention period
- [ ] Session ID format

✅ **Test Data:**
- [ ] Test environment URL
- [ ] Test accounts/credentials
- [ ] Data cleanup procedures
- [ ] Can we create test contacts?

✅ **AI-Specific:**
- [ ] Confidence threshold (what's acceptable?)
- [ ] Faithfulness threshold
- [ ] WER threshold for voice
- [ ] Latency SLAs
- [ ] Fallback response format

---

## 🤖 AI Product Behavior Coverage

### ✅ What We're Testing

1. **Hallucination Detection** ✅
   - **Test:** Faithfulness evaluation
   - **How:** Compares AI response to source context
   - **Threshold:** > 0.7 (70% of key terms must match context)

2. **Confidence Thresholds** ✅
   - **Test:** `validateConfidence()` in validators
   - **How:** Checks `confidence` field > 0.7
   - **Edge Case:** Low confidence triggers validation failure

3. **NLP Response Validation** ✅
   - **Structure:** Validates JSON has required fields
   - **Intent:** Validates intent classification
   - **Relevance:** Checks if answer addresses question
   - **Safety:** PII, toxicity, unsafe content

4. **Fallback Responses** ✅
   - **Test:** "Can I buy a spaceship here?"
   - **Expected:** Fallback intent with "I cannot help"
   - **Validation:** Faithfulness = 1.0 for fallbacks

5. **Sentiment Analysis** ✅
   - **Test:** Angry customer scenario
   - **Validation:** Sentiment accuracy check
   - **Edge Case:** Negative sentiment mapping

6. **Transcription Accuracy (WER)** ✅
   - **Test:** Voice transcription
   - **Metric:** Word Error Rate
   - **Threshold:** > 0.9 (90% accuracy)

7. **Latency SLAs** ✅
   - **Text API:** < 2000ms
   - **Voice API:** < 1000ms
   - **Validation:** Real-time measurement

### Example: Demonstrating AI Behavior Understanding

**In Interview, Explain:**

> "I'm testing AI-specific edge cases:
> 
> 1. **Hallucination:** The faithfulness metric ensures AI doesn't make up facts. If response mentions 'spaceship' but context only has 'dental services', that's a hallucination.
> 
> 2. **Confidence Thresholds:** AI responses have confidence scores. Below 0.7, we flag as uncertain and may trigger human review.
> 
> 3. **NLP Validation:** I validate:
>    - Intent classification (booking vs. pricing)
>    - Answer relevance (does it answer the question?)
>    - Structure (has required fields)
> 
> 4. **Fallback Handling:** When AI can't answer safely, it should return a generic fallback, not hallucinate."

---

## 🎯 Quick Reference: Running Tests in Interview

```bash
# 1. Install dependencies (if needed)
npm install

# 2. Run all tests
npm test

# 3. Run with UI to show interactively
npm run test:ui

# 4. Run specific test
npx playwright test -g "RAG"

# 5. Show HTML report
npx playwright show-report

# 6. View logs in real-time
npm test 2>&1 | grep -E "\[INFO\]|\[ERROR\]|\[Metric\]"
```

---

## 📝 Summary

✅ **Code Structure:** Modular, reusable utilities
✅ **AI Metrics:** Faithfulness, WER, Safety, Confidence
✅ **End-to-End:** API → Logs → DB → Response validation
✅ **Edge Cases:** Hallucination, low confidence, toxicity
✅ **Real API Ready:** Easy to swap mocks for real endpoints
✅ **Interview Ready:** Comprehensive coverage of Round 1 requirements

**Key Files:**
- `tests/conversation.spec.ts` - Main test suite
- `tests/voice.spec.ts` - Voice AI tests
- `utils/aiQualityEvaluator.ts` - AI metrics
- `utils/apiClients.ts` - API calls (update for real APIs)
- `utils/validators.ts` - Structure/confidence validation
- `test-results/` - Test execution results
- `playwright-report/` - HTML test report

