import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { PRODUCT_CAMERA, ProductFormPage } from './product-form.page';

describe('ProductFormPage', () => {
  let component: ProductFormPage;
  let fixture: ComponentFixture<ProductFormPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [provideHttpClient(), { provide: PRODUCT_CAMERA, useValue: {} }],
    });
    fixture = TestBed.createComponent(ProductFormPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('accepts a product with valid prices and stock', () => {
    component.form.patchValue({
      name: 'Susu', purchasePrice: '5000', sellingPrice: '7000', stock: 4,
    });
    expect(component.form.valid).toBe(true);
  });

  it('requires a name, positive prices and non-negative stock', () => {
    component.form.patchValue({ name: ' ', purchasePrice: '0', sellingPrice: 'abc', stock: -1 });
    expect(component.form.controls.name.invalid).toBe(true);
    expect(component.form.controls.purchasePrice.invalid).toBe(true);
    expect(component.form.controls.sellingPrice.invalid).toBe(true);
    expect(component.form.controls.stock.invalid).toBe(true);
  });
});
