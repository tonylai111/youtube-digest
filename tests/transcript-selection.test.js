const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(
  path.resolve(__dirname, "..", "sidepanel.js"),
  "utf8",
);
const backgroundSource = fs.readFileSync(
  path.resolve(__dirname, "..", "background.js"),
  "utf8",
);
const contentSource = fs.readFileSync(
  path.resolve(__dirname, "..", "content.js"),
  "utf8",
);

test("all timestamped transcript row clicks use the selection-aware seek helper", () => {
  assert.match(
    source,
    /function hasNonCollapsedTextSelection\(\)[\s\S]*?selection\.rangeCount > 0 && !selection\.isCollapsed/,
  );
  assert.match(
    source,
    /function seekFromTranscriptEntryClick\(event, seconds\)[\s\S]*?if \(hasNonCollapsedTextSelection\(\)\) \{[\s\S]*?event\.preventDefault\(\);[\s\S]*?event\.stopPropagation\(\);[\s\S]*?return;[\s\S]*?\}[\s\S]*?seekTo\(seconds\);/,
  );

  const guardedRowHandlers = source.match(
    /div\.addEventListener\("click", \(event\) =>\s+seekFromTranscriptEntryClick\(event, group\.start\),\s+\);/g,
  );
  assert.equal(
    guardedRowHandlers?.length,
    1,
    "raw transcript rows must use the guard",
  );
  assert.match(
    source,
    /div\.addEventListener\("click", \(event\) =>\s+seekFromTranscriptEntryClick\(event, segment\.start\),\s+\);/,
    "translated-only and bilingual rows must use the guard",
  );
  assert.match(
    source,
    /div\.querySelector\("\.transcript-time"\)\.addEventListener\("click", \(event\) => \{\s+event\.preventDefault\(\);\s+event\.stopPropagation\(\);\s+seekTo\(group\.start\);/,
  );
  assert.match(
    source,
    /div\.querySelector\("\.transcript-time"\)\.addEventListener\("click", \(event\) => \{\s+event\.preventDefault\(\);\s+event\.stopPropagation\(\);\s+seekTo\(segment\.start\);/,
  );
  assert.doesNotMatch(
    source,
    /div\.addEventListener\("click", \(\) => seekTo\(group\.start\)\);/,
  );
  assert.match(source, /function getCurrentTranscriptViewText\(\)/);
  assert.match(source, /\.transcript-original, \.transcript-text/);
  assert.match(source, /currentTranscriptMode === "bilingual-en"/);
  assert.match(source, /function getTranscriptOverlayLines\(\)/);
  assert.match(source, /async function syncTranscriptOverlay\(\)/);
  assert.match(source, /translation: isBilingual \? translation : ""/);
  assert.match(
    source,
    /tabId: youtubeTabId \|\| undefined/,
  );
  assert.match(
    source,
    /videoId: currentVideoId \|\| undefined/,
  );
  assert.match(
    backgroundSource,
    /const preferredTabId = Number\(message\.payload\?\.tabId\)/,
  );
  assert.match(
    backgroundSource,
    /requestedVideoId[\s\S]*watch\?v=\$\{requestedVideoId\}/,
  );
  assert.match(
    source,
    /chrome\.tabs\.sendMessage\(youtubeTabId, \{\s+action: "getCurrentTime",\s+\}\)/,
  );
  assert.match(
    contentSource,
    /if \(attempts < 20\) \{\s+attempts \+= 1;\s+setTimeout\(attempt, 100\);/,
  );
});

test("the Explain tooltip preserves selection and contains pointer events", () => {
  assert.match(
    source,
    /tooltip\.addEventListener\("mousedown", \(event\) => \{\s+event\.preventDefault\(\);\s+event\.stopPropagation\(\);/,
  );
  assert.match(
    source,
    /tooltip\.addEventListener\("mouseup", \(event\) => \{\s+event\.stopPropagation\(\);/,
  );
  assert.match(
    source,
    /\.addEventListener\("click", async \(event\) => \{\s+event\.preventDefault\(\);\s+event\.stopPropagation\(\);/,
  );
});
