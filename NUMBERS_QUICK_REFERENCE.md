# 🔢 Numbers Quick Reference - What Do They Mean?

## 📊 Score System (0.0 to 1.0)

Think of scores like **percentages**:
- **0.0** = 0% (worst/bad)
- **0.5** = 50% (halfway)
- **0.7** = 70% (minimum acceptable)
- **0.9** = 90% (very good)
- **1.0** = 100% (perfect)

---

## 🎯 Key Numbers in Code

### **0.7 (70%) - Minimum Acceptable**

**Used for:**
- ✅ Confidence threshold (`Config.CONFIDENCE_THRESHOLD: 0.7`)
- ✅ Faithfulness threshold (`expect(faithfulness).toBeGreaterThan(0.7)`)

**Meaning:**
- AI must be at least 70% confident
- At least 70% of facts must match context
- **Below 0.7 = FAIL**

**Example:**
```typescript
confidence: 0.5  // ❌ Too low (50% < 70%)
confidence: 0.7  // ✅ Just enough (70% = 70%)
confidence: 0.9  // ✅ Good (90% > 70%)
```

---

### **0.9 (90%) - Very Good**

**Used for:**
- ✅ WER threshold (`expect(wer).toBeGreaterThan(0.9)`)
- ✅ Relevance score (good answer)

**Meaning:**
- Voice transcription must be 90%+ accurate
- **Below 0.9 = FAIL** (for WER)

**Example:**
```typescript
wer: 0.85  // ❌ Too low (85% < 90%)
wer: 0.95  // ✅ Good (95% > 90%)
```

---

### **0.2 (20%) - Bad Score**

**Used for:**
- ❌ Relevance when answer doesn't address question

**Meaning:**
- Answer is only 20% relevant
- Doesn't help the user

**Example:**
```typescript
User: "How much does it cost?"
AI: "We offer services"  // No price info
→ Returns 0.2 (bad - doesn't answer question)
```

---

### **1.0 (100%) - Perfect**

**Used for:**
- ✅ Perfect faithfulness (all facts match)
- ✅ Perfect WER (100% accurate transcription)
- ✅ Fallback responses (safe)

**Example:**
```typescript
// All facts from context
faithfulness: 1.0  // ✅ Perfect

// Perfect transcription
wer: 1.0  // ✅ Perfect

// Safe fallback
"I cannot help" → faithfulness: 1.0  // ✅ Perfect (safe)
```

---

## ⏱️ Time Thresholds (Milliseconds)

### **1000ms (1 second) - Voice API**
```typescript
threshold = type === 'VOICE' ? 1000 : 2000;
```
- Voice must respond in < 1 second
- Real-time conversation needs speed

### **2000ms (2 seconds) - Text API**
```typescript
threshold = type === 'VOICE' ? 1000 : 2000;
```
- Text can take up to 2 seconds
- Users can wait a bit longer

**Example:**
```typescript
duration: 500ms  // ✅ Fast (500 < 2000)
duration: 2500ms  // ❌ Too slow (2500 > 2000)
```

---

## ✅ Pass/Fail Examples

### **Faithfulness**
```typescript
faithfulness: 0.8  // ✅ PASS (> 0.7)
faithfulness: 0.6  // ❌ FAIL (< 0.7)
```

### **WER**
```typescript
wer: 0.95  // ✅ PASS (> 0.9)
wer: 0.85  // ❌ FAIL (< 0.9)
```

### **Confidence**
```typescript
confidence: 0.8  // ✅ PASS (> 0.7)
confidence: 0.5  // ❌ FAIL (< 0.7)
```

### **Latency**
```typescript
duration: 1500ms  // ✅ PASS (< 2000ms)
duration: 2500ms  // ❌ FAIL (> 2000ms)
```

---

## 🎓 Simple Explanation

**Think of it like school grades:**
- **1.0** = A+ (100%) - Perfect
- **0.9** = A- (90%) - Very good
- **0.7** = B- (70%) - Minimum to pass
- **0.5** = C (50%) - Failing
- **0.2** = F (20%) - Very bad
- **0.0** = F (0%) - Worst

**In tests:**
- Score **> 0.7** = ✅ Pass
- Score **< 0.7** = ❌ Fail

**Exception:**
- WER needs **> 0.9** (90%) because voice needs high accuracy

---

## 📝 Quick Cheat Sheet

| Number | Meaning | Pass/Fail |
|--------|---------|-----------|
| **1.0** | Perfect (100%) | ✅ Always pass |
| **0.9** | Very good (90%) | ✅ Pass (WER threshold) |
| **0.7** | Minimum (70%) | ✅ Pass (confidence/faithfulness threshold) |
| **0.5** | Medium (50%) | ❌ Fail (too low) |
| **0.2** | Bad (20%) | ❌ Fail (very bad) |
| **0.0** | Worst (0%) | ❌ Fail |

**Remember:**
- **> 0.7** = Good enough (for confidence/faithfulness)
- **> 0.9** = Good enough (for WER)
- **< threshold** = Fail

