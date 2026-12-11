import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { IonicModule } from '@ionic/angular/lazy';
import { ProductPhotoComponent } from './product-photo.component';

@NgModule({
  imports: [CommonModule, IonicModule],
  declarations: [ProductPhotoComponent],
  exports: [ProductPhotoComponent],
})
export class ProductPhotoModule {}
