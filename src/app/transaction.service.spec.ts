import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from './api';
import { TransactionService } from './transaction.service';
import { apiProviders, http, transaction, transactionsEndpoint } from './testing';

describe('TransactionService', () => {
  let service: TransactionService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: apiProviders() });
    service = TestBed.inject(TransactionService);
  });

  afterEach(() => http().verify());

  it('loads an empty Jakarta-day summary from the API', async () => {
    const response = { productCount: 10, transactionCount: 0, salesTotal: 0, bestSellingProduct: 'Belum ada penjualan' };
    const result = firstValueFrom(service.summary());
    http().expectOne(apiUrl + '/dashboard.php').flush(response);
    expect(await result).toEqual(response);
  });

  it('loads data with a nested customer and product snapshot', async () => {
    const result = firstValueFrom(service.detail(1));
    const expected = transaction();
    http().expectOne(transactionsEndpoint + '?id=1').flush(expected);
    expect(await result).toEqual(expected);
    expect((await result).items[0].product.name).toBe('Beras 5 kg');
  });

  it('submits a unique request key and expected prices as decimal strings', async () => {
    const items = [{ productId: 1, quantity: 2, expectedPrice: '68000.00' }];
    const result = firstValueFrom(service.confirmTransaction('test-key', items));
    const request = http().expectOne({ method: 'POST', url: transactionsEndpoint });
    const body = new URLSearchParams(request.request.body);
    expect(body.get('requestKey')).toBe('test-key');
    expect(JSON.parse(body.get('items')!)).toEqual(items);
    request.flush(transaction(1, undefined, 2));
    expect((await result).total).toBe(136000);
  });

  it('forwards an insufficient-stock API error', async () => {
    const result = firstValueFrom(service.confirmTransaction('test-key', []));
    const assertion = expect(result).rejects.toMatchObject({ status: 409 });
    http().expectOne(transactionsEndpoint).flush({ message: 'Stok tidak cukup.' }, { status: 409, statusText: 'Conflict' });
    await assertion;
  });

  it('shows the date and time using the store timezone', () => {
    expect(service.getDateText('2026-12-05T18:00:00Z')).toContain('6/12/2026');
  });
});
