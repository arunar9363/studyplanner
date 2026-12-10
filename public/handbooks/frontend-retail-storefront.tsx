import { useEffect, useState } from "react";
import "./frontend-retail-storefront.css";

const categories = ["Home", "Office", "Accessories"] as const;
const maxQuantity = 5;
const cartKey = "retail-pulse-storefront-cart";
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

type Product = {
  id: string;
  name: string;
  category: (typeof categories)[number];
  description: string;
  priceCents: number;
};
type Cart = Record<string, number>;
type CatalogState =
  | { status: "loading" }
  | { status: "ready"; items: Product[] }
  | { status: "error" };

function isProductId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,40}$/.test(value);
}

function isProduct(value: unknown): value is Product {
  if (!value || typeof value !== "object") return false;
  const product = value as Partial<Product>;
  return isProductId(product.id)
    && typeof product.name === "string" && !!product.name.trim()
    && typeof product.description === "string"
    && categories.some((category) => category === product.category)
    && typeof product.priceCents === "number"
    && Number.isSafeInteger(product.priceCents)
    && product.priceCents >= 0
    && product.priceCents <= 10_000_000;
}

export function parseCatalog(value: unknown): Product[] {
  if (!Array.isArray(value) || !value.every(isProduct)) throw new Error("Invalid catalog");
  if (new Set(value.map((product) => product.id)).size !== value.length) {
    throw new Error("Duplicate product ID");
  }
  return value;
}

function readCart(): Cart {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(cartKey) ?? "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(Object.entries(saved).filter(([id, quantity]) =>
      isProductId(id) && Number.isInteger(quantity) && quantity >= 1 && quantity <= maxQuantity
    ));
  } catch {
    return {};
  }
}

function amount(cents: number) {
  return usd.format(cents / 100);
}

export default function App() {
  const [catalog, setCatalog] = useState<CatalogState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [cart, setCart] = useState<Cart>(readCart);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(import.meta.env.BASE_URL + "frontend-retail-catalog.json", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Catalog request failed");
        const items = parseCatalog(await response.json());
        if (!controller.signal.aborted) setCatalog({ status: "ready", items });
      } catch {
        if (!controller.signal.aborted) setCatalog({ status: "error" });
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch {
      // Cart remains usable for the current visit.
    }
  }, [cart]);

  function changeQuantity(product: Product, change: number) {
    const current = cart[product.id] ?? 0;
    const quantity = Math.min(maxQuantity, Math.max(0, current + change));
    if (quantity === current) return;
    const updated = { ...cart };
    if (quantity === 0) delete updated[product.id];
    else updated[product.id] = quantity;
    setCart(updated);
    setNotice(quantity ? product.name + " quantity " + quantity : "Removed " + product.name);
  }

  const items = catalog.status === "ready" ? catalog.items : [];
  const text = query.trim().toLowerCase();
  const visible = items.filter((product) =>
    (category === "All categories" || product.category === category)
    && (product.name + " " + product.description).toLowerCase().includes(text)
  );
  const selected = items.filter((product) => (cart[product.id] ?? 0) > 0);
  const total = selected.reduce((sum, product) => sum + product.priceCents * cart[product.id], 0);

  return (
    <main className="store">
      <header className="store-heading">
        <h1>Retail Pulse Storefront</h1>
        <p>Browse home and office products and build a practice cart.</p>
      </header>
      <div className="store-layout">
        <section aria-labelledby="catalog-title">
          <h2 id="catalog-title">Products</h2>
          <div className="store-filters" role="search">
            <label htmlFor="product-query">Search products
              <input id="product-query" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <label htmlFor="product-category">Category
              <select id="product-category" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option>All categories</option>
                {categories.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
          </div>
          <p role="status" className="store-status">
            {catalog.status === "loading" ? "Loading catalog…" :
              catalog.status === "ready" ? visible.length + (visible.length === 1 ? " product found" : " products found") : ""}
          </p>
          {catalog.status === "error" && (
            <div>
              <p role="alert">The catalog could not load.</p>
              <button type="button" onClick={() => {
                setCatalog({ status: "loading" });
                setAttempt((value) => value + 1);
              }}>Retry catalog</button>
            </div>
          )}
          {catalog.status === "ready" && (visible.length ? (
            <ul className="store-products" role="list">
              {visible.map((item) => (
                <li key={item.id}>
                  <p className="store-category">{item.category}</p>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <strong>{amount(item.priceCents)}</strong>
                  <button type="button" disabled={(cart[item.id] ?? 0) >= maxQuantity}
                    onClick={() => changeQuantity(item, 1)}>
                    Add {item.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : <p>No products match these filters.</p>)}
        </section>
        <aside className="store-cart" aria-labelledby="cart-title">
          <h2 id="cart-title">Cart</h2>
          {catalog.status === "ready" && (selected.length ? (
            <ul role="list">
              {selected.map((item) => (
                <li key={item.id}>
                  <p>{item.name} × {cart[item.id]}</p>
                  <button type="button" onClick={() => changeQuantity(item, -1)}>
                    Remove one {item.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : <p>Your cart is empty.</p>)}
          {catalog.status === "ready" && <p><strong>Total {amount(total)}</strong></p>}
          <p role="status" className="store-status">{notice}</p>
        </aside>
      </div>
    </main>
  );
}
