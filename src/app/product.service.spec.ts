import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { filter, firstValueFrom } from 'rxjs';
import { ProductService } from './product.service';
import { ProductCacheService } from './product-cache.service';
import { apiProviders, flushCatalog, http, productsEndpoint, seedProducts } from './testing';

describe('ProductService', () => {
  let service: ProductService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: apiProviders() });
    service = TestBed.inject(ProductService);
  });

  afterEach(() => http().verify());

  it('loads typed products from the API, including different stocks and categories', async () => {
    expect(service.current.products).toEqual([]);
    service.refresh();
    await flushCatalog();
    expect(service.current.products).toEqual(seedProducts);
    expect(service.getProductById(1)?.name).toBe('Beras 5 kg');
    expect(service.getProductById(999)).toBeNull();
  });

  it('filters case-insensitively without changing the server catalog', async () => {
    service.refresh();
    await flushCatalog();
    expect(service.searchProducts('  kopi ')[0].name).toBe('Kopi Sachet');
    expect(service.searchProducts('tidak ditemukan')).toEqual([]);
    expect(service.searchProducts('')).toEqual(seedProducts);
  });

  it('returns an empty cache state after an actual HTTP failure', async () => {
    service.refresh();
    const offline = firstValueFrom(service.state$.pipe(filter(state => !state.loading && state.offline)));
    http().expectOne(productsEndpoint).error(new ProgressEvent('error'));
    expect(await offline).toEqual({ products: [], loading: false, offline: true, hasCache: false });
  });

  it('uses cached products on failure and refreshes automatically on reconnection', async () => {
    service.refresh();
    await flushCatalog();
    service.refresh(true);
    const offline = firstValueFrom(service.state$.pipe(filter(state => !state.loading && state.offline)));
    http().expectOne(productsEndpoint).error(new ProgressEvent('error'));
    expect((await offline).offline).toBe(true);
    expect(service.current.products).toEqual(seedProducts);

    window.dispatchEvent(new Event('online'));
    await flushCatalog([{ ...seedProducts[0], stock: 12 }]);
    expect(service.current.offline).toBe(false);
    expect(service.getProductById(1)?.stock).toBe(12);
  });

  it('uses the current row version when deleting a product', async () => {
    const result = firstValueFrom(service.deleteProduct({ ...seedProducts[0], version: 7 }));
    const request = http().expectOne({ method: 'DELETE', url: productsEndpoint + '?id=1' });
    expect(new URLSearchParams(request.request.body).get('version')).toBe('7');
    request.flush({ id: 1 });
    expect(await result).toEqual({ id: 1 });
    await flushCatalog(seedProducts.slice(1));
    expect(service.getProductById(1)).toBeNull();
  });

  it('loads the last successful catalog into a new service when the API is offline', async () => {
    service.refresh();
    await flushCatalog();
    const restored = new ProductService(TestBed.inject(HttpClient), TestBed.inject(ProductCacheService));
    try {
      expect(restored.current.products).toEqual([]);
      restored.refresh();
      const offline = firstValueFrom(restored.state$.pipe(filter(state => !state.loading && state.offline)));
      http().expectOne(productsEndpoint).error(new ProgressEvent('error'));
      expect((await offline).products).toEqual(seedProducts);
      expect(restored.current.hasCache).toBe(true);
    } finally {
      restored.ngOnDestroy();
    }
  });
});
