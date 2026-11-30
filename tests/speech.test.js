import test from "node:test";
import assert from "node:assert/strict";
import { businessVocabulary, listenOnce } from "../src/speech.js";

test("sets the selected recognition language explicitly for English and Tamil", () => {
  const previousWindow = globalThis.window;
  const instances = [];
  class Recognition {
    constructor() {
      this.phrases = [];
      instances.push(this);
    }
    start() {}
  }
  globalThis.window = { SpeechRecognition: Recognition };
  try {
    listenOnce("en-IN");
    listenOnce("ta-IN");
    assert.deepEqual(instances.map(instance => instance.lang), ["en-IN", "ta-IN"]);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test("uses business phrase bias only when the browser exposes phrase support", () => {
  const previousWindow = globalThis.window;
  class RecognitionPhrase {
    constructor(phrase, boost) {
      this.phrase = phrase;
      this.boost = boost;
    }
  }
  class Recognition {
    phrases = [];
    start() {}
  }
  globalThis.window = { SpeechRecognition: Recognition, SpeechRecognitionPhrase: RecognitionPhrase };
  try {
    let recognition;
    class CapturedRecognition extends Recognition {
      constructor() {
        super();
        recognition = this;
      }
    }
    globalThis.window.SpeechRecognition = CapturedRecognition;
    listenOnce("ta-IN");
    assert.deepEqual(recognition.phrases.map(phrase => phrase.phrase), businessVocabulary);
    assert.ok(recognition.phrases.every(phrase => phrase.boost === 5));
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test("maps browser microphone permission and device failures to actionable errors", () => {
  const previousWindow = globalThis.window;
  try {
    for (const [errorName, expected] of [["NotAllowedError", "not-allowed"], ["NotFoundError", "audio-capture"]]) {
      class Recognition {
        start() {
          const error = new Error("microphone failure");
          error.name = errorName;
          throw error;
        }
      }
      globalThis.window = { SpeechRecognition: Recognition };
      let receivedError;
      listenOnce("en-IN", { onError: error => { receivedError = error; } });
      assert.equal(receivedError, expected);
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
