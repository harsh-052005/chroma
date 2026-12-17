import { useEffect, useRef } from "react";
// Decorative spectrum shown only before the first reading.
export function Spectrum() {
  const ref = useRef<HTMLCanvasElement>(null!);
  useEffect(() => {
    const g = ref.current.getContext("2d")!,
      w = 900,
      h = 440;
    const data = g.createImageData(w, h);
    const stops = [
      [22, 210, 184],
      [63, 186, 252],
      [67, 99, 251],
      [142, 87, 247],
      [229, 89, 208],
      [255, 97, 119],
      [255, 160, 79],
      [254, 226, 134],
    ];
    for (let i = 0; i < w * h; i++) {
      const x = (i % w) / w,
        y = Math.floor(i / w) / h;
      const a = y - 0.54 + 0.22 * Math.sin(5 * x - 2.6) + 0.31 * (x - 0.5);
      const b = y - 0.48 - 0.21 * Math.cos(4 * x + 0.6) + 0.44 * (x - 0.5);
      const t = Math.max(
          0,
          Math.min(
            6.999,
            (x + 0.18 * (y - 0.5) + 0.065 * Math.cos(5 * y + 3 * x)) * 7,
          ),
        ),
        j = Math.floor(t);
      const strength =
        0.31 +
        0.48 * Math.exp(-a * a * 5) +
        0.29 * Math.exp(-b * b * 7) -
        0.25 * Math.exp(-Math.abs(a) * 10) * (a > 0 ? 1 : 0);
      const shine =
        95 * Math.exp(-Math.abs(a) * 12) * (a < 0 ? 1 : 0.1) +
        80 * Math.exp(-Math.abs(b) * 14) * (b > 0 ? 1 : 0);
      const grain = (Math.random() - 0.5) * 12;
      for (let k = 0; k < 3; k++)
        data.data[i * 4 + k] =
          strength * (stops[j][k] * (1 - t + j) + stops[j + 1][k] * (t - j)) +
          shine +
          grain;
      data.data[i * 4 + 3] = 255;
    }
    g.putImageData(data, 0, 0);
  }, []);
  return <canvas ref={ref} width="900" height="440" aria-hidden="true" />;
}
