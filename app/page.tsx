"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChartNoAxesColumn,
  BookOpen,
  Banknote,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  CircleAlert,
  Mic,
  Minus,
  Package,
  Plus,
  ReceiptText,
  ScanBarcode,
  Search,
  Settings as Cog,
  ShoppingCart,
  Store,
  Trash2,
  UserRound,
  X,
  LoaderCircle,
  Menu,
  RefreshCw,
} from "lucide-react";
import {
  amountFor,
  initial,
  matchScore,
  quantity,
  rs,
  type Action,
  type Entry,
  type Product,
  type Shop,
} from "@/lib/shop";
import {
  Modal,
  ProductForm,
  PersonForm,
  ProductImage,
  Blank,
  Categories,
  SearchBox,
  Voice,
  CartArt,
  CashInput,
  cash,
  units,
} from "./shared";
import {
  Account,
  Book,
  History,
  Inventory,
  LedgerForm,
  PersonList,
  Receipt,
  Reports,
  Settings,
} from "./books";

const nav = [
  ["Point of Sale", ShoppingCart],
  ["Products", Package],
  ["Udhar Book", BookOpen],
  ["Sales History", ReceiptText],
  ["Reports", ChartNoAxesColumn],
] as const;
type Popup =
  | "product"
  | "pick"
  | "customer"
  | "account"
  | "credit"
  | "payment"
  | "settings"
  | "receipt"
  | "sold"
  | "discount"
  | "qty"
  | "clear"
  | "voice"
  | "scan"
  | "menu"
  | "";
const endpoint = (demo: boolean) => "/api/store?demo=" + Number(demo);
const byName = (s: string) => s.trim().toLowerCase();

function Scanner({ pick }: { pick: (s: string) => void }) {
  const [message, setMessage] = useState(""),
    [code, setCode] = useState(""),
    [useCamera, start] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const callback = useRef(pick);
  callback.current = pick;
  useEffect(() => {
    if (!useCamera) return;
    let alive = true,
      stream: MediaStream | undefined,
      timer: number;
    async function run() {
      const Detector = (
        window as unknown as {
          BarcodeDetector?: new () => {
            detect: (el: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
          };
        }
      ).BarcodeDetector;
      if (!Detector) {
        setMessage(
          "Camera scanning isn’t supported here. Enter the barcode below or use a USB scanner.",
        );
        start(false);
        return;
      }
      try {
        const reader = new Detector();
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!alive) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.current!.srcObject = stream;
        await video.current!.play();
        const scan = async () => {
          if (!alive || !video.current) return;
          try {
            const [item] = await reader.detect(video.current);
            if (!alive) return;
            if (item?.rawValue) {
              setCode(item.rawValue);
              start(false);
              callback.current(item.rawValue);
              return;
            }
          } catch {}
          timer = window.setTimeout(scan, 260);
        };
        scan();
      } catch {
        if (alive) {
          setMessage("Camera unavailable. Check permissions or enter the code below.");
          start(false);
        }
      }
    }
    run();
    return () => {
      alive = false;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [useCamera]);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        pick(code);
      }}
    >
      {useCamera ? (
        <video muted playsInline ref={video} />
      ) : (
        <button className="btn" type="button" onClick={() => start(true)}>
          <ScanBarcode />
          Use camera
        </button>
      )}
      {message && <p>{message}</p>}
      <label>
        Product barcode or SKU
        <input
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
          placeholder="Scan or enter code"
        />
      </label>
      <button className="btn green">Add to cart</button>
    </form>
  );
}

export default function EasyShop() {
  const [shop, setShop] = useState<Shop>(() => initial(true)),
    [demo, setDemo] = useState(true);
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [fault, setFault] = useState(""),
    [error, setError] = useState("");
  const [page, setPage] = useState(0),
    [modal, setModal] = useState<Popup>(""),
    [search, setSearch] = useState(""),
    [cat, setCat] = useState("All items");
  const [cart, setCart] = useState<Record<string, number>>({}),
    [cartOpen, setCartOpen] = useState(false);
  const [customer, setCustomer] = useState(""),
    [credit, setCredit] = useState(false),
    [received, setReceived] = useState(""),
    [discount, setDiscount] = useState(0);
  const [value, setValue] = useState(""),
    [target, setTarget] = useState(""),
    [profile, setProfile] = useState(""),
    [receipt, setReceipt] = useState<Entry>();
  const [toast, setToast] = useState(""),
    [fromBook, backBook] = useState(false);
  const locked = useRef(false),
    pending = useRef<{ data: string; request: string } | null>(null),
    seq = useRef(0),
    timeout = useRef(0);
  const products = shop.products.filter((p) => !p.hidden);
  const product = products.find((p) => p.id === target);
  const account = shop.people.find((c) => c.id === profile);
  const buyer = shop.people.find((c) => c.id === customer);
  const visible = products.filter(
    (p) => (cat === "All items" || p.category === cat) && matchScore(p, search),
  );
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ p: products.find((x) => x.id === id)!, qty }))
    .filter((l) => !!l.p);
  const subtotal = lines.reduce((s, l) => s + amountFor(l.p.price, l.qty), 0);
  const total = subtotal - discount;
  const weighed = lines.some((l) => l.qty % 1000 !== 0);
  const count = weighed ? lines.length : lines.reduce((n, l) => n + l.qty / 1000, 0);
  const countText = count + " " + (weighed ? "product" : "item") + (count === 1 ? "" : "s");
  const paid = credit ? cash(received) : total;
  const exhausted = lines.find((l) => l.p.stock < l.qty);
  const invalid = exhausted
    ? "Only " + quantity(exhausted.p.stock) + " of " + exhausted.p.name + " left."
    : discount && total <= 0
      ? "Reduce the discount below the subtotal."
      : credit && total > 0 && (paid < 0 || !Number.isFinite(paid) || paid >= total)
        ? "Enter less than the total or choose Cash."
        : "";
  function say(msg: string) {
    setToast(msg);
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setToast(""), 2700);
  }
  function popup(m: Popup) {
    setError("");
    setModal(m);
  }
  function close() {
    popup("");
  }
  function reset() {
    setCart({});
    setCustomer("");
    setCredit(false);
    setReceived("");
    setDiscount(0);
    setCartOpen(false);
  }
  function navigate(index: number) {
    setPage(index);
    setCartOpen(false);
    close();
  }
  async function load(mode: boolean) {
    const call = ++seq.current;
    setReady(false);
    setFault("");
    setDemo(mode);
    try {
      const res = await fetch(endpoint(mode), { cache: "no-store" });
      const data = (await res.json()) as Shop & { error?: string };
      if (call !== seq.current) return;
      if (!res.ok) throw new Error(data.error);
      setShop(data);
      setReady(true);
      try {
        localStorage.setItem("easyshop-mode", mode ? "demo" : "shop");
      } catch {}
    } catch {
      if (call === seq.current)
        setFault("Couldn’t open your shop. Check your connection and sign-in, then retry.");
    }
  }
  useEffect(() => {
    let isDemo = true;
    try {
      isDemo = localStorage.getItem("easyshop-mode") !== "shop";
    } catch {}
    load(isDemo);
    return () => {
      seq.current++;
      window.clearTimeout(timeout.current);
    };
  }, []);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !modal) setCartOpen(false);
      if (
        e.key === "/" &&
        !modal &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        const box = document.querySelector<HTMLInputElement>(".search input");
        if (box) {
          e.preventDefault();
          box.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modal]);
  async function save(action: Action) {
    if (locked.current || !ready) return null;
    setBusy(true);
    locked.current = true;
    setError("");
    const data = JSON.stringify({ action, version: shop.version, demo });
    if (pending.current?.data !== data) pending.current = { request: crypto.randomUUID(), data };
    const { request } = pending.current;
    try {
      const res = await fetch(endpoint(demo), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, version: shop.version, request }),
      });
      const body = (await res.json()) as Shop & { error?: string; shop?: Shop };
      if (!res.ok) {
        if (body.shop) {
          setShop(body.shop);
          setModal("");
          if (action.type === "sale") {
            setCart(
              Object.fromEntries(
                action.lines
                  .filter((l) => body.shop!.products.some((p: Product) => p.id === l.id && !p.hidden))
                  .map((l) => [l.id, l.qty]),
              ),
            );
          }
        }
        setError(body.error || "Couldn’t save your changes.");
        return null;
      }
      pending.current = null;
      setShop(body);
      return body as Shop;
    } catch {
      setError("Save not confirmed. Check your connection, then retry the same entry.");
      return null;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function add(items: { id: string; qty: number }[]) {
    if (!ready || busy) return;
    const next = { ...cart };
    for (const l of items) {
      const p = products.find((p) => p.id === l.id);
      if (!p || l.qty <= 0) return setError("Check the requested quantity.");
      const q = (next[l.id] || 0) + l.qty;
      if (q > p.stock)
        return setError("Only " + quantity(p.stock) + " of " + p.name + " available. Check your cart.");
      next[l.id] = q;
    }
    if (Object.keys(next).length > 70)
      return setError("Complete this sale before adding more than 70 different items.");
    setCart(next);
    close();
  }
  function replace(p: Product, q: number) {
    if (q > p.stock) {
      setError("Only " + quantity(p.stock) + " of " + p.name + " available.");
      return;
    }
    const next = { ...cart };
    if (q <= 0) delete next[p.id];
    else next[p.id] = q;
    if (!Object.keys(next).length) {
      setDiscount(0);
      setReceived("");
    }
    setCart(next);
    close();
  }
  function addCode(q: string, manual = false) {
    const found =
      products.find((p) => p.code && byName(p.code) === byName(q)) ||
      (!manual && visible.length === 1 ? visible[0] : null);
    if (!found) {
      setError("No matching item. Check the barcode or product name.");
      return;
    }
    add([{ id: found.id, qty: Math.min(1000, found.stock) }]);
    setSearch("");
  }
  function edit(p?: Product) {
    setTarget(p?.id || "");
    popup("product");
  }
  function show(e: Entry, b = false) {
    setReceipt(e);
    backBook(b);
    popup("receipt");
  }
  function choose(id: string) {
    setCustomer(id);
    if (!id) setCredit(false);
    close();
  }
  function openAccount(id: string) {
    setProfile(id);
    popup("account");
  }
  async function complete() {
    if (!lines.length || invalid || busy) return;
    if (credit && !buyer) {
      popup("pick");
      return;
    }
    const action: Action = {
      type: "sale",
      customer,
      discount,
      paid: credit ? paid : null,
      lines: lines.map((l) => ({ id: l.p.id, qty: l.qty })),
    };
    const result = await save(action);
    if (result) {
      const entry = result.history.find((x) => x.number === shop.history.length + 1)!;
      reset();
      setSearch("");
      setReceipt(entry);
      popup("sold");
    }
  }
  const goBack = () => {
    if (modal === "payment" || modal === "credit" || (modal === "receipt" && fromBook)) popup("account");
    else if (modal === "customer" && page === 0) popup("pick");
    else close();
  };
  const props = { save, close, busy };
  function dialogContent(): [string, ReactNode] {
    switch (modal) {
      case "product":
        return [
          product ? "Edit product" : "Add product",
          <ProductForm
            {...props}
            product={product}
            done={(removed) => {
              if (removed && product?.id && cart[product.id]) replace(product, 0);
              close();
              setCat("All items");
              setSearch("");
              say(removed ? "Product removed" : product ? "Product updated" : "Product added");
            }}
          />,
        ];
      case "customer":
        return [
          "Add customer",
          <PersonForm
            save={save}
            busy={busy}
            done={(id) => {
              if (page === 0) choose(id);
              else openAccount(id);
            }}
          />,
        ];
      case "pick":
        return [
          "Select customer",
          <div className="stack">
            <button className="btn green" onClick={() => popup("customer")}>
              <Plus />
              Add customer
            </button>
            <PersonList people={shop.people} choose select={choose} />
          </div>,
        ];
      case "account":
        return [
          account?.name || "Customer",
          account && (
            <Account who={account} history={shop.history} open={popup} show={(e) => show(e, true)} />
          ),
        ];
      case "credit":
      case "payment":
        return [
          modal === "credit" ? "Add udhar" : "Record payment",
          account && <LedgerForm {...props} who={account} kind={modal} close={goBack} />,
        ];
      case "receipt":
      case "sold":
        return [
          modal === "sold" ? "Sale complete" : "Transaction details",
          receipt && <Receipt shop={shop} entry={receipt} close={goBack} newSale={modal === "sold"} />,
        ];
      case "voice":
        return ["Voice sale", <Voice products={products} add={add} />];
      case "scan":
        return ["Scan barcode", <Scanner pick={(s) => addCode(s, true)} />];
      case "clear":
        return [
          "Clear current sale?",
          <div className="stack">
            <p>This will remove the items and customer from this cart.</p>
            <div className="actions">
              <button className="btn" onClick={close}>
                Cancel
              </button>
              <button
                className="btn danger"
                onClick={() => {
                  reset();
                  close();
                }}
              >
                Clear cart
              </button>
            </div>
          </div>,
        ];
      case "discount":
        return [
          "Sale discount",
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              setDiscount(cash(value));
              close();
            }}
          >
            <CashInput
              label={"Discount on " + rs(subtotal)}
              auto
              value={value}
              onChange={setValue}
              max={(subtotal - 1) / 100}
            />
            <button className="btn green">Apply discount</button>
          </form>,
        ];
      case "qty":
        return [
          "Change quantity",
          product && (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                replace(product, units(value));
              }}
            >
              <label>
                {product.name} · {product.unit}
                <input
                  type="number"
                  min="0"
                  step=".001"
                  max={product.stock / 1000}
                  required
                  autoFocus
                  inputMode="decimal"
                  value={value}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setValue(e.target.value)}
                />
              </label>
              <p>{quantity(product.stock)} available · Use 0 to remove.</p>
              <button className="btn green">Update quantity</button>
            </form>
          ),
        ];
      case "menu":
        return ["EasyShop", sidebar];
      case "settings":
        return [
          "Shop settings",
          <Settings
            key={shop.name}
            {...props}
            shop={shop}
            demo={demo}
            swap={() => {
              navigate(0);
              reset();
              setSearch("");
              setCat("All items");
              pending.current = null;
              load(!demo);
            }}
          />,
        ];
    }
    return ["", null];
  }
  const logo = (
    <div className="logo">
      <img width="36" height="38" src="/favicon.svg" alt="" />
      EasyShop
    </div>
  );
  const sidebar = (
    <>
      <nav>
        {nav.map(([name, Icon], i) => (
          <button
            key={name}
            className={i === page ? "here" : ""}
            aria-current={i === page ? "page" : undefined}
            onClick={() => navigate(i)}
          >
            <Icon />
            {name}
          </button>
        ))}
      </nav>
      <div className="sidebase">
        <button onClick={() => popup("settings")}>
          <Cog />
          Settings
        </button>
        <button className="shop" onClick={() => popup("settings")}>
          <span className="storeicon">
            <Store />
          </span>
          <span className="grow">
            <b>{shop.name}</b>
            <small>{demo ? "Switch shop" : "Shop owner"}</small>
          </span>
          <ChevronsUpDown size={16} />
        </button>
      </div>
    </>
  );
  const [title, content] = dialogContent();
  const alert = error && (
    <div className="alert" role="alert">
      <CircleAlert size={18} />
      <span className="grow">{error}</span>
      <button className="icon" onClick={() => setError("")} aria-label="Dismiss">
        <X size={17} />
      </button>
    </div>
  );
  const basket = (
    <aside className={"cart " + (cartOpen ? "open" : "")} aria-label="Current sale" inert={busy}>
      <div className="cartheading">
        <button className="icon mobile" onClick={() => setCartOpen(false)} aria-label="Back to products">
          <X />
        </button>
        <h2>Current sale</h2>
        <span className="counter">{countText}</span>
        <button
          className="icon clear"
          aria-label="Clear sale"
          title="Clear sale"
          disabled={!lines.length || busy}
          onClick={() => popup("clear")}
        >
          <Trash2 />
        </button>
      </div>
      <button className="customer" onClick={() => popup("pick")}>
        <UserRound />
        <span className="grow">{buyer?.name || "Walk-in customer"}</span>
        <ChevronDown size={17} />
      </button>
      <div className="lines">
        {!lines.length ? (
          <div className="empty">
            <CartArt />
            <h3>Your cart is empty</h3>
            <p>Tap a product to add it here</p>
          </div>
        ) : (
          lines.map(({ p, qty }) => (
            <div key={p.id} className="cartline">
              <span className="thumb">
                <ProductImage p={p} />
              </span>
              <div className="grow">
                <b>{p.name}</b>
                <small>
                  {p.unit} · {rs(p.price)}
                </small>
                <div className="step">
                  <button aria-label={"Decrease " + p.name} onClick={() => replace(p, qty - 1000)}>
                    <Minus />
                  </button>
                  <button
                    title="Edit quantity"
                    onClick={() => {
                      setTarget(p.id);
                      setValue(quantity(qty));
                      popup("qty");
                    }}
                  >
                    {quantity(qty)}
                  </button>
                  <button
                    aria-label={"Increase " + p.name}
                    disabled={qty >= p.stock}
                    onClick={() => replace(p, Math.min(p.stock, qty + 1000))}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
              <div className="lineprice">
                <b>{rs(amountFor(p.price, qty))}</b>
                <button className="icon" aria-label={"Remove " + p.name} onClick={() => replace(p, 0)}>
                  <X size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="checkout">
        <div className="row">
          <span>Subtotal</span>
          <b>{rs(subtotal)}</b>
        </div>
        <div className="row">
          <span>Discount</span>
          <button
            className="text"
            disabled={!lines.length}
            onClick={() => {
              setValue(discount ? String(discount / 100) : "");
              popup("discount");
            }}
          >
            {discount ? (
              "− " + rs(discount)
            ) : (
              <>
                <Plus size={15} /> Add discount
              </>
            )}
          </button>
        </div>
        <div className="row total">
          <b>Total</b>
          <b>{rs(total)}</b>
        </div>
        <div className="switch">
          <button
            aria-pressed={!credit}
            className={!credit ? "selected" : ""}
            onClick={() => setCredit(false)}
          >
            <Banknote />
            Cash
          </button>
          <button
            aria-pressed={credit}
            className={credit ? "selected" : ""}
            onClick={() => {
              setCredit(true);
              if (!buyer) popup("pick");
            }}
          >
            <BookOpen />
            Udhar
          </button>
        </div>
        {credit && (
          <div className="part">
            <CashInput label="Paid now" value={received} onChange={setReceived} />
            <div>
              <small>Add to udhar</small>
              <strong>{rs(Math.max(0, total - paid))}</strong>
            </div>
          </div>
        )}
        {invalid && <p className="warn">{invalid}</p>}
        <button
          className="btn green complete"
          disabled={busy || !!invalid || !lines.length}
          onClick={complete}
        >
          {busy ? <LoaderCircle className="spin" /> : <CheckCircle2 />}
          {credit && !buyer ? "Select customer" : "Complete sale"}
        </button>
      </div>
    </aside>
  );
  return (
    <div className={"shell " + (page === 0 ? "register" : "")}>
      <aside className="sidebar" inert={busy}>
        {logo}
        {sidebar}
      </aside>
      <div className="mobilebar">
        <button className="icon" aria-label="Open navigation" onClick={() => popup("menu")}>
          <Menu />
        </button>
        {logo}
        <button className="mode" onClick={() => popup("settings")}>
          <span>{demo ? "Demo shop" : shop.name}</span>
          <ChevronDown size={14} />
        </button>
      </div>
      <main inert={busy}>
        <div className="pagehead">
          <h1>{nav[page][0]}</h1>
          <div className="buttons">
            {page < 2 && (
              <button
                className={"btn add " + (page === 1 ? "green" : "")}
                aria-label="Add product"
                onClick={() => edit()}
                disabled={!ready}
              >
                <Plus />
                <span>Add product</span>
              </button>
            )}
            {!page && (
              <button
                className="btn green"
                onClick={() => popup("voice")}
                disabled={!ready || !products.length}
              >
                <Mic />
                Voice sale
              </button>
            )}
            {page === 2 && (
              <button className="btn green" onClick={() => popup("customer")} disabled={!ready}>
                <Plus />
                Add customer
              </button>
            )}
            {page > 2 && (
              <button className="btn" onClick={() => load(demo)}>
                <RefreshCw />
                Refresh
              </button>
            )}
          </div>
        </div>
        {fault ? (
          <div className="panel">
            <Blank title="Shop unavailable" hint={fault}>
              <CircleAlert />
            </Blank>
            <button className="btn retry" onClick={() => load(demo)}>
              Retry
            </button>
          </div>
        ) : !ready ? (
          <div className="loading">
            <LoaderCircle className="spin" />
            Opening shop…
          </div>
        ) : page === 0 ? (
          <>
            <div className="finder">
              <SearchBox
                value={search}
                change={setSearch}
                placeholder="Search products or scan barcode"
                enter={() => addCode(search)}
                suffix={
                  <button
                    aria-label="Scan barcode"
                    title="Scan barcode"
                    className="scan"
                    onClick={() => popup("scan")}
                  >
                    <ScanBarcode />
                  </button>
                }
              />
              <Categories
                category={cat}
                set={setCat}
                other={products.some((p) => p.category === "Other")}
              />
            </div>
            <div className="shelf">
              <div className="grid">
                {visible.map((p) => {
                  const count = cart[p.id] || 0;
                  return (
                    <button
                      className={"card " + (count ? "in-cart" : "")}
                      key={p.id}
                      disabled={p.stock <= count || busy}
                      onClick={() => add([{ id: p.id, qty: Math.min(1000, p.stock - count) }])}
                    >
                      {count > 0 && <span className="cartcount">{quantity(count)}</span>}
                      <span className="art">
                        <ProductImage p={p} />
                      </span>
                      <b className="itemtitle">{p.name}</b>
                      <span className="meta">
                        <span>{p.unit}</span>
                        <i />
                        <span className={p.stock <= 5000 ? "low" : ""}>
                          {p.stock ? quantity(p.stock) + " left" : "Out of stock"}
                        </span>
                      </span>
                      <span className="price">
                        {rs(p.price)}
                        <span className="plus">
                          {p.stock <= count && p.stock > 0 ? <Check /> : <Plus />}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {!visible.length && (
                <div className="panel">
                  <Blank
                    title={!products.length ? "Add your first product" : "No matching products"}
                    hint={
                      !products.length
                        ? "Set a price and opening stock to start selling."
                        : "Try another product name, barcode or category."
                    }
                  >
                    {!products.length ? <Package /> : <Search />}
                  </Blank>
                  <button
                    className="btn retry"
                    onClick={() => {
                      if (!products.length) edit();
                      else {
                        setSearch("");
                        setCat("All items");
                      }
                    }}
                  >
                    {!products.length ? "Add product" : "Clear filters"}
                  </button>
                </div>
              )}
            </div>
          </>
        ) : page === 1 ? (
          <Inventory products={products} edit={edit} low={false} />
        ) : page === 2 ? (
          <Book shop={shop} select={openAccount} />
        ) : page === 3 ? (
          <History shop={shop} show={show} />
        ) : (
          <Reports shop={shop} />
        )}
      </main>
      {page === 0 && (
        <>
          {basket}
          <div className="mobilecheckout">
            <button className="btn green" onClick={() => setCartOpen(true)}>
              <ShoppingCart />
              View sale ({count})<strong>{rs(total)}</strong>
            </button>
          </div>
        </>
      )}
      {modal ? (
        <Modal key={modal} title={title} close={goBack} busy={busy}>
          {alert}
          {content}
        </Modal>
      ) : error ? (
        <div className="floating">{alert}</div>
      ) : toast ? (
        <div className="toast" role="status">
          <CheckCircle2 />
          {toast}
        </div>
      ) : null}
    </div>
  );
}
