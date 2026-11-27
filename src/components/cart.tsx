"use client";

import Link from "next/link";
import { useCallback, useEffect, useSyncExternalStore } from "react";

const KEY = "mhhair-cart";
const EVENT = "mhhair-cart-change";
const EMPTY: string[] = [];

let cachedRaw: string | null = null;
let cachedValue: string[] = EMPTY;

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  // useSyncExternalStore needs the same array back while nothing changed.
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedValue = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : EMPTY;
  } catch {
    cachedValue = EMPTY;
  }
  return cachedValue;
}

function write(items: string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Private browsing: the cart simply does not persist.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const add = useCallback((slug: string) => {
    const current = read();
    if (!current.includes(slug)) write([...current, slug]);
  }, []);
  const remove = useCallback((slug: string) => write(read().filter((item) => item !== slug)), []);
  const clear = useCallback(() => write([]), []);
  return { items, add, remove, clear };
}

export function CartLink() {
  const { items } = useCart();
  return (
    <Link
      href="/panier"
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-line transition-colors duration-150 hover:border-ink"
      aria-label={items.length ? `Panier, ${items.length} article${items.length > 1 ? "s" : ""}` : "Panier"}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M5 8h14l-1.2 11H6.2L5 8Z" strokeLinejoin="round" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" strokeLinecap="round" />
      </svg>
      {items.length > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-accent-ink">
          {items.length}
        </span>
      )}
    </Link>
  );
}

export function AddToCartButton({
  slug,
  owned = false,
  className = "btn btn-primary",
  label = "Ajouter au panier",
}: {
  slug: string;
  owned?: boolean;
  className?: string;
  label?: string;
}) {
  const { items, add } = useCart();

  if (owned) {
    return (
      <Link href="/espace-eleve" className={className}>
        Ouvrir ma formation
      </Link>
    );
  }
  if (items.includes(slug)) {
    return (
      <Link href="/panier" className={className}>
        Voir mon panier
      </Link>
    );
  }
  return (
    <button type="button" className={className} onClick={() => add(slug)}>
      {label}
    </button>
  );
}

/** Empties the cart once the payment is confirmed. */
export function ClearCartOnMount() {
  const { clear } = useCart();
  useEffect(() => {
    clear();
  }, [clear]);
  return null;
}
