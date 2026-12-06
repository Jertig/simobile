import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { apiProviders, http, seedProducts, transaction, transactionsEndpoint } from '../testing';
import { TransactionDetailPage } from './transaction-detail.page';

describe('TransactionDetailPage', () => {
  let fixture: ComponentFixture<TransactionDetailPage>;
  const url = transactionsEndpoint + '?id=2';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [...apiProviders(), { provide: ActivatedRoute, useValue: { params: of({ id: '2' }) } }],
    });
    fixture = TestBed.createComponent(TransactionDetailPage);
    fixture.detectChanges();
  });

  afterEach(() => http().verify());

  it('shows customer, historical product and subtotal from the requested transaction', () => {
    http().expectOne(url).flush(transaction(2, seedProducts[1], 2));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Transaksi 2');
    expect(fixture.nativeElement.textContent).toContain('Pelanggan umum');
    expect(fixture.nativeElement.textContent).toContain('Gula Pasir 1 kg');
    expect(fixture.nativeElement.textContent).toContain('Subtotal: Rp 36000');
  });

  it('shows a clear not-found response', () => {
    http().expectOne(url).flush({ message: 'Transaksi tidak ditemukan.' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Transaksi tidak ditemukan.');
  });
});
