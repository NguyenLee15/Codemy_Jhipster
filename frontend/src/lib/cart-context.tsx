"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { toast } from "sonner";

export interface CartItem {
  id: number;
  title: string;
  slug: string;
  price: number;
  salePrice?: number | null;
  thumbnailUrl?: string;
  instructorName?: string;
}

interface CartContextValue {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (courseId: number) => void;
  clearCart: () => void;
  isInCart: (courseId: number) => boolean;
}

const STORAGE_KEY = "codemy_cart";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const itemsRef = useRef<CartItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  const persist = useCallback((updater: (prev: CartItem[]) => CartItem[]) => {
    setItems((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleClear = () => setItems([]);
    window.addEventListener("codemy:cart-cleared", handleClear);
    return () => window.removeEventListener("codemy:cart-cleared", handleClear);
  }, []);

  const addItem = useCallback(
    (item: CartItem) => {
      if (itemsRef.current.some((i) => i.id === item.id)) {
        toast.info("Khóa học đã có trong giỏ hàng.");
        return;
      }
      persist((prev) => (prev.some((i) => i.id === item.id) ? prev : [...prev, item]));
      toast.success("Đã thêm vào giỏ hàng!");
    },
    [persist]
  );

  const removeItem = useCallback(
    (courseId: number) => {
      persist((prev) => prev.filter((i) => i.id !== courseId));
    },
    [persist]
  );

  const clearCart = useCallback(() => {
    persist(() => []);
  }, [persist]);

  const isInCart = useCallback(
    (courseId: number) => items.some((i) => i.id === courseId),
    [items]
  );

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, clearCart, isInCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
