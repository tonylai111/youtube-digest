const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("C shortcut sends a capture request with the video rectangle", () => {
  const content = read("content.js");
  assert.match(content, /isFrameNote = e\.key === "c" \|\| e\.key === "C"/);
  assert.match(content, /action: "saveFrameNote"/);
  assert.match(content, /frameDataUrl,/);
  assert.match(content, /captureVideoFrameDataUrl/);
  assert.match(content, /captureStream/);
  assert.match(content, /MediaRecorder/);
  assert.match(content, /captureVideoFrameWithMediaRecorder/);
  assert.match(content, /stopAndRestorePlayback/);
  assert.match(content, /showDigestErrorToast/);
  assert.match(content, /rect: \{\s+x: rect\.x/);
  assert.match(content, /viewport: \{\s+width: window\.innerWidth/);
});

test("background captures, crops, and stores a local frame note", () => {
  const background = read("background.js");
  assert.match(background, /action === "saveFrameNote"/);
  assert.match(background, /chrome\.tabs\.captureVisibleTab\(tabId/);
  assert.match(background, /message\?\.frameDataUrl/);
  assert.match(background, /downscaleImageDataUrl/);
  assert.match(background, /OffscreenCanvas/);
  assert.match(background, /imageDataUrl/);
  assert.match(background, /kind: "image"/);
  assert.match(background, /Note storage write could not be verified/);
  assert.doesNotMatch(background, /FileReader/);
});

test("notes render captured frame images", () => {
  const sidepanel = read("sidepanel.js");
  const css = read("sidepanel.css");
  assert.match(sidepanel, /note\.imageDataUrl/);
  assert.match(sidepanel, /class="note-image"/);
  assert.match(sidepanel, /note-docs-btn/);
  assert.match(sidepanel, /note-shimo-btn/);
  assert.match(sidepanel, /exportNoteToDocs/);
  assert.match(sidepanel, /exportNoteToShimo/);
  assert.match(sidepanel, /exportAllNotesToDocs/);
  assert.match(sidepanel, /exportAllNotesToShimo/);
  assert.match(sidepanel, /buildNotesExportHtml/);
  assert.match(sidepanel, /copyNoteToClipboard/);
  assert.match(sidepanel, /buildNoteExportHtml/);
  assert.match(sidepanel, /ClipboardItem/);
  assert.match(sidepanel, /docs\.new/);
  assert.match(sidepanel, /shimo\.im\/docs\/new/);
  assert.match(css, /\.note-image\s*\{/);
});
