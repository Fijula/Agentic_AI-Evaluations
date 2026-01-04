# RAGAS Evaluation

This directory contains RAGAS evaluation scripts for conversation and voice tests.

## Python Version (Recommended)

RAGAS is a Python library. Use the Python scripts for full functionality:

### Installation

```bash
cd evaluations/ragas
pip install -r requirements.txt
```

### Running Evaluations

```bash
# Conversation evaluation
python conversation.eval.py

# Voice evaluation
python voice.eval.py
```

Or from project root:

```bash
npm run eval:ragas:conversation:py
npm run eval:ragas:voice:py
```

### Features

The Python version uses RAGAS's built-in metrics:

- `faithfulness` - Measures if the answer is grounded in the context
- `answer_relevancy` - Measures how relevant the answer is to the question
- `context_precision` - Precision of retrieved context
- `context_recall` - Recall of relevant context
- `context_relevancy` - Relevancy of context to query

### Example Usage

```python
from ragas import evaluate
from ragas.metrics import faithfulness, answer_relevancy, context_precision
from datasets import Dataset

# Prepare data
data = {
    "question": ["How much is teeth cleaning?"],
    "answer": ["Teeth Cleaning: $99"],
    "contexts": [["Teeth Cleaning: $99"]],
    "ground_truths": [["Teeth Cleaning: $99"]]
}

dataset = Dataset.from_dict(data)

# Evaluate
result = evaluate(
    dataset=dataset,
    metrics=[faithfulness, answer_relevancy, context_precision]
)

# Get scores
scores = result.to_pandas()
print(scores)
```

## TypeScript Version

The TypeScript version (`conversation.eval.ts`, `voice.eval.ts`) is a Playwright test that:
- Uses manual metric calculations (RAGAS is Python-only)
- Integrates with existing Playwright test suite

### Running TypeScript Version

```bash
# From project root
npm run eval:ragas:conversation
npm run eval:ragas:voice
```

## Differences

| Feature | Python (ragas) | TypeScript |
|---------|----------------|------------|
| Built-in Metrics | ✅ Full suite | ❌ Manual calculations |
| LLM Integration | ✅ Built-in | ❌ Manual |
| Dataset Support | ✅ Native | ❌ Manual |
| Recommended | ✅ Yes | ⚠️ For Playwright integration only |

## Best Practice

1. **Use Python version** for comprehensive RAG evaluation with all RAGAS features
2. **Use TypeScript version** for integration with Playwright test suite
3. **Run both** to compare results and ensure consistency

## RAGAS Metrics Explained

- **Faithfulness**: Checks if the answer is grounded in the provided context (hallucination detection)
- **Answer Relevancy**: Measures how relevant the answer is to the question
- **Context Precision**: How precise is the retrieved context (quality of retrieval)
- **Context Recall**: How much of the relevant context was retrieved (completeness)
- **Context Relevancy**: How relevant is the context to the query


