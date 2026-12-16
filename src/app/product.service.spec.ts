import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(ProductService);
    service.current.products.push({
      id: 1, name: 'Kopi Sachet', category: 'Minuman', purchasePrice: 1000, sellingPrice: 1500,
      stock: 5, imageUrl: '', imageFile: null, version: 1,
    });
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('finds a product by ID and returns null for an unknown ID', () => {
    expect(service.getProductById(1)?.name).toBe('Kopi Sachet');
    expect(service.getProductById(999)).toBeNull();
  });

  it('searches by name without changing the catalog', () => {
    expect(service.searchProducts('  kopi ')[0].name).toBe('Kopi Sachet');
    expect(service.searchProducts('teh')).toEqual([]);
    expect(service.searchProducts('').length).toBe(1);
  });
});
