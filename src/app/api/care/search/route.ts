import { z } from "zod";
import { body, publicRoute } from "@/lib/server/http";
import { CARE_CATEGORIES, mapLinks } from "@/lib/content/care";

// Facility search. PRIVACY: only the care TYPE (e.g. "urgent care") and the location the person chose
// are sent to the maps provider — never symptoms, story text, diagnoses or identity. No search is logged.
const Input = z.object({
  level: z.enum(["emergency", "prompt", "scheduled", "follow-up"]),
  place: z.string().trim().max(80).nullable().default(null),
  coords: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).nullable().default(null),
  facilityName: z.string().trim().max(160).nullable().default(null),
});

interface Place { displayName?: { text?: string }; formattedAddress?: string; googleMapsUri?: string; nationalPhoneNumber?: string; currentOpeningHours?: { openNow?: boolean } }

export const POST = publicRoute(async (req) => {
  const i = await body(req, Input);
  if (!i.place && !i.coords && !i.facilityName) return { mode: "none" as const, results: [], links: [] };
  const search = i.level === "follow-up" && i.facilityName ? i.facilityName : CARE_CATEGORIES[i.level].search;
  const links = mapLinks(search, i.place, i.coords);
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return { mode: "links" as const, results: [], links };
  try {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.googleMapsUri,places.nationalPhoneNumber,places.currentOpeningHours.openNow",
      },
      body: JSON.stringify({
        textQuery: i.coords ? search : `${search} near ${i.place}`,
        maxResultCount: 8,
        ...(i.coords ? { locationBias: { circle: { center: { latitude: i.coords.lat, longitude: i.coords.lng }, radius: 15000 } } } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Places ${res.status}`);
    const data = (await res.json()) as { places?: Place[] };
    const results = (data.places ?? []).map((p) => ({
      name: p.displayName?.text ?? "Unnamed place",
      address: p.formattedAddress ?? null,
      phone: p.nationalPhoneNumber ?? null,
      openNow: p.currentOpeningHours?.openNow ?? null,
      mapsUrl: p.googleMapsUri ?? null,
    }));
    return { mode: "places" as const, results, links };
  } catch (e) {
    console.error("[care] Places search failed; offering map links instead:", (e as Error).message);
    return { mode: "links" as const, results: [], links, notice: "Live search isn't available right now — use the map links below." };
  }
});
