/**
 * Speech recognition built into the browser (Chrome and Edge). Used when no Groq key is set.
 * The browser vendor's online service does the recognition, so it needs internet.
 */
const Recognition = typeof window !== 'undefined'
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : undefined;

export const browserSpeechSupported = Boolean(Recognition);

const ERRORS = {
  'not-allowed': 'Microphone permission denied. Allow it in your browser settings.',
  'service-not-allowed': 'This browser does not allow speech recognition. Type your command instead.',
  'no-speech': 'No speech heard. Please try again.',
  'audio-capture': 'No microphone found. Type your command instead.',
  network: 'Browser speech recognition needs internet. Type your command instead.'
};

/** Listens for one sentence. Calls onText or onError, then onEnd. Returns the recogniser. */
export function listenOnce({ onText, onError, onEnd }) {
  const recogniser = new Recognition();
  recogniser.lang = 'en-IN'; // Latin-script output, which suits English and Tanglish
  recogniser.interimResults = false;
  recogniser.maxAlternatives = 1;

  let settled = false;
  recogniser.onresult = (event) => {
    settled = true;
    onText(event.results[0][0].transcript);
  };
  recogniser.onerror = (event) => {
    settled = true;
    if (event.error !== 'aborted') {
      onError(ERRORS[event.error] || 'Speech recognition failed. Type your command instead.');
    }
  };
  recogniser.onend = () => {
    if (!settled) onError(ERRORS['no-speech']);
    onEnd();
  };
  recogniser.start();
  return recogniser;
}
