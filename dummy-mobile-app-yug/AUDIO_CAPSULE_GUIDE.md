# Audio Capsule System - Q&A to Speech Implementation

## Overview

This system converts Q&A content into short audio capsules (10-20 seconds) in both Hindi and English. Each capsule reads out a question and its answer in natural spoken language.

## Current Structure

### Audio Capsules Data
Located in `data/mockData.ts`, each capsule contains:

```typescript
{
  id: string;                    // Unique identifier
  title: string;                 // Display title
  description: string;           // Q&A text (read aloud)
  duration: number;              // Estimated duration in seconds (10-20)
  language: 'hindi' | 'english'; // Language of audio
  audioUrl: string;              // URL to audio file
}
```

### Current Audio Capsules

**English Capsules (16-20 seconds)**
1. Hand Washing & PPE - "When should farm workers wash hands?"
2. Quarantine Procedure - "Why quarantine new animals?"
3. Water Management - "How often should water containers be cleaned?"
4. Disinfection Steps - "What is proper disinfection?"
5. Dead Animal Disposal - "How to dispose animals safely?"

**Hindi Capsules (16-18 seconds)**
1. हाथ धोना (Hand Washing) - "कब PPE पहनना चाहिए?"
2. संगरोध (Quarantine) - "नए जानवरों को कितने समय के लिए अलग रखें?"
3. पानी की सफाई (Water) - "पानी कहाँ स्टोर करें?"
4. कीटाणुरहित करना (Disinfection) - "उपकरण को कैसे कीटाणुरहित करें?"
5. मृत पशु निपटान (Disposal) - "मृत जानवरों का क्या करें?"

## How It Works

### 1. Creating Audio from Q&A

The `audioGenerator.ts` utility provides functions to:

```typescript
// Create formatted text from Q&A
formatQAForAudio({ 
  question: "When to wash hands?", 
  answer: "Before handling feed and after touching animals" 
})
// Returns: "Question: When to wash hands? Answer: Before handling feed..."

// Estimate duration
estimateAudioDuration(text) // ~10-20 seconds depending on text length

// Generate audio files
generateAudioFromText(text, language) // Returns audio file URL
```

### 2. Audio Generation Options

#### Option A: Google Cloud Text-to-Speech API (Recommended)
```typescript
// Setup instructions:
// 1. Create Google Cloud project
// 2. Enable Text-to-Speech API
// 3. Create service account with credentials
// 4. Use official npm package: @google-cloud/text-to-speech

import textToSpeech from '@google-cloud/text-to-speech';

async function generateAudio(text: string, language: 'hi-IN' | 'en-IN') {
  // Implementation here
}
```

#### Option B: Expo Speech (Simple, Built-in)
```typescript
import * as Speech from 'expo-speech';

// Already available in Expo!
await Speech.speak(text, {
  language: language === 'hindi' ? 'hi-IN' : 'en-IN',
  pitch: 1.0,
  rate: 0.9,
});
```

#### Option C: Azure Text-to-Speech
```typescript
// More professional voice options
// Subscription required
```

#### Option D: AWS Polly
```typescript
// High quality, supports multiple voices
// Cost-based service
```

### 3. Recommended Implementation Path

**Step 1**: Use Expo Speech for MVP (simple, works now)
```typescript
// In AudioCapsule.tsx handlePlayPause()
const { formatQAForAudio, playAudioFromText } = await import('@/lib/audioGenerator');
const formattedText = formatQAForAudio({
  question: capsule.description.split("A:")[0],
  answer: capsule.description.split("A:")[1]
});
await playAudioFromText(formattedText, capsule.language);
```

**Step 2**: Later, integrate with Google Cloud TTS for production
```typescript
// Generate MP3 files ahead of time
// Store URLs in audioUrl field
// Stream during playback
```

## Adding New Q&A Audio Capsules

### Format
```typescript
{
  id: '11',
  title: 'Topic Title',
  description: 'Q: Question here? A: Answer here.',
  duration: 18, // estimated in seconds
  language: 'english', // or 'hindi'
  audioUrl: 'https://example.com/audio/topic-english.mp3',
}
```

### Duration Guidelines
- Average speaking rate: 140 words per minute
- Question phrase: 3-5 words (~1-2 seconds)
- Answer phrase: 15-30 words (~6-13 seconds)
- Total: **10-20 seconds recommended**

### Creating Bilingual Pairs
Always create both English and Hindi versions:
```typescript
// English
{
  id: '11',
  title: 'Water Storage',
  description: 'Q: Where to store farm water? A: In covered containers away from chemicals.',
  duration: 16,
  language: 'english',
  audioUrl: 'https://example.com/audio/water-storage-english.mp3',
}

// Hindi
{
  id: '12', 
  title: 'पानी की संग्रहण',
  description: 'प्रश्न: खेत का पानी कहाँ स्टोर करें? उत्तर: रसायनों से दूर ढके कंटेनर में।',
  duration: 15,
  language: 'hindi',
  audioUrl: 'https://example.com/audio/water-storage-hindi.mp3',
}
```

## Text-to-Speech Best Practices

### For Natural Sounding Audio:
1. **Use clear, simple sentences**
2. **Avoid complex technical jargon** (or define it)
3. **Proper punctuation** (helps TTS with pacing)
4. **Optimal speech rate**: 0.85-0.95 (slower is clearer)
5. **Pitch**: Keep at 1.0 (neutral)

### English Best Practices:
- "Question: What is biosecurity? Answer: Disease prevention measures."
- Avoid abbreviations unless spelled out
- Use proper punctuation for natural pausing

### Hindi Best Practices:
- "प्रश्न: जैव सुरक्षा क्या है? उत्तर: रोग निवारण के उपाय।"
- Use Devanagari script properly
- Hindi speakers typically speak slightly faster, so use rate: 0.85

## Testing Audio Playback

### Using Expo Speech (built-in):
```typescript
import * as Speech from 'expo-speech';

// Test in app
await Speech.speak('Question: When to wash hands? Answer: Before handling feed.', {
  language: 'en-IN',
  pitch: 1.0,
  rate: 0.9,
});

// Test Hindi
await Speech.speak('प्रश्न: हाथ कब धोने चाहिए? उत्तर: जानवरों को छूने के बाद।', {
  language: 'hi-IN',
  pitch: 1.0,
  rate: 0.85,
});
```

## Current Component Integration

### AudioCapsule.tsx
- Displays title, description, duration
- Play/pause controls
- Progress indicator
- Mute toggle
- Skip forward/back (±15 seconds)

**To add Q&A audio playback:**
1. Modify `handlePlayPause()` to call `playAudioFromText()`
2. Extract question and answer from description
3. Format and pass to speech engine
4. Display remaining time based on duration

## File Structure
```
lib/
  audioGenerator.ts      ← Audio utility functions
  
data/
  mockData.ts           ← Audio capsule data
  
components/
  AudioCapsule.tsx      ← UI component for playback
  
types/
  index.ts              ← AudioCapsule interface
```

## Next Steps

1. **Implement Expo Speech playback** in AudioCapsule.tsx
2. **Generate actual audio files** using Google Cloud TTS
3. **Add more Q&A pairs** based on biosecurity content
4. **Test on devices** for audio quality
5. **Optimize speech rates** per language
6. **Add offline caching** for pre-generated audio

---

## Quick Reference: Common Q&A Topics

### Biosecurity
- Hand washing & PPE
- Quarantine procedures
- Water management
- Equipment disinfection
- Dead animal disposal

### Vaccination
- Vaccination schedule
- Storage conditions
- Administration methods
- Record keeping

### Feed Management
- Feed storage
- Quality assessment
- Contamination prevention
- Expiry checking

### Health Monitoring
- Temperature taking
- Vital signs
- Disease signs
- When to call vet

