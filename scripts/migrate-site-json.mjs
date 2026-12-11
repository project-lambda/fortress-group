// One-off: split src/data/site.json into the content/ layout (docs/back-office-plan.md section 4).
// Copy that used to be hardcoded in TSX under src/app/about, src/app/contact and
// src/components/AboutTeaser.tsx is moved here verbatim so the public site renders identically.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const site = JSON.parse(readFileSync(join(root, "src/data/site.json"), "utf8"));
const out = join(root, "content");

function write(rel, data) {
  const file = join(out, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
  console.log("wrote", join("content", rel));
}

// ---- flat files ----
const { company } = site;
write("company.json", {
  name: company.name,
  tagline: company.tagline,
  about: company.about,
  mission: company.mission,
  vision: company.vision,
  phone: company.phone,
  phone2: company.phone2,
  email: company.email,
  whatsapp: "8801404040171",
  address: company.address,
  socials: company.socials,
  sisterConcerns: company.sisterConcerns,
  videoId: company.videoId,
  mapQuery: "Business Point, Block I, Bashundhara R/A, Dhaka",
});

write("settings.json", {
  seo: { title: `${company.name} — Premium Real Estate in Dhaka`, description: company.about, ogImage: "/images/Light-House.jpg" },
  defaultTheme: "dark",
  splash: { enabled: true, eyebrow: "Premium residences · Dhaka, Bangladesh", words: ["Build", "With", "Care."] },
  announcement: { enabled: false, text: "", href: "" },
  stats: [
    { value: 35, suffix: "+", label: "Residential projects" },
    { value: 500, suffix: "+", label: "Happy families" },
    { value: 6, suffix: "", label: "Prime locations in Dhaka" },
    { value: 20, suffix: "+", label: "Years of trust" },
  ],
  hero: {
    eyebrow: "Premium residences · Dhaka, Bangladesh",
    title: "Where Trust Becomes",
    accent: "Home.",
    subtitle: "Over 35 residential projects across Bashundhara, Jolshiri, Purbachal and beyond — crafted with top-tier construction and premium finishing for more than 500 families.",
    ctaLabel: "",
    ctaHref: "",
  },
});

write("values.json", site.values);
write("areas.json", site.areas.map(({ slug, name, image }) => ({ slug, name, image })));
write("awards.json", site.awards.map((a) => ({ slug: a.slug, title: a.title, image: a.image, description: a.description })));
write("concerns.json", site.concerns);
write("directors.json", site.directors.map((d, i) => ({ ...d, order: i })));

// Experts were sorted at runtime by seniority; freeze that sequence into `order`.
const EXPERT_RANK = ["team leader", "deputy manager (sales & marketing)", "deputy manager", "asst. manager", "senior executive"];
const rank = (role) => { const r = role.toLowerCase(); const i = EXPERT_RANK.findIndex((k) => r.startsWith(k)); return i === -1 ? EXPERT_RANK.length : i; };
write("experts.json", [...site.experts].sort((a, b) => rank(a.role) - rank(b.role)).map((e, i) => ({ ...e, order: i })));

// ---- collections ----
site.projects.forEach((p, i) => write(`projects/${p.slug}.json`, { ...p, order: i }));
site.news.forEach((n) => write(`news/${n.slug}.json`, { ...n, excerpt: "", body: [], published: true }));
site.concernPages.forEach((c, i) => write(`concern-pages/${c.slug}.json`, { ...c, order: i }));

// ---- pages (copy moved verbatim out of TSX) ----
const chairman = site.directors.find((d) => /Chairman/i.test(d.role));

write("pages/about.json", {
  eyebrow: "About Fortress Group",
  title: "Built on",
  accent: "trust.",
  image: "/images/Light-House.jpg",
  intro: [company.about],
  story: {
    eyebrow: "Our story",
    title: "Two decades of shaping",
    accent: "Dhaka's skyline.",
    paragraphs: [
      "Founded by Md. Gious Uddin, Fortress Holdings Ltd. and Fortress Real Estate Ltd. set out with a simple mission: to create high-quality, exclusive apartment complexes in the prime locations of Dhaka and other major cities of Bangladesh.",
      "Today the group spans real estate, home solutions, agro farms, trading and a foundation — united by the same promise to every customer: transparency, integrity and excellence in all endeavours.",
    ],
    images: [
      { src: "/images/Snowfall.jpg", alt: "Fortress Snowfall" },
      { src: "/images/SP.jpg", alt: "Syngenis Park" },
      { src: "/images/Marjan.jpg", alt: "Marjan Palace" },
    ],
  },
  teaser: {
    eyebrow: "About Fortress Group",
    title: "A distinguished name in Bangladesh real estate, built on",
    accent: "integrity.",
    badgeValue: "ISO",
    badgeLabel: "Certified company",
    images: [
      { src: "/images/Bashundhara.jpg", alt: "Bashundhara" },
      { src: "/images/Jolshiri.jpg", alt: "Jolshiri" },
    ],
  },
});

write("pages/story.json", {
  eyebrow: "Our story",
  title: "Built with",
  accent: "care.",
  image: "/images/Light-House.jpg",
  intro: [company.about],
  chapters: [
    {
      title: "A founder's conviction",
      image: "/images/Md-Gious-Uddin-Chairman.jpg",
      body: [
        "Fortress began with Md. Gious Uddin, an entrepreneur, business mentor and market specialist who founded Fortress Holdings Ltd. and Fortress Real Estate Ltd. with one mission: to create high-quality, exclusive apartment complexes in the prime locations of Dhaka and other major cities of Bangladesh.",
        "His promise to every customer was deliberately simple: transparency, integrity and excellence in all endeavours.",
      ],
    },
    {
      title: "Integrity as the principal asset",
      image: "/images/Signature.jpg",
      body: [
        "In a sector where trust is hard-won, the group made honesty and quality its foundation. Skilled architects, engineers and craftsmen were brought together to build homes economically but never cheaply, exactly as the customer demanded.",
        "That approach earned Fortress Holdings and Fortress Real Estate their reputation as symbols of integrity, trust and reliability in the housing sector.",
      ],
    },
    {
      title: "From Bashundhara to the lake",
      image: "/images/Jolshiri.jpg",
      body: [
        `Today the portfolio counts ${site.projects.length} residential projects across Bashundhara R/A, Jolshiri Abashon, Purbachal, Shawdesh Sornali, Mirpur and Uttara, with more than 500 families already living in a Fortress home.`,
        "Each new address carries the same signature: structural quality, natural light and premium finishing, backed by ISO-certified management systems.",
      ],
    },
    {
      title: "A group, not just a developer",
      image: "/images/Fortress-Green-Touch-Sodesh-Sornali.jpg",
      body: [
        `Fortress has grown into a family of ${site.concernPages.length} concerns spanning real estate, home solutions, agro and farms, trading and a foundation, united by one culture of building with care.`,
        "The next chapter is being written in Purbachal and Jolshiri, where lakeside towers like Fortress Green Touch raise the bar for what a Dhaka apartment can be.",
      ],
    },
  ],
});

write("pages/mission.json", {
  eyebrow: "Mission, vision & values",
  title: "What we",
  accent: "stand for.",
  image: "/images/Purbachal.jpg",
  intro: ["Our vision and mission come to life through seven core values that drive every decision at Fortress Group."],
  visionImage: "/images/Jolshiri.jpg",
  valuesEyebrow: "Seven core values",
  valuesTitle: "The code we",
  valuesAccent: "build by",
});

write("pages/chairman.json", {
  eyebrow: "Chairman's message",
  title: "A word from",
  accent: "the chairman.",
  image: "/images/Snowfall.jpg",
  portrait: "/images/Md-Gious-Uddin-Chairman.jpg",
  personSlug: chairman.slug,
  name: chairman.name,
  role: chairman.role,
  quote: chairman.bio[chairman.bio.length - 1],
  message: chairman.bio.slice(0, -1),
  signature: "Build with care.",
});

write("pages/advisors.json", {
  eyebrow: "Board of advisors",
  title: "Guided by",
  accent: "experience.",
  image: "/images/Galaxy.jpg",
  intro: ["The advisory board brings together the group's founders, engineers and professionals who steer strategy, quality and governance across every concern."],
  advisors: [],
});

write("pages/departments.json", {
  eyebrow: "Departments",
  title: "How Fortress",
  accent: "is organised.",
  image: "/images/Signature.jpg",
  intro: ["Six departments work side by side so that a Fortress home is designed, built, sold and cared for by the same standard."],
  departments: [
    { icon: "megaphone", name: "Sales & Marketing", summary: "Guides every family from first visit to handover.", responsibilities: [], team: "sales" },
    { icon: "hardhat", name: "Engineering & Operations", summary: "Structural design, site execution and quality control under the Director (Operation & Chief Engineer).", responsibilities: [], team: "engineering" },
    { icon: "building", name: "Land & Development", summary: "Land sourcing, approvals and master planning for new addresses.", responsibilities: [], team: null },
    { icon: "headset", name: "Customer Care", summary: "After-sales service, documentation and home-care support.", responsibilities: [], team: null },
    { icon: "wallet", name: "Finance & Accounts", summary: "Payment plans, banking partners and financial reporting.", responsibilities: [], team: null },
    { icon: "scale", name: "Legal & Compliance", summary: "Title verification, registration and regulatory compliance.", responsibilities: [], team: null },
  ],
});

write("pages/csr.json", {
  eyebrow: "Corporate social responsibility",
  title: "Building",
  accent: "beyond buildings.",
  image: "/images/csr-1.jpg",
  intro: ["Fortress believes real estate should serve the present while paving the way for future generations."],
  photo: "/images/csr-1.jpg",
  commitmentsEyebrow: "Our commitments",
  initiatives: [],
});

write("pages/contact.json", {
  eyebrow: "Contact us",
  title: "Let's find your",
  accent: "home.",
  image: "/images/Crystal-Park.jpg",
  intro: "Visit our head office in Bashundhara, call our hotline, or leave your details and we'll call you back.",
  hours: "",
  officeNote: "",
});
