"""
RAGAS evaluation for conversation tests using official RAGAS library
Uses built-in RAGAS metrics for RAG quality evaluation
"""

import json
import sys
from pathlib import Path

# Add parent directory to path to import shared utilities
sys.path.append(str(Path(__file__).parent.parent.parent))

from ragas import evaluate
from ragas.metrics import (
    faithfulness,
    answer_relevancy,
    context_precision,
    context_recall,
    context_relevancy
)
from datasets import Dataset
from utils.apiClients import HighLevelClient


def load_conversation_scenarios():
    """Load conversation test scenarios from JSON"""
    scenarios_path = Path(__file__).parent.parent.parent / "test_data" / "conversation_scanarios.json"
    with open(scenarios_path, 'r') as f:
        return json.load(f)


def execute_conversation_test(query: str, contact_id: str = "contact_001"):
    """Execute a conversation API call and return the response"""
    try:
        client = HighLevelClient(None)  # Mock request context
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


def evaluate_with_ragas(scenario):
    """
    Evaluate a conversation scenario using RAGAS's built-in metrics
    
    Args:
        scenario: Dict with query, expectedContext, expectedIntent, etc.
    
    Returns:
        Dict with all metric scores
    """
    # Execute the test to get actual output
    api_response = execute_conversation_test(scenario['query'])
    actual_output = api_response.get('ai_response', '')
    
    # Prepare data in RAGAS format
    # RAGAS expects: question, answer, contexts, ground_truths (optional)
    data = {
        "question": [scenario['query']],
        "answer": [actual_output],
        "contexts": [scenario.get('expectedContext', [])],
        "ground_truths": [scenario.get('expectedContext', [])]  # Using context as ground truth
    }
    
    # Create Dataset for RAGAS
    dataset = Dataset.from_dict(data)
    
    # Define metrics to evaluate
    metrics = [
        faithfulness,
        answer_relevancy,
        context_precision,
        context_recall,
        context_relevancy
    ]
    
    # Run evaluation
    try:
        result = evaluate(
            dataset=dataset,
            metrics=metrics
        )
        
        # Extract scores from RAGAS result
        scores = result.to_pandas().iloc[0].to_dict()
        
        return {
            'faithfulness': scores.get('faithfulness', 0.0),
            'answer_relevancy': scores.get('answer_relevancy', 0.0),
            'context_precision': scores.get('context_precision', 0.0),
            'context_recall': scores.get('context_recall', 0.0),
            'context_relevancy': scores.get('context_relevancy', 0.0),
            'overall_score': (
                scores.get('faithfulness', 0.0) * 0.25 +
                scores.get('answer_relevancy', 0.0) * 0.25 +
                scores.get('context_precision', 0.0) * 0.2 +
                scores.get('context_recall', 0.0) * 0.2 +
                scores.get('context_relevancy', 0.0) * 0.1
            )
        }
    except Exception as e:
        print(f"Error in RAGAS evaluation: {e}")
        import traceback
        traceback.print_exc()
        # Return default scores on error
        return {
            'faithfulness': 0.0,
            'answer_relevancy': 0.0,
            'context_precision': 0.0,
            'context_recall': 0.0,
            'context_relevancy': 0.0,
            'overall_score': 0.0
        }


def main():
    """Run RAGAS evaluation on all conversation scenarios"""
    print("=" * 80)
    print("RAGAS: Conversation Evaluation using Official Library")
    print("=" * 80)
    
    scenarios = load_conversation_scenarios()
    
    all_results = []
    
    for scenario in scenarios:
        print(f"\n{'=' * 80}")
        print(f"Evaluating: {scenario['description']}")
        print(f"Query: {scenario['query']}")
        print(f"Expected Context: {scenario.get('expectedContext', [])}")
        print(f"{'=' * 80}")
        
        try:
            results = evaluate_with_ragas(scenario)
            all_results.append({
                'scenario': scenario['description'],
                'results': results
            })
            
            # Print detailed results
            print(f"\n📊 Evaluation Results:")
            print(f"  Faithfulness: {results['faithfulness']:.3f}")
            print(f"  Answer Relevancy: {results['answer_relevancy']:.3f}")
            print(f"  Context Precision: {results['context_precision']:.3f}")
            print(f"  Context Recall: {results['context_recall']:.3f}")
            print(f"  Context Relevancy: {results['context_relevancy']:.3f}")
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
        avg_faithfulness = sum(r['results']['faithfulness'] for r in all_results) / len(all_results)
        avg_relevancy = sum(r['results']['answer_relevancy'] for r in all_results) / len(all_results)
        avg_overall = sum(r['results']['overall_score'] for r in all_results) / len(all_results)
        
        print(f"\nAverage Scores:")
        print(f"  Faithfulness: {avg_faithfulness:.3f}")
        print(f"  Answer Relevancy: {avg_relevancy:.3f}")
        print(f"  Overall: {avg_overall:.3f}")


if __name__ == "__main__":
    main()

