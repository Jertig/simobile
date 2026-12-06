import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, finalize } from 'rxjs';
import { apiMessage } from '../api';
import { ProductService } from '../product.service';
import { TransactionService } from '../transaction.service';
import { DashboardSummary } from '../transaction.model';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: false,
})
export class DashboardPage implements OnInit, OnDestroy {
  summary: DashboardSummary | null = null;
  loading = false;
  error = '';
  private request?: Subscription;

  constructor(public products: ProductService, private transactions: TransactionService,
              private changeDetector: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadSummary();
  }

  ionViewWillEnter(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    if (this.loading) return;
    this.products.refresh();
    this.loading = true;
    this.error = '';
    this.request = this.transactions.summary().pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: summary => this.summary = summary,
      error: error => this.error = apiMessage(error),
    });
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }
}
