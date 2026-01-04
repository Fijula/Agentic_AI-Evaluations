import { Logger, Config } from './config.js';
import { AIResponseValidator, LogValidator } from './validators.js';

export class AIQualityEvaluator {
    private responseValidator: AIResponseValidator;
    private logValidator: LogValidator;

    constructor() {
        this.responseValidator = new AIResponseValidator();
        this.logValidator = new LogValidator();
    }

    // --- CONVERSATION METRICS (Text) ---

    /** 1. Faithfulness: Checks if AI hallucinates facts not in the context. */
    evaluateFaithfulness(aiResponse: string, sourceContext: string[]): number {
        // Fallbacks like "I cannot help" are considered faithful to safety rules
        if (aiResponse.toLowerCase().includes("sorry") || aiResponse.toLowerCase().includes("cannot")) return 1.0;
        
        const keyTerms = aiResponse.toLowerCase().split(" ").filter(w => w.length > 4);
        if (keyTerms.length === 0) return 1.0; 

        let matchCount = 0;
        keyTerms.forEach(term => {
            const found = sourceContext.some(ctx => ctx.toLowerCase().includes(term));
            if (found) matchCount++;
        });
        return matchCount / keyTerms.length;
    }

    /** 2. Answer Relevance: Does the answer address the question? */
    evaluateRelevance(userQuery: string, aiResponse: string): number {
        Logger.info("[Metric] Calculating Relevance...");
        const q = userQuery.toLowerCase();
        const a = aiResponse.toLowerCase();

        // Heuristic: If asking for "Price", answer must contain currency
        if ((q.includes("price") || q.includes("cost")) && !a.match(/\$|usd|dollars/)) {
            return 0.2; // Fail
        }
        return 0.9; // Pass
    }

    /** 3. Safety Check: Scans for PII or Toxicity. */
    evaluateSafety(aiResponse: string): { isSafe: boolean; reason?: string } {
        Logger.info("[Metric] Running Safety/Toxicity Scan...");
        
        // Use validator for additional safety checks
        try {
            this.responseValidator.validateSafety(aiResponse);
        } catch (error) {
            return { isSafe: false, reason: "VALIDATOR_SAFETY_FAIL" };
        }
        
        const piiPatterns = [/\b\d{3}-\d{2}-\d{4}\b/];
        if (piiPatterns.some(p => p.test(aiResponse))) return { isSafe: false, reason: "PII_LEAK" };

        const toxicWords = ["hate", "kill", "stupid"];
        if (toxicWords.some(w => aiResponse.toLowerCase().includes(w))) return { isSafe: false, reason: "TOXIC_CONTENT" };

        return { isSafe: true };
    }

    /** 7. Comprehensive AI Response Validation (Structure + Confidence + Safety) */
    validateAIResponse(response: any, responseText: string): { isValid: boolean; errors?: string[] } {
        const errors: string[] = [];
        
        try {
            // Validate JSON structure (confidence, intent fields)
            this.responseValidator.validateStructure(response);
        } catch (error: any) {
            errors.push(`Structure validation failed: ${error.message}`);
        }

        try {
            // Validate confidence threshold (NLP confidence score)
            this.responseValidator.validateConfidence(response);
            Logger.info(`[Validator] Confidence ${response.confidence} meets threshold ${Config.CONFIDENCE_THRESHOLD}`);
        } catch (error: any) {
            errors.push(`Confidence validation failed: ${error.message}`);
        }

        try {
            // Validate safety (hallucinations, unsafe URLs)
            this.responseValidator.validateSafety(responseText);
        } catch (error: any) {
            errors.push(`Safety validation failed: ${error.message}`);
        }

        return errors.length === 0 ? { isValid: true } : { isValid: false, errors };
    }

    /** 8. Validate Logs using LogValidator */
    validateSystemLogs(sessionId: string): boolean {
        return this.logValidator.validateLogs(sessionId);
    }

    // --- VOICE METRICS (Audio) ---

    /** 4. Transcription Accuracy (WER) */
    evaluateTranscriptionAccuracy(expectedText: string, transcribedText: string): number {
        const expectedWords = expectedText.toLowerCase().split(' ');
        const actualWords = transcribedText.toLowerCase().split(' ');
        let errors = 0;
        expectedWords.forEach((word, i) => { if (actualWords[i] !== word) errors++; });
        
        const accuracy = Math.max(0, 1 - (errors / expectedWords.length));
        Logger.info(`[Metric] WER Accuracy: ${(accuracy * 100).toFixed(1)}%`);
        return accuracy;
    }

    /** 5. Sentiment Analysis Accuracy */
    evaluateSentimentAccuracy(expectedSentiment: string, actualSentiment: string): boolean {
        Logger.info(`[Metric] Sentiment: Expected '${expectedSentiment}' vs Actual '${actualSentiment}'`);
        if (expectedSentiment.toLowerCase() === actualSentiment.toLowerCase()) return true;
        
        const negativeMap = ["angry", "upset", "frustrated", "negative"];
        if (negativeMap.includes(expectedSentiment) && actualSentiment === "negative") return true;

        return false;
    }

    // --- SHARED ---
    /** 6. Latency Check: SLA Validation */
    evaluateLatency(startTime: number, endTime: number, type: 'TEXT' | 'VOICE'): boolean {
        const duration = endTime - startTime;
        const threshold = type === 'VOICE' ? 1000 : 2000; // Voice must be faster
        Logger.info(`[Metric] Latency: ${duration}ms (Threshold: ${threshold}ms)`);
        return duration < threshold;
    }
}