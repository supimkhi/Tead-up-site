// Pickup orders from the Tea'd Up cart drawer. The client sends what it shows;
// the server re-checks every field and re-prices the cart from its own menu.
import { bindings } from "./bindings.server";

const DRINKS = new Set(["plain", "toasted", "berry", "blue", "peach", "pumpkin"]);
const SWEETABLE = new Set(["plain"]);
const MILK = new Set(["oat", "almond", "coconut"]);
const SIZE: Record<string, number> = { "16": 0, "20": 100 };
const EXTRA: Record<string, number> = { no: 0, yes: 150 };
const LOCATIONS = new Set(["atl", "orl", "nsh"]);
const BASE_CENTS = 500;

type Item = { id: string; milk: string; size: string; extra: string; sweet: string; qty: number };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function makeCode(): string {
  const letters = "ACDEFGHJKMNPQRTUVWXY";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  let c = "TU";
  for (let i = 0; i < 3; i++) c += letters[bytes[i] % letters.length];
  return c + String(10 + ((bytes[3] * 256 + bytes[4]) % 90));
}

export async function handleOrder(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const type = request.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) return json({ error: "bad_request" }, 415);
  const raw = await request.text();
  if (raw.length > 8000) return json({ error: "too_large" }, 413);

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return json({ error: "bad_json" }, 400);
  }

  const location = str(body.loc, 8);
  const slot = str(body.slot, 24);
  const label = str(body.when, 60);
  const name = str(body.name, 40);
  const phone = str(body.phone, 20).replace(/\D/g, "");
  const note = str(body.note, 160);
  if (!LOCATIONS.has(location) || !/^\d{4}-\d{1,2}-\d{1,2} \d{3,4}$/.test(slot) || !label || !name || phone.length !== 10) {
    return json({ error: "invalid_details" }, 400);
  }

  const itemsIn = Array.isArray(body.items) ? body.items : [];
  if (itemsIn.length < 1 || itemsIn.length > 20) return json({ error: "invalid_items" }, 400);
  const items: Item[] = [];
  let total = 0;
  for (const r of itemsIn as Record<string, unknown>[]) {
    const it: Item = {
      id: str(r?.id, 12),
      milk: str(r?.milk, 12),
      size: str(r?.size, 4),
      extra: str(r?.extra, 4),
      sweet: str(r?.sweet, 4) || "no",
      qty: Number(r?.qty),
    };
    if (
      !DRINKS.has(it.id) || !MILK.has(it.milk) || !(it.size in SIZE) || !(it.extra in EXTRA) ||
      !(it.sweet === "no" || (it.sweet === "yes" && SWEETABLE.has(it.id))) ||
      !Number.isInteger(it.qty) || it.qty < 1 || it.qty > 20
    ) {
      return json({ error: "invalid_items" }, 400);
    }
    items.push(it);
    total += (BASE_CENTS + SIZE[it.size] + EXTRA[it.extra]) * it.qty;
  }

  const db = bindings().DB;
  if (!db) return json({ error: "orders_unavailable" }, 503);

  for (let attempt = 0; attempt < 4; attempt++) {
    const code = makeCode();
    try {
      await db
        .prepare(
          "INSERT INTO pickup_orders (code, location, pickup_slot, pickup_label, name, phone, note, items_json, total_cents) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(code, location, slot, label, name, phone, note, JSON.stringify(items), total)
        .run();
      return json({ code, total_cents: total });
    } catch (error) {
      if (!String(error).includes("UNIQUE")) {
        console.error(error);
        return json({ error: "save_failed" }, 500);
      }
    }
  }
  return json({ error: "save_failed" }, 500);
}
