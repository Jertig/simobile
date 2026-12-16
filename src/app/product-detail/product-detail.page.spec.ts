import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ProductDetailPage } from './product-detail.page';

describe('ProductDetailPage', () => {
  let component: ProductDetailPage;
  let fixture: ComponentFixture<ProductDetailPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [provideHttpClient()],
    });
    fixture = TestBed.createComponent(ProductDetailPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the default image when a product has no photo', () => {
    component.product = {
      id: 1, name: 'Susu', category: 'Minuman', purchasePrice: 5000, sellingPrice: 7000,
      stock: 4, imageUrl: '', imageFile: null, version: 1,
    };
    expect(component.getImageUrl()).toBe('assets/no-image.jpg');
  });
});
