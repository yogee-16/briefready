export interface DemoPreset {
  id: string;
  label: string;
  channel: "WhatsApp" | "DM" | "Email";
  shortNote: string;
  text: string;
}

/**
 * 3 built-in realistic client message presets covering common scope patterns.
 */
export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "bakery-whatsapp",
    label: "Bakery Website",
    channel: "WhatsApp",
    shortNote: "Mix of confirmed features, soft date & approximate budget",
    text: "Hi! Need a modern website for my bakery ASAP. Keep it simple with a menu page and a WhatsApp order button. Budget is around 25k, want to launch before Jan 20 if possible.",
  },
  {
    id: "vague-one-liner",
    label: "Vague 1-Liner",
    channel: "DM",
    shortNote: "Exact classic vague prompt — tests zero silent assumptions",
    text: "Build a modern website quickly.",
  },
  {
    id: "mobile-app-email",
    label: "Mobile App Email",
    channel: "Email",
    shortNote: "Messy multi-paragraph email with explicit out-of-scope negations",
    text: `Subject: Fitness coaching app inquiry

Hi Yogendra,

We run a small studio and need a clean Android mobile app for our fitness clients. Members should be able to view daily workout plans, log their completed sets, and message their coach inside the app.

For v1 we don't need payments or an online store — we bill members offline right now. Also no web admin panel needed yet, we can share workout plans via a Google Sheet if that's easy to use.

We already have our logo and brand colors ready, and our coaches will write all workout descriptions. Ideally we'd love to test a first version sometime next month, maybe around 40k INR, and keep things smooth and modern. Let us know what you think!

Thanks,
Aarav`,
  },
];
