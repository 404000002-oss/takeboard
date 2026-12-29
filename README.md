# Takeboard

[简体中文](README.zh-CN.md) · [Try online](https://404000002-oss.github.io/takeboard/)

Review local AI video takes side by side and hand off a timecoded rework list. Takeboard runs in your browser and keeps your footage on your device.

## Try it

1. Download or clone this folder and open `index.html` in Chrome or Edge.
2. Select **Load demo** to compare two sample clips, or drag in your own videos.
3. Scrub the shared timeline, use **Listen** to monitor one take, and select **Choose** on your preferred version.
4. Open **Frames** on a take for six clickable previews. Use **−1s** and **+1s** for finer positioning. When focus is outside a control, the arrow keys jump and Space toggles playback.
5. Pick a take and add a note at the playhead. Select a note's timecode to jump back or **Save frame** to download its JPEG.
6. Export **HTML** for a standalone review with embedded screenshots, or **Markdown** for an issue, editor, or Agent handoff.

Takeboard uses the browser’s video decoders. H.264 MP4 and VP8/VP9 WebM are practical starting points. Playback aligns clips by elapsed time from their starts and is suitable for visual review. The board is held in the current tab. Export before reloading or closing it.

## Hand off to Codex or Antigravity

Open the Takeboard folder as a workspace so the client can find [the repository skill](.agents/skills/takeboard-review/SKILL.md). Attach the exported Markdown. Attach screenshots or source clips when the Agent needs to verify the picture, motion, or sound.

> Use takeboard-review to turn the attached review into a timecoded checklist. Separate edits we can make from shots we need to regenerate, and give each item an acceptance check.

For a revised render, attach the original review and the replacement clip. Ask the Agent which items were resolved and where in the new clip it verified them. In another project, copy the skill folder into that project's `.agents/skills/`, or explicitly give the Agent the skill file and the exported review.

## Source

The app uses plain HTML, CSS, and JavaScript. It has no build step or runtime dependencies. The two demo clips are synthetic and embedded in `demo.js` so they work offline.

## Publish updates

Push a commit to `main` and GitHub Pages rebuilds the static site. On Windows, `./scripts/publish.ps1` checks the JavaScript and pushes an already committed update using your existing GitHub CLI login. To enable the same publishing flow on a fork, select **Settings → Pages → Deploy from a branch**, then select **main** and **/ (root)**.

The source is available under the [MIT License](LICENSE).
