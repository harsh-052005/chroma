import { useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";
import {
  Camera,
  Sun,
  Moon,
  Settings2,
  Maximize,
  Minimize,
  ChevronDown,
  Copy,
  Scan,
  Pause,
  Play,
  Bookmark,
  History,
  Download,
  SwitchCamera,
  Power,
  X,
  ShieldCheck,
  Focus,
  Check,
  Keyboard,
  Trash2,
} from "lucide-react";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./style.css";
import { type RGB, readout, sample, download } from "./color";
import { Spectrum } from "./spectrum";

function load<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? initial;
  } catch {
    return initial;
  }
}
function Icon({
  label,
  children,
  action,
  disabled = false,
}: {
  label: string;
  children: ReactNode;
  action: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      className="icon"
      title={label}
      aria-label={label}
      onClick={action}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
const unity: RGB = [1, 1, 1];
const center = [0.5, 0.5];
function App() {
  const video = useRef<HTMLVideoElement>(null!),
    track = useRef<MediaStreamTrack | null>(null),
    raw = useRef<RGB | null>(null);
  const [active, setActive] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]),
    [mirror, setMirror] = useState(false);
  const [point, setPoint] = useState(center),
    [size, setSize] = useState(11),
    [smooth, setSmooth] = useState(true);
  const [live, setLive] = useState<RGB | null>(null),
    [held, hold] = useState<RGB | null>(null),
    [picked, pick] = useState<RGB | null>(null);
  const [gain, setGain] = useState(unity),
    [light, setLight] = useState(() => load("light", false));
  const [history, setHistory] = useState(() => load<RGB[]>("palette", []));
  const [panel, show] = useState(""),
    dialog = useRef<HTMLDialogElement>(null!);
  const [notice, say] = useState(""),
    timer = useRef<number>(0),
    [full, expand] = useState(false);
  const [manual, setManual] = useState<Record<string, string | number>>({});
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const v = video.current;
    function resize() {
      if (v.videoWidth)
        setScale(
          Math.max(
            v.clientWidth / v.videoWidth,
            v.clientHeight / v.videoHeight,
          ),
        );
    }
    const observer = new ResizeObserver(resize);
    observer.observe(v);
    v.addEventListener("resize", resize);
    return () => {
      observer.disconnect();
      v.removeEventListener("resize", resize);
    };
  }, []);
  const rgb = picked || held || live,
    color = rgb && readout(rgb);
  function toast(s: string) {
    say(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => say(""), 2400);
  }
  function stop() {
    track.current?.stop();
    track.current = null;
    video.current.srcObject = null;
    raw.current = null;
    setActive(false);
    setLive(null);
    hold(null);
    pick(null);
    setGain(unity);
    setManual({});
    setPoint(center);
  }
  async function start(id?: string) {
    stop();
    setBusy(true);
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Use a camera-enabled browser over HTTPS or localhost.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          ...(id
            ? { deviceId: { exact: id } }
            : { facingMode: { ideal: "environment" } }),
        },
        audio: false,
      });
      const t = (track.current = stream.getVideoTracks()[0]);
      t.onended = () => {
        if (track.current === t) {
          stop();
          setError("Camera disconnected. Reconnect and try again.");
        }
      };
      video.current.srcObject = stream;
      await video.current.play();
      setMirror(t.getSettings().facingMode === "user");
      setActive(true);
      setDevices(
        (
          await navigator.mediaDevices.enumerateDevices().catch(() => [])
        ).filter((d) => d.kind === "videoinput"),
      );
    } catch (e) {
      stop();
      const code = (e as Error).name;
      setError(
        code === "NotAllowedError"
          ? "Allow camera access in browser and system settings, then retry."
          : code === "NotFoundError"
            ? "No camera found. Connect a camera and retry."
            : "Camera unavailable. Close other camera apps and retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!active || held) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 25;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    let avg: RGB | undefined;
    function update() {
      const v = video.current;
      if (v.readyState < 2 || !v.clientWidth || !v.videoWidth) return;
      const current = (raw.current = sample(
        v,
        ctx,
        point[0],
        point[1],
        size,
        mirror,
      ));
      const old = avg;
      avg = current.map((x, i) =>
        smooth && old ? old[i] * 0.66 + x * 0.34 : x,
      ) as RGB;
      setLive(avg.map((x, i) => Math.min(255, Math.round(x * gain[i]))) as RGB);
    }
    update();
    const interval = setInterval(update, 50);
    return () => clearInterval(interval);
  }, [active, held, point, size, gain, smooth, mirror]);
  useEffect(() => {
    if (panel) dialog.current.showModal();
    else dialog.current.close();
  }, [panel]);
  useEffect(() => {
    document.documentElement.classList.toggle("light", light);
    try {
      localStorage.setItem("light", String(light));
    } catch {}
  }, [light]);
  useEffect(() => {
    const sync = () => expand(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      window.removeEventListener("pagehide", stop);
      track.current?.stop();
    };
  }, []);
  async function fullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (full) expand(false);
    else
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        expand(true);
      }
  }
  function freeze() {
    if (picked) {
      pick(null);
      return;
    }
    if (!live) return;
    if (held) {
      video.current.play().catch(() => {
        stop();
        setError("Please restart the camera.");
      });
      hold(null);
    } else {
      video.current.pause();
      hold(live);
    }
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast("Copied " + value);
    } catch {
      toast("Clipboard unavailable. Select the value to copy.");
    }
  }
  function persist(next: RGB[]) {
    setHistory(next);
    try {
      localStorage.setItem("palette", JSON.stringify(next));
    } catch {
      toast("Storage unavailable. Saved in this tab only.");
    }
  }
  function save() {
    if (!rgb) return;
    toast("Color saved");
    persist(
      [rgb, ...history.filter((x) => String(x) !== String(rgb))].slice(0, 20),
    );
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (panel || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      if (e.key === "Escape") {
        pick(null);
        expand(false);
      }
      if (e.target instanceof HTMLSelectElement && e.key === " ") return;
      if (
        e.key === " " &&
        !(
          e.target instanceof HTMLButtonElement &&
          e.target.matches(":focus-visible")
        )
      ) {
        e.preventDefault();
        freeze();
      }
      if (e.key.toLowerCase() === "c" && color) copy(color.HEX);
      if (e.key.toLowerCase() === "s") save();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function calibrate() {
    const ref = raw.current;
    if (!ref || Math.min(...ref) < 60 || Math.max(...ref) >= 254) {
      toast("Use a well-lit white surface without glare");
      return;
    }
    const mean = ref.reduce((a, b) => a + b) / 3;
    setGain(ref.map((x) => mean / x) as RGB);
    toast("White balance calibrated");
  }
  const caps = track.current?.getCapabilities?.() as
    Record<string, any> | undefined;
  async function adjust(key: string, value: string, mode: string) {
    const t = track.current!;
    try {
      await t.applyConstraints({
        advanced: [
          { ...manual, [key]: Number(value), [mode]: "manual" },
        ] as MediaTrackConstraintSet[],
      });
      const settings = t.getSettings() as Record<string, unknown>;
      if (settings[mode] !== "manual") throw Error();
      setManual({
        ...manual,
        [key]: Number(settings[key] ?? value),
        [mode]: "manual",
      });
    } catch {
      toast("Camera declined this setting");
    }
  }
  const state = busy
    ? "Connecting"
    : held
      ? "Frozen"
      : active
        ? "Live"
        : "Standby";
  return (
    <div
      className={
        "workspace" + (full ? " wide" : "") + (active ? " scanning" : "")
      }
    >
      <header>
        <nav className="flex items-center justify-between">
          <div className="logo flex items-center">
            <span className="mark">
              <i />
              <i />
              <i />
            </span>
            Chroma
          </div>
          <div className="flex items-center gap-2">
            <span className="status">
              <i className={active ? "on" : ""} />
              {busy ? "Connecting" : active ? "Camera on" : "Camera off"}
            </span>
            <Icon
              label={light ? "Dark mode" : "Light mode"}
              action={() => setLight(!light)}
            >
              {light ? <Moon /> : <Sun />}
            </Icon>
            <Icon label="Settings" action={() => show("Settings")}>
              <Settings2 />
            </Icon>
          </div>
        </nav>
      </header>
      <main>
        <div className="intro">
          <h1>Color scanner</h1>
          <p>The colors of your world, in numbers.</p>
        </div>
        <div className="instrument">
          <section className="camera card">
            <div
              className="screen"
              style={{ cursor: active && !held ? "crosshair" : "default" }}
              onClick={(e) => {
                if (!active || held) return;
                const b = e.currentTarget.getBoundingClientRect();
                setPoint([
                  (e.clientX - b.left) / b.width,
                  (e.clientY - b.top) / b.height,
                ]);
                pick(null);
              }}
            >
              <video
                ref={video}
                playsInline
                muted
                style={{
                  opacity: active ? 1 : 0,
                  transform: mirror ? "scaleX(-1)" : "",
                }}
              />
              <div className="corners">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div
                className="screenbar flex items-center justify-between"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="badge">
                  <i className={active ? "on" : ""} />
                  {state}
                </span>
                <div className="flex gap-2">
                  {active && (
                    <Icon label="Stop camera" action={stop}>
                      <Power />
                    </Icon>
                  )}
                  <Icon
                    label={full ? "Exit fullscreen" : "Fullscreen"}
                    action={fullscreen}
                  >
                    {full ? <Minimize /> : <Maximize />}
                  </Icon>
                </div>
              </div>
              {!active ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="idle flex flex-col items-center"
                >
                  <div className="lens">
                    <div>
                      <Camera />
                    </div>
                  </div>
                  <button
                    className="start"
                    disabled={busy}
                    onClick={() => start()}
                  >
                    {busy
                      ? "Connecting…"
                      : error
                        ? "Retry Camera"
                        : "Start Camera"}
                  </button>
                  <p role="status">
                    {error || "Enable your camera to start sampling"}
                  </p>
                </motion.div>
              ) : (
                <div
                  className="target"
                  style={{
                    left: point[0] * 100 + "%",
                    top: point[1] * 100 + "%",
                  }}
                >
                  <i style={{ width: size * scale, height: size * scale }} />
                </div>
              )}
            </div>
            <div className="controls flex items-center justify-between">
              <label className="sample">
                <Scan />
                <select
                  aria-label="Sampling size"
                  value={size}
                  disabled={!!held}
                  onChange={(e) => setSize(+e.target.value)}
                >
                  {[1, 5, 11, 25].map((n) => (
                    <option key={n} value={n}>
                      {n} × {n}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </label>
              <button onClick={freeze} disabled={!live && !picked}>
                {held || picked ? <Play /> : <Pause />}
                {picked ? "Back" : held ? "Resume" : "Freeze"}
              </button>
              <Icon
                label="Switch camera"
                disabled={!active || devices.length < 2}
                action={() =>
                  start(
                    devices[
                      (devices.findIndex(
                        (d) =>
                          d.deviceId === track.current?.getSettings().deviceId,
                      ) +
                        1) %
                        devices.length
                    ].deviceId,
                  )
                }
              >
                <SwitchCamera />
              </Icon>
            </div>
          </section>
          <section className="card meter">
            <div
              className="swatch"
              style={
                color
                  ? {
                      background: color.HEX,
                      boxShadow: "0 0 45px " + color.HEX + "33",
                    }
                  : {}
              }
            >
              {!color && <Spectrum />}
            </div>
            <div className="name flex items-center justify-between">
              {color?.name || "Awaiting color"}
              {picked && (
                <Icon label="Close saved color" action={() => pick(null)}>
                  <X />
                </Icon>
              )}
            </div>
            {(["RGB", "HEX", "HSL"] as const).map((k) => (
              <div key={k} className="reading">
                <span>{k}</span>
                <strong>{color?.[k] || (k === "RGB" ? "—, —, —" : "—")}</strong>
                <Icon
                  disabled={!color}
                  label={"Copy " + k}
                  action={() => copy(color![k])}
                >
                  <Copy />
                </Icon>
              </div>
            ))}
            <button className="save" disabled={!color} onClick={save}>
              <Bookmark />
              Save Color
            </button>
          </section>
        </div>
        <section className="history card">
          <div className="flex items-center justify-between">
            <h2>
              <History />
              Color history <small>{history.length}</small>
            </h2>
            <button
              className="export"
              disabled={!history.length}
              onClick={() => show("Export palette")}
            >
              <Download />
              Export
              <ChevronDown />
            </button>
          </div>
          <div className="strip">
            {history.map((x) => (
              <button
                key={String(x)}
                title={readout(x).HEX}
                aria-label={"Inspect " + readout(x).HEX}
                style={{ background: readout(x).HEX }}
                onClick={() => pick(x)}
              >
                {x === picked && <Check />}
              </button>
            ))}
            {!history.length && <p>Saved colors will appear here</p>}
          </div>
        </section>
        <footer className="flex items-center justify-between">
          <span>
            <ShieldCheck />
            Camera feed stays on your device
          </span>
          <button onClick={() => show("Keyboard shortcuts")}>
            <Keyboard />
            Keyboard shortcuts
          </button>
        </footer>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => show("")}
        onClick={(e) => {
          if (e.target === dialog.current) show("");
        }}
      >
        <article>
          <div className="flex items-center justify-between">
            <h2>{panel}</h2>
            <Icon label="Close" action={() => show("")}>
              <X />
            </Icon>
          </div>
          {panel === "Settings" ? (
            <>
              {active && devices.length > 0 && (
                <label>
                  Camera
                  <select
                    value={track.current?.getSettings().deviceId}
                    onChange={(e) => {
                      show("");
                      start(e.target.value);
                    }}
                  >
                    {devices.map((d, i) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || "Camera " + (i + 1)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Stabilize readings
                <input
                  type="checkbox"
                  checked={smooth}
                  onChange={() => setSmooth(!smooth)}
                />
              </label>
              {active && (
                <label>
                  Mirror camera
                  <input
                    type="checkbox"
                    checked={mirror}
                    onChange={() => setMirror(!mirror)}
                  />
                </label>
              )}
              {(
                [
                  ["exposureTime", "exposureMode", "Exposure time"],
                  ["colorTemperature", "whiteBalanceMode", "Temperature (K)"],
                ] as const
              ).map(
                ([key, mode, title]) =>
                  caps?.[mode]?.includes("manual") &&
                  caps[key] && (
                    <label key={key}>
                      {title}
                      <input
                        type="range"
                        {...caps[key]}
                        value={
                          manual[key] ??
                          (track.current?.getSettings() as any)[key]
                        }
                        onChange={(e) => adjust(key, e.target.value, mode)}
                      />
                    </label>
                  ),
              )}
              <h3>White balance</h3>
              <p>
                Fill the target with a white sheet under the same light as your
                object, then calibrate while live.
              </p>
              <button disabled={!live || !!held} onClick={calibrate}>
                <Focus />
                Calibrate white
              </button>
              {(gain !== unity || Object.keys(manual).length > 0) && (
                <button
                  onClick={() => {
                    if (Object.keys(manual).length) {
                      show("");
                      start(track.current?.getSettings().deviceId);
                    } else setGain(unity);
                  }}
                >
                  Reset adjustments
                </button>
              )}
              <p>
                Lighting, webcam quality and automatic adjustments affect
                readings. Colors are estimates.
              </p>
            </>
          ) : panel === "Export palette" ? (
            <>
              {["json", "csv", "png"].map((type) => (
                <button
                  key={type}
                  onClick={() => {
                    download(history, type);
                    show("");
                  }}
                >
                  <Download />
                  Download {type.toUpperCase()}
                </button>
              ))}
              <button onClick={() => show("Clear history?")}>
                <Trash2 />
                Clear history
              </button>
            </>
          ) : panel === "Clear history?" ? (
            <button
              onClick={() => {
                persist([]);
                pick(null);
                show("");
              }}
            >
              Delete all saved colors
            </button>
          ) : (
            <>
              <label>
                Freeze or resume<kbd>Space</kbd>
              </label>
              <label>
                Copy HEX<kbd>C</kbd>
              </label>
              <label>
                Save color<kbd>S</kbd>
              </label>
            </>
          )}
        </article>
        {notice && (
          <div role="status" className="toast">
            {notice}
          </div>
        )}
      </dialog>
      {notice && !panel && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
