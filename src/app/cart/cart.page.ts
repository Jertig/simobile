import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { apiMessage } from '../api';
import { CartService } from '../cart.service';
import { ProductService } from '../product.service';
import { TransactionService } from '../transaction.service';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.page.html',
  styleUrls: ['./cart.page.scss'],
  standalone: false,
})
export class CartPage implements OnInit {
  message = '';
  error = '';
  transactionId = 0;
  readonly cart = inject(CartService);
  readonly products = inject(ProductService);
  private transactions = inject(TransactionService);
  private changeDetector = inject(ChangeDetectorRef);
  private catalog = this.products.state$.pipe(takeUntilDestroyed());

  ngOnInit(): void {
    this.catalog.subscribe(state => {
      if (!state.offline && !state.loading && !this.cart.pending && this.cart.refreshPrices()) {
        this.message = 'Harga keranjang diperbarui. Periksa total sebelum checkout.';
      }
      this.changeDetector.markForCheck();
    });
    this.products.refresh();
  }

  ionViewWillEnter(): void {
    if (!this.cart.checkingOut) {
      this.message = '';
      this.error = '';
      this.transactionId = 0;
    }
    this.products.refresh(true);
  }

  confirmTransaction(): void {
    if (this.cart.checkingOut || !this.cart.items.length || this.products.current.offline) return;
    this.transactionId = 0;
    this.message = '';
    this.error = '';
    const request = this.cart.beginCheckout();
    this.cart.checkingOut = true;
    this.transactions.confirmTransaction(request.key, request.items).pipe(finalize(() => {
      this.cart.checkingOut = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: transaction => {
        this.cart.clearCart();
        this.transactionId = transaction.id;
        this.message = 'Transaksi ' + transaction.id + ' berhasil disimpan. Total Rp ' + transaction.total + '.';
        this.products.refresh(true);
      },
      error: error => {
        if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
          this.cart.releaseCheckout();
        }
        this.error = apiMessage(error);
        this.products.refresh(true);
      },
    });
  }

  getItems() {
    return this.cart.items;
  }

  getTotal(): number {
    return this.cart.getTotal();
  }

  removeProduct(id: number): void {
    this.cart.removeProduct(id);
  }

  canIncrease(id: number, quantity: number): boolean {
    const product = this.products.getProductById(id);
    return !this.cart.pending && !this.cart.checkingOut && !!product && quantity < product.stock;
  }
}
