"use client";

import { useState } from "react";
import s from "./examples.module.css";

const scenes = ["Music", "Weather", "Dock", "Messages", "Camera", "Files"] as const;
type Scene = typeof scenes[number];

// A single live specimen at a time keeps the collection within reach.
export function Examples({ src }: { src: (name: string) => string }) {
  const [scene, setScene] = useState<Scene>("Music");
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(0);
  const [day, setDay] = useState(0);
  const [place, setPlace] = useState("Home");
  const [attachment, setAttachment] = useState("Photo");
  const [flash, setFlash] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [folder, setFolder] = useState(false);

  function icon(name: string, size = 24) {
    return <img width={size} height={size} src={src(name)} alt="" />;
  }
  function action(name: string, label: string, run: () => void, active?: boolean) {
    return <button key={name} aria-label={label} title={label} aria-pressed={active} onClick={run}>{icon(name)}</button>;
  }
  const tracks = ["Afterglow", "First light", "Soft focus"];
  return <section className={s.examples} aria-label="Icons in use">
    <div className={s.choices}>
      {scenes.map(item => <button key={item} aria-pressed={scene === item} onClick={() => setScene(item)}>{item}</button>)}
    </div>
    <div className={s.stage} role="group" aria-label={scene + " example"}>
      {scene === "Music" && <>
        {icon("headphones", 36)}
        <div aria-live="polite">{tracks[track]}<small>{playing ? "Playing" : "Paused"}</small></div>
        {action("previous-track", "Previous track", () => setTrack((track + 2) % 3))}
        {action(playing ? "pause" : "play", playing ? "Pause" : "Play", () => setPlaying(!playing))}
        {action("next-track", "Next track", () => setTrack((track + 1) % 3))}
      </>}
      {scene === "Weather" && <>
        {icon(["cloud", "umbrella", "moon"][day], 40)}
        <div aria-live="polite">{["28° · Cloudy", "24° · Rain", "22° · Clear"][day]}<small>{["Friday", "Saturday", "Sunday"][day]}</small></div>
        {action("chevron-left", "Previous day", () => setDay((day + 2) % 3))}
        {action("chevron-right", "Next day", () => setDay((day + 1) % 3))}
      </>}
      {scene === "Dock" && <>
        {["Home", "Search", "Heart", "Bell", "Settings"].map(label =>
          action(label.toLowerCase(), label, () => setPlace(label), place === label))}
      </>}
      {scene === "Messages" && <>
        <div aria-live="polite">{attachment}<small>Attach to message</small></div>
        {["Photo", "File", "Voice"].map((label, i) => action(["image","paperclip","microphone"][i], label,
          () => setAttachment(label), attachment === label))}
      </>}
      {scene === "Camera" && <>
        {icon("camera", 36)}
        <div aria-live="polite">{zoom}×<small>Flash {flash ? "on" : "off"}</small></div>
        {action("flash", "Flash", () => setFlash(!flash), flash)}
        {action("zoom-out", "Zoom out", () => setZoom(Math.max(1, zoom - 1)))}
        {action("zoom-in", "Zoom in", () => setZoom(Math.min(5, zoom + 1)))}
      </>}
      {scene === "Files" && <>
        {action(folder ? "folder-open" : "folder", folder ? "Close folder" : "Open folder", () => setFolder(!folder), folder)}
        <div aria-live="polite">{folder ? "Sketches /" : "Sketches"}<small>{folder ? "2 items" : "Open folder"}</small></div>
        {folder && <>{icon("file-text")}{icon("image")}</>}
      </>}
    </div>
  </section>;
}
