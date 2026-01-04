# Evaluation Frameworks Comparison

This directory contains evaluation implementations using three different frameworks to evaluate the same conversation and voice test data:

1. **DeepEval** - AI evaluation framework
2. **RAGAS** - RAG (Retrieval Augmented Generation) evaluation framework
3. **Promptfoo** - Prompt evaluation and testing framework

## Structure

```
evaluations/
├── shared/
│   └── dataExtractor.ts          # Shared utilities to extract test data
├── deepeval/
│   ├── conversation.eval.ts      # DeepEval for conversation tests
│   └── voice.eval.ts              # DeepEval for voice tests
├── ragas/
│   ├── conversation.eval.ts      # RAGAS for conversation tests
│   └── voice.eval.ts              # RAGAS for voice tests
└── promptfoo/
    ├── conversation.eval.ts       # Promptfoo programmatic evaluation
    ├── voice.eval.ts              # Promptfoo programmatic evaluation
    ├── conversation.promptfoo.yaml # Promptfoo YAML config
    ├── voice.promptfoo.yaml       # Promptfoo YAML config
    └── results/                   # Evaluation results (generated)
```

## Running Evaluations

### DeepEval

```bash
# Install dependencies
npm install deepeval

# Run conversation evaluation
npx playwright test evaluations/deepeval/conversation.eval.ts

# Run voice evaluation
npx playwright test evaluations/deepeval/voice.eval.ts
```

### RAGAS

```bash
# Install dependencies
npm install ragas

# Run conversation evaluation
npx playwright test evaluations/ragas/conversation.eval.ts

# Run voice evaluation
npx playwright test evaluations/ragas/voice.eval.ts
```

### Promptfoo

#### Programmatic (Playwright)

```bash
# Run conversation evaluation
npx playwright test evaluations/promptfoo/conversation.eval.ts

# Run voice evaluation
npx playwright test evaluations/promptfoo/voice.eval.ts
```

#### YAML Config

```bash
# Install promptfoo
npm install -g promptfoo

# Run conversation evaluation
npx promptfoo@latest eval -c evaluations/promptfoo/conversation.promptfoo.yaml

# Run voice evaluation
npx promptfoo@latest eval -c evaluations/promptfoo/voice.promptfoo.yaml
```

## Comparison

All three frameworks evaluate the same test data but use different metrics and approaches:

### Conversation Tests

| Framework | Metrics | Focus |
|-----------|---------|-------|
| **DeepEval** | Faithfulness, Answer Relevance, Contextual Precision | AI response quality and grounding |
| **RAGAS** | Faithfulness, Answer Relevancy, Context Precision, Context Recall | RAG pipeline quality |
| **Promptfoo** | Contains checks, JavaScript assertions, Latency | Prompt testing and validation |

### Voice Tests

| Framework | Metrics | Focus |
|-----------|---------|-------|
| **DeepEval** | Transcription Accuracy, Sentiment Accuracy, WER | Speech-to-text and sentiment analysis |
| **RAGAS** | Transcription Accuracy, Sentiment Accuracy, Word Alignment, Semantic Similarity | Multi-dimensional voice quality |
| **Promptfoo** | Contains checks, JavaScript checks, Latency, Sentiment | Rule-based voice validation |

## Test Data

The evaluations use the same test data extracted from:
- `test_data/conversation_scanarios.json` - Conversation scenarios
- Voice test scenarios defined in `shared/dataExtractor.ts`

## Results

Each framework produces evaluation results that can be compared to understand:
- How different metrics behave on the same data
- Which framework is more suitable for specific use cases
- Consistency across evaluation approaches


