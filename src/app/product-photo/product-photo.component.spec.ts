import { ComponentFixture, TestBed } from '@angular/core/testing';
import { apiTimeout } from '../api';
import { ProductPhotoComponent } from './product-photo.component';
import { ProductPhotoModule } from './product-photo.module';

describe('ProductPhotoComponent', () => {
  const photoUrl = '/image.php?file=first.png';
  let fixture: ComponentFixture<ProductPhotoComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ProductPhotoModule] });
    fixture = TestBed.createComponent(ProductPhotoComponent);
  });

  function display(src: string, productId = 1): void {
    fixture.componentRef.setInput('src', src);
    fixture.componentRef.setInput('productId', productId);
    fixture.detectChanges();
  }

  function image(): HTMLImageElement {
    return fixture.nativeElement.querySelector('img');
  }

  function sendPhotoEvent(type: 'load' | 'error'): void {
    image().dispatchEvent(new Event(type));
    fixture.detectChanges();
  }

  it('shows a spinner until the photo loads', () => {
    display(photoUrl);
    expect(fixture.nativeElement.querySelector('ion-spinner')).not.toBeNull();
    sendPhotoEvent('load');
    expect(fixture.nativeElement.querySelector('ion-spinner')).toBeNull();
    expect(image().getAttribute('src')).toBe(photoUrl);
  });

  it('guards the default image against a fallback loop', () => {
    display('assets/no-image.jpg');
    sendPhotoEvent('error');
    expect(image().getAttribute('src')).toBe('assets/no-image.jpg');
    expect(fixture.nativeElement.querySelector('ion-spinner, [role="alert"]')).toBeNull();
  });

  it('shows the error and placeholder and retries once per online event', () => {
    display(photoUrl);
    sendPhotoEvent('error');
    expect(image().getAttribute('src')).toBe('assets/no-image.jpg');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Foto produk gagal dimuat');
    sendPhotoEvent('error');
    expect(fixture.nativeElement.querySelector('ion-spinner')).toBeNull();
    window.dispatchEvent(new Event('online'));
    fixture.detectChanges();
    expect(image().getAttribute('src')).toBe(photoUrl);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    sendPhotoEvent('load');
    expect(fixture.nativeElement.querySelector('ion-spinner')).toBeNull();
  });

  it('ignores events from an old request after switching products', () => {
    display(photoUrl);
    const previousImage = image();
    display(photoUrl, 2);
    expect(image()).not.toBe(previousImage);
    previousImage.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    sendPhotoEvent('load');
    expect(fixture.nativeElement.querySelector('ion-spinner')).toBeNull();
  });

  it('ends loading after the timeout when the image never answers', () => {
    vi.useFakeTimers();
    try {
      display(photoUrl);
      vi.advanceTimersByTime(apiTimeout);
      fixture.detectChanges();
      expect(image().getAttribute('src')).toBe('assets/no-image.jpg');
      expect(fixture.nativeElement.querySelector('ion-spinner')).toBeNull();
      expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
