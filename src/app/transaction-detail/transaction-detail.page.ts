import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Subscription, finalize } from 'rxjs';
import { apiMessage } from '../api';
import { TransactionService } from '../transaction.service';
import { TransactionDetail } from '../transaction.model';

@Component({
  selector: 'app-transaction-detail',
  templateUrl: './transaction-detail.page.html',
  styleUrls: ['./transaction-detail.page.scss'],
  standalone: false,
})
export class TransactionDetailPage implements OnInit, OnDestroy {
  transaction: TransactionDetail | null = null;
  transactionId = 0;
  loading = false;
  error = '';
  private route = inject(ActivatedRoute).params.pipe(takeUntilDestroyed());
  private transactions = inject(TransactionService);
  private changeDetector = inject(ChangeDetectorRef);
  private request?: Subscription;

  ngOnInit(): void {
    this.route.subscribe(params => {
      this.transactionId = Number(params['id']);
      this.request?.unsubscribe();
      this.transaction = null;
      this.loadTransaction();
    });
  }

  ionViewWillEnter(): void {
    this.loadTransaction();
  }

  loadTransaction(): void {
    if (this.loading || !Number.isInteger(this.transactionId) || this.transactionId <= 0) return;
    this.loading = true;
    this.error = '';
    this.request = this.transactions.detail(this.transactionId).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: transaction => this.transaction = transaction,
      error: error => this.error = apiMessage(error),
    });
  }

  getDateText(date: string): string {
    return this.transactions.getDateText(date);
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }
}
