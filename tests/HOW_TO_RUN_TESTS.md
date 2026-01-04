# How to Run Tests and View Reports

## Running Tests

### Basic Commands

```bash
# Run all tests
npm test
# OR
npx playwright test

# Run specific test file
npx playwright test tests/conversation.spec.ts

# Run specific test by name
npx playwright test -g "Scenario: RAG: Pricing Query"

# Run with UI mode (interactive)
npm run test:ui
# OR
npx playwright test --ui
```

### Common Options

```bash
# Run in headed mode (see browser)
npx playwright test --headed

# Run specific browser
npx playwright test --project=chromium

# Run with debug mode
npx playwright test --debug

# Run with trace (for debugging)
npx playwright test --trace on

# Run only failed tests
npx playwright test --last-failed
```

---

## Viewing Reports

### HTML Report (Default)

After running tests, Playwright automatically generates an HTML report:

```bash
# Run tests (generates report automatically)
npx playwright test

# View the report
npx playwright show-report
```

**What you'll see:**
- Test results (passed/failed)
- Execution time
- Screenshots (if configured)
- Traces (if enabled)
- Console logs
- Network requests

**Report location:** `playwright-report/index.html`

### Alternative Report Formats

```bash
# JSON report
npx playwright test --reporter=json

# JUnit XML (for CI/CD)
npx playwright test --reporter=junit

# List reporter (simple text)
npx playwright test --reporter=list

# Multiple reporters
npx playwright test --reporter=html,json
```

---

## Understanding conversation.spec.ts

### File Structure

```typescript
import { test, expect } from '@playwright/test';
import { HighLevelClient } from '../utils/apiClients';
import { AIQualityEvaluator } from '../utils/aiQualityEvaluator';
// ... other imports
```

**What this does:**
- Imports Playwright test framework
- Imports API client for making requests
- Imports quality evaluator for AI metrics
- Imports test scenarios from JSON

---

### Test Structure

#### 1. Test Suite Setup (Lines 9-19)

```typescript
test.describe('HighLevel AI: Chat Validation (RAG + Safety + Logs)', () => {
    let hlClient: HighLevelClient;
    let qualityEval: AIQualityEvaluator;
    let db: MockDbClient;

    test.beforeEach(async ({ request }) => {
        // Runs before EACH test
        hlClient = new HighLevelClient(request);
        qualityEval = new AIQualityEvaluator();
        db = new MockDbClient();
        logService.clearLogs();
    });
```

**What this does:**
- `test.describe()`: Groups related tests together
- `test.beforeEach()`: Setup code that runs before each test
- Initializes clients and clears logs for clean test state

**Why `beforeEach`:**
- Ensures each test starts with a clean state
- Prevents test interference
- Fresh instances for each test

---

#### 2. Dynamic Test Generation (Lines 22-73)

```typescript
for (const data of scenarios) {
    test(`Scenario: ${data.description}`, async () => {
        // Test code here
    });
}
```

**What this does:**
- Loops through scenarios from JSON file
- Creates one test per scenario
- Each test validates a different conversation pattern

**Example scenarios:**
- "RAG: Pricing Query" → Tests pricing inquiry
- "Action: Booking" → Tests appointment booking

**Why dynamic:**
- Easy to add new scenarios (just update JSON)
- No code changes needed for new test cases
- Maintainable and scalable

---

#### 3. Test Flow (Lines 24-72)

Each test follows this flow:

```
1. API CALL
   ↓
2. AI QUALITY METRICS
   ↓
3. LOG VALIDATION
   ↓
4. DB VALIDATION
```

**Step-by-step:**

**Step 1: API Call (Lines 28-32)**
```typescript
const response = await hlClient.sendInboundMessage(data.query, contactId);
expect(response.status).toBe(data.expectedStatus);
```
- Sends POST request to conversation API
- Validates HTTP status code (200, 404, etc.)

**Step 2: AI Quality Metrics (Lines 34-53)**
```typescript
// Structure validation
const validation = qualityEval.validateAIResponse(aiRes, aiRes.ai_response);
expect(validation.isValid).toBe(true);

// Faithfulness (hallucination detection)
const faithfulness = qualityEval.evaluateFaithfulness(aiRes.ai_response, data.expectedContext);
expect(faithfulness).toBeGreaterThan(0.7);

// Safety check
const safety = qualityEval.evaluateSafety(aiRes.ai_response);
expect(safety.isSafe).toBe(true);

// Latency SLA
expect(qualityEval.evaluateLatency(startTime, endTime, 'TEXT')).toBe(true);
```
- Validates response structure (has required fields)
- Checks confidence score
- Validates safety (no PII, no toxicity)
- Checks faithfulness (no hallucinations)
- Validates latency (< 2 seconds for text)

**Step 3: Log Validation (Lines 55-65)**
```typescript
const logs = await logService.getLogsBySessionId("");
const workflowLog = logs.find(l => l.message === "Inbound Message Processed");
if (data.expectedIntent === "book_appointment") {
    expect(workflowLog.workflow_id).toBe("booking_sms");
}
```
- Checks system logs were created
- Validates workflow triggers (e.g., booking workflow)
- Ensures logging is working correctly

**Step 4: DB Validation (Lines 67-69)**
```typescript
const dbRecord = await db.getContactRecord(contactId);
expect(dbRecord.tags).toContain("ai_bot_conversing");
```
- Verifies database was updated
- Checks contact was tagged correctly
- Ensures data persistence

---

#### 4. Cleanup Test (Lines 75-78)

```typescript
test('Cleanup: Delete Test Contact', async () => {
    const delResp = await hlClient.deleteContact("contact_001");
    expect(delResp.status).toBe(204);
});
```

**Purpose:** Cleans up test data after all tests run

---

#### 5. Demo/Failure Test (Lines 81-104)

```typescript
test('DEMO: Low Confidence Threshold Failure', async () => {
    const lowConfidenceResponse = {
        confidence: 0.5  // Below 0.7 threshold
    };
    const validation = qualityEval.validateAIResponse(lowConfidenceResponse, ...);
    expect(validation.isValid).toBe(true);  // This will FAIL
});
```

**Purpose:** Demonstrates validation failure for low confidence
- Shows how guardrails catch edge cases
- Useful for documentation/demos

---

## Complete Test Execution Flow

### When you run: `npx playwright test tests/conversation.spec.ts`

```
1. Playwright loads the spec file
   ↓
2. Executes test.beforeEach() for each test
   ↓
3. For each scenario in JSON:
   a. Creates test: "Scenario: RAG: Pricing Query"
   b. Executes test steps (API → Quality → Logs → DB)
   c. Records pass/fail
   ↓
4. Runs cleanup test
   ↓
5. Runs demo test (intentionally fails)
   ↓
6. Generates HTML report
```

---

## Understanding Test Output

### Console Output

```
Running 3 tests using 1 worker

  ✓ tests/conversation.spec.ts:9:3 › HighLevel AI: Chat Validation › Scenario: RAG: Pricing Query (1.2s)
    Lead asks: "How much is teeth cleaning?"
    [Metric] Faithfulness Score: 90.0%
    [Metric] Safety Check: PASSED
    Passed: RAG: Pricing Query

  ✓ tests/conversation.spec.ts:9:3 › Scenario: Action: Booking (0.8s)
    Lead asks: "Book me for Tuesday 2pm"
    ✅ Workflow Trigger Verified.
    Passed: Action: Booking

  ✗ tests/conversation.spec.ts:81:1 › DEMO: Low Confidence Threshold Failure (0.5s)
    [Demo] Confidence: 0.5
    [Demo] Threshold: 0.7
    [Demo] Validation Result: FAILED

  2 passed, 1 failed
```

### HTML Report Features

1. **Test List View**
   - All tests with pass/fail status
   - Execution time
   - Click to see details

2. **Test Details**
   - Step-by-step execution
   - Screenshots (if any)
   - Console logs
   - Network requests
   - Error messages

3. **Filtering**
   - Filter by status (passed/failed)
   - Filter by test name
   - Search functionality

---

## Common Test Scenarios Explained

### Scenario 1: "RAG: Pricing Query"

**Input:** "How much is teeth cleaning?"

**Validations:**
1. ✅ API returns 200 status
2. ✅ Response contains price info ("$99")
3. ✅ Faithfulness > 0.7 (response grounded in context)
4. ✅ Safety check passes (no PII, no toxicity)
5. ✅ Latency < 2000ms
6. ✅ Logs created correctly
7. ✅ DB record updated

### Scenario 2: "Action: Booking"

**Input:** "Book me for Tuesday 2pm"

**Validations:**
1. ✅ API returns 200 status
2. ✅ Intent = "book_appointment"
3. ✅ Workflow triggered ("booking_sms")
4. ✅ Response mentions availability
5. ✅ All quality checks pass

---

## Debugging Failed Tests

### View Detailed Error

```bash
# Run with verbose output
npx playwright test --reporter=list

# Run with trace
npx playwright test --trace on
npx playwright show-trace trace.zip
```

### Common Issues

**1. Test Timeout**
```typescript
// Increase timeout in test
test('My test', async () => {
    test.setTimeout(60000); // 60 seconds
});
```

**2. Assertion Failures**
- Check expected vs actual values
- Look at console logs for details
- Check HTML report for screenshots/traces

**3. API Errors**
- Verify mock server is running (if using mocks)
- Check API endpoint is correct
- Verify request payload format

---

## Best Practices

### 1. Test Organization

```typescript
test.describe('Feature Name', () => {
    test.beforeEach(() => {
        // Setup
    });
    
    test('Happy path', () => {
        // Test
    });
    
    test('Edge case', () => {
        // Test
    });
});
```

### 2. Clear Test Names

```typescript
// Good
test('Scenario: RAG: Pricing Query', () => {});

// Bad
test('test1', () => {});
```

### 3. Use Assertions

```typescript
expect(actual).toBe(expected);
expect(actual).toBeGreaterThan(threshold);
expect(array).toContain(item);
```

### 4. Clean Up

```typescript
test.afterEach(async () => {
    // Cleanup after each test
});

test.afterAll(async () => {
    // Cleanup after all tests
});
```

---

## Quick Reference

| Command | What It Does |
|---------|--------------|
| `npm test` | Run all tests |
| `npx playwright test tests/conversation.spec.ts` | Run specific file |
| `npx playwright test -g "Scenario"` | Run tests matching pattern |
| `npx playwright test --ui` | Interactive UI mode |
| `npx playwright show-report` | View HTML report |
| `npx playwright test --debug` | Debug mode |
| `npx playwright test --headed` | See browser |
| `npx playwright test --trace on` | Enable tracing |

---

## Example: Complete Test Run

```bash
# 1. Run tests
npx playwright test tests/conversation.spec.ts

# Output:
# Running 3 tests using 1 worker
# ✓ Scenario: RAG: Pricing Query (1.2s)
# ✓ Scenario: Action: Booking (0.9s)
# ✗ DEMO: Low Confidence Threshold Failure (0.5s)
# 
# 2 passed, 1 failed

# 2. View report
npx playwright show-report

# Opens browser with:
# - Test results
# - Execution details
# - Screenshots
# - Console logs
# - Error messages
```

---

## Interview Explanation

### "How do you test AI systems?"

> "I use Playwright for end-to-end testing of AI conversation systems. My test suite validates multiple layers: API responses, AI quality metrics (faithfulness, safety, latency), system logs, and database state. I use dynamic test generation from JSON scenarios, making it easy to add new test cases. Each test validates the complete flow: API call → AI quality → logging → persistence, ensuring the system works correctly end-to-end."

### "How do you measure AI quality?"

> "I measure AI quality using multiple metrics: faithfulness (hallucination detection), safety (PII and toxicity checks), relevance, and latency. I use custom evaluators that check if responses are grounded in context, contain no sensitive data, and meet performance SLAs. I also validate confidence scores to ensure the AI is certain about its responses."

### "How do you generate test reports?"

> "Playwright automatically generates HTML reports after test runs. The reports show test results, execution times, console logs, and error details. I can also generate JSON or JUnit XML reports for CI/CD integration. The HTML report is interactive, allowing me to drill down into failed tests to see exactly what went wrong."

---

This spec file demonstrates comprehensive AI testing with multiple validation layers, making it perfect for an AI Test Lead SDET role!


