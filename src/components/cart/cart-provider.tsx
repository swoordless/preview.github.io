"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";
import type { ReactNode } from "react";

import { track } from "@/lib/analytics/track";
import {
  clampQuantity,
  normalizeCartLines,
  toCartLine,
  type CartLine,
  type NewCartLine,
} from "@/lib/cart/types";
import {
  isShippingMethodId,
  type ShippingMethodId,
} from "@/lib/commerce/shipping";

const STORAGE_KEY = "forma:cart:v1";

interface CartState {
  lines: CartLine[];
  shippingMethodId: ShippingMethodId;
  /** False until localStorage has been read, to avoid SSR/CSR mismatch. */
  hydrated: boolean;
}

const initialCartState: CartState = {
  lines: [],
  // The cheapest service is the honest default. Regions that do not sell
  // Economy resolve to Standard on their own.
  shippingMethodId: "economy",
  hydrated: false,
};

type CartAction =
  | { type: "hydrate"; lines: CartLine[]; shippingMethodId: ShippingMethodId }
  | { type: "add"; line: NewCartLine; quantity: number }
  | { type: "setQuantity"; id: string; quantity: number }
  | { type: "remove"; id: string }
  | { type: "clear" }
  | { type: "setShippingMethod"; id: ShippingMethodId };

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "hydrate":
      return {
        lines: action.lines,
        shippingMethodId: action.shippingMethodId,
        hydrated: true,
      };

    case "add": {
      const next = toCartLine(action.line, action.quantity);
      const existing = state.lines.find((line) => line.id === next.id);

      if (!existing) {
        return { ...state, lines: [...state.lines, next] };
      }

      return {
        ...state,
        lines: state.lines.map((line) =>
          line.id === next.id
            ? { ...line, quantity: clampQuantity(line.quantity + action.quantity) }
            : line,
        ),
      };
    }

    case "setQuantity":
      return {
        ...state,
        lines: state.lines.map((line) =>
          line.id === action.id
            ? { ...line, quantity: clampQuantity(action.quantity) }
            : line,
        ),
      };

    case "remove":
      return {
        ...state,
        lines: state.lines.filter((line) => line.id !== action.id),
      };

    case "clear":
      return { ...state, lines: [] };

    case "setShippingMethod":
      return { ...state, shippingMethodId: action.id };

    default:
      return state;
  }
}

interface CartContextValue {
  lines: CartLine[];
  itemCount: number;
  /** False until localStorage has been read, to avoid SSR/CSR mismatch. */
  hydrated: boolean;
  shippingMethodId: ShippingMethodId;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (line: NewCartLine, quantity?: number) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  setShippingMethod: (id: ShippingMethodId) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): {
  lines: CartLine[];
  shippingMethodId: ShippingMethodId;
} {
  const fallback = {
    lines: [] as CartLine[],
    shippingMethodId: "economy" as const,
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;

    const candidate = (parsed as { lines?: unknown }).lines;
    const storedMethod = (parsed as { shippingMethodId?: unknown })
      .shippingMethodId;

    return {
      lines: normalizeCartLines(candidate),
      shippingMethodId: isShippingMethodId(storedMethod)
        ? storedMethod
        : "economy",
    };
  } catch {
    // Corrupted storage must never break the storefront.
    return fallback;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);
  const { lines, hydrated, shippingMethodId } = state;
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    dispatch({ type: "hydrate", ...readStoredCart() });
  }, []);

  // Persist after hydration so the initial empty state never overwrites a
  // returning visitor's cart.
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ lines, shippingMethodId }),
      );
    } catch {
      // Storage can be unavailable (private mode, quota). Cart still works
      // for the current session.
    }
  }, [lines, hydrated, shippingMethodId]);

  // Keep multiple tabs in sync.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) return;
      dispatch({ type: "hydrate", ...readStoredCart() });
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((line: NewCartLine, quantity = 1) => {
    dispatch({ type: "add", line, quantity });
    track({
      name: "add_to_cart",
      productSlug: line.slug,
      quantity,
      unitPriceCents: line.unitPrice,
      currency: "USD",
    });
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    dispatch({ type: "setQuantity", id, quantity });
  }, []);

  const removeItem = useCallback(
    (id: string) => {
      const line = lines.find((entry) => entry.id === id);
      dispatch({ type: "remove", id });
      if (line) {
        track({
          name: "remove_from_cart",
          productSlug: line.slug,
          quantity: line.quantity,
        });
      }
    },
    [lines],
  );

  const clearCart = useCallback(() => {
    dispatch({ type: "clear" });
  }, []);

  const setShippingMethod = useCallback((id: ShippingMethodId) => {
    dispatch({ type: "setShippingMethod", id });
  }, []);

  const itemCount = useMemo(
    () => lines.reduce((sum, line) => sum + line.quantity, 0),
    [lines],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      itemCount,
      hydrated,
      shippingMethodId,
      isOpen,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      setShippingMethod,
    }),
    [
      lines,
      itemCount,
      hydrated,
      shippingMethodId,
      isOpen,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      setShippingMethod,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a <CartProvider>");
  }
  return context;
}
