// Find Appropriate Care — category guidance. DEMONSTRATION RULES, not clinically reviewed.
// Which category applies is decided by deterministic protocols (engine/protocols.ts), never by AI.
import type { CareLevel } from "./education";

export interface CareCategory {
  level: CareLevel;
  title: string;
  when: string;
  examples: string[];
  where: string;
  /** what's searched for on a map — a care type only, never symptoms */
  search: string;
}

export const CARE_CATEGORIES: Record<CareLevel, CareCategory> = {
  emergency: {
    level: "emergency",
    title: "Emergency care — now",
    when: "For symptoms that could be life-threatening or need immediate treatment.",
    examples: ["Chest pain or pressure, trouble breathing", "Sudden weakness, numbness, confusion or trouble speaking", "The worst headache of your life, or a headache with a stiff neck and fever", "Heavy bleeding, fainting, or being unable to pass urine"],
    where: "Call 911 or go to the nearest emergency department. Don't drive yourself if you feel faint.",
    search: "emergency room",
  },
  prompt: {
    level: "prompt",
    title: "Prompt medical evaluation — within days",
    when: "For changes that should be checked soon, but aren't an emergency.",
    examples: ["A lump that is getting bigger", "Blood seen in urine or stool", "An injury you can't put weight on, or a hot, swollen joint", "Something that keeps getting worse"],
    where: "Contact your doctor for the soonest appointment, or visit an urgent care or walk-in clinic.",
    search: "urgent care",
  },
  scheduled: {
    level: "scheduled",
    title: "Scheduled appointment",
    when: "For ongoing or persistent changes that should be looked at, without urgency.",
    examples: ["Tiredness that has lasted for weeks", "Digestive changes that keep coming back", "Questions you'd like to talk through"],
    where: "Book an appointment with your primary care doctor or a family medicine clinic.",
    search: "primary care doctor",
  },
  "follow-up": {
    level: "follow-up",
    title: "Follow up with your existing clinician",
    when: "When you're already being seen for this and something isn't going as expected.",
    examples: ["It isn't improving as you were told it would", "Your follow-up date has passed", "You have questions about the plan"],
    where: "Contact the clinic or clinician who saw you. Bring your 60-Second Health Story.",
    search: "clinic",
  },
};

export const CARE_ORDER: CareLevel[] = ["emergency", "prompt", "scheduled", "follow-up"];

/** Public map-search links. Opened only when the person taps them; they include the care type and the place typed — never symptoms. */
export function mapLinks(search: string, place: string | null, coords: { lat: number; lng: number } | null) {
  const where = coords ? `${coords.lat.toFixed(3)},${coords.lng.toFixed(3)}` : place ?? "";
  const q = `${search} near ${where}`.trim();
  return [
    { label: "Google Maps", url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` },
    { label: "OpenStreetMap", url: `https://www.openstreetmap.org/search?query=${encodeURIComponent(q)}` },
  ];
}
