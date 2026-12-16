import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ProductService } from '../product.service';
import { ProductsPage } from './products.page';

describe('ProductsPage', () => {
  let component: ProductsPage;
  let fixture: ComponentFixture<ProductsPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [provideHttpClient()],
    });
    fixture = TestBed.createComponent(ProductsPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('filters the catalog by product name', () => {
    const service = TestBed.inject(ProductService);
    service.current.products.push({
      id: 1, name: 'Kopi Sachet', category: 'Minuman', purchasePrice: 1000, sellingPrice: 1500,
      stock: 5, imageUrl: '', imageFile: null, version: 1,
    });
    component.searchText = 'kopi';
    expect(component.getProducts().length).toBe(1);
    component.searchText = 'teh';
    expect(component.getProducts().length).toBe(0);
  });
});
