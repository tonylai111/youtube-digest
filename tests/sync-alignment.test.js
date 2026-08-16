const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

function loadSidepanelHelpers() {
  const listeners = { addListener() {} };
  const sandbox = {
    console,
    URL,
    TextDecoder,
    TextEncoder,
    setTimeout() {},
    clearTimeout() {},
    setInterval() {},
    clearInterval() {},
    IntersectionObserver: class {},
    CSS: { escape: (value) => value },
    window: { getSelection: () => null, close() {} },
    document: {
      addEventListener() {},
      querySelectorAll: () => [],
      querySelector: () => null,
      getElementById: () => null,
      createElement: () => ({ textContent: "", innerHTML: "" }),
    },
    chrome: {
      runtime: { onMessage: listeners, sendMessage: async () => ({}) },
      windows: { getCurrent: () => Promise.resolve({ id: 1 }) },
      tabs: { onUpdated: listeners, onActivated: listeners },
    },
    YTD_SETTINGS: {},
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(read("sidepanel.js"), sandbox);
  return sandbox.__YTD_TRANSCRIPT_TESTING__;
}

test("caption text key removes formatting and punctuation", () => {
  const { captionTextKey } = loadSidepanelHelpers();
  assert.equal(
    captionTextKey("<i>Hello, world!</i> &amp; 日本語"),
    "helloworld日本語",
  );
});

test("transcript entries are aligned to native caption cue timing", () => {
  const { alignTranscriptToNativeCues } = loadSidepanelHelpers();
  const entries = [{ start: 10, duration: 5, text: "Hello world!" }];
  const cues = [{ start: 100, end: 101, text: "<i>Hello world.</i>" }];
  const aligned = alignTranscriptToNativeCues(entries, cues);
  assert.equal(aligned[0].start, 100);
  assert.equal(aligned[0].duration, 1);
});

test("unmatched transcript entries keep their original timing", () => {
  const { alignTranscriptToNativeCues } = loadSidepanelHelpers();
  const entries = [{ start: 10, duration: 5, text: "Totally different text." }];
  const cues = [{ start: 100, end: 101, text: "Hello world." }];
  const aligned = alignTranscriptToNativeCues(entries, cues);
  assert.equal(aligned[0].start, 10);
  assert.equal(aligned[0].duration, 5);
});

test("unmatched but close entries fall back to native cue timing by order", () => {
  const { alignTranscriptToNativeCues } = loadSidepanelHelpers();
  const entries = [{ start: 12, duration: 5, text: "Totally different text." }];
  const cues = [{ start: 11.5, end: 13, text: "Hello world." }];
  const aligned = alignTranscriptToNativeCues(entries, cues);
  assert.equal(aligned[0].start, 11.5);
  assert.equal(aligned[0].duration, 1.5);
});

test("native cues convert into timestamped transcript entries", () => {
  const { nativeCueToTranscriptEntry } = loadSidepanelHelpers();
  const entry = nativeCueToTranscriptEntry({
    start: 10,
    end: 11.5,
    text: "<b>Hello</b> world",
  });
  assert.equal(entry.start, 10);
  assert.equal(entry.duration, 1.5);
  assert.equal(entry.text, "Hello world");
});

test("fallback language detection identifies English and Japanese", () => {
  const { detectFallbackTranscriptLanguage } = loadSidepanelHelpers();
  assert.equal(
    detectFallbackTranscriptLanguage(
      "This is a long English sentence used to detect the original language.",
    ),
    "en",
  );
  assert.equal(
    detectFallbackTranscriptLanguage(
      "これは日本語の字幕です。次の文も日本語です。",
    ),
    "ja",
  );
});
