import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProductPhotoModule } from './product-photo.module';
import { ProductPhotoComponent } from './product-photo.component';

describe('ProductPhotoComponent', () => {
  let component: ProductPhotoComponent;
  let fixture: ComponentFixture<ProductPhotoComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ProductPhotoModule] });
    fixture = TestBed.createComponent(ProductPhotoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the default image when no photo is provided', () => {
    const image = fixture.nativeElement.querySelector('img');
    expect(image.getAttribute('src')).toBe('assets/no-image.jpg');
  });
});
