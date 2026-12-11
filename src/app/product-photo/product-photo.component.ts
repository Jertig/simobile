import { ChangeDetectorRef, Component, HostListener, Input, OnChanges, OnDestroy, SimpleChanges, inject } from '@angular/core';
import { apiTimeout } from '../api';

@Component({
  selector: 'app-product-photo',
  templateUrl: './product-photo.component.html',
  styleUrls: ['./product-photo.component.scss'],
  standalone: false,
})
export class ProductPhotoComponent implements OnChanges, OnDestroy {
  @Input() src = '';
  @Input() alt = 'Foto produk';
  @Input() productId = 0;

  readonly fallback = 'assets/no-image.jpg';
  loading = false;
  imageFailed = false;
  photos: { url: string }[] = [];
  private timeoutId?: number;
  private changeDetector = inject(ChangeDetectorRef);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['src'] || changes['productId']) this.loadPhoto();
  }

  @HostListener('window:online')
  retryPhoto(): void {
    if (this.imageFailed) this.loadPhoto();
  }

  photoFinished(photo: { url: string }, failed: boolean): void {
    if (this.loading && photo === this.photos[0]) {
      this.finishLoading(failed);
    }
  }

  ngOnDestroy(): void {
    window.clearTimeout(this.timeoutId);
  }

  private loadPhoto(): void {
    window.clearTimeout(this.timeoutId);
    this.imageFailed = false;
    this.loading = !!this.src && this.src !== this.fallback;
    this.photos = this.loading ? [{ url: this.src }] : [];
    if (this.loading) {
      this.timeoutId = window.setTimeout(() => this.finishLoading(true), apiTimeout);
    }
  }

  private finishLoading(failed: boolean): void {
    window.clearTimeout(this.timeoutId);
    this.loading = false;
    this.imageFailed = failed;
    this.changeDetector.markForCheck();
  }
}
