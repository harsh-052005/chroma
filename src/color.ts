import names from "color-name";
export type RGB = [number, number, number];
export function readout(rgb: RGB) {
  const [r, g, b] = rgb.map((x) => x / 255),
    hi = Math.max(r, g, b),
    lo = Math.min(r, g, b),
    d = hi - lo,
    l = (hi + lo) / 2;
  const h = !d
    ? 0
    : hi === r
      ? (g - b) / d
      : hi === g
        ? 2 + (b - r) / d
        : 4 + (r - g) / d;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let best = Infinity,
    name = "";
  for (const [key, v] of Object.entries(names)) {
    const distance = rgb.reduce(
      (sum, x, i) => sum + (x - v[i]) ** 2 * [0.3, 0.59, 0.11][i],
      0,
    );
    if (distance < best) {
      best = distance;
      name = key;
    }
  }
  return {
    name: name
      .replace(
        /^(light|medium|dark|deep|hot|pale|blanched|antique|white|alice|cadet|powder|sky|sea|spring|forest|lawn|lime|olive|cornflower|midnight|dodger|floral|ghost|indian|lavender|lemon|mint|misty|navajo|old|orange|peach|papaya|rebecca|royal|rosy|saddle|sandy|slate|steel|blue|green|violet|yellow)(?=.)/,
        "$1 ",
      )
      .replace(
        / (slate|sky|sea|steel|spring|violet|goldenrod|olive)(?=.)/,
        " $1 ",
      )
      .replace(/\b\w/g, (c) => c.toUpperCase()),
    RGB: rgb.join(", "),
    HEX:
      "#" +
      rgb
        .map((x) => x.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase(),
    HSL:
      (Math.round((h * 60 + 360) % 360) % 360) +
      "°, " +
      Math.round(s * 100) +
      "%, " +
      Math.round(l * 100) +
      "%",
  };
}
export function sample(
  video: HTMLVideoElement,
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  n: number,
  mirror: boolean,
) {
  const {
    videoWidth: w,
    videoHeight: h,
    clientWidth: cw,
    clientHeight: ch,
  } = video;
  const scale = Math.max(cw / w, ch / h);
  const edge = (p: number, size: number, view: number) =>
    Math.max(
      0,
      Math.min(
        size - n,
        Math.floor(size / 2 + ((p - 0.5) * view) / scale) - Math.floor(n / 2),
      ),
    );
  ctx.drawImage(
    video,
    edge(mirror ? 1 - x : x, w, cw),
    edge(y, h, ch),
    n,
    n,
    0,
    0,
    n,
    n,
  );
  const pixels = ctx.getImageData(0, 0, n, n).data;
  const sums: RGB = [0, 0, 0];
  for (let i = 0; i < pixels.length; i += 4)
    for (let j = 0; j < 3; j++) sums[j] += pixels[i + j];
  return sums.map((v) => v / (n * n)) as RGB;
}
export function download(colors: RGB[], type: string) {
  const items = colors.map(readout),
    a = document.createElement("a");
  a.download = "chroma." + type;
  if (type === "png") {
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 120 * items.length;
    const g = c.getContext("2d")!;
    g.font = "24px monospace";
    items.forEach((item, i) => {
      g.fillStyle = "#161617";
      g.fillRect(0, i * 120, 960, 120);
      g.fillStyle = item.HEX;
      g.fillRect(0, i * 120, 300, 120);
      g.fillStyle = "white";
      g.fillText(
        item.HEX + "   " + item.RGB + "   " + item.name,
        330,
        i * 120 + 68,
      );
    });
    a.href = c.toDataURL();
  } else {
    const csv = [
      "Name,RGB,HEX,HSL",
      ...items.map((i) =>
        Object.values(i)
          .map((v) => '"' + v + '"')
          .join(","),
      ),
    ].join("\r\n");
    a.href = URL.createObjectURL(
      new Blob([type === "csv" ? csv : JSON.stringify(items, null, 2)], {
        type: type === "csv" ? "text/csv;charset=utf-8" : "application/json",
      }),
    );
  }
  a.click();
  if (type !== "png") setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
