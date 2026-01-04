from locust import HttpUser, task, between, events
import json
import random
import time
from pathlib import Path


class ConversationAIUser(HttpUser):
    wait_time = between(1, 3) 
    
    def on_start(self):
        self.contact_id = f"contact_{random.randint(1000, 9999)}"
        self.conversation_scenarios = self.load_scenarios()
        print(f"User {self.contact_id} started")
    
    def load_scenarios(self):
        try:
            scenarios_path = Path(__file__).parent.parent / "test_data" / "conversation_scanarios.json"
            with open(scenarios_path, 'r') as f:
                return json.load(f)
        except Exception as e:
            print(f"Warning: Could not load scenarios: {e}")
            return [
                {
                    "id": "scenario_01",
                    "query": "How much is teeth cleaning?",
                    "expectedIntent": "pricing_inquiry"
                },
                {
                    "id": "scenario_02",
                    "query": "Book me for Tuesday 2pm",
                    "expectedIntent": "book_appointment"
                }
            ]
    
    @task(3)
    def pricing_inquiry(self):
        query = "How much is teeth cleaning?"
        self.send_conversation_request(query, "pricing_inquiry")
    
    @task(2)
    def booking_request(self):
        queries = [
            "Book me for Tuesday 2pm",
            "I want to schedule an appointment",
            "Can I book for next week?"
        ]
        query = random.choice(queries)
        self.send_conversation_request(query, "book_appointment")
    
    @task(1)
    def general_inquiry(self):
        queries = [
            "What are your office hours?",
            "Where are you located?",
            "Do you accept insurance?",
            "What services do you offer?"
        ]
        query = random.choice(queries)
        self.send_conversation_request(query, "general_inquiry")
    
    @task(1)
    def random_scenario(self):
        if self.conversation_scenarios:
            scenario = random.choice(self.conversation_scenarios)
            self.send_conversation_request(
                scenario.get('query', 'Hello'),
                scenario.get('expectedIntent', 'general_inquiry')
            )
    
    def send_conversation_request(self, query: str, expected_intent: str):
        headers = {
            "Content-Type": "application/json"
        }
        
        payload = {
            "query": query,
            "contactId": self.contact_id
        }
        
        # Make POST request to conversation endpoint
        with self.client.post(
            "/conversations/inbound",
            json=payload,
            headers=headers,
            catch_response=True,
            name=f"conversation_{expected_intent}"
        ) as response:
            # Check for connection errors first
            if response.status_code == 0:
                response.failure(f"Connection error: Unable to connect to {self.client.base_url}")
                return
            if response.status_code == 200:
                try:
                    data = response.json()
                    
                    # Validate response structure
                    if 'ai_response' in data and 'intent' in data:
                        # Check if intent matches (optional validation)
                        actual_intent = data.get('intent', '')
                        confidence = data.get('confidence', 0)
                        
                        # Log success with context
                        response.success()
                        
                        # Optional: Fail if confidence is too low
                        if confidence < 0.7:
                            response.failure(f"Low confidence: {confidence}")
                        
                    else:
                        response.failure("Invalid response structure")
                        
                except json.JSONDecodeError:
                    response.failure("Invalid JSON response")
            else:
                response.failure(f"HTTP {response.status_code}")


class ConversationAIUserWithValidation(ConversationAIUser):
    wait_time = between(2, 5)
    @task(1)
    def validate_response_quality(self):
        query = "How much is teeth cleaning?"
        
        headers = {
            "Content-Type": "application/json"
        }
        
        payload = {
            "query": query,
            "contactId": self.contact_id
        }
        
        start_time = time.time()
        
        with self.client.post(
            "/conversations/inbound",
            json=payload,
            headers=headers,
            catch_response=True,
            name="conversation_with_validation"
        ) as response:
            latency = (time.time() - start_time) * 1000  # Convert to ms
            
            if response.status_code == 200:
                try:
                    data = response.json()
                    ai_response = data.get('ai_response', '')
                    
                    # Quality checks
                    checks_passed = 0
                    total_checks = 3
                    
                    is_pricing_query = any(term in query.lower() for term in ['price', 'cost', 'how much'])
                    if is_pricing_query:
                        if '$' in ai_response or 'price' in ai_response.lower() or 'cost' in ai_response.lower():
                            checks_passed += 1
                        else:
                            # Pricing query but no price in response - this is a failure
                            pass  # Don't increment
                    else:
                        # Not a pricing query, so this check doesn't apply - count as pass
                        checks_passed += 1
                    
                    # Check 2: Response is not empty
                    if len(ai_response) > 10:
                        checks_passed += 1
                    
                    # Check 3: Latency is acceptable (< 2 seconds)
                    if latency < 2000:
                        checks_passed += 1
                    
                    if checks_passed == total_checks:
                        response.success()
                    else:
                        response.failure(
                            f"Quality check failed: {checks_passed}/{total_checks} passed, "
                            f"latency: {latency:.0f}ms"
                        )
                        
                except json.JSONDecodeError:
                    response.failure("Invalid JSON response")
            else:
                response.failure(f"HTTP {response.status_code}")


# Event hooks for custom metrics
@events.request.add_listener
def on_request(request_type, name, response_time, response_length, exception, **kwargs):
    """Custom event handler for requests"""
    if exception:
        print(f"Request failed: {name} - {exception}")
    elif response_time > 2000:  # Log slow requests
        print(f"Slow request: {name} took {response_time}ms")


@events.test_start.add_listener
def on_test_start(environment, **kwargs):
    """Called when the test starts"""
    print("=" * 80)
    print("Starting Locust Load Test for Conversation AI API")
    print("=" * 80)
    print(f"Target host: {environment.host}")
    print(f"Users: {environment.runner.target_user_count if hasattr(environment.runner, 'target_user_count') else 'N/A'}")


@events.test_stop.add_listener
def on_test_stop(environment, **kwargs):
    """Called when the test stops"""
    print("=" * 80)
    print("Load Test Completed")
    print("=" * 80)


# Configuration
# To run with different user classes, use: locust -f locustfile.py --classes ConversationAIUserWithValidation

