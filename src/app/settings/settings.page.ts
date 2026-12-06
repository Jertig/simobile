import { Component, OnInit } from '@angular/core';
import { ThemeService } from '../theme.service';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  standalone: false,
})
export class SettingsPage implements OnInit {
  darkMode = false;

  constructor(private theme: ThemeService) {}

  ngOnInit() {
    this.darkMode = document.documentElement.classList.contains('ion-palette-dark');
  }

  ionViewWillEnter() {
    this.darkMode = document.documentElement.classList.contains('ion-palette-dark');
  }

  changeTheme() {
    this.theme.setDarkMode(this.darkMode);
  }

}
