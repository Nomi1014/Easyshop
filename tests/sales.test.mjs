import test from "node:test";
import assert from "node:assert/strict";
import { apply, initial, actionSchema, interpret } from "../lib/shop.ts";
const post = (s, a) => apply(s, actionSchema.parse(a), crypto.randomUUID());
const start = initial(true);
const buyer = post(start, { type: "customer", name: "Test", phone: "", id: "c1", opening: 12500 });
const sale = {
  type: "sale",
  lines: [
    { id: "milk", qty: 2000 },
    { id: "coke", qty: 1000 },
  ],
  customer: "c1",
  discount: 1000,
  paid: 20000,
};
test("cash, partial credit, repayment and historical unit prices", () => {
  const sold = post(buyer, sale);
  assert.equal(sold.people[0].balance, 67500);
  assert.equal(sold.products[0].stock, 22000);
  assert.equal(sold.history[0].total, 75000);
  const paid = post(sold, { type: "ledger", kind: "payment", customer: "c1", amount: 67500, note: "" });
  assert.equal(paid.people[0].balance, 0);
  const cash = post(paid, { ...sale, paid: null, customer: "" });
  assert.equal(cash.history[0].paid, 75000);
  assert.equal(cash.people[0].balance, 0);
  assert.equal(
    post(cash, { type: "product", product: { ...cash.products[0], price: 10000 } }).history[0].lines[0]
      .price,
    32000,
  );
});
test("rejects impossible sales and overpayment", () => {
  for (const change of [
    { customer: "" },
    { discount: 999999 },
    { paid: 75000 },
    { lines: [...sale.lines, ...sale.lines] },
    { lines: [{ id: "milk", qty: 30000 }] },
  ])
    assert.throws(() => post(buyer, { ...sale, ...change }));
  assert.throws(() =>
    post(buyer, { type: "ledger", kind: "payment", customer: "c1", amount: 12501, note: "" }),
  );
  assert.equal(buyer.products[0].stock, 24000);
});
test("shop isolation, decimal weights, stock adjustments", () => {
  const fresh = initial(false);
  assert.equal(fresh.products.length, 0);
  const p = {
    ...start.products[0],
    id: "a",
    unit: "kg",
    name: "Loose rice",
    price: 31000,
    stock: 2500,
    image: "",
  };
  const s = post(fresh, { type: "product", product: p });
  const result = post(s, {
    ...sale,
    customer: "",
    paid: null,
    discount: 0,
    lines: [{ id: "a", qty: 750 }],
  });
  assert.equal(result.history[0].total, 23250);
  assert.equal(result.products[0].stock, 1750);
});
test("English, Roman Urdu and Urdu speech matching, ambiguous requests held", () => {
  for (const phrase of [
    "add two milk and one coke",
    "دو دودھ اور ایک کوک",
    "do doodh aur ek coke",
    "2 milk, 1 coke",
  ]) {
    assert.deepEqual(
      interpret(phrase, start.products).map((r) => [r.qty, r.product?.id]),
      [
        [2000, "milk"],
        [1000, "coke"],
      ],
    );
  }
  assert.equal(interpret("three unknown", start.products)[0].product, null);
  assert.equal(
    interpret("milk", [...start.products, { ...start.products[0], id: "other" }])[0].product,
    null,
  );
});
test("merchants can add voice names for real products", () => {
  const product = {
    ...start.products[0],
    name: "Basmati",
    image: "rice",
    id: "new-item",
    alias: "چاول، chawal",
  };
  for (const phrase of ["دو چاول", "two chawal", "2 kg of basmati"]) {
    const [row] = interpret(phrase, [product]);
    assert.equal(row.product.id, "new-item");
    assert.equal(row.qty, 2000);
  }
  assert.equal(interpret("two rice", [product])[0].product, null);
});
