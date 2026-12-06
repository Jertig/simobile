import { Injectable } from '@angular/core';
import { readStorage, writeStorage } from './storage';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private key = 'simobile.darkMode';

  restore(): void {
    document.documentElement.classList.toggle('ion-palette-dark', readStorage(this.key) === true);
  }

  setDarkMode(dark: boolean): void {
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    writeStorage(this.key, dark);
  }
}
