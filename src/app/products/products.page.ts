import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { ProductService } from '../product.service';

@Component({
  selector: 'app-products',
  templateUrl: './products.page.html',
  styleUrls: ['./products.page.scss'],
  standalone: false,
})
export class ProductsPage implements OnInit, OnDestroy {
  searchText = '';
  private subscription?: Subscription;

  constructor(public products: ProductService, private changeDetector: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.subscription = this.products.state$.subscribe(() => this.changeDetector.markForCheck());
    this.products.refresh();
  }

  ionViewWillEnter(): void {
    this.products.refresh();
  }

  getProducts() {
    return this.products.searchProducts(this.searchText);
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}
