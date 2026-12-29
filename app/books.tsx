"use client";
import { useState } from "react";
import {
  Banknote,
  BookOpen,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  Printer,
  ReceiptText,
  Store,
  Users,
} from "lucide-react";
import {
  Categories,
  SearchBox,
  Blank,
  ProductImage,
  CashInput,
  Submit,
  cash,
  type FormProps,
} from "./shared";
import {
  dateKey,
  stamp,
  rs,
  quantity,
  matchScore,
  type Entry,
  type Person,
  type Product,
  type Shop,
} from "@/lib/shop";

export function Inventory({
  products,
  edit,
  low,
}: {
  products: Product[];
  edit: (p: Product) => void;
  low: boolean;
}) {
  const [search, setSearch] = useState(""),
    [cat, setCat] = useState("All items"),
    [lowOnly, setLow] = useState(low);
  const found = products.filter(
    (p) =>
      matchScore(p, search) &&
      (cat === "All items" || p.category === cat) &&
      (!lowOnly || p.stock <= 5000),
  );
  return (
    <div className="view">
      <div className="tools">
        <SearchBox value={search} change={setSearch} placeholder="Search by product or barcode" />
        <button className={"btn " + (lowOnly ? "selected" : "")} onClick={() => setLow(!lowOnly)}>
          Low stock ({products.filter((p) => p.stock <= 5000).length})
        </button>
      </div>
      <Categories category={cat} set={setCat} other={products.some((p) => p.category === "Other")} />
      <div className="panel">
        <div className="tableline labels">
          <span>Product ({found.length})</span>
          <span>Category</span>
          <span>Price</span>
          <span>Stock</span>
          <span />
        </div>
        {found.map((p) => (
          <button className="tableline" key={p.id} onClick={() => edit(p)}>
            <span className="withpic">
              <span className="thumb">
                <ProductImage p={p} />
              </span>
              <span>
                <b>{p.name}</b>
                <small>
                  {p.unit}
                  {p.code && " · " + p.code}
                </small>
              </span>
            </span>
            <span>{p.category}</span>
            <strong>{rs(p.price)}</strong>
            <span className={p.stock <= 5000 ? "low" : ""}>{quantity(p.stock)}</span>
            <Pencil size={17} />
          </button>
        ))}
        {!found.length && (
          <Blank
            title={products.length ? "No matching products" : "No products yet"}
            hint={
              products.length
                ? "Try another search or category."
                : "Add a product to start tracking stock."
            }
          />
        )}
      </div>
    </div>
  );
}
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const initials = (s: string) =>
  s
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
export function PersonList({
  people,
  select,
  choose = false,
}: {
  people: Person[];
  select: (id: string) => void;
  choose?: boolean;
}) {
  const [search, setSearch] = useState(""),
    [due, setDue] = useState(false);
  const rows = people
    .filter(
      (c) =>
        (!due || c.balance > 0) && (c.name + " " + c.phone).toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => b.balance - a.balance);
  return (
    <div className="stack">
      <div className="tools">
        <SearchBox value={search} change={setSearch} placeholder="Find a customer by name or phone" />
        {!choose && (
          <button className={"btn " + (due ? "selected" : "")} onClick={() => setDue(!due)}>
            Unpaid only
          </button>
        )}
      </div>
      <div className="panel">
        {choose && !search && (
          <button className="listline" onClick={() => select("")}>
            <Users size={20} />
            Walk-in customer
          </button>
        )}
        {rows.map((c) => (
          <button key={c.id} className="listline" onClick={() => select(c.id)}>
            <span className="initials">{initials(c.name)}</span>
            <span className="grow">
              <b>{c.name}</b>
              {c.phone && <small>{c.phone}</small>}
            </span>
            <strong className={c.balance ? "low" : "accent"}>
              {c.balance ? rs(c.balance) : "Settled"}
            </strong>
            <ChevronRight size={17} />
          </button>
        ))}
        {!rows.length && (!choose || search) && (
          <Blank
            title={people.length ? "No customers found" : "No customers yet"}
            hint={
              people.length ? "Try another name or filter." : "Add a customer to start an udhar account."
            }
          >
            <Users />
          </Blank>
        )}
      </div>
    </div>
  );
}
export function Book({ shop, select }: { shop: Shop; select: (id: string) => void }) {
  return (
    <div className="view">
      <div className="stats">
        <div>
          <BookOpen />
          <p>Total udhar</p>
          <h2>{rs(sum(shop.people.map((c) => c.balance)))}</h2>
        </div>
        <div>
          <Users />
          <p>Customers with dues</p>
          <h2>{shop.people.filter((c) => c.balance).length}</h2>
        </div>
      </div>
      <PersonList people={shop.people} select={select} />
    </div>
  );
}
export function Account({
  who,
  history,
  open,
  show,
}: {
  who: Person;
  history: Entry[];
  open: (kind: "credit" | "payment") => void;
  show: (e: Entry) => void;
}) {
  const lines = history.filter((e) => e.customer === who.id && (e.kind !== "sale" || e.total > e.paid));
  return (
    <div className="stack">
      <div className="account">
        <p>Outstanding udhar{who.phone ? " · " + who.phone : ""}</p>
        <h2>{rs(who.balance)}</h2>
      </div>
      <div className="pair">
        <button className="btn" onClick={() => open("credit")}>
          <Plus />
          Add udhar
        </button>
        <button className="btn green" disabled={!who.balance} onClick={() => open("payment")}>
          <Banknote />
          Record payment
        </button>
      </div>
      <h3>Account history</h3>
      <div className="panel">
        {lines.map((e) => (
          <button className="listline" key={e.id} onClick={() => show(e)}>
            <span className="grow">
              <b>
                {e.kind === "sale"
                  ? "Sale #" + e.number
                  : e.kind === "payment"
                    ? "Payment"
                    : e.note || "Udhar added"}
              </b>
              <small>{stamp(e.time)}</small>
            </span>
            <b className={e.kind === "payment" ? "accent" : "low"}>
              {e.kind === "payment" ? "− " + rs(e.total) : "+ " + rs(e.total - e.paid)}
            </b>
            <ChevronRight size={16} />
          </button>
        ))}
        {!lines.length && <p className="emptyline">No udhar transactions yet.</p>}
      </div>
    </div>
  );
}
export function LedgerForm({
  kind,
  who,
  save,
  busy,
  close,
}: { kind: "payment" | "credit"; who: Person } & FormProps) {
  const payment = kind === "payment";
  const [amount, setAmount] = useState(""),
    [note, setNote] = useState("");
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await save({ type: "ledger", customer: who.id, kind, amount: cash(amount), note })) close();
      }}
    >
      <p>
        {who.name} · {rs(who.balance)} outstanding
      </p>
      <CashInput
        auto
        required
        min={0.01}
        max={payment ? who.balance / 100 : undefined}
        label={payment ? "Payment received" : "Udhar amount"}
        value={amount}
        onChange={setAmount}
      />
      {payment && (
        <button type="button" className="text left" onClick={() => setAmount(String(who.balance / 100))}>
          Use full balance
        </button>
      )}
      <label>
        Note (optional)
        <input
          maxLength={160}
          placeholder="Details for the account"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <Submit busy={busy}>{payment ? "Record payment" : "Add udhar"}</Submit>
    </form>
  );
}
export function History({ shop, show }: { shop: Shop; show: (e: Entry) => void }) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("All sales");
  const sales = shop.history.filter(
    (e) =>
      e.kind === "sale" &&
      (filter === "All sales" || (filter === "Cash") === (e.paid === e.total)) &&
      ("#" + e.number + " " + e.name + " " + e.lines.map((l) => l.name).join(" "))
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <div className="view">
      <div className="tools">
        <SearchBox value={search} change={setSearch} placeholder="Search by receipt, customer or item" />
        <select aria-label="Sale type" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option>All sales</option>
          <option>Cash</option>
          <option>Udhar</option>
        </select>
      </div>
      <div className="panel">
        {sales.map((e) => (
          <button className="listline" key={e.id} onClick={() => show(e)}>
            <ReceiptText />
            <span className="grow">
              <b>
                #{e.number} · {e.name}
              </b>
              <small>{stamp(e.time)}</small>
            </span>
            <span className={"tag " + (e.paid === e.total ? "" : "amber")}>
              {e.paid === e.total ? "Cash" : "Udhar"}
            </span>
            <strong>{rs(e.total)}</strong>
            <ChevronRight size={17} />
          </button>
        ))}
        {!sales.length && (
          <Blank
            title="No sales found"
            hint={
              search || filter !== "All sales"
                ? "Try another search or filter."
                : "Completed sales and receipts will appear here."
            }
          >
            <ReceiptText />
          </Blank>
        )}
      </div>
    </div>
  );
}
export function Receipt({
  entry: e,
  shop,
  close,
  newSale,
}: {
  entry: Entry;
  shop: Shop;
  close: () => void;
  newSale: boolean;
}) {
  return (
    <div className="stack receipt">
      <div className="center">
        <h2>{shop.name}</h2>
        <p>
          {e.kind === "sale" ? "Receipt" : e.kind === "payment" ? "Payment" : "Udhar"} #{e.number} ·{" "}
          {stamp(e.time)}
        </p>
        <b>{e.name}</b>
      </div>
      <div>
        {e.lines.map((l) => (
          <div className="row" key={l.id}>
            <span>
              {l.name} · {l.unit}
              <small>
                {quantity(l.qty)} × {rs(l.price)}
              </small>
            </span>
            <b>{rs(l.amount)}</b>
          </div>
        ))}
        {e.note && <p>{e.note}</p>}
        {e.discount > 0 && (
          <div className="row">
            Discount<span>− {rs(e.discount)}</span>
          </div>
        )}
        <div className="row total">
          <b>Total</b>
          <b>{rs(e.total)}</b>
        </div>
        {e.kind === "sale" && (
          <>
            <div className="row">
              Paid at sale<b>{rs(e.paid)}</b>
            </div>
            {e.paid < e.total && (
              <div className="row low">
                Added to udhar<b>{rs(e.total - e.paid)}</b>
              </div>
            )}
          </>
        )}
      </div>
      <div className="actions">
        <button className="btn" onClick={() => window.print()}>
          <Printer />
          Print
        </button>
        <button className="btn green" onClick={close}>
          {newSale ? "New sale" : "Done"}
        </button>
      </div>
    </div>
  );
}

export function Reports({ shop }: { shop: Shop }) {
  const [days, setDays] = useState("1");
  const today = dateKey(Date.now());
  const entries = shop.history.filter(
    (e) => days === "all" || dateKey(e.time) >= dateKey(Date.now() - (Number(days) - 1) * 86400000),
  );
  const sales = entries.filter((e) => e.kind === "sale");
  const top: Record<string, { name: string; qty: number; value: number }> = Object.create(null);
  for (const sale of sales)
    for (const l of sale.lines) {
      const t = (top[l.id] ??= { name: l.name + " · " + l.unit, qty: 0, value: 0 });
      t.qty += l.qty;
      t.value += l.amount;
    }
  return (
    <div className="view">
      <div className="tools">
        <p className="grow">Pakistan time · {today}</p>
        <select aria-label="Reporting period" value={days} onChange={(e) => setDays(e.target.value)}>
          <option value="1">Today</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="all">All time</option>
        </select>
      </div>
      <div className="stats four">
        <div>
          <ReceiptText />
          <p>Sales ({sales.length})</p>
          <h2>{rs(sum(sales.map((x) => x.total)))}</h2>
        </div>
        <div>
          <Banknote />
          <p>Paid at sale</p>
          <h2>{rs(sum(sales.map((x) => x.paid)))}</h2>
        </div>
        <div>
          <BookOpen />
          <p>Udhar added</p>
          <h2>{rs(sum(entries.filter((e) => e.kind !== "payment").map((x) => x.total - x.paid)))}</h2>
        </div>
        <div>
          <Banknote />
          <p>Udhar collected</p>
          <h2>{rs(sum(entries.filter((e) => e.kind === "payment").map((x) => x.total)))}</h2>
        </div>
      </div>
      <h3>Top products by sales before discounts</h3>
      <div className="panel">
        {Object.values(top)
          .sort((a, b) => b.value - a.value)
          .map((p, i) => (
            <div key={i} className="listline">
              <span className="grow">
                <b>{p.name}</b>
                <small>{quantity(p.qty)} sold</small>
              </span>
              <strong>{rs(p.value)}</strong>
            </div>
          ))}
        {!sales.length && (
          <Blank
            title="No sales in this period"
            hint="Complete a sale or change the reporting period."
          />
        )}
      </div>
    </div>
  );
}
export function Settings({
  shop,
  demo,
  swap,
  save,
  busy,
  close,
}: { shop: Shop; demo: boolean; swap: () => void } & FormProps) {
  const [name, setName] = useState(shop.name);
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(shop, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "EasyShop-" + (demo ? "Demo-" : "") + dateKey(Date.now()) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  return (
    <div className="stack">
      <div className="account stack">
        <h3>{demo ? "You’re in the demo shop" : "You’re in your own shop"}</h3>
        <p>
          {demo
            ? "Try sample products and prices here. Your own shop starts empty."
            : "Demo products and transactions stay separate from your records."}{" "}
          Switching clears the current cart.
        </p>
        <button className="btn green" disabled={busy} onClick={swap}>
          <Store />
          {demo ? "Open my shop" : "Open demo shop"}
        </button>
      </div>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save({ type: "name", name })) close();
        }}
      >
        <label>
          Shop name on receipts
          <input value={name} required maxLength={60} onChange={(e) => setName(e.target.value)} />
        </label>
        <Submit busy={busy} disabled={name === shop.name}>
          Save name
        </Submit>
      </form>
      <button className="btn" onClick={download}>
        <Download />
        Export shop data (.json)
      </button>
    </div>
  );
}
