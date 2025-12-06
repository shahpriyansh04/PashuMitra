/**
 * Audio Generator Utility
 * Converts Q&A content to spoken audio in Hindi and English
 * Uses Google Cloud Text-to-Speech API or similar service
 */

import * as Speech from 'expo-speech';

export interface AudioQA {
  question: string;
  answer: string;
  duration?: number; // estimated duration in seconds
}

/**
 * Generate audio from text using Expo Speech API
 * For production, integrate with Google Cloud TTS or similar
 */
export async function generateAudioFromText(
  text: string,
  language: 'hindi' | 'english'
): Promise<string> {
  try {
    const languageCode = language === 'hindi' ? 'hi-IN' : 'en-IN';
    
    // For demo purposes, we'll use a placeholder
    // In production, you would call:
    // - Google Cloud Text-to-Speech API
    // - Azure Text-to-Speech
    // - AWS Polly
    // - Or use Expo Speech for simple playback
    
    // Placeholder: return a mock URL
    // Real implementation would return a generated audio file URL
    return `audio://${language}/${Date.now()}.mp3`;
  } catch (error) {
    console.error('Error generating audio:', error);
    throw error;
  }
}

/**
 * Create formatted audio content from Q&A
 * Format: "Question: [question]. Answer: [answer]."
 */
export function formatQAForAudio(qa: AudioQA): string {
  return `Question: ${qa.question}. Answer: ${qa.answer}.`;
}

/**
 * Estimate audio duration based on text length
 * Rough estimate: ~140 words per minute for normal speech
 */
export function estimateAudioDuration(text: string): number {
  const wordCount = text.split(/\s+/).length;
  const wordsPerMinute = 140;
  const minutes = wordCount / wordsPerMinute;
  return Math.ceil(minutes * 60); // return in seconds
}

/**
 * Batch generate audio files for multiple Q&A pairs
 */
export async function generateAudioCapsules(
  qaList: AudioQA[],
  languages: ('hindi' | 'english')[]
): Promise<Map<string, string[]>> {
  const audioMap = new Map<string, string[]>();

  try {
    for (const qa of qaList) {
      const audioUrls: string[] = [];
      const formattedText = formatQAForAudio(qa);

      for (const language of languages) {
        const audioUrl = await generateAudioFromText(formattedText, language);
        audioUrls.push(audioUrl);
      }

      audioMap.set(`${qa.question.substring(0, 20)}...`, audioUrls);
    }

    return audioMap;
  } catch (error) {
    console.error('Error generating audio capsules:', error);
    throw error;
  }
}

/**
 * Play audio using Expo Speech
 * For demo/development purposes
 */
export async function playAudioFromText(
  text: string,
  language: 'hindi' | 'english'
): Promise<void> {
  try {
    const languageCode = language === 'hindi' ? 'hi-IN' : 'en-IN';
    
    await Speech.speak(text, {
      language: languageCode,
      pitch: 1.0,
      rate: 0.9, // Slightly slower for clarity
    });
  } catch (error) {
    console.error('Error playing audio:', error);
    throw error;
  }
}

/**
 * Stop audio playback
 */
export async function stopAudio(): Promise<void> {
  try {
    await Speech.stop();
  } catch (error) {
    console.error('Error stopping audio:', error);
  }
}

/**
 * Get speech rate recommendation based on language
 * Hindi tends to be faster, so we slow it down for clarity
 */
export function getSpeechRate(language: 'hindi' | 'english'): number {
  return language === 'hindi' ? 0.85 : 0.9;
}
