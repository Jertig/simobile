import { HttpClient } from '@angular/common/http';
import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, catchError, from, map, of, switchMap, tap, timeout } from 'rxjs';
import { apiTimeout, apiUrl, formOptions } from './api';
import { ProductCacheService } from './product-cache.service';
import { Product, ProductInput, ProductListState } from './product.model';

@Injectable({ providedIn: 'root' })
export class ProductService implements OnDestroy {
  private state = new BehaviorSubject<ProductListState>({
    products: [], loading: false, offline: !navigator.onLine, hasCache: false,
  });
  readonly state$ = this.state.asObservable();
  private rerun = false;
  private lastSync = 0;
  private retryTimer = window.setInterval(() => {
    if (this.current.offline && navigator.onLine && !document.hidden) this.refresh();
  }, 5000);
  private reconnect = () => this.refresh(true);
  private disconnect = () => this.state.next({ ...this.current, offline: true });

  constructor(private http: HttpClient, private cache: ProductCacheService) {
    window.addEventListener('online', this.reconnect);
    window.addEventListener('offline', this.disconnect);
  }

  get current(): ProductListState {
    return this.state.value;
  }

  refresh(force = false): void {
    if (this.current.loading) {
      this.rerun ||= force;
      return;
    }
    if (!force && !this.current.offline && Date.now() - this.lastSync < 750) return;

    this.state.next({ ...this.current, loading: true });
    this.http.get<Product[]>(apiUrl + '/products.php').pipe(
      timeout(apiTimeout),
      switchMap(products => {
        if (!Array.isArray(products)) throw new Error('Invalid product response');
        return from(this.cache.replace(products)).pipe(
          map(() => ({ products, loading: false, offline: false, hasCache: true })),
          catchError(() => of({ products, loading: false, offline: false, hasCache: false })),
        );
      }),
      catchError(() => from(this.readCache())),
    ).subscribe(state => {
      if (!state.offline) this.lastSync = Date.now();
      this.state.next(state);
      if (this.rerun) {
        this.rerun = false;
        this.refresh(true);
      }
    });
  }

  private async readCache(): Promise<ProductListState> {
    const products = await this.cache.read().catch(() => null);
    return {
      products: products ?? this.current.products,
      loading: false,
      offline: true,
      hasCache: products !== null,
    };
  }

  getProductById(id: number): Product | null {
    return this.current.products.find(product => product.id === id) ?? null;
  }

  searchProducts(searchText: string): Product[] {
    const query = searchText.trim().toLowerCase();
    return this.current.products.filter(product => product.name.toLowerCase().includes(query));
  }

  imageUrl(product: Product): string {
    return product.imageFile
      ? apiUrl + '/image.php?file=' + encodeURIComponent(product.imageFile)
      : product.imageUrl || 'assets/no-image.jpg';
  }

  saveProduct(product: ProductInput, id: number, version: number, photo = '', removePhoto = false): Observable<Product> {
    const body = new URLSearchParams();
    for (const [key, value] of Object.entries(product)) body.set(key, String(value));
    body.set('version', String(version));
    body.set('photoBase64', photo);
    body.set('removePhoto', String(removePhoto));
    const endpoint = apiUrl + '/products.php';
    const request = id
      ? this.http.put<Product>(endpoint + '?id=' + id, body.toString(), formOptions)
      : this.http.post<Product>(endpoint, body.toString(), formOptions);
    return request.pipe(timeout(apiTimeout), tap(() => this.refresh(true)));
  }

  deleteProduct(product: Product): Observable<{ id: number }> {
    const body = new URLSearchParams({ version: String(product.version) });
    return this.http.delete<{ id: number }>(apiUrl + '/products.php?id=' + product.id, {
      ...formOptions, body: body.toString(),
    }).pipe(timeout(apiTimeout), tap(() => this.refresh(true)));
  }

  ngOnDestroy(): void {
    window.clearInterval(this.retryTimer);
    window.removeEventListener('online', this.reconnect);
    window.removeEventListener('offline', this.disconnect);
  }
}
