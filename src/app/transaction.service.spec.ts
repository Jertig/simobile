import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { TransactionService } from './transaction.service';

describe('TransactionService', () => {
  let service: TransactionService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(TransactionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('shows the date in the store timezone', () => {
    expect(service.getDateText('2026-12-05T18:00:00Z')).toContain('6/12/2026');
  });
});
