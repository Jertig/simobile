import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, finalize } from 'rxjs';
import { apiMessage } from '../api';
import { TransactionService } from '../transaction.service';
import { TransactionSummary } from '../transaction.model';

@Component({
  selector: 'app-transactions',
  templateUrl: './transactions.page.html',
  styleUrls: ['./transactions.page.scss'],
  standalone: false,
})
export class TransactionsPage implements OnInit, OnDestroy {
  transactions: TransactionSummary[] = [];
  loading = false;
  error = '';
  private request?: Subscription;

  constructor(private transactionService: TransactionService, private changeDetector: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadTransactions();
  }

  ionViewWillEnter(): void {
    this.loadTransactions();
  }

  loadTransactions(): void {
    if (this.loading) return;
    this.loading = true;
    this.error = '';
    this.request = this.transactionService.list().pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: transactions => this.transactions = transactions,
      error: error => this.error = apiMessage(error),
    });
  }

  getDateText(date: string): string {
    return this.transactionService.getDateText(date);
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }
}
