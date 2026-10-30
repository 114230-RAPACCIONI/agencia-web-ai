/**
 * Control anti-invención: el texto generado no puede traer cifras, contactos ni
 * afirmaciones de trayectoria/garantía que no estén en los datos del lead.
 */
const CLAIM_WORDS =
  /\b(años de|décadas?|trayectoria|líder(es)?|garant[ií]a|garantizad[oa]s?|premiad[oa]s?|certificad[oa]s?|el mejor|la mejor|los mejores|n[úu]mero uno|24 ?h(s|oras)?|sin cargo|gratis|precio justo|mejor precio)\b/i;

const NUMBER = /\d[\d.,]*/g;
const CONTACT = /(https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+)/gi;

function digits(s: string): string {
  return s.replace(/\D/g, "");
}

/** Devuelve la lista de cosas no verificables encontradas (vacía si el texto es seguro). */
export function findUngrounded(output: string, allowedSource: string): string[] {
  const found: string[] = [];
  const allowedDigits = digits(allowedSource);
  const allowedLower = allowedSource.toLowerCase();

  for (const m of output.match(NUMBER) ?? []) {
    const d = digits(m);
    if (d && !allowedDigits.includes(d)) found.push(`cifra "${m}"`);
  }
  for (const m of output.match(CONTACT) ?? []) {
    if (!allowedLower.includes(m.toLowerCase())) found.push(`contacto "${m}"`);
  }
  const claim = output.match(CLAIM_WORDS);
  if (claim && !allowedLower.includes(claim[0].toLowerCase())) {
    found.push(`afirmación "${claim[0]}"`);
  }
  return [...new Set(found)];
}
