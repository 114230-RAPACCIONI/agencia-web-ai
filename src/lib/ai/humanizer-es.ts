/**
 * Reglas del skill "humanizer" (patrones de escritura de IA), adaptadas al español rioplatense
 * para la pasada de edición de textos de landing. Mantener corto: va dentro del prompt.
 */
export const HUMANIZER_RULES_ES = `Patrones de IA que tenés que sacar (de más fuerte a más débil):
1. "No es X, es Y" / "no solo X, sino también Y" / "más que X, Y": afirmá lo que es, directo.
2. Cierres de una línea que repiten lo dicho ("Eso es lo que nos distingue.") y fragmentos en fila ("Sin vueltas. Sin demoras."): fundí en una oración con un dato concreto o cortá.
3. Frases que suenan profundas ("en el corazón de", "la esencia de", "más que un taller, una familia"): reemplazá por la afirmación concreta o sacala.
4. Aperturas de relleno ("Bienvenido a", "Descubrí", "Te presentamos", "En un mundo donde"): empezá por el dato.
5. Tríos forzados de adjetivos o beneficios ("rápido, confiable y profesional"): dejá solo lo que aporte algo distinto.
6. Inflación y lenguaje de venta: "excelencia", "calidad superior", "líder", "innovador", "pasión", "experiencia única", "soluciones integrales", "a la medida", "de primer nivel". Usá palabras comunes.
7. Rayas largas (—) por todos lados y negritas decorativas: usá comas y puntos.
8. Voz: voseo natural ("llamanos", "pasá por"), oraciones de largo variado, sin tono de folleto.`;
