export const REPLY_CHANNELS = ["whatsapp", "email", "other"] as const;
export type ReplyChannel = (typeof REPLY_CHANNELS)[number];

export const REPLY_MAX = 2000;

const CHANNEL_LABELS: Record<ReplyChannel, string> = {
  whatsapp: "WhatsApp",
  email: "Email",
  other: "Otro (llamada, presencial)",
};

export function channelLabel(v: string): string {
  return (CHANNEL_LABELS as Record<string, string>)[v] ?? v;
}

export function parseReply(input: {
  channel: string;
  body: string;
}): { channel: ReplyChannel; body: string } | { error: string } {
  const body = input.body.replace(/\r\n/g, "\n").trim();
  if (!(REPLY_CHANNELS as readonly string[]).includes(input.channel)) return { error: "Elegí el canal." };
  if (!body) return { error: "Pegá lo que respondió." };
  if (body.length > REPLY_MAX) return { error: `Máximo ${REPLY_MAX} caracteres.` };
  return { channel: input.channel as ReplyChannel, body };
}
