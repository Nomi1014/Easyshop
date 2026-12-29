import { env } from "cloudflare:workers";
import { apply, initial, Invalid, envelope, type Shop, type Product } from "@/lib/shop";

export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "private, no-store" } });
function storeKey(req: Request) {
  const owner =
    req.headers.get("oai-authenticated-user-id") ||
    (process.env.NODE_ENV === "development" ? "preview" : null);
  if (!owner) return null;
  const demo = new URL(req.url).searchParams.get("demo") === "1";
  return { key: (demo ? "sandbox:" : "live:") + owner, demo };
}

async function read(db: D1Database, key: string, demo: boolean) {
  const [records, history, version] = await db.batch<Record<string, unknown>>([
    db.prepare("SELECT kind,data FROM records WHERE shop=? ORDER BY rowid DESC").bind(key),
    db
      .prepare("SELECT entry FROM changes WHERE shop=? AND entry IS NOT NULL ORDER BY version DESC")
      .bind(key),
    db.prepare("SELECT MAX(version) AS version FROM changes WHERE shop=?").bind(key),
  ]);
  const s = initial(demo);
  const added: Product[] = [];
  s.version = Number(version.results[0].version ?? 0);
  s.history = history.results.map((r) => JSON.parse(String(r.entry)));
  for (const r of records.results) {
    const data = JSON.parse(String(r.data));
    if (r.kind === "name") s.name = data;
    if (r.kind === "person") s.people.push(data);
    if (r.kind === "product") {
      const i = s.products.findIndex((p) => p.id === data.id);
      if (i === -1) added.push(data);
      else s.products[i] = data;
    }
  }
  s.products = [...added, ...s.products];
  return s;
}

function write(db: D1Database, key: string, request: string, s: Shop, out: Shop) {
  const entry = s.history === out.history ? null : JSON.stringify(out.history[0]);
  const statements = [
    db
      .prepare("INSERT INTO changes(shop,version,request,entry) VALUES (?,?,?,?)")
      .bind(key, out.version, request, entry),
  ];
  const put = (kind: string, id: string, data: unknown) =>
    statements.push(
      db
        .prepare(
          "INSERT INTO records(shop,kind,id,data) VALUES(?,?,?,?) ON CONFLICT(shop,kind,id) DO UPDATE SET data=excluded.data",
        )
        .bind(key, kind, id, JSON.stringify(data)),
    );
  if (s.name !== out.name) put("name", "main", out.name);
  const previous = new Set([...s.products, ...s.people]);
  for (const p of out.products) if (!previous.has(p)) put("product", p.id, p);
  for (const c of out.people) if (!previous.has(c)) put("person", c.id, c);
  return db.batch(statements);
}
const signin = () => reply({ error: "Sign in to EasyShop and reopen your shop." }, 401);
export async function GET(req: Request) {
  const scope = storeKey(req);
  if (!scope) return signin();
  return reply(await read(env.DB!, scope.key, scope.demo));
}
export async function POST(req: Request) {
  const scope = storeKey(req);
  if (!scope) return signin();
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return reply({ error: "Invalid request." }, 400);
  const parsed = envelope.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: "Check the entered values and try again." }, 400);
  const { action, request, version } = parsed.data;
  const { key, demo } = scope;
  const db = env.DB!;
  const s = await read(db, key, demo);
  const conflict = async (latest: Shop) => {
    const already = await db
      .prepare("SELECT 1 FROM changes WHERE shop=? AND request=?")
      .bind(key, request)
      .first();
    return already
      ? reply(latest)
      : reply(
          {
            error: "The shop was updated elsewhere. Check the refreshed details before saving again.",
            shop: latest,
          },
          409,
        );
  };
  if (s.version !== version) return conflict(s);
  try {
    const out = apply(s, action, request);
    await write(db, key, request, s, out);
    return reply(out);
  } catch (e) {
    if (e instanceof Invalid) return reply({ error: e.message }, 422);
    if (String(e).includes("UNIQUE constraint")) return conflict(await read(db, key, demo));
    throw e;
  }
}
