import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { apiProviders, flushCatalog, http, seedProducts, transaction, transactionsEndpoint } from '../testing';
import { CartPage } from './cart.page';

describe('CartPage', () => {
  let component: CartPage;
  let fixture: ComponentFixture<CartPage>;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [RouterModule.forRoot([])], providers: apiProviders() });
    fixture = TestBed.createComponent(CartPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await flushCatalog();
  });

  afterEach(() => http().verify());

  function confirmButton(): HTMLElement & { disabled: boolean } {
    return fixture.nativeElement.querySelector('ion-button[expand="block"]');
  }

  it('clears the cart only after a single successful response', async () => {
    component.cart.addProduct(2);
    fixture.detectChanges();
    confirmButton().click();
    component.confirmTransaction();
    const request = http().expectOne({ method: 'POST', url: transactionsEndpoint });
    expect(component.getTotal()).toBe(18000);
    request.flush(transaction(1, seedProducts[1]));
    await flushCatalog();
    fixture.detectChanges();
    expect(component.message).toContain('berhasil disimpan');
    expect(component.getTotal()).toBe(0);
    expect(confirmButton().disabled).toBe(true);
  });

  it('shows quantities and totals and removes a row through its button', () => {
    component.cart.addProduct(1);
    component.cart.addProduct(1);
    component.cart.addProduct(2);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('154000');
    expect(fixture.nativeElement.textContent).toContain('Beras 5 kg');
    fixture.nativeElement.querySelector('ion-item ion-button[color="danger"]').click();
    fixture.detectChanges();
    expect(component.getItems().length).toBe(1);
    expect(component.getTotal()).toBe(18000);
  });

  it('preserves the cart and request key after a network error, then retries', async () => {
    component.cart.addProduct(1);
    component.confirmTransaction();
    const first = http().expectOne(transactionsEndpoint);
    first.error(new ProgressEvent('error'));
    expect(component.getTotal()).toBe(68000);
    expect(component.error).toContain('Server tidak dapat dijangkau');
    await flushCatalog();
    component.confirmTransaction();
    const retry = http().expectOne(transactionsEndpoint);
    expect(retry.request.body).toBe(first.request.body);
    retry.flush(transaction(), { status: 200, statusText: 'OK' });
    await flushCatalog();
    expect(component.getItems()).toEqual([]);
  });

  it('accepts two separate checkout requests when a cached cart is reopened', async () => {
    component.cart.addProduct(1);
    component.confirmTransaction();
    const first = http().expectOne(transactionsEndpoint);
    first.flush(transaction());
    await flushCatalog();
    component.cart.addProduct(2);
    component.cart.addProduct(2);
    component.ionViewWillEnter();
    await flushCatalog();
    component.confirmTransaction();
    const second = http().expectOne(transactionsEndpoint);
    expect(new URLSearchParams(second.request.body).get('requestKey')).not.toBe(new URLSearchParams(first.request.body).get('requestKey'));
    expect(component.getTotal()).toBe(36000);
    second.flush(transaction(2, seedProducts[1], 2));
    await flushCatalog();
    expect(component.transactionId).toBe(2);
  });
});
