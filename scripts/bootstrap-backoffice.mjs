// Creates the private back-office repo (leads as issues, users.json) and its first owner.
// Needs the gh CLI logged in with repo scope. Idempotent: an existing repo or users.json is left alone.
// The generated owner password is written to .backoffice-owner.txt (git-ignored) and never printed.
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { chmodSync, existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = process.env.BACKOFFICE_REPO ?? "project-lambda/fortress-backoffice";
const OWNER_NAME = process.env.BACKOFFICE_OWNER_NAME ?? "Abdullah Emroze";
const OWNER_EMAIL = process.env.BACKOFFICE_OWNER_EMAIL ?? "emrozeae@gmail.com";
const PASSWORD_FILE = join(root, ".backoffice-owner.txt");

const gh = (args, input) => execFileSync("gh", args, { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], input }).trim();
const tryGh = (args) => {
  try {
    return gh(args);
  } catch {
    return null;
  }
};

if (tryGh(["auth", "status"]) === null) {
  console.error("gh is not logged in. Run `gh auth login` first.");
  process.exit(1);
}

// 1. Repository
if (tryGh(["repo", "view", REPO, "--json", "name"])) {
  console.log(`repo ${REPO} already exists`);
} else {
  gh(["repo", "create", REPO, "--private", "--description", "Fortress Group back office: leads (issues) and admin users. Private."]);
  console.log(`created private repo ${REPO}`);
}

// 2. Lead labels
const LABELS = [
  ["new", "0E8A16", "Lead not yet contacted"],
  ["contacted", "1D76DB", "Lead has been called or messaged"],
  ["visit-booked", "5319E7", "Site visit scheduled"],
  ["won", "157A61", "Booking confirmed"],
  ["lost", "B60205", "Did not convert"],
  ["spam", "CCCCCC", "Not a real enquiry"],
];
for (const [name, color, description] of LABELS) {
  gh(["label", "create", name, "--repo", REPO, "--color", color, "--description", description, "--force"]);
}
console.log(`ensured ${LABELS.length} lead labels`);

// 3. README and users.json (only when missing)
const putFile = (path, text, message) =>
  gh(["api", "-X", "PUT", `repos/${REPO}/contents/${path}`, "-f", `message=${message}`, "-f", `content=${Buffer.from(text, "utf8").toString("base64")}`]);
const exists = (path) => tryGh(["api", `repos/${REPO}/contents/${path}`, "--jq", ".sha"]) !== null;

if (!exists("README.md")) {
  putFile(
    "README.md",
    `# Fortress Group back office (private)

Data store for the back office at https://fortress-group-nine.vercel.app/admin (code: project-lambda/fortress-group).

- **Issues** — one per enquiry from the website forms. Title \`Lead: <name> — <project|general>\`, body = lead fields,
  labels \`new\`, \`contacted\`, \`visit-booked\`, \`won\`, \`lost\`, \`spam\`. Notes are issue comments.
- **users.json** — back-office users: \`[{id,email,name,passwordHash,role:"owner"|"editor",createdAt}]\`,
  bcrypt hashes, edited from /admin/settings/users.

Keep this repository private: it holds personal data from leads.
`,
    "Add README",
  );
  console.log("wrote README.md");
}

if (exists("users.json")) {
  console.log("users.json already exists; owner left unchanged");
} else {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const password = Array.from(randomBytes(20), (b) => alphabet[b % alphabet.length]).join("");
  const users = [
    { id: randomUUID(), email: OWNER_EMAIL, name: OWNER_NAME, passwordHash: bcrypt.hashSync(password, 12), role: "owner", createdAt: new Date().toISOString() },
  ];
  putFile("users.json", JSON.stringify(users, null, 2) + "\n", "Add the first owner");
  writeFileSync(PASSWORD_FILE, `Back-office owner (${REPO})\nemail: ${OWNER_EMAIL}\npassword: ${password}\n\nChange it after the first login at /admin/settings/users. This file is git-ignored; delete it once stored in a password manager.\n`, { mode: 0o600 });
  chmodSync(PASSWORD_FILE, 0o600);
  console.log(`wrote users.json with owner ${OWNER_EMAIL}; password saved to .backoffice-owner.txt (not shown)`);
}

if (!existsSync(join(root, ".env.local"))) console.log("note: create .env.local from .env.example (AUTH_SECRET, GITHUB_TOKEN) to run the admin locally");
