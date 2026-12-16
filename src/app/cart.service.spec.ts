import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { ProductService } from './product.service';

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    localStorage.removeItem('simobile.cart');
    const products = [
      { id: 1, name: 'Susu', sellingPrice: 7000, stock: 2 },
      { id: 2, name: 'Kopi', sellingPrice: 1500, stock: 0 },
    ];
    TestBed.configureTestingModule({
      providers: [{ provide: ProductService, useValue: {
        getProductById: (id: number) => products.find(product => product.id === id),
      } }],
    });
    service = TestBed.inject(CartService);
  });

  afterEach(() => localStorage.removeItem('simobile.cart'));

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('increases the quantity and total when adding the same product twice', () => {
    service.addProduct(1);
    service.addProduct(1);
    expect(service.items.length).toBe(1);
    expect(service.items[0].quantity).toBe(2);
    expect(service.getTotal()).toBe(14000);
  });

  it('rejects out-of-stock and unknown products', () => {
    expect(service.addProduct(2)).toBe(false);
    expect(service.addProduct(999)).toBe(false);
    expect(service.items.length).toBe(0);
  });

  it('removes an item from the cart', () => {
    service.addProduct(1);
    service.removeProduct(1);
    expect(service.getTotal()).toBe(0);
  });
});
