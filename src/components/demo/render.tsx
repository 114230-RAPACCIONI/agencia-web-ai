import { parseDemoContent } from "@/lib/demos/content";
import { parseDesignSpec } from "@/lib/demos/design-spec";
import { GeneratedDemo } from "./generated/engine";
import { CUSTOM_PAGE_COMPONENTS } from "./custom/registry";
import { ConstructoraTemplate } from "./constructora-template";
import { InmobiliariaTemplate } from "./inmobiliaria-template";
import { ClinicaTemplate } from "./clinica-template";
import { HotelTemplate } from "./hotel-template";
import { IndustrialTemplate } from "./industrial-template";
import { B2bTemplate } from "./b2b-template";
import { ElectricaTemplate } from "./electrica-template";
import { MarcaTemplate } from "./marca-template";
import { BarberiaTemplate } from "./barberia-template";
import { PeluqueriaTemplate } from "./peluqueria-template";
import { CafeteriaTemplate } from "./cafeteria-template";
import { PilatesTemplate } from "./pilates-template";
import { TallerTemplate } from "./taller-template";

/** Elige la página: a medida, plantilla (demos viejas) o motor generado. El contenido siempre pasa por el parser. */
export function DemoRenderer({
  template,
  content,
  designSpec,
  customPage,
}: {
  template: string | null;
  content: unknown;
  designSpec?: unknown;
  customPage?: string | null;
}) {
  if (customPage) {
    const Page = CUSTOM_PAGE_COMPONENTS[customPage];
    if (Page) return <Page content={parseDemoContent(content)} />;
    return <p className="p-6 text-sm text-muted-foreground">Página a medida «{customPage}» no encontrada en el código.</p>;
  }
  if (!template && designSpec) {
    // Un spec inválido no se renderiza: mejor aviso que una página rota.
    const r = parseDesignSpec(designSpec);
    if (r.ok) return <GeneratedDemo spec={r.spec} content={content} />;
  }
  const parsed = parseDemoContent(content);
  switch (template) {
    case "taller":
      return <TallerTemplate content={parsed} />;
    case "barberia":
      return <BarberiaTemplate content={parsed} />;
    case "peluqueria":
      return <PeluqueriaTemplate content={parsed} />;
    case "constructora":
      return <ConstructoraTemplate content={parsed} />;
    case "inmobiliaria":
      return <InmobiliariaTemplate content={parsed} />;
    case "clinica":
      return <ClinicaTemplate content={parsed} />;
    case "hotel":
      return <HotelTemplate content={parsed} />;
    case "industrial":
      return <IndustrialTemplate content={parsed} />;
    case "b2b":
      return <B2bTemplate content={parsed} />;
    case "electrica":
      return <ElectricaTemplate content={parsed} />;
    case "marca":
      return <MarcaTemplate content={parsed} />;
    case "cafeteria":
      return <CafeteriaTemplate content={parsed} />;
    case "pilates":
      return <PilatesTemplate content={parsed} />;
    default:
      return (
        <p className="p-6 text-sm text-muted-foreground">
          Plantilla sin soporte.
        </p>
      );
  }
}
