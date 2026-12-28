import { useCallback, useEffect, useRef, useState } from 'react';

const ERRORS: Record<string, string> = {
  'no-speech': 'No speech was heard. Please try again.',
  'not-allowed': 'Microphone access is blocked. Allow it in your browser settings.',
  'audio-capture': 'No microphone was found.',
  network: 'Speech recognition needs an internet connection to your browser\'s speech service.',
};

/** Speech to text in the browser. `onText` gets the whole transcript of this recording so far. */
export function useSpeechRecognition(lang: string, onText: (text: string) => void, onError: (message: string) => void) {
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const callbacks = useRef({ onText, onError });
  callbacks.current = { onText, onError };

  const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  const stop = useCallback(() => recognitionRef.current?.stop(), []);

  const start = useCallback(() => {
    if (!Recognition) {
      callbacks.current.onError('This browser cannot turn speech into text. Try Chrome, or type instead.');
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang;
    recognition.onresult = (event: any) => {
      callbacks.current.onText(Array.from(event.results).map((result: any) => result[0].transcript).join(' ').replace(/\s+/g, ' ').trim());
    };
    recognition.onerror = (event: any) => {
      if (event.error !== 'aborted') callbacks.current.onError(ERRORS[event.error] || 'Speech recognition failed. Please try again.');
    };
    recognition.onend = () => setIsRecording(false);
    recognitionRef.current = recognition;
    setIsRecording(true);
    recognition.start();
  }, [Recognition, lang]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { isRecording, start, stop };
}
