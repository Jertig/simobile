import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { CartPage } from './cart.page';

describe('CartPage', () => {
  let component: CartPage;
  let fixture: ComponentFixture<CartPage>;

  beforeEach(() => {
    localStorage.removeItem('simobile.cart');
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [provideHttpClient()],
    });
    fixture = TestBed.createComponent(CartPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('calculates the total for the items in the cart', () => {
    component.cart.items = [{ productId: 1, name: 'Susu', quantity: 2, price: 7000 }];
    expect(component.getItems().length).toBe(1);
    expect(component.getTotal()).toBe(14000);
  });
});
