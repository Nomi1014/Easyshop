"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  LoaderCircle,
  Mic,
  Milk,
  Package,
  Plus,
  Search,
  ShoppingBasket,
  SprayCan,
  CupSoda,
  Cookie,
  X,
} from "lucide-react";
import {
  categories,
  catalog,
  interpret,
  quantity,
  type Product,
  type Shop,
  type Action,
} from "@/lib/shop";

export type Save = (action: Action) => Promise<Shop | null>;
export type FormProps = { save: Save; busy: boolean; close: () => void };
export const icons = {
  Groceries: ShoppingBasket,
  Drinks: CupSoda,
  Snacks: Cookie,
  Dairy: Milk,
  Household: SprayCan,
  Other: Package,
};
export const cash = (s: string) => Math.round(Number(s) * 100);
export const units = (s: string) => Math.round(Number(s) * 1000);
export function ProductImage({ p }: { p: Product }) {
  const Icon = icons[p.category];
  return p.image ? (
    <img className="photo" draggable="false" alt="" src={"/items/" + p.image + ".webp"} />
  ) : (
    <span className="fallback">
      <Icon />
    </span>
  );
}
export function Blank({ title, hint, children }: { title: string; hint: string; children?: ReactNode }) {
  return (
    <div className="blank">
      {children || <Package />}
      <h3>{title}</h3>
      <p>{hint}</p>
    </div>
  );
}
export function Submit({
  busy,
  children,
  disabled = false,
}: {
  busy: boolean;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button className="btn green" type="submit" disabled={busy || disabled}>
      {busy ? <LoaderCircle className="spin" /> : <Check />}
      {children}
    </button>
  );
}
export function Modal({
  title,
  children,
  close,
  busy = false,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  busy?: boolean;
  wide?: boolean;
}) {
  const el = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = el.current!;
    dialog.showModal();
    if (window.innerWidth > 900) dialog.querySelector<HTMLInputElement>("form input")?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={el}
      onClick={(e) => {
        if (!busy && e.target === el.current) close();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="sheet">
        <header>
          <h2>{title}</h2>
          <button type="button" className="icon" aria-label="Close" disabled={busy} onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function SearchBox({
  value,
  change,
  placeholder = "Search products",
  enter,
  suffix,
}: {
  value: string;
  change: (x: string) => void;
  placeholder?: string;
  enter?: () => void;
  suffix?: ReactNode;
}) {
  return (
    <div className="search">
      <Search />
      <input
        type="text"
        value={value}
        aria-label={placeholder}
        placeholder={placeholder}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") enter?.();
          if (e.key === "Escape") change("");
        }}
      />
      {value && (
        <button className="icon" onClick={() => change("")} aria-label="Clear search">
          <X size={17} />
        </button>
      )}
      {suffix}
    </div>
  );
}
export function CashInput({
  label,
  value,
  onChange,
  required = false,
  max = 999999999.99,
  min = 0,
  auto = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  max?: number;
  min?: number;
  auto?: boolean;
}) {
  return (
    <label>
      {label}
      <div className="prefix">
        Rs
        <input
          autoFocus={auto}
          type="number"
          inputMode="decimal"
          step=".01"
          min={min}
          max={max}
          placeholder="0"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </label>
  );
}
export function Categories({
  category,
  set,
  other,
}: {
  category: string;
  set: (c: string) => void;
  other: boolean;
}) {
  return (
    <div className="categories">
      {["All items", ...categories.filter((x) => other || x !== "Other")].map((c) => {
        const Icon = icons[c as keyof typeof icons];
        return (
          <button
            key={c}
            className={category === c ? "chosen" : ""}
            aria-pressed={category === c}
            onClick={(e) => {
              set(c);
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            }}
          >
            {Icon && <Icon />}
            {c}
          </button>
        );
      })}
    </div>
  );
}
export function CartArt() {
  return (
    <svg viewBox="0 0 150 126" width="146" fill="none" aria-hidden="true">
      <path
        d="M23 66c0-29 20-52 52-52 29 0 52 23 52 52 0 26-23 48-52 48-33 0-52-22-52-48"
        fill="#edf8f3"
      />
      <ellipse cx="76" cy="102" rx="41" ry="4.5" fill="#d6eee4" />
      <g strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M42 59h68l-7.6 33c-.8 3.2-3.4 5-6.4 5H56a6.4 6.4 0 0 1-6.2-5z"
          fill="#c3ebdc"
          stroke="#62b99a"
          strokeWidth="2.8"
        />
        <path d="M46 62h56l-6.7 28a5 5 0 0 1-5 4H56a4.7 4.7 0 0 1-4.4-3.4z" fill="#daf5e9" />
        <path d="m59 71 2.6 14M76 71v14M93 71l-2.6 14" stroke="#62b99a" strokeWidth="3.6" />
        <rect
          x="36.5"
          y="51"
          width="79"
          height="11"
          rx="4.6"
          fill="#addecf"
          stroke="#62b99a"
          strokeWidth="2.8"
        />
        <path d="M53 54 67 32m31 22L84 32" stroke="#359976" strokeWidth="5.6" />
        <path
          d="M24 27v10m-5-5h10m95 52v8m-4-4h8m-11-69v12m-6-6h12"
          stroke="#90cdb8"
          strokeWidth="2.5"
        />
        <path d="M12 67h3m117-15h3M42 14h1" stroke="#b3dbcd" strokeWidth="4" />
      </g>
    </svg>
  );
}
export function ProductForm({
  product,
  save,
  busy,
  close,
  done,
}: { product?: Product; done: (removed: boolean) => void } & FormProps) {
  const [p, set] = useState<Product>(
    () =>
      product || {
        id: crypto.randomUUID(),
        name: "",
        code: "",
        unit: "",
        price: 0,
        stock: 0,
        category: "Groceries",
        image: "",
        hidden: false,
      },
  );
  const [price, setPrice] = useState(product ? String(p.price / 100) : "");
  const [stock, setStock] = useState(product ? quantity(p.stock) : "");
  const [confirm, setConfirm] = useState(false);
  const patch = (f: Partial<Product>) => set((old) => ({ ...old, ...f }));
  async function commit(item: Product) {
    if (await save({ type: "product", product: item })) done(item.hidden);
  }
  if (confirm)
    return (
      <div className="stack">
        <p>Remove {p.name} from the shelf? Your old receipts will stay in sales history.</p>
        <div className="actions">
          <button className="btn" onClick={() => setConfirm(false)}>
            Cancel
          </button>
          <button className="btn danger" disabled={busy} onClick={() => commit({ ...p, hidden: true })}>
            Remove product
          </button>
        </div>
      </div>
    );
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        commit({ ...p, stock: units(stock), price: cash(price) });
      }}
    >
      <label>
        Product name
        <input
          autoFocus
          required
          maxLength={60}
          placeholder="e.g. Basmati rice"
          value={p.name}
          onChange={(e) => patch({ name: e.target.value })}
        />
      </label>
      <div className="pair">
        <label>
          Category
          <select
            value={p.category}
            onChange={(e) => patch({ category: e.target.value as Product["category"] })}
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Unit or pack size
          <input
            required
            maxLength={24}
            placeholder="e.g. kg, 1 L, piece"
            value={p.unit}
            onChange={(e) => patch({ unit: e.target.value })}
          />
        </label>
      </div>
      <div className="pair">
        <CashInput label="Selling price" value={price} onChange={setPrice} required min={0.01} />
        <label>
          Stock on hand
          <input
            type="number"
            inputMode="decimal"
            required
            step=".001"
            min="0"
            max="999999.999"
            placeholder="0"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </label>
      </div>
      <label>
        Barcode or SKU (optional)
        <input
          maxLength={40}
          placeholder="Scan or type a code"
          value={p.code}
          onChange={(e) => patch({ code: e.target.value })}
        />
      </label>
      <label>
        Voice names (optional)
        <input
          maxLength={80}
          dir="auto"
          placeholder="e.g. chawal, چاول"
          value={p.alias || ""}
          onChange={(e) => patch({ alias: e.target.value })}
        />
      </label>
      <details>
        <summary>
          <span className="thumb">
            <ProductImage p={p} />
          </span>
          {p.image ? "Change product image" : "Choose a product image"}
          <ChevronDown />
        </summary>
        <div className="picker">
          {["", ...catalog.map((c) => c[0])].map((id) => (
            <button
              key={id}
              type="button"
              className={p.image === id ? "picked" : ""}
              aria-label={id || "Default icon"}
              onClick={() => patch({ image: id })}
            >
              <ProductImage p={{ ...p, image: id }} />
            </button>
          ))}
        </div>
      </details>
      <div className="actions">
        {product ? (
          <button type="button" className="text red" onClick={() => setConfirm(true)}>
            Remove
          </button>
        ) : (
          <button className="btn" type="button" onClick={close}>
            Cancel
          </button>
        )}
        <Submit busy={busy}>{product ? "Save changes" : "Add product"}</Submit>
      </div>
    </form>
  );
}
export function PersonForm({
  save,
  busy,
  done,
}: {
  save: Save;
  busy: boolean;
  done: (id: string) => void;
}) {
  const [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [balance, setBalance] = useState("");
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const id = crypto.randomUUID();
        if (await save({ type: "customer", id, name, phone, opening: cash(balance) })) done(id);
      }}
    >
      <label>
        Customer name
        <input
          autoFocus
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
        />
      </label>
      <label>
        Phone (optional)
        <input
          type="tel"
          maxLength={24}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="03XX XXXXXXX"
        />
      </label>
      <CashInput label="Existing udhar (optional)" value={balance} onChange={setBalance} />
      <Submit busy={busy}>Add customer</Submit>
    </form>
  );
}

type Speech = {
  lang: string;
  start: () => void;
  abort: () => void;
  stop: () => void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
};
type VoiceWindow = Window & {
  SpeechRecognition?: new () => Speech;
  webkitSpeechRecognition?: new () => Speech;
};
export function Voice({
  products,
  add,
}: {
  products: Product[];
  add: (items: { id: string; qty: number }[]) => void;
}) {
  const [lang, setLang] = useState("en-PK"),
    [text, setText] = useState(""),
    [active, setActive] = useState(false),
    [error, setError] = useState("");
  const speech = useRef<Speech | null>(null);
  useEffect(
    () => () => {
      speech.current?.abort();
    },
    [],
  );
  const rows = interpret(text, products);
  const example =
    products.find((p) => p.id === "milk") && products.some((p) => p.id === "coke")
      ? lang === "ur-PK"
        ? "مثلاً دو دودھ اور ایک کوک"
        : "Try “two milk and one coke”"
      : lang === "ur-PK"
        ? "تعداد اور چیز کا نام بولیں"
        : products.length
          ? "Try “two " + products[0].name + "”"
          : "Add a product before starting a sale.";
  function listen() {
    if (active) {
      speech.current?.stop();
      return;
    }
    const w = window as VoiceWindow;
    const Speech = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Speech) {
      setError("Voice recognition isn’t available here. Open in Chrome or type the items below.");
      return;
    }
    const s = (speech.current = new Speech());
    s.lang = lang;
    s.onresult = (e) => setText(e.results[0][0].transcript);
    s.onend = () => setActive(false);
    s.onerror = (e) => {
      setActive(false);
      setError(
        e.error === "not-allowed"
          ? "Allow microphone access in your browser or type below."
          : e.error === "no-speech"
            ? "No speech detected. Please try again."
            : "Couldn’t hear you. Check the microphone and connection, or type below.",
      );
    };
    setActive(true);
    setError("");
    try {
      s.start();
    } catch {
      setActive(false);
      setError("Microphone unavailable. You can still type below.");
    }
  }
  return (
    <div className="stack voice">
      <div className="switch">
        <button
          disabled={active}
          className={lang === "en-PK" ? "selected" : ""}
          onClick={() => setLang("en-PK")}
        >
          English
        </button>
        <button
          disabled={active}
          className={lang === "ur-PK" ? "selected" : ""}
          onClick={() => setLang("ur-PK")}
        >
          اردو · Urdu
        </button>
      </div>
      <button
        className={"record " + (active ? "listening" : "")}
        aria-label={active ? "Stop listening" : "Start listening"}
        onClick={listen}
      >
        <Mic />
      </button>
      <div className="center">
        <h3>{active ? "Listening…" : "Tap the mic to speak"}</h3>
        <p>{example}</p>
      </div>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
      <label>
        Review items
        <input
          dir="auto"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Say or type quantity and name"
          maxLength={240}
        />
      </label>
      {rows.length > 0 && (
        <div>
          {rows.map(({ phrase, product, qty }, i) => (
            <div className="row" key={i}>
              {product ? (
                <>
                  <span>
                    {quantity(qty)} × {product.name} · {product.unit}
                  </span>
                  <Check size={18} />
                </>
              ) : (
                <span className="red">“{phrase}” — use a more specific name</span>
              )}
            </div>
          ))}
        </div>
      )}
      <button
        disabled={active || !rows.length || rows.some((x) => !x.product || !x.qty)}
        className="btn green"
        onClick={() => add(rows.map((x) => ({ id: x.product!.id, qty: x.qty })))}
      >
        <Plus />
        Add to cart
      </button>
      <small>Your browser handles voice recognition and may need an internet connection.</small>
    </div>
  );
}
