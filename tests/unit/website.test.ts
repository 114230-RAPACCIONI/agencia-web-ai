import { describe, expect, it } from "vitest";
import { classifyWebsite, firstOwnWebsite, linkKind, presenceLabel } from "@/lib/leads/website";

describe("classifyWebsite", () => {
  it("sin enlaces válidos es none", () => {
    expect(classifyWebsite([])).toBe("none");
    expect(classifyWebsite(null)).toBe("none");
    expect(classifyWebsite(["", "no es url", "javascript:alert(1)"])).toBe("none");
  });

  it("redes, link-in-bio, mensajería y portales son social_only", () => {
    for (const u of [
      "https://www.instagram.com/para.habitate?igsh=Zzd0",
      "http://www.facebook.com.ar/",
      "https://m.facebook.com/101649517985609",
      "https://linktr.ee/li.deorigen",
      "https://wa.me/5493546543733",
      "https://api.whatsapp.com/send?phone=549",
      "https://photos.app.goo.gl/4pFx59dg9GUZFeYL7",
      "https://www.booking.com/hotel/ar/vista-del-sol.es-ar.html",
      "https://www.airbnb.com.ar/rooms/1",
      "https://www.google.com/maps/place/x",
      "https://cutt.ly/FhJVDMC",
      "https://www.vgb.gov.ar/",
      "tiktok.com/@cafe",
    ]) {
      expect(classifyWebsite([u]), u).toBe("social_only");
    }
  });

  it("con al menos un sitio propio es own, aunque también tenga redes", () => {
    expect(classifyWebsite(["https://instagram.com/x", "http://www.losaromoscabanias.com.ar/"])).toBe("own");
    expect(classifyWebsite("cabanas.com.ar")).toBe("own");
    // Constructores gratis cuentan como web propia: el detector de web vieja los marca aparte.
    expect(classifyWebsite(["http://carrizojc.wixsite.com/misitio"])).toBe("own");
    expect(classifyWebsite(["https://sites.google.com/view/casasimplevgb"])).toBe("own");
  });

  it("no confunde dominios que solo se parecen", () => {
    expect(linkKind("https://instagramers.com.ar")).toBe("own");
    expect(linkKind("https://myfacebook.com")).toBe("own");
    expect(linkKind("https://box.com")).toBe("own");
    expect(linkKind("https://facebook.com.evil.io")).toBe("own");
  });

  it("firstOwnWebsite y etiquetas", () => {
    expect(firstOwnWebsite(["https://wa.me/1", "https://a.com.ar", "https://b.com"])).toBe("https://a.com.ar");
    expect(firstOwnWebsite(["https://wa.me/1"])).toBeNull();
    expect(presenceLabel("social_only")).toBe("Solo redes");
    expect(presenceLabel("own")).toBe("Sí");
    expect(presenceLabel("none")).toBe("No");
  });
});
