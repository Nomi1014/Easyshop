import { z } from "zod";

export const categories = ["Groceries", "Drinks", "Snacks", "Dairy", "Household", "Other"] as const;
export const catalog = [
  ["milk", "Milkpak", "1 L", "Dairy", 320, 24, "milk doodh دودھ ملک پیک ملک پیکٹ"],
  ["coke", "Coca-Cola", "500 ml", "Drinks", 120, 36, "coke cola cocacola کوک کولا کوکا کولا"],
  ["lays", "Lay’s Classic", "52 g", "Snacks", 100, 18, "lays chips crisps چپس لیز"],
  ["tapal", "Tapal Danedar", "190 g", "Groceries", 550, 12, "tea chai patti چائے تپال چائے کی پتی"],
  ["bread", "Dawn Bread", "Large", "Groceries", 230, 8, "bread double roti بریڈ ڈبل روٹی"],
  ["dalda", "Dalda Oil", "1 L", "Groceries", 580, 15, "oil cooking oil tel dalda تیل ڈالڈا"],
  ["oreo", "Oreo Original", "Family pack", "Snacks", 150, 4, "oreo cookies biscuits اوریو بسکٹ"],
  ["mango", "Fruita Vitals", "200 ml", "Drinks", 90, 21, "mango juice آم جوس"],
  ["rice", "Guard Basmati", "1 kg", "Groceries", 380, 11, "rice chawal basmati چاول باسمتی"],
  ["pepsi", "Pepsi", "330 ml", "Drinks", 110, 28, "pepsi پیپسی"],
  ["surf", "Surf Excel", "500 g", "Household", 360, 9, "washing powder detergent surf سرف"],
  ["salt", "National Salt", "800 g", "Groceries", 80, 19, "salt namak نمک"],
  ["water", "Pure Life", "500 ml", "Drinks", 70, 45, "water pani پانی"],
  ["nido", "Nido Milk Powder", "2.5 kg", "Dairy", 5800, 3, "nido powder نیڈو"],
  ["atta", "Sunridge Atta", "1 kg", "Groceries", 160, 12, "flour atta ata آٹا"],
  ["prince", "Prince Biscuits", "Family pack", "Snacks", 140, 16, "prince biscuits پرنس"],
  ["sugar", "White Sugar", "1 kg", "Groceries", 170, 25, "sugar cheeni chini چینی"],
  ["vim", "Vim Bar", "200 g", "Household", 95, 17, "soap dishwashing bar صابن وم"],
] as const;
const label = z.string().trim().min(1).max(60);
const id = z.string().regex(/^[a-zA-Z0-9-]{1,50}$/);
const money = z.number().int().min(0).max(99_999_999_999);
const qty = z.number().int().min(0).max(999_999_999);
const product = z.object({
  id,
  name: label,
  unit: label.max(24),
  category: z.enum(categories),
  price: money.min(1),
  stock: qty,
  code: z.string().trim().max(40),
  image: z.string().refine((s) => s === "" || catalog.some((c) => c[0] === s)),
  alias: z.string().trim().max(80).optional(),
  hidden: z.boolean(),
});
export type Product = z.infer<typeof product>;
export type Person = { id: string; name: string; phone: string; balance: number };
export type Line = {
  id: string;
  name: string;
  unit: string;
  price: number;
  qty: number;
  amount: number;
};
export type Entry = {
  id: string;
  time: number;
  customer: string;
  name: string;
  kind: "sale" | "payment" | "credit";
  total: number;
  paid: number;
  discount: number;
  lines: Line[];
  note: string;
  number: number;
};
export type Shop = {
  name: string;
  products: Product[];
  people: Person[];
  history: Entry[];
  version: number;
};
export const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("product"), product }),
  z.object({
    type: z.literal("customer"),
    id,
    name: label,
    phone: z.string().trim().max(24),
    opening: money,
  }),
  z.object({ type: z.literal("name"), name: label }),
  z.object({
    type: z.literal("ledger"),
    customer: id,
    kind: z.enum(["credit", "payment"]),
    amount: money.min(1),
    note: z.string().trim().max(160),
  }),
  z.object({
    type: z.literal("sale"),
    customer: z.union([id, z.literal("")]),
    paid: money.nullable(),
    discount: money,
    lines: z
      .array(z.object({ id, qty: qty.min(1) }))
      .min(1)
      .max(70),
  }),
]);
export type Action = z.infer<typeof actionSchema>;
export const envelope = z.object({
  version: z.number().int().min(0),
  request: z.string().uuid(),
  action: actionSchema,
});
export function initial(demo: boolean): Shop {
  return {
    name: demo ? "Demo shop" : "My shop",
    version: 0,
    people: [],
    history: [],
    products: demo
      ? catalog.map(([image, name, unit, category, rs, n], i) => ({
          id: image,
          name,
          unit,
          category,
          price: rs * 100,
          stock: n * 1000,
          code: String(1001 + i),
          image,
          hidden: false,
        }))
      : [],
  };
}
// Money is stored in paisa. Quantities use thousandths of a selling unit.
export const amountFor = (p: number, q: number) => Math.round((p * q) / 1000);
export const quantity = (n: number) => String(n / 1000);
export const rs = (n: number) => "Rs " + (n / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const dateKey = (t: number) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(t);
export const stamp = (t: number) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(t);
export class Invalid extends Error {}
function check(b: unknown, msg: string): asserts b {
  if (!b) throw new Invalid(msg);
}
export function apply(s: Shop, a: Action, request: string, now = Date.now()): Shop {
  // Replace changed rows only. Caller persists those rows with the new version.
  const out = { ...s, version: s.version + 1 };
  const base: Entry = {
    id: request,
    time: now,
    customer: "",
    name: "Walk-in customer",
    kind: "sale",
    total: 0,
    paid: 0,
    discount: 0,
    lines: [],
    note: "",
    number: s.history.length + 1,
  };
  function log(e: Partial<Entry>) {
    out.history = [{ ...base, ...e }, ...s.history];
  }
  if (a.type === "name") {
    out.name = a.name;
    return out;
  }
  if (a.type === "product") {
    const p = a.product;
    const others = s.products.filter((x) => x.id !== p.id && !x.hidden);
    if (!p.hidden) {
      check(
        !others.some((x) => p.code && x.code.toLowerCase() === p.code.toLowerCase()),
        "Another product already uses this barcode.",
      );
      check(
        !others.some(
          (x) =>
            x.name.toLowerCase() === p.name.toLowerCase() &&
            x.unit.toLowerCase() === p.unit.toLowerCase(),
        ),
        "That product and pack size already exist.",
      );
    }
    out.products = s.products.some((x) => x.id === p.id)
      ? s.products.map((x) => (x.id === p.id ? p : x))
      : [p, ...s.products];
    return out;
  }
  if (a.type === "customer") {
    check(
      !s.people.some(
        (x) => x.id === a.id || (x.name.toLowerCase() === a.name.toLowerCase() && x.phone === a.phone),
      ),
      "This customer already exists. Use a different phone number to distinguish them.",
    );
    out.people = [{ id: a.id, name: a.name, phone: a.phone, balance: a.opening }, ...s.people];
    if (a.opening)
      log({ kind: "credit", total: a.opening, customer: a.id, name: a.name, note: "Opening balance" });
    return out;
  }
  const person = s.people.find((x) => x.id === a.customer);
  if (a.customer) check(person, "Choose a customer first.");
  function adjust(delta: number) {
    check(person, "Select a customer for udhar.");
    const balance = person.balance + delta;
    check(balance >= 0, "The payment is more than the outstanding balance.");
    check(balance <= 99_999_999_999, "Balance exceeds the supported amount.");
    out.people = s.people.map((x) => (x.id === person.id ? { ...x, balance } : x));
  }
  if (a.type === "ledger") {
    adjust(a.kind === "credit" ? a.amount : -a.amount);
    log({
      kind: a.kind,
      customer: a.customer,
      name: person!.name,
      total: a.amount,
      paid: a.kind === "payment" ? a.amount : 0,
      note: a.note,
    });
    return out;
  }
  const counts = new Map(a.lines.map((l) => [l.id, l.qty]));
  check(counts.size === a.lines.length, "Merge duplicate items before saving.");
  const lines = a.lines.map((l) => {
    const p = s.products.find((x) => x.id === l.id && !x.hidden);
    check(p, "An item is no longer available.");
    check(p.stock >= l.qty, "Only " + quantity(p.stock) + " of " + p.name + " left in stock.");
    const amount = amountFor(p.price, l.qty);
    check(Number.isSafeInteger(p.price * l.qty) && amount > 0, "Adjust the quantity of " + p.name + ".");
    return { id: p.id, qty: l.qty, unit: p.unit, price: p.price, amount, name: p.name };
  });
  const total = lines.reduce((sum, x) => sum + x.amount, 0) - a.discount;
  check(total > 0, "The discount must be less than the subtotal.");
  check(total <= 99_999_999_999, "This sale exceeds the supported amount.");
  const paid = a.paid ?? total;
  if (a.paid !== null) {
    check(paid < total, "Use Cash for a fully paid sale.");
    adjust(total - paid);
  }
  out.products = s.products.map((x) =>
    counts.has(x.id) ? { ...x, stock: x.stock - counts.get(x.id)! } : x,
  );
  log({
    total,
    paid,
    customer: a.customer,
    name: person?.name ?? base.name,
    lines,
    discount: a.discount,
  });
  return out;
}

const numbers: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  paanch: 5,
  panch: 5,
  chay: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  ایک: 1,
  دو: 2,
  تین: 3,
  چار: 4,
  پانچ: 5,
  چھ: 6,
  سات: 7,
  آٹھ: 8,
  نو: 9,
  دس: 10,
};
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[۰-۹٠-٩]/g, (s) => String(s.charCodeAt(0) % 16))
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}.]+/gu, " ")
    .replace(/\.+$/, "")
    .trim()
    .replace(/\s+/g, " ");
export function matchScore(p: Product, text: string) {
  const term = normalize(text);
  if (!term) return text.trim() ? 0 : 1;
  const name = normalize(p.name);
  const alias = catalog.find((row) => row[0] === p.id)?.[6] || "";
  const aliases = p.alias?.split(/[,،]/).map(normalize).filter(Boolean) ?? [];
  const keys = [name, normalize(p.code), normalize(name + " " + p.unit)];
  if (keys.includes(term) || aliases.includes(term)) return 4;
  if (name.startsWith(term)) return 3;
  if ((" " + alias + " ").includes(" " + term + " ")) return 2;
  return [...keys, ...aliases, alias].some((x) => x.includes(term)) ? 1 : 0;
}
export function interpret(text: string, products: Product[]) {
  return text
    .split(/\s+(?:and|aur|اور|plus)\s+|[,،+]/i)
    .filter((t) => t.trim())
    .map((phrase) => {
      const words = normalize(phrase)
        .replace(/^(?:please |add |sell |mujhe |مجھے )+/, "")
        .split(" ");
      const count =
        numbers[words[0]] ?? (/^[0-9]+(\.[0-9]+)?$/.test(words[0]) ? Number(words[0]) : undefined);
      if (count !== undefined && words.length > 1) words.shift();
      const whole = words.join(" ");
      const term = whole
        .replace(/^(?:(?:packs?|bottles?|kilos?|kg|packets?|of|کلو|بوتل|پیکٹ) )+/, "")
        .replace(/ (?:please|ڈال دو|شامل کریں|دے دو|کی بوتلیں)$/, "");
      const matches = products
        .map((p) => ({ p, score: Math.max(matchScore(p, term), matchScore(p, whole)) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      return {
        phrase,
        qty: Math.round((count ?? 1) * 1000),
        product:
          matches.length && matches[0].score > 1 && matches[0].score !== matches[1]?.score
            ? matches[0].p
            : null,
      };
    });
}
