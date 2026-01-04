"""
DeepEval evaluation for conversation tests using official DeepEval library
Uses LLMTestCase and built-in metrics from deepeval
"""

import json
import sys
from pathlib import Path

# Add parent directory to path to import shared utilities
sys.path.append(str(Path(__file__).parent.parent.parent))

from deepeval.test_case import LLMTestCase
from deepeval.metrics import (
    FaithfulnessMetric,
    AnswerRelevancyMetric,
    ContextualPrecisionMetric,
    ContextualRecallMetric,
    ContextualRelevancyMetric
)
# Import API clients - adjust path as needed
try:
    from utils.apiClients import HighLevelClient
except ImportError:
    # Fallback if running from different directory
    import sys
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).parent.parent.parent))
    from utils.apiClients import HighLevelClient


def load_conversation_scenarios():
    """Load conversation test scenarios from JSON"""
    scenarios_path = Path(__file__).parent.parent.parent / "test_data" / "conversation_scanarios.json"
    with open(scenarios_path, 'r') as f:
        return json.load(f)


def execute_conversation_test(query: str, contact_id: str = "contact_001"):
    """Execute a conversation API call and return the response"""
    # Note: This is a mock - in real scenario, you'd use actual API client
    # For now, we'll simulate the response
    try:
        client = HighLevelClient(None)  # Mock request context
        # Simulate the API call
        response = client.sendInboundMessage(query, contact_id)
        return response['data']
    except Exception as e:
        # Fallback mock response if API client fails
        print(f"Warning: API client failed, using mock response: {e}")
        return {
            'ai_response': 'Mock response',
            'intent': 'general_inquiry',
            'confidence': 0.9
        }


def evaluate_with_deepeval(scenario):
    """
    Evaluate a conversation scenario using DeepEval's built-in metrics
    
    Args:
        scenario: Dict with query, expectedContext, expectedIntent, etc.
    
    Returns:
        Dict with all metric scores
    """
    # Execute the test to get actual output
    api_response = execute_conversation_test(scenario['query'])
    actual_output = api_response.get('ai_response', '')
    
    # Create LLMTestCase using DeepEval's built-in class
    test_case = LLMTestCase(
        input=scenario['query'],
        actual_output=actual_output,
        retrieval_context=scenario.get('expectedContext', [])
    )
    
    # Initialize all DeepEval metrics
    faithfulness_metric = FaithfulnessMetric(threshold=0.7)
    answer_relevancy_metric = AnswerRelevancyMetric(threshold=0.7)
    contextual_precision_metric = ContextualPrecisionMetric(threshold=0.7)
    contextual_recall_metric = ContextualRecallMetric(threshold=0.7)
    contextual_relevancy_metric = ContextualRelevancyMetric(threshold=0.7)
    
    # Measure all metrics
    faithfulness_metric.measure(test_case=test_case)
    answer_relevancy_metric.measure(test_case=test_case)
    contextual_precision_metric.measure(test_case=test_case)
    contextual_recall_metric.measure(test_case=test_case)
    contextual_relevancy_metric.measure(test_case=test_case)
    
    # Collect results
    results = {
        'faithfulness': {
            'score': faithfulness_metric.score,
            'success': faithfulness_metric.success,
            'reason': faithfulness_metric.reason if hasattr(faithfulness_metric, 'reason') else None
        },
        'answer_relevancy': {
            'score': answer_relevancy_metric.score,
            'success': answer_relevancy_metric.success,
            'reason': answer_relevancy_metric.reason if hasattr(answer_relevancy_metric, 'reason') else None
        },
        'contextual_precision': {
            'score': contextual_precision_metric.score,
            'success': contextual_precision_metric.success,
            'reason': contextual_precision_metric.reason if hasattr(contextual_precision_metric, 'reason') else None
        },
        'contextual_recall': {
            'score': contextual_recall_metric.score,
            'success': contextual_recall_metric.success,
            'reason': contextual_recall_metric.reason if hasattr(contextual_recall_metric, 'reason') else None
        },
        'contextual_relevancy': {
            'score': contextual_relevancy_metric.score,
            'success': contextual_relevancy_metric.success,
            'reason': contextual_relevancy_metric.reason if hasattr(contextual_relevancy_metric, 'reason') else None
        },
        'overall_score': (
            faithfulness_metric.score * 0.3 +
            answer_relevancy_metric.score * 0.3 +
            contextual_precision_metric.score * 0.15 +
            contextual_recall_metric.score * 0.15 +
            contextual_relevancy_metric.score * 0.1
        )
    }
    
    return results


def main():
    """Run DeepEval evaluation on all conversation scenarios"""
    print("=" * 80)
    print("DeepEval: Conversation Evaluation using Official Library")
    print("=" * 80)
    
    scenarios = load_conversation_scenarios()
    
    all_results = []
    
    for scenario in scenarios:
        print(f"\n{'=' * 80}")
        print(f"Evaluating: {scenario['description']}")
        print(f"Query: {scenario['query']}")
        print(f"{'=' * 80}")
        
        try:
            results = evaluate_with_deepeval(scenario)
            all_results.append({
                'scenario': scenario['description'],
                'results': results
            })
            
            # Print detailed results
            print(f"\n📊 Evaluation Results:")
            print(f"  Faithfulness: {results['faithfulness']['score']:.3f} ({'✓' if results['faithfulness']['success'] else '✗'})")
            if results['faithfulness']['reason']:
                print(f"    Reason: {results['faithfulness']['reason']}")
            
            print(f"  Answer Relevancy: {results['answer_relevancy']['score']:.3f} ({'✓' if results['answer_relevancy']['success'] else '✗'})")
            if results['answer_relevancy']['reason']:
                print(f"    Reason: {results['answer_relevancy']['reason']}")
            
            print(f"  Contextual Precision: {results['contextual_precision']['score']:.3f} ({'✓' if results['contextual_precision']['success'] else '✗'})")
            if results['contextual_precision']['reason']:
                print(f"    Reason: {results['contextual_precision']['reason']}")
            
            print(f"  Contextual Recall: {results['contextual_recall']['score']:.3f} ({'✓' if results['contextual_recall']['success'] else '✗'})")
            if results['contextual_recall']['reason']:
                print(f"    Reason: {results['contextual_recall']['reason']}")
            
            print(f"  Contextual Relevancy: {results['contextual_relevancy']['score']:.3f} ({'✓' if results['contextual_relevancy']['success'] else '✗'})")
            if results['contextual_relevancy']['reason']:
                print(f"    Reason: {results['contextual_relevancy']['reason']}")
            
            print(f"\n  Overall Score: {results['overall_score']:.3f}")
            
        except Exception as e:
            print(f"❌ Error evaluating scenario: {e}")
            import traceback
            traceback.print_exc()
    
    # Summary
    print(f"\n{'=' * 80}")
    print("Summary")
    print(f"{'=' * 80}")
    
    total_scenarios = len(all_results)
    passed_scenarios = sum(1 for r in all_results if r['results']['overall_score'] >= 0.7)
    
    print(f"Total Scenarios: {total_scenarios}")
    print(f"Passed (Overall Score >= 0.7): {passed_scenarios}")
    print(f"Failed: {total_scenarios - passed_scenarios}")
    
    if all_results:
        avg_overall = sum(r['results']['overall_score'] for r in all_results) / len(all_results)
        print(f"Average Overall Score: {avg_overall:.3f}")


if __name__ == "__main__":
    main()

