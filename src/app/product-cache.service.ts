import { Injectable } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { Product } from './product.model';

@Injectable({ providedIn: 'root' })
export class ProductCacheService {
  private db = new Dexie('simobile-products');
  private products: Table<Product, number>;
  private metadata: Table<{ key: string }, string>;

  constructor() {
    this.db.version(1).stores({ products: 'id', metadata: 'key' });
    this.products = this.db.table('products');
    this.metadata = this.db.table('metadata');
  }

  async read(): Promise<Product[] | null> {
    return this.db.transaction('r', this.products, this.metadata, async () => {
      return await this.metadata.get('synced') ? this.products.toArray() : null;
    });
  }

  async replace(products: Product[]): Promise<void> {
    await this.db.transaction('rw', this.products, this.metadata, async () => {
      await this.products.clear();
      await this.products.bulkPut(products);
      await this.metadata.put({ key: 'synced' });
    });
  }
}
