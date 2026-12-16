import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { TransactionService } from '../transaction.service';
import { TransactionDetailPage } from './transaction-detail.page';

describe('TransactionDetailPage', () => {
  let component: TransactionDetailPage;
  let fixture: ComponentFixture<TransactionDetailPage>;

  beforeEach(() => {
    const transaction = {
      id: 2, date: '2026-12-06T09:00:00Z', total: 14000, customer: { name: 'Pelanggan umum' },
      items: [{
        product: { id: 1, name: 'Susu', category: 'Minuman' },
        quantity: 2, price: 7000, subtotal: 14000,
      }],
    };
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [
        { provide: ActivatedRoute, useValue: { params: of({ id: '2' }) } },
        { provide: TransactionService, useValue: {
          detail: () => of(transaction),
          getDateText: () => '6/12/2026',
        } },
      ],
    });
    fixture = TestBed.createComponent(TransactionDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the customer, product and subtotal', () => {
    expect(component.transactionId).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Pelanggan umum');
    expect(fixture.nativeElement.textContent).toContain('Susu');
    expect(fixture.nativeElement.textContent).toContain('Subtotal: Rp 14000');
  });
});
