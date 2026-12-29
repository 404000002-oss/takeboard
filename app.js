"use strict";

const byId = (id) => document.getElementById(id);
const takes = [];
const notes = [];
const timeline = byId("timeline");
let chosen = null;
let master = null;
let frame = 0;
let playRequest = 0;
let savingNote = false;
let frameTake = null;
let frameRequest = 0;

function timestamp(seconds) {
  const ms = Math.round(seconds * 1000);
  const minutes = String(Math.floor(ms / 60000)).padStart(2, "0");
  const rest = String(Math.floor(ms / 1000) % 60).padStart(2, "0");
  return minutes + ":" + rest + "." + String(ms % 1000).padStart(3, "0");
}

function status(message) {
  byId("status").textContent = message;
  byId("status").hidden = !message;
}

function playable() {
  return takes.filter(({ video }) => !video.error && Number.isFinite(video.duration) && video.duration > 0);
}

function updateControls() {
  const ready = playable();
  const select = byId("note-take");
  const previous = select.value;
  select.replaceChildren(...ready.map((take) => new Option(take.name, take.id)));
  if (ready.some((take) => take.id === previous)) select.value = previous;
  byId("transport").hidden = !ready.length;
  byId("export").disabled = byId("export-markdown").disabled = !chosen && !notes.length;
  select.disabled = byId("note-text").disabled = byId("add-note").disabled = !ready.length || savingNote;
  const duration = Math.max(0, ...ready.map(({ video }) => video.duration));
  timeline.max = duration;
  byId("time").value = timestamp(Number(timeline.value));
}

function pause() {
  playRequest++;
  cancelAnimationFrame(frame);
  for (const { video } of takes) video.pause();
  master = null;
  byId("play").textContent = "Play";
}

function position(video, seconds) {
  const target = Math.min(seconds, video.duration);
  if (Math.abs(video.currentTime - target) > 0.001) video.currentTime = target;
}

function seek(seconds) {
  if (savingNote) return;
  pause();
  timeline.value = Math.max(0, Math.min(Number(timeline.max), seconds));
  const time = Number(timeline.value);
  for (const { video } of playable()) position(video, time);
  byId("time").value = timestamp(time);
}

async function togglePlayback() {
  if (master) {
    pause();
    return;
  }
  const ready = playable();
  if (!ready.length) return;
  if (Number(timeline.value) >= Number(timeline.max) - 0.01) seek(0);
  const request = ++playRequest;
  const time = Number(timeline.value);
  master = ready.reduce((longest, take) => take.video.duration > longest.video.duration ? take : longest);
  byId("play").textContent = "Pause";
  try {
    await Promise.all(ready.map(({ video }) => {
      position(video, time);
      return time < video.duration ? video.play() : Promise.resolve();
    }));
  } catch {
    if (request === playRequest) {
      pause();
      status("Could not start playback. Try a browser-compatible MP4 or WebM file.");
    }
    return;
  }
  if (request !== playRequest) return;

  function tick() {
    const time = master.video.currentTime;
    timeline.value = time;
    byId("time").value = timestamp(time);
    for (const take of ready) {
      if (take !== master && Math.abs(take.video.currentTime - Math.min(time, take.video.duration)) > 0.14) {
        position(take.video, time);
      }
    }
    if (master.video.ended) pause();
    else frame = requestAnimationFrame(tick);
  }
  tick();
}

function addTake(name, source, revoke = false) {
  const id = String(++addTake.sequence);
  const card = document.createElement("article");
  card.className = "take";
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.setAttribute("aria-label", name);
  const bar = document.createElement("div");
  bar.className = "take-bar";
  const title = document.createElement("strong");
  title.textContent = name;
  const pick = document.createElement("button");
  pick.textContent = "Choose";
  pick.disabled = true;
  pick.setAttribute("aria-pressed", "false");
  const audio = document.createElement("button");
  audio.textContent = "Listen";
  audio.disabled = true;
  audio.setAttribute("aria-pressed", "false");
  const remove = document.createElement("button");
  remove.textContent = "Remove";
  remove.setAttribute("aria-label", "Remove " + name);
  const error = document.createElement("p");
  error.className = "take-error";
  error.hidden = true;
  const take = { id, name, video, card, pick, audio };
  const frames = document.createElement("button");
  frames.textContent = "Frames";
  frames.disabled = true;
  frames.onclick = () => showFrames(take);
  pick.onclick = () => {
    chosen = chosen === take ? null : take;
    for (const item of takes) {
      item.card.classList.toggle("selected", item === chosen);
      item.pick.textContent = item === chosen ? "Chosen" : "Choose";
      item.pick.setAttribute("aria-pressed", String(item === chosen));
    }
    updateControls();
  };
  audio.onclick = () => {
    const enable = video.muted;
    for (const item of takes) {
      const listening = enable && item === take;
      item.video.muted = !listening;
      item.audio.textContent = listening ? "Mute" : "Listen";
      item.audio.setAttribute("aria-pressed", String(listening));
    }
  };
  remove.onclick = () => {
    pause();
    if (frameTake === take) {
      frameRequest++;
      frameTake = null;
      byId("frames").hidden = true;
    }
    takes.splice(takes.indexOf(take), 1);
    if (chosen === take) chosen = null;
    video.removeAttribute("src");
    video.load();
    if (revoke) URL.revokeObjectURL(source);
    card.remove();
    updateControls();
    renderNotes();
  };
  video.addEventListener("loadedmetadata", () => {
    if (!playable().includes(take)) {
      error.textContent = "This file has no finite video timeline.";
      error.hidden = false;
      return;
    }
    pick.disabled = audio.disabled = frames.disabled = false;
    updateControls();
    position(video, Number(timeline.value));
  });
  video.addEventListener("error", () => {
    if (!takes.includes(take)) return;
    pause();
    if (chosen === take) pick.click();
    pick.disabled = audio.disabled = frames.disabled = true;
    error.textContent = "This browser could not decode the file. Try H.264 MP4 or VP8/VP9 WebM.";
    error.hidden = false;
    updateControls();
    renderNotes();
  });
  takes.push(take);
  bar.append(title, pick, audio, frames, remove);
  card.append(video, bar, error);
  byId("takes").append(card);
  video.src = source;
}
addTake.sequence = 0;

function loadFiles(files) {
  pause();
  status("");
  for (const file of files) addTake(file.name, URL.createObjectURL(file), true);
}

function capture(video) {
  if (!video.videoWidth || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return "";
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(640, video.videoWidth);
  canvas.height = Math.round(video.videoHeight * canvas.width / video.videoWidth);
  try {
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } catch {
    return "";
  }
}

function decodedFrame(video) {
  if (!video.seeking && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve();
  return new Promise((resolve) => {
    function finish() {
      clearTimeout(timeout);
      video.removeEventListener("seeked", finish);
      video.removeEventListener("loadeddata", finish);
      video.removeEventListener("error", finish);
      resolve();
    }
    const timeout = setTimeout(finish, 1500);
    video.addEventListener("seeked", finish, { once: true });
    video.addEventListener("loadeddata", finish, { once: true });
    video.addEventListener("error", finish, { once: true });
  });
}

async function showFrames(take) {
  const request = ++frameRequest;
  frameTake = take;
  const strip = byId("frame-strip");
  const message = byId("frame-status");
  byId("frames").hidden = false;
  strip.replaceChildren();
  message.textContent = "Reading frames from " + take.name + "…";
  const reader = document.createElement("video");
  reader.muted = true;
  reader.preload = "auto";
  reader.src = take.video.src;
  try {
    await decodedFrame(reader);
    if (request !== frameRequest) return;
    if (!Number.isFinite(reader.duration) || !reader.duration) {
      message.textContent = "Could not read frames from " + take.name + ".";
      return;
    }
    const last = reader.duration - Math.min(0.1, reader.duration / 4);
    for (let index = 0; index < 6; index++) {
      const seconds = index * last / 5;
      position(reader, seconds);
      await decodedFrame(reader);
      if (request !== frameRequest) return;
      const screenshot = reader.seeking ? "" : capture(reader);
      if (!screenshot) continue;
      const button = document.createElement("button");
      const image = document.createElement("img");
      image.src = screenshot;
      image.alt = "";
      button.append(image, timestamp(seconds));
      button.onclick = () => {
        seek(seconds);
        byId("note-take").value = take.id;
      };
      strip.append(button);
    }
    message.textContent = strip.childElementCount ? take.name : "No frames were available for " + take.name + ".";
  } finally {
    reader.removeAttribute("src");
    reader.load();
  }
}

function renderNotes() {
  const list = byId("notes");
  list.replaceChildren();
  byId("empty-notes").hidden = notes.length > 0;
  for (const note of notes) {
    const item = document.createElement("li");
    if (note.image) {
      const image = document.createElement("img");
      image.src = note.image;
      image.alt = "Frame at " + timestamp(note.time);
      item.append(image);
    }
    const body = document.createElement("div");
    body.className = "note-body";
    const name = document.createElement("strong");
    name.textContent = note.name;
    const content = document.createElement("p");
    content.textContent = note.text;
    body.append(name, content);
    const jump = document.createElement("button");
    jump.textContent = timestamp(note.time);
    jump.disabled = !playable().some((take) => take.id === note.takeId);
    jump.onclick = () => { seek(note.time); byId("note-take").value = note.takeId; };
    const remove = document.createElement("button");
    remove.textContent = "Delete note";
    remove.onclick = () => {
      notes.splice(notes.indexOf(note), 1);
      renderNotes();
      updateControls();
    };
    item.append(body, jump);
    if (note.image) {
      const save = document.createElement("button");
      save.textContent = "Save frame";
      save.onclick = () => {
        const link = document.createElement("a");
        link.href = note.image;
        link.download = note.name + "-" + timestamp(note.time).replace(":", "-") + ".jpg";
        link.click();
      };
      item.append(save);
    }
    item.append(remove);
    list.append(item);
  }
}

byId("note-form").onsubmit = async (event) => {
  event.preventDefault();
  const take = playable().find((item) => item.id === byId("note-take").value);
  const input = byId("note-text");
  const text = input.value.trim();
  if (!take || !text || savingNote) return;
  const time = Number(timeline.value);
  if (time >= take.video.duration) {
    status("Move the playhead before the end of this take to add a note.");
    return;
  }
  seek(time);
  savingNote = true;
  updateControls();
  timeline.disabled = byId("play").disabled = true;
  await decodedFrame(take.video);
  const image = take.video.seeking ? "" : capture(take.video);
  notes.push({ takeId: take.id, name: take.name, time, text, image });
  input.value = "";
  savingNote = false;
  timeline.disabled = byId("play").disabled = false;
  updateControls();
  renderNotes();
  status(image ? "" : "Note saved. The browser did not provide a frame for the screenshot.");
  input.focus();
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

byId("export-markdown").onclick = () => {
  const quote = (value) => String(value).split(/\r?\n/).map((line) =>
    "> " + line.replace(/[\\`*_{}\[\]()#+\-.!<>&|]/g, "\\$&")
  ).join("\n");
  const entries = notes.map((note) =>
    "### " + timestamp(note.time) + "\n\n" + quote(note.name) + "\n>\n" + quote(note.text)
  );
  const report = ["# Takeboard review", "## Chosen take", quote(chosen?.name ?? "None"),
    "## Review notes", ...(entries.length ? entries : ["None"])].join("\n\n") + "\n";
  download("takeboard-review.md", report, "text/markdown;charset=utf-8");
};

byId("export").onclick = () => {
  const rows = notes.map((note) =>
    '<article><h2>' + escapeHtml(note.name) + ' · ' + timestamp(note.time) + '</h2>' +
    (note.image ? '<img alt="Captured video frame" src="' + note.image + '">' : '') +
    '<p>' + escapeHtml(note.text) + '</p></article>'
  ).join("");
  const report = '<!doctype html><html lang="en"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Takeboard review</title>' +
    '<style>body{font:16px system-ui;max-width:760px;margin:40px auto;padding:0 20px;overflow-wrap:anywhere}' +
    'article{border-top:1px solid #ccc;padding:8px 0}img{max-width:100%;height:auto}' +
    'h2{font-size:1.1rem}article p{white-space:pre-wrap}</style>' +
    '<h1>Takeboard review</h1><p><strong>Chosen take</strong> ' +
    (chosen ? escapeHtml(chosen.name) : 'None') + '</p>' + rows + '</html>';
  download("takeboard-review.html", report, "text/html;charset=utf-8");
};

const drop = byId("drop");
drop.ondragover = (event) => { event.preventDefault(); drop.classList.add("active"); };
drop.ondragleave = (event) => {
  if (!drop.contains(event.relatedTarget)) drop.classList.remove("active");
};
drop.ondrop = (event) => {
  event.preventDefault();
  drop.classList.remove("active");
  loadFiles(event.dataTransfer.files);
};
byId("files").onchange = (event) => {
  loadFiles(event.target.files);
  event.target.value = "";
};
byId("demo").onclick = () => {
  pause();
  status("");
  for (const [name, source] of window.takeboardDemo) addTake(name, source);
  byId("demo").disabled = true;
};
byId("play").onclick = togglePlayback;
byId("back").onclick = () => seek(Number(timeline.value) - 1);
byId("forward").onclick = () => seek(Number(timeline.value) + 1);
timeline.oninput = () => seek(Number(timeline.value));
document.addEventListener("keydown", (event) => {
  if (byId("transport").hidden || savingNote || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest("input, select, button, textarea, a, [contenteditable]")) return;
  if (event.key === " ") {
    event.preventDefault();
    togglePlayback();
  }
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    seek(Number(timeline.value) + (event.key === "ArrowLeft" ? -1 : 1));
  }
});
