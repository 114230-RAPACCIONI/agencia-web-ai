import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CUSTOM_PAGE_METAS } from "@/components/demo/custom/metas";
import { THUMB, demoThumb } from "@/lib/ui/thumbs";

const PUBLIC = path.resolve(__dirname, "../../public");

/** Ancho y alto de un JPEG, leyendo el primer marcador SOF. */
function jpegSize(buf: Buffer): { width: number; height: number } | null {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

describe("miniaturas de las páginas a medida", () => {
  it("una clave sin página registrada no tiene captura", () => {
    expect(demoThumb(null)).toBeNull();
    expect(demoThumb("no-existe-v1")).toBeNull();
  });

  for (const m of CUSTOM_PAGE_METAS) {
    it(`${m.key}: tiene thumb.jpg de ${THUMB.width}×${THUMB.height} y liviano`, () => {
      const src = demoThumb(m.key);
      expect(src).toBe(`/demo-assets/custom/${m.key}/thumb.jpg`);
      const file = path.join(PUBLIC, src!);
      expect(existsSync(file), "falta la captura: ver docs/DEMO_A_MEDIDA.md, Verificar").toBe(true);
      const buf = readFileSync(file);
      expect(jpegSize(buf)).toEqual({ width: THUMB.width, height: THUMB.height });
      expect(buf.length).toBeLessThan(120_000);
    });
  }
});
