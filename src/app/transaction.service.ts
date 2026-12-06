import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { timeout } from 'rxjs';
import { apiTimeout, apiUrl, formOptions } from './api';
import { CheckoutItem, DashboardSummary, TransactionDetail, TransactionSummary } from './transaction.model';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private endpoint = apiUrl + '/transactions.php';

  constructor(private http: HttpClient) {}

  list() {
    return this.http.get<TransactionSummary[]>(this.endpoint).pipe(timeout(apiTimeout));
  }

  detail(id: number) {
    return this.http.get<TransactionDetail>(this.endpoint, { params: { id } }).pipe(timeout(apiTimeout));
  }

  summary() {
    return this.http.get<DashboardSummary>(apiUrl + '/dashboard.php').pipe(timeout(apiTimeout));
  }

  confirmTransaction(requestKey: string, items: CheckoutItem[]) {
    const body = new URLSearchParams({ requestKey, items: JSON.stringify(items) });
    return this.http.post<TransactionDetail>(this.endpoint, body.toString(), formOptions).pipe(timeout(apiTimeout));
  }

  getDateText(date: string): string {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta', day: 'numeric', month: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date(date));
  }
}
