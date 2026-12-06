import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { environment } from '../environments/environment';

export const apiUrl = environment.apiBaseUrl;
export const apiTimeout = 8000;
export const formOptions = {
  headers: new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' }),
};

export function apiMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (typeof error.error?.message === 'string') return error.error.message;
    if (error.status >= 400 && error.status < 500) return 'Permintaan ditolak oleh server.';
  }
  return 'Server tidak dapat dijangkau. Coba lagi.';
}
