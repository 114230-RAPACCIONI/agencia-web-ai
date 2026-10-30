import { describe, expect, it } from "vitest";
import { parseReply, REPLY_MAX } from "@/lib/leads/reply";

describe("parseReply", () => {
  it("acepta canal válido y limpia el texto", () => {
    expect(parseReply({ channel: "whatsapp", body: "  hola\r\nme interesa " })).toEqual({
      channel: "whatsapp",
      body: "hola\nme interesa",
    });
  });
  it("rechaza canal inválido, vacío y demasiado largo", () => {
    expect(parseReply({ channel: "sms", body: "x" })).toHaveProperty("error");
    expect(parseReply({ channel: "email", body: "   " })).toHaveProperty("error");
    expect(parseReply({ channel: "email", body: "a".repeat(REPLY_MAX + 1) })).toHaveProperty("error");
  });
});
