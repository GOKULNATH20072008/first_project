export const businessVocabulary = [
  "sales",
  "expenses",
  "customer",
  "inventory",
  "stock",
  "payment",
  "credit",
  "technician",
  "repair",
  "rupees",
  "kilograms",
  "quantity"
];

export function supportsRecognition() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function listenOnce(language, handlers = {}) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    handlers.onError?.("not-supported");
    return null;
  }
  const recognition = new Recognition();
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  if ("phrases" in recognition && typeof window.SpeechRecognitionPhrase === "function") {
    recognition.phrases = businessVocabulary.map(phrase => new window.SpeechRecognitionPhrase(phrase, 5));
  }
  recognition.onstart = () => handlers.onStart?.();
  recognition.onresult = event => {
    let finalTranscript = "";
    let interimTranscript = "";
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      if (!result?.[0]?.transcript) continue;
      if (result.isFinal) finalTranscript += result[0].transcript;
      else interimTranscript += result[0].transcript;
    }
    const interim = interimTranscript.trim();
    if (interim) handlers.onInterim?.(interim);
    const final = finalTranscript.trim();
    if (final) handlers.onResult?.(final);
  };
  recognition.onerror = event => handlers.onError?.(event.error);
  recognition.onend = () => handlers.onEnd?.();
  try {
    recognition.start();
  } catch (error) {
    const errorCode = error.name === "NotAllowedError" ? "not-allowed"
      : error.name === "NotFoundError" || error.name === "DevicesNotFoundError" ? "audio-capture"
        : error.message || "could-not-start";
    handlers.onError?.(errorCode);
    return null;
  }
  return recognition;
}

export function speak(text, language) {
  if (!("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = 0.9;
  const matchingVoice = window.speechSynthesis.getVoices().find(voice => voice.lang.toLowerCase() === language.toLowerCase());
  if (matchingVoice) utterance.voice = matchingVoice;
  window.speechSynthesis.speak(utterance);
  return true;
}

export function speakThenListen(text, language, handlers = {}) {
  if (!supportsRecognition()) {
    speak(text, language);
    handlers.onError?.("not-supported");
    return;
  }
  if (!("speechSynthesis" in window)) {
    handlers.onError?.("speech-output-not-supported");
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = 0.88;
  utterance.onend = () => {
    listenOnce(language, {
      onStart: handlers.onStart,
      onResult: handlers.onResult,
      onError: handlers.onError,
      onEnd: handlers.onEnd
    });
  };
  utterance.onerror = event => handlers.onError?.(event.error || "speech-output-failed");
  const matchingVoice = window.speechSynthesis.getVoices().find(voice => voice.lang.toLowerCase() === language.toLowerCase());
  if (matchingVoice) utterance.voice = matchingVoice;
  window.speechSynthesis.speak(utterance);
}
