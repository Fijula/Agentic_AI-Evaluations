# Load Testing with Locust

This directory contains Locust load testing scripts for the Conversation AI API.

## What is Locust?

Locust is a Python-based load testing tool that allows you to:
- Simulate thousands of concurrent users
- Define user behavior with Python code
- Monitor real-time statistics
- Generate detailed HTML reports

## Installation

```bash
cd load_testing
pip install -r requirements.txt
pip install -r mock_server_requirements.txt
```

## Quick Start (With Mock Server)

Since the current codebase uses mocks, you need to start a mock API server first:

**Terminal 1 - Start Mock Server:**
```bash
cd load_testing
python mock_server.py
```

**Terminal 2 - Run Locust:**
```bash
cd load_testing
locust -f locustfile.py --host=http://localhost:3000
```

Then open http://localhost:8089 in your browser.

## Running Load Tests

### Basic Usage

```bash
# Start Locust web UI (default: http://localhost:8089)
locust -f locustfile.py --host=http://localhost:3000

# Or specify host via command line
locust -f locustfile.py --host=https://api.example.com
```

### Headless Mode (No UI)

```bash
# Run with specific number of users and spawn rate
locust -f locustfile.py \
  --host=http://localhost:3000 \
  --users 100 \
  --spawn-rate 10 \
  --run-time 5m \
  --headless

# Save results to CSV
locust -f locustfile.py \
  --host=http://localhost:3000 \
  --users 50 \
  --spawn-rate 5 \
  --run-time 2m \
  --headless \
  --csv=results/load_test
```

### Advanced Options

```bash
# Use specific user class
locust -f locustfile.py \
  --host=http://localhost:3000 \
  --classes ConversationAIUserWithValidation

# Run with tags (if defined)
locust -f locustfile.py \
  --host=http://localhost:3000 \
  --tags pricing booking

# Set log level
locust -f locustfile.py \
  --host=http://localhost:3000 \
  --loglevel DEBUG
```

## User Classes

### 1. ConversationAIUser (Default)
- Basic conversation API testing
- Simulates pricing inquiries, bookings, and general queries
- Weighted tasks (pricing: 3x, booking: 2x, general: 1x)
- Wait time: 1-3 seconds between requests

### 2. ConversationAIUserWithValidation
- Extended user with response quality validation
- Checks response content, latency, and structure
- Wait time: 2-5 seconds between requests
- More thorough but slower

## Test Scenarios

The load test includes:

1. **Pricing Inquiries** (Weight: 3)
   - "How much is teeth cleaning?"
   - Most common user behavior

2. **Booking Requests** (Weight: 2)
   - "Book me for Tuesday 2pm"
   - "I want to schedule an appointment"
   - Common user behavior

3. **General Inquiries** (Weight: 1)
   - "What are your office hours?"
   - "Where are you located?"
   - Less common but important

4. **Random Scenarios**
   - Loads scenarios from `test_data/conversation_scanarios.json`
   - Tests various conversation patterns

## Metrics Tracked

Locust automatically tracks:
- **Response Time**: Average, min, max, median, 95th percentile
- **Requests per Second (RPS)**: Total and per endpoint
- **Failure Rate**: Percentage of failed requests
- **Number of Users**: Concurrent simulated users

## Interpreting Results

### Key Metrics to Watch

1. **Response Time (95th percentile)**
   - Should be < 2000ms for good UX
   - < 1000ms for excellent performance

2. **Failure Rate**
   - Should be < 1% for production
   - Monitor for spikes during load

3. **Requests per Second**
   - Compare with your system's expected capacity
   - Identify bottlenecks

4. **Error Types**
   - HTTP 500: Server errors (check logs)
   - HTTP 429: Rate limiting (adjust spawn rate)
   - Timeouts: System overload

## Example Test Scenarios

### Scenario 1: Light Load
```bash
locust -f locustfile.py \
  --host=http://localhost:3000 \
  --users 10 \
  --spawn-rate 2 \
  --run-time 5m \
  --headless
```

### Scenario 2: Medium Load
```bash
locust -f locustfile.py \
  --host=http://localhost:3000 \
  --users 50 \
  --spawn-rate 5 \
  --run-time 10m \
  --headless
```

### Scenario 3: Heavy Load (Stress Test)
```bash
locust -f locustfile.py \
  --host=http://localhost:3000 \
  --users 200 \
  --spawn-rate 10 \
  --run-time 15m \
  --headless
```

### Scenario 4: Spike Test
```bash
# Rapid ramp-up to test system resilience
locust -f locustfile.py \
  --host=http://localhost:3000 \
  --users 100 \
  --spawn-rate 50 \
  --run-time 2m \
  --headless
```

## Web UI Features

When running with UI (default), you can:

1. **Start/Stop Tests**: Control test execution in real-time
2. **Adjust Users**: Change number of concurrent users on the fly
3. **View Statistics**: Real-time charts and metrics
4. **Download Reports**: Export results as CSV or HTML
5. **View Failures**: See detailed error information

## Customization

### Adding New Tasks

Edit `locustfile.py` and add new `@task` methods:

```python
@task(2)
def custom_scenario(self):
    """Your custom test scenario"""
    query = "Your test query"
    self.send_conversation_request(query, "custom_intent")
```

### Changing Wait Times

Modify the `wait_time` attribute:

```python
wait_time = between(1, 3)  # Random between 1-3 seconds
# OR
wait_time = constant(2)     # Fixed 2 seconds
```

### Adding Custom Metrics

Use Locust's event hooks:

```python
@events.request.add_listener
def on_request(request_type, name, response_time, response_length, exception, **kwargs):
    if response_time > 2000:
        # Log slow requests
        pass
```

## Best Practices

1. **Start Small**: Begin with low user counts and gradually increase
2. **Monitor Resources**: Watch CPU, memory, and network during tests
3. **Test Incrementally**: Run short tests first, then longer ones
4. **Save Results**: Always save CSV/HTML reports for comparison
5. **Test in Staging**: Never run load tests against production without approval
6. **Set Realistic Targets**: Base your targets on actual user behavior

## Troubleshooting

### Connection Refused
- Check if the API server is running
- Verify the host URL is correct
- Check firewall/network settings

### High Failure Rate
- Reduce spawn rate (users per second)
- Check server logs for errors
- Verify API endpoints are correct

### Slow Response Times
- Check server resource usage
- Verify database performance
- Check for bottlenecks in API code

## Integration with CI/CD

You can integrate Locust into your CI/CD pipeline:

```yaml
# Example GitHub Actions
- name: Run Load Tests
  run: |
    pip install -r load_testing/requirements.txt
    locust -f load_testing/locustfile.py \
      --host=${{ env.API_URL }} \
      --users 20 \
      --spawn-rate 2 \
      --run-time 2m \
      --headless \
      --csv=results/load_test
```

## Additional Resources

- [Locust Documentation](https://docs.locust.io/)
- [Locust Best Practices](https://docs.locust.io/en/stable/writing-a-locustfile.html)
- [Performance Testing Guide](https://docs.locust.io/en/stable/configuration.html)

