import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { ProductService } from '../product.service';
import { TransactionService } from '../transaction.service';
import { DashboardPage } from './dashboard.page';

describe('DashboardPage', () => {
  let component: DashboardPage;
  let fixture: ComponentFixture<DashboardPage>;

  beforeEach(() => {
    const summary = {
      productCount: 10, transactionCount: 2, salesTotal: 14000, bestSellingProduct: 'Susu',
    };
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [
        { provide: ProductService, useValue: { refresh: () => {} } },
        { provide: TransactionService, useValue: { summary: () => of(summary) } },
      ],
    });
    fixture = TestBed.createComponent(DashboardPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the sales total and best-selling product', () => {
    expect(fixture.nativeElement.textContent).toContain('14000');
    expect(fixture.nativeElement.textContent).toContain('Susu');
  });
});
