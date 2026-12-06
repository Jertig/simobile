import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, AnimationController } from '@ionic/angular';
import { combineLatest, finalize } from 'rxjs';
import { apiMessage } from '../api';
import { ProductService } from '../product.service';
import { Product } from '../product.model';
import { CartService } from '../cart.service';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.page.html',
  styleUrls: ['./product-detail.page.scss'],
  standalone: false,
})
export class ProductDetailPage implements OnInit {
  product: Product | null = null;
  cartMessage = '';
  error = '';
  deleting = false;
  confirmingDelete = false;
  imageFailed = false;

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private alerts = inject(AlertController);
  private animationCtrl = inject(AnimationController);
  private changeDetector = inject(ChangeDetectorRef);
  readonly products = inject(ProductService);
  readonly cart = inject(CartService);
  private viewData = combineLatest([this.route.params, this.products.state$]).pipe(takeUntilDestroyed());

  ngOnInit(): void {
    this.viewData.subscribe(([params]) => {
      const product = this.products.getProductById(Number(params['id']));
      if (this.product?.imageFile !== product?.imageFile || this.product?.imageUrl !== product?.imageUrl) {
        this.imageFailed = false;
      }
      this.product = product;
      this.changeDetector.markForCheck();
    });
    this.products.refresh();
  }

  ionViewWillEnter(): void {
    this.cartMessage = '';
    this.error = '';
    this.imageFailed = false;
    this.products.refresh();
  }

  getImageUrl(): string {
    return this.product && !this.imageFailed ? this.products.imageUrl(this.product) : 'assets/no-image.jpg';
  }

  addToCart(): void {
    if (!this.product) return;
    if (this.cart.addProduct(this.product.id)) {
      this.cartMessage = this.product.name + ' ditambahkan ke keranjang.';
      this.animateProduct();
    } else {
      this.cartMessage = this.cart.pending ? 'Selesaikan checkout yang tertunda di keranjang.'
        : 'Produk tidak bisa ditambahkan karena stok tidak cukup atau keranjang penuh.';
    }
  }

  async confirmDelete(): Promise<void> {
    const product = this.product;
    if (!product || this.products.current.offline || this.deleting || this.confirmingDelete) return;

    this.confirmingDelete = true;
    try {
      const alert = await this.alerts.create({
        header: 'Hapus produk?',
        message: product.name,
        buttons: [
          { text: 'Batal', role: 'cancel' },
          { text: 'Hapus', role: 'destructive' },
        ],
      });
      await alert.present();
      if ((await alert.onDidDismiss()).role === 'destructive' && !this.products.current.offline) {
        this.deleteProduct(product);
      }
    } finally {
      this.confirmingDelete = false;
      this.changeDetector.markForCheck();
    }
  }

  private deleteProduct(product: Product): void {
    this.deleting = true;
    this.error = '';
    this.products.deleteProduct(product).pipe(finalize(() => {
      this.deleting = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: () => void this.router.navigateByUrl('/tabs/products'),
      error: error => {
        this.error = apiMessage(error);
        this.products.refresh(true);
      },
    });
  }

  animateProduct(): void {
    const element = document.querySelector('#product-image') as HTMLElement;
    if (!element) return;
    const animation = this.animationCtrl.create()
      .addElement(element)
      .duration(350)
      .iterations(1)
      .keyframes([
        { offset: 0, transform: 'scale(1)' },
        { offset: 0.5, transform: 'scale(1.08)' },
        { offset: 1, transform: 'scale(1)' },
      ]);
    void animation.play();
  }
}
