# DeepEval Evaluation

This directory contains DeepEval evaluation scripts for conversation and voice tests.

## Python Version (Recommended)

DeepEval is primarily a Python library. Use the Python scripts for full functionality:

### Installation

```bash
cd evaluations/deepeval
pip install -r requirements.txt
```

### Running Evaluations

```bash
# From project root
npm run eval:deepeval:conversation:py
npm run eval:deepeval:voice:py

# Or directly from evaluations/deepeval directory
cd evaluations/deepeval
python conversation.eval.py
python voice.eval.py
```

### Features

The Python version uses DeepEval's built-in classes and metrics:

- `LLMTestCase` from `deepeval.test_case`
- Metrics from `deepeval.metrics`:
  - `FaithfulnessMetric` - Checks if response is grounded in context
  - `AnswerRelevancyMetric` - Measures if answer addresses the question
  - `ContextualPrecisionMetric` - Precision of retrieved context
  - `ContextualRecallMetric` - Recall of relevant context
  - `ContextualRelevancyMetric` - Relevancy of context to query

### Example Usage

```python
from deepeval.test_case import LLMTestCase
from deepeval.metrics import FaithfulnessMetric

# Create test case
test_case = LLMTestCase(
    input="How much is teeth cleaning?",
    actual_output="Teeth Cleaning: $99",
    retrieval_context=["Teeth Cleaning: $99"]
)

# Measure metric
metric = FaithfulnessMetric(threshold=0.7)
metric.measure(test_case=test_case)

print(f"Score: {metric.score}")
print(f"Success: {metric.success}")
```

## TypeScript Version

The TypeScript version (`conversation.eval.ts`) is a Playwright test that:
- Can use `deepeval-ts` if installed (npm package)
- Falls back to manual metric calculations if library not available
- Integrates with existing Playwright test suite

### Running TypeScript Version

```bash
# From project root
npm run eval:deepeval:conversation
```

## Differences

| Feature | Python (deepeval) | TypeScript (deepeval-ts) |
|---------|------------------|-------------------------|
| LLMTestCase | ✅ Built-in | ⚠️ May differ |
| Metrics | ✅ Full suite | ⚠️ Limited |
| LLM Integration | ✅ Built-in | ⚠️ Manual |
| Recommended | ✅ Yes | ⚠️ For Playwright integration only |

## Best Practice

1. **Use Python version** for comprehensive evaluation with all DeepEval features
2. **Use TypeScript version** for integration with Playwright test suite
3. **Run both** to compare results and ensure consistency

