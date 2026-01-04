# Locustfile.py - Complete Explanation

## Overview

This file defines **load testing behavior** for the Conversation AI API using Locust. It simulates multiple users making requests to test system performance under load.

---

## File Structure

### 1. Imports (Lines 1-5)

```python
from locust import HttpUser, task, between, events
import json, random, time
from pathlib import Path
```

**What this does:**
- `HttpUser`: Base class for users that make HTTP requests
- `task`: Decorator to mark methods as tasks users will perform
- `between`: Defines random wait time between requests
- `events`: Hooks for test lifecycle events

---

## 2. Main User Class: `ConversationAIUser` (Lines 8-133)

### Purpose
Simulates a typical user interacting with the Conversation AI API.

### Key Components

#### A. Wait Time (Line 12)
```python
wait_time = between(1, 3)  # Wait 1-3 seconds between requests
```
**Why:** Simulates realistic human behavior - users don't spam requests instantly.

#### B. User Initialization (Lines 14-18)
```python
def on_start(self):
    self.contact_id = f"contact_{random.randint(1000, 9999)}"
    self.conversation_scenarios = self.load_scenarios()
```
**What happens:**
- Each simulated user gets a unique contact ID
- Loads test scenarios from JSON file
- Runs once when user starts

#### C. Loading Scenarios (Lines 20-40)
```python
def load_scenarios(self):
    scenarios_path = Path(__file__).parent.parent / "test_data" / "conversation_scanarios.json"
```
**Purpose:** Loads real test scenarios from your test data file, with fallback if file not found.

#### D. Tasks (Lines 42-79)

Tasks define what users do. The `@task(weight)` decorator determines frequency:

**Task 1: Pricing Inquiry (Weight: 3)**
```python
@task(3)
def pricing_inquiry(self):
    query = "How much is teeth cleaning?"
```
- **Weight 3** = Most common (3x more likely than weight 1)
- Simulates users asking about prices

**Task 2: Booking Request (Weight: 2)**
```python
@task(2)
def booking_request(self):
    queries = ["Book me for Tuesday 2pm", ...]
```
- **Weight 2** = Common (2x more likely)
- Randomly picks from multiple booking queries

**Task 3: General Inquiry (Weight: 1)**
```python
@task(1)
def general_inquiry(self):
    queries = ["What are your office hours?", ...]
```
- **Weight 1** = Less common
- Randomly picks from general questions

**Task 4: Random Scenario (Weight: 1)**
```python
@task(1)
def random_scenario(self):
    scenario = random.choice(self.conversation_scenarios)
```
- Uses scenarios from JSON file
- Tests various conversation patterns

**Task Probability:**
- Total weight: 3 + 2 + 1 + 1 = 7
- Pricing: 3/7 = 43% chance
- Booking: 2/7 = 29% chance
- General: 1/7 = 14% chance
- Random: 1/7 = 14% chance

#### E. Request Sending (Lines 81-133)

```python
def send_conversation_request(self, query: str, expected_intent: str):
    payload = {
        "query": query,
        "contactId": self.contact_id
    }
    
    with self.client.post("/conversations/inbound", ...) as response:
        # Validation logic
```

**What happens:**
1. Creates JSON payload with query and contact ID
2. Sends POST request to `/conversations/inbound`
3. Validates response:
   - Checks HTTP 200 status
   - Validates JSON structure
   - Checks for `ai_response` and `intent` fields
   - Validates confidence score (> 0.7)
4. Marks as success/failure in Locust metrics

**Error Handling:**
- Connection errors (status 0)
- Invalid JSON
- Missing response fields
- Low confidence scores

---

## 3. Extended User Class: `ConversationAIUserWithValidation` (Lines 136-208)

### Purpose
More thorough validation with quality checks beyond basic structure.

### Differences from Base Class

#### A. Longer Wait Time (Line 140)
```python
wait_time = between(2, 5)  # 2-5 seconds (vs 1-3)
```
**Why:** Validation takes more time, so users wait longer.

#### B. Quality Validation Task (Lines 142-208)

```python
@task(1)
def validate_response_quality(self):
    # Measures latency
    # Performs 3 quality checks
```

**Three Quality Checks:**

1. **Price Info Check** (Lines 176-187)
   ```python
   is_pricing_query = any(term in query.lower() for term in ['price', 'cost', 'how much'])
   if is_pricing_query:
       if '$' in ai_response or 'price' in ai_response.lower():
           checks_passed += 1
   ```
   - Detects if query is about pricing
   - Verifies response contains price information
   - Ensures AI gives relevant answers

2. **Non-Empty Response Check** (Lines 189-191)
   ```python
   if len(ai_response) > 10:
       checks_passed += 1
   ```
   - Ensures response has meaningful content
   - Prevents empty or too-short responses

3. **Latency Check** (Lines 193-195)
   ```python
   if latency < 2000:  # 2 seconds
       checks_passed += 1
   ```
   - Measures response time
   - Ensures acceptable performance (< 2 seconds)

**Result:**
- All 3 checks pass → Success
- Any check fails → Failure (with details)

---

## 4. Event Hooks (Lines 211-236)

### A. Request Event Listener (Lines 212-218)
```python
@events.request.add_listener
def on_request(...):
    if exception:
        print(f"Request failed: {name} - {exception}")
    elif response_time > 2000:
        print(f"Slow request: {name} took {response_time}ms")
```
**Purpose:** Logs failures and slow requests for debugging.

### B. Test Start Event (Lines 221-228)
```python
@events.test_start.add_listener
def on_test_start(environment, **kwargs):
    print("Starting Locust Load Test...")
    print(f"Target host: {environment.host}")
```
**Purpose:** Prints test configuration when test begins.

### C. Test Stop Event (Lines 231-236)
```python
@events.test_stop.add_listener
def on_test_stop(environment, **kwargs):
    print("Load Test Completed")
```
**Purpose:** Prints completion message when test ends.

---

## How It Works: Complete Flow

### Step 1: Test Starts
1. Locust reads `locustfile.py`
2. Creates user classes: `ConversationAIUser` and `ConversationAIUserWithValidation`
3. Prints startup messages

### Step 2: Users Spawn
1. Locust spawns users (e.g., 10 users = 5 of each class)
2. Each user calls `on_start()`:
   - Gets unique contact ID
   - Loads scenarios from JSON

### Step 3: Users Execute Tasks
1. Each user waits 1-3 seconds (or 2-5 for validation users)
2. Randomly picks a task based on weights:
   - 43% chance: Pricing inquiry
   - 29% chance: Booking request
   - 14% chance: General inquiry
   - 14% chance: Random scenario
3. Executes task method
4. Sends HTTP POST request to mock server
5. Validates response
6. Records success/failure in Locust

### Step 4: Metrics Collection
- Locust tracks:
  - Response times (avg, min, max, 95th percentile)
  - Requests per second (RPS)
  - Failure rates
  - Number of users

### Step 5: Test Stops
- Prints completion message
- Generates reports (web UI or CSV)

---

## Key Design Decisions

### 1. Two User Classes
**Why:**
- `ConversationAIUser`: Fast, basic validation (most users)
- `ConversationAIUserWithValidation`: Thorough quality checks (subset of users)

**Benefit:** Tests both performance and quality without slowing everything down.

### 2. Weighted Tasks
**Why:** Realistic user behavior - pricing questions are more common than general questions.

**Benefit:** Load test reflects actual usage patterns.

### 3. Response Validation
**Why:** Not just testing if API responds, but if it responds correctly.

**Benefit:** Catches quality degradation under load.

### 4. Error Handling
**Why:** Distinguishes between connection errors, HTTP errors, and validation failures.

**Benefit:** Better debugging and understanding of failure modes.

---

## Interview Talking Points

### "What does this file do?"
> "This file defines load testing behavior for our AI conversation API. It simulates multiple users making requests with realistic behavior patterns - pricing inquiries are 3x more common than general questions. Each user validates responses to ensure both performance and quality are maintained under load."

### "Why two user classes?"
> "We have a base class for fast performance testing and an extended class with thorough quality validation. This lets us test both throughput and response quality without slowing down the entire test suite."

### "How do you ensure realistic load?"
> "We use weighted tasks based on actual usage patterns, realistic wait times between requests (1-3 seconds), and load scenarios from our test data. This gives us confidence that our load tests reflect real-world behavior."

### "What metrics do you track?"
> "Response times (especially 95th percentile), requests per second, failure rates, and quality metrics like confidence scores and response relevance. For AI systems, it's critical to ensure quality doesn't degrade under load."

---

## Example Usage

### Running the Test
```bash
# Start mock server first
python load_testing/mock_server.py

# Run Locust (in another terminal)
locust -f load_testing/locustfile.py --host=http://localhost:3000
```

### What You'll See
- Users spawning and executing tasks
- Real-time metrics in web UI
- Success/failure counts
- Response time distributions
- Quality check results

---

## Summary

This file is a **complete load testing framework** that:
1. ✅ Simulates realistic user behavior
2. ✅ Tests multiple conversation scenarios
3. ✅ Validates both performance and quality
4. ✅ Provides detailed metrics and error reporting
5. ✅ Handles edge cases and errors gracefully

It's production-ready and demonstrates understanding of:
- Load testing best practices
- AI system testing challenges
- Quality validation under load
- Realistic test scenario design

