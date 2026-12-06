import { Injectable } from '@angular/core';
import { ProductService } from './product.service';
import { readStorage, writeStorage } from './storage';
import { CheckoutItem } from './transaction.model';

export interface CartItem {
  productId: number;
  name: string;
  quantity: number;
  price: number;
}

interface CheckoutRequest {
  key: string;
  items: CheckoutItem[];
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private storageKey = 'simobile.cart';
  items: CartItem[] = [];
  pending: CheckoutRequest | null = null;
  checkingOut = false;

  constructor(private products: ProductService) {
    const stored = readStorage(this.storageKey) as { items?: unknown; pending?: CheckoutRequest } | null;
    if (!Array.isArray(stored?.items)) return;
    const ids = new Set<number>();
    this.items = stored.items.filter((item): item is CartItem => {
      if (!item || !Number.isInteger(item.productId) || item.productId <= 0 || ids.has(item.productId)
          || typeof item.name !== 'string' || !Number.isInteger(item.quantity) || item.quantity <= 0
          || !Number.isFinite(item.price) || item.price <= 0) return false;
      ids.add(item.productId);
      return true;
    });

    const pending = stored.pending;
    if (typeof pending?.key === 'string' && /^[a-f0-9-]{36}$/.test(pending.key)
        && JSON.stringify(pending.items) === JSON.stringify(this.checkoutItems())) {
      this.pending = pending;
    }
  }

  getTotal(): number {
    return this.items.reduce((total, item) => total + Math.round(item.price * 100) * item.quantity, 0) / 100;
  }

  clearCart(): void {
    this.items = [];
    this.releaseCheckout();
  }

  removeProduct(id: number): void {
    if (this.pending || this.checkingOut) return;
    this.items = this.items.filter(item => item.productId !== id);
    this.persist();
  }

  addProduct(id: number): boolean {
    if (this.pending || this.checkingOut) return false;
    const product = this.products.getProductById(id);
    if (!product || product.stock <= 0) return false;
    const item = this.items.find(entry => entry.productId === id);
    if (item) {
      if (item.quantity >= product.stock) return false;
      item.quantity++;
    } else {
      if (this.items.length >= 100) return false;
      this.items.push({ productId: id, name: product.name, quantity: 1, price: product.sellingPrice });
    }
    this.persist();
    return true;
  }

  decreaseProduct(id: number): void {
    if (this.pending || this.checkingOut) return;
    const item = this.items.find(entry => entry.productId === id);
    if (!item) return;
    if (item.quantity === 1) this.removeProduct(id);
    else {
      item.quantity--;
      this.persist();
    }
  }

  refreshPrices(): boolean {
    let changed = false;
    for (const item of this.items) {
      const product = this.products.getProductById(item.productId);
      if (!product) continue;
      changed ||= item.price !== product.sellingPrice;
      item.price = product.sellingPrice;
      item.name = product.name;
    }
    this.persist();
    return changed;
  }

  beginCheckout(): CheckoutRequest {
    if (this.pending) return this.pending;
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    const key = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
    this.pending = { key, items: this.checkoutItems() };
    this.persist();
    return this.pending;
  }

  releaseCheckout(): void {
    this.pending = null;
    this.persist();
  }

  private checkoutItems(): CheckoutItem[] {
    return this.items.map(item => ({
      productId: item.productId, quantity: item.quantity, expectedPrice: item.price.toFixed(2),
    }));
  }

  private persist(): void {
    writeStorage(this.storageKey, { items: this.items, pending: this.pending });
  }
}
