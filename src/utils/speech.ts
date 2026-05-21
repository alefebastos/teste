/**
 * Utility for Text-To-Speech (TTS) using Web Speech API.
 * Configures American Native English and Brazilian Portuguese voices.
 */

let synth: SpeechSynthesis | null = null;
if (typeof window !== 'undefined' && window.speechSynthesis) {
  synth = window.speechSynthesis;
}

export function stopSpeaking() {
  if (synth) {
    synth.cancel();
  }
}

export function speak(text: string, lang: 'en-US' | 'pt-BR'): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!synth) {
      console.warn('Speech synthesis not supported in this browser/environment.');
      resolve();
      return;
    }

    // Cancel anything speaking currently
    synth.cancel();

    // Create utterance
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9; // slightly slower for better learning clarity
    utterance.pitch = 1.0;

    // Load voices and find the best match
    const voices = synth.getVoices();
    let voice: SpeechSynthesisVoice | undefined;

    if (lang === 'en-US') {
      // Prioritize American Native English voices (e.g., Google US English, Samantha, Microsoft Zira, David)
      voice = voices.find(v => v.lang === 'en-US' && (
        v.name.toLowerCase().includes('google us') || 
        v.name.toLowerCase().includes('samantha') || 
        v.name.toLowerCase().includes('zira') || 
        v.name.toLowerCase().includes('david') || 
        v.name.toLowerCase().includes('natural')
      )) || voices.find(v => v.lang === 'en-US' || v.lang.startsWith('en'));
    } else if (lang === 'pt-BR') {
      // Prioritize Brazilian Portuguese (e.g., Google português do Brasil, Maria, Daniel, etc.)
      voice = voices.find(v => v.lang === 'pt-BR' && (
        v.name.toLowerCase().includes('brasil') || 
        v.name.toLowerCase().includes('maria') || 
        v.name.toLowerCase().includes('google português') ||
        v.name.toLowerCase().includes('luciana')
      )) || voices.find(v => v.lang === 'pt-BR' || v.lang.startsWith('pt'));
    }

    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = () => {
      resolve();
    };

    utterance.onerror = (err) => {
      console.error('Speech synthesis error:', err);
      resolve(); // resolve anyway to avoid blocking UI states
    };

    synth.speak(utterance);
  });
}
