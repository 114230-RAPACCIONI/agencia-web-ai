import { describe, expect, it } from "vitest";
import { allowedUrl, creditLine, loadKey, parseArgs, pickVideoFile } from "../../scripts/stock.mjs";

describe("scripts/stock.mjs", () => {
  it("solo permite https en hosts de Pexels", () => {
    expect(allowedUrl("https://images.pexels.com/photos/1/a.jpg")).toBe(true);
    expect(allowedUrl("https://pexels.com/x")).toBe(true);
    expect(allowedUrl("http://images.pexels.com/a.jpg")).toBe(false);
    expect(allowedUrl("https://evilpexels.com/a.jpg")).toBe(false);
    expect(allowedUrl("https://pexels.com.evil.io/a.jpg")).toBe(false);
    expect(allowedUrl("no es url")).toBe(false);
  });

  it("elige el mp4 más cercano a la resolución sin pasarse", () => {
    const files = [
      { file_type: "video/mp4", width: 3840, height: 2160, link: "https://videos.pexels.com/4k.mp4" },
      { file_type: "video/mp4", width: 1920, height: 1080, link: "https://videos.pexels.com/hd.mp4" },
      { file_type: "video/mp4", width: 1280, height: 720, link: "https://videos.pexels.com/720.mp4" },
      { file_type: "video/webm", width: 1920, height: 1080, link: "https://videos.pexels.com/x.webm" },
      { file_type: "video/mp4", width: 1920, height: 1080, link: "https://otro.com/malo.mp4" },
    ];
    expect(pickVideoFile(files, 1080)?.link).toBe("https://videos.pexels.com/hd.mp4");
    expect(pickVideoFile(files, 720)?.link).toBe("https://videos.pexels.com/720.mp4");
    expect(pickVideoFile([], 1080)).toBeNull();
  });

  it("arma el crédito de foto y de video", () => {
    expect(creditLine("photo", { photographer: "Ana", url: "https://pexels.com/photo/1" })).toContain("Ana");
    expect(creditLine("video", { user: { name: "Luis" }, url: "https://pexels.com/video/2" })).toContain("Luis");
  });

  it("lee la clave del entorno y no inventa una", () => {
    expect(loadKey({ PEXELS_API_KEY: " abc " }, "/no/existe")).toBe("abc");
    expect(loadKey({}, "/no/existe")).toBeNull();
  });

  it("parsea flags y posicionales", () => {
    expect(parseArgs(["search", "café", "--type", "video", "--json"])).toEqual({
      pos: ["search", "café"],
      flags: { type: "video", json: true },
    });
  });
});
