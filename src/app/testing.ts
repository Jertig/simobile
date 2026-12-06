import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiUrl } from './api';
import { ProductCacheService } from './product-cache.service';
import { Product } from './product.model';
import { TransactionDetail } from './transaction.model';

export const seedProducts: Product[] = [
  { id: 1, name: 'Beras 5 kg', category: 'Sembako', purchasePrice: 62000, sellingPrice: 68000, stock: 20 },
  { id: 2, name: 'Gula Pasir 1 kg', category: 'Sembako', purchasePrice: 15000, sellingPrice: 18000, stock: 35 },
  { id: 3, name: 'Minyak Goreng 1 liter', category: 'Sembako', purchasePrice: 16000, sellingPrice: 19000, stock: 0 },
  { id: 4, name: 'Tepung Terigu 1 kg', category: 'Sembako', purchasePrice: 11000, sellingPrice: 14000, stock: 12 },
  { id: 5, name: 'Mie Instan Goreng', category: 'Makanan', purchasePrice: 2500, sellingPrice: 3500, stock: 80 },
  { id: 6, name: 'Air Mineral 600 ml', category: 'Minuman', purchasePrice: 2000, sellingPrice: 3500, stock: 48 },
  { id: 7, name: 'Teh Celup 25 kantong', category: 'Minuman', purchasePrice: 6500, sellingPrice: 8500, stock: 15 },
  { id: 8, name: 'Kopi Sachet', category: 'Minuman', purchasePrice: 1000, sellingPrice: 1500, stock: 60 },
  { id: 9, name: 'Sabun Mandi', category: 'Perawatan', purchasePrice: 3000, sellingPrice: 4500, stock: 5 },
  { id: 10, name: 'Pasta Gigi 120 g', category: 'Perawatan', purchasePrice: 8500, sellingPrice: 11000, stock: 0 },
].map(product => ({ ...product, imageUrl: '', imageFile: null, version: 1 }));

export function apiProviders() {
  let cache: Product[] | null = null;
  return [provideHttpClient(), provideHttpClientTesting(), {
    provide: ProductCacheService,
    useValue: {
      replace: async (products: Product[]) => { cache = structuredClone(products); },
      read: async () => structuredClone(cache),
    },
  }];
}

export function http() {
  return TestBed.inject(HttpTestingController);
}

export const productsEndpoint = apiUrl + '/products.php';
export const transactionsEndpoint = apiUrl + '/transactions.php';

export async function flushCatalog(products = structuredClone(seedProducts)) {
  http().expectOne({ method: 'GET', url: productsEndpoint }).flush(products);
  await Promise.resolve();
}

export function transaction(id = 1, product = seedProducts[0], quantity = 1): TransactionDetail {
  const subtotal = product.sellingPrice * quantity;
  return {
    id, date: '2026-12-06T09:00:00Z', total: subtotal, customer: { name: 'Pelanggan umum' },
    items: [{ product: { id: product.id, name: product.name, category: product.category },
      price: product.sellingPrice, quantity, subtotal }],
  };
}
