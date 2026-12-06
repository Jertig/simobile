import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { apiUrl } from '../api';
import { apiProviders, flushCatalog, http, productsEndpoint } from '../testing';
import { DashboardPage } from './dashboard.page';

describe('DashboardPage', () => {
  let fixture: ComponentFixture<DashboardPage>;
  const endpoint = apiUrl + '/dashboard.php';

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RouterModule.forRoot([])], providers: apiProviders() });
    fixture = TestBed.createComponent(DashboardPage);
  });

  afterEach(() => http().verify());

  it('shows loading and refreshes server statistics when the cached page reopens', async () => {
    fixture.detectChanges();
    expect(fixture.componentInstance.loading).toBe(true);
    http().expectOne(endpoint).flush({ productCount: 10, transactionCount: 0, salesTotal: 0, bestSellingProduct: 'Belum ada penjualan' });
    await flushCatalog();
    fixture.componentInstance.ionViewWillEnter();
    http().expectOne(endpoint).flush({ productCount: 10, transactionCount: 2, salesTotal: 86000, bestSellingProduct: 'Beras 5 kg' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('2 transaksi');
    expect(fixture.nativeElement.textContent).toContain('Beras 5 kg');
  });

  it('shows a request error without leaving a loading spinner', async () => {
    fixture.detectChanges();
    http().expectOne(endpoint).error(new ProgressEvent('error'));
    await flushCatalog();
    fixture.detectChanges();
    expect(fixture.componentInstance.loading).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Server tidak dapat dijangkau');
  });

  it('offers the offline fallback on startup when the catalog API is also unavailable', async () => {
    fixture.detectChanges();
    const offline = firstValueFrom(fixture.componentInstance.products.state$.pipe(
      filter(state => !state.loading && state.offline),
    ));
    http().expectOne(endpoint).error(new ProgressEvent('error'));
    http().expectOne(productsEndpoint).error(new ProgressEvent('error'));
    await offline;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="offline.html"]')).not.toBeNull();
  });
});
