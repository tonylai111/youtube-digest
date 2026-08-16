const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadOverlayHelpers() {
  const source = fs.readFileSync(
    path.resolve(__dirname, "..", "content.js"),
    "utf8",
  );
  const context = {
    console,
    document: {
      readyState: "loading",
      addEventListener() {},
      removeEventListener() {},
      getElementById() {
        return null;
      },
      createElement() {
        return {
          style: {},
          classList: { add() {}, remove() {}, toggle() {} },
          dataset: {},
          appendChild() {},
        };
      },
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      },
      head: { appendChild() {} },
      body: { appendChild() {}, addEventListener() {} },
    },
    window: {
      addEventListener() {},
      removeEventListener() {},
      innerWidth: 1920,
      innerHeight: 1080,
    },
    chrome: {
      storage: {
        local: {
          get: async () => ({}),
          set: async () => {},
          remove: async () => {},
        },
      },
      runtime: {
        onMessage: { addListener() {} },
        sendMessage: async () => ({}),
      },
      tabs: {},
    },
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return context;
}

test("video overlay chunks stay short for English", () => {
  const { splitOverlayChunks } = loadOverlayHelpers();
  const chunks = splitOverlayChunks(
    "This is a very long sentence that keeps going",
  );
  assert.equal(
    JSON.stringify(chunks),
    JSON.stringify(["This is a", "very long sentence", "that keeps going"]),
  );
  assert.ok(
    chunks.every((chunk) => chunk.split(/\s+/).filter(Boolean).length <= 3),
  );
});

test("video overlay chunks stay 4 to 8 CJK characters", () => {
  const { splitOverlayChunks } = loadOverlayHelpers();
  const chunks = splitOverlayChunks("这真的是一个特别长的中文句子");
  assert.equal(
    JSON.stringify(chunks),
    JSON.stringify(["这真的是一", "个特别长的", "中文句子"]),
  );
  assert.ok(
    chunks.every((chunk) => {
      const cjkLength = Array.from(chunk).filter((char) =>
        /[\u3040-\u30ff\u3400-\u9fff]/.test(char),
      ).length;
      return cjkLength >= 4 && cjkLength <= 8;
    }),
  );
});

test("overlay cues distribute short chunks across the caption window", () => {
  const { buildTranscriptOverlayCues } = loadOverlayHelpers();
  const cues = buildTranscriptOverlayCues([
    {
      start: 1,
      end: 4,
      text: "This is a very long sentence that keeps going",
    },
  ]);
  assert.equal(cues.length, 3);
  assert.equal(
    JSON.stringify(cues.map((cue) => cue.text)),
    JSON.stringify(["This is a", "very long sentence", "that keeps going"]),
  );
  assert.equal(cues[0].start, 1);
  assert.equal(cues[2].end, 4);
});

test("overlay highlights numbers, intensity words, and emotional verbs", () => {
  const { overlayHighlightColor } = loadOverlayHelpers();
  assert.equal(overlayHighlightColor("100万"), "#ffe600");
  assert.equal(overlayHighlightColor("crazy"), "#ffe600");
  assert.equal(overlayHighlightColor("最高"), "#3aff68");
});

test("overlay style setting validates normal and pop modes", () => {
  const { normalizeOverlayStyle } = loadOverlayHelpers();
  assert.equal(normalizeOverlayStyle("pop"), "pop");
  assert.equal(normalizeOverlayStyle("normal"), "normal");
  assert.equal(normalizeOverlayStyle("unknown"), "normal");
});

test("overlay cues follow native subline timing windows", () => {
  const { buildTranscriptOverlayCues } = loadOverlayHelpers();
  const cues = buildTranscriptOverlayCues([
    {
      start: 0,
      end: 10,
      text: "First sentence. Second sentence.",
      original: "First sentence. Second sentence.",
      lines: [
        { start: 1, end: 2, text: "First sentence." },
        { start: 3, end: 4, text: "Second sentence." },
      ],
    },
  ]);
  assert.equal(cues[0].start, 1);
  assert.equal(cues[0].end, 2);
  assert.equal(cues[1].start, 3);
  assert.equal(cues[1].end, 4);
});

test("overlay text matching finds the correct native cue", () => {
  const { buildTranscriptOverlayCues, findOverlayMatchIndexByText } =
    loadOverlayHelpers();
  const cues = buildTranscriptOverlayCues([
    {
      start: 0,
      end: 10,
      text: "First sentence. Second sentence.",
      original: "First sentence. Second sentence.",
      lines: [
        { start: 1, end: 2, text: "First sentence." },
        { start: 3, end: 4, text: "Second sentence." },
      ],
    },
  ]);
  const index = findOverlayMatchIndexByText("Second sentence.", cues);
  assert.equal(index, 1);
  assert.equal(cues[index].original, "Second sentence.");
});
