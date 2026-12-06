import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, RouterLink, RouterModule } from '@angular/router';
import { apiProviders, http, transaction, transactionsEndpoint } from '../testing';
import { TransactionsPage } from './transactions.page';

describe('TransactionsPage', () => {
  let fixture: ComponentFixture<TransactionsPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RouterModule.forRoot([])], providers: apiProviders() });
    fixture = TestBed.createComponent(TransactionsPage);
    fixture.detectChanges();
  });

  afterEach(() => http().verify());

  it('renders an empty history and replaces it when the page reopens', () => {
    http().expectOne(transactionsEndpoint).flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Belum ada transaksi.');
    fixture.componentInstance.ionViewWillEnter();
    http().expectOne(transactionsEndpoint).flush([transaction(2), transaction(1)]);
    fixture.detectChanges();
    const rows = fixture.debugElement.queryAll(By.directive(RouterLink));
    expect(rows.length).toBe(2);
    const link = rows[0].injector.get(RouterLink);
    expect(TestBed.inject(Router).serializeUrl(link.urlTree!)).toBe('/transaction-detail/2');
  });

  it('shows an HTTP error rather than presenting failed history as empty', () => {
    http().expectOne(transactionsEndpoint).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Server tidak dapat dijangkau');
    expect(fixture.componentInstance.loading).toBe(false);
  });
});
