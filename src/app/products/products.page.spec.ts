import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { ProductsPage } from './products.page';
import { ProductService } from '../product.service';
import { apiProviders, flushCatalog, http } from '../testing';

describe('ProductsPage', () => {
  let component: ProductsPage;
  let fixture: ComponentFixture<ProductsPage>;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: apiProviders(),
    });
    fixture = TestBed.createComponent(ProductsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await flushCatalog();
    fixture.detectChanges();
  });

  afterEach(() => http().verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the products from Product Service', () => {
    const service = TestBed.inject(ProductService);
    expect(component.products).toBe(service);
    expect(component.getProducts().length).toBeGreaterThanOrEqual(10);
  });

  it('updates the list when the search text changes and restores it when cleared', async () => {
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('ion-input');
    input.value = 'Kopi';
    input.dispatchEvent(new CustomEvent('ionInput'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(component.searchText).toBe('Kopi');
    expect(fixture.nativeElement.querySelectorAll('ion-list ion-item').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Kopi Sachet');

    input.value = 'tidak ada';
    input.dispatchEvent(new CustomEvent('ionInput'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('ion-list ion-item').length).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('Produk tidak ditemukan.');

    input.value = '';
    input.dispatchEvent(new CustomEvent('ionInput'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('ion-list ion-item').length).toBe(10);
  });
});
