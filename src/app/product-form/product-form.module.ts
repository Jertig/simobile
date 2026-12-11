import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { ProductFormPageRoutingModule } from './product-form-routing.module';

import { ProductFormPage } from './product-form.page';
import { ProductPhotoModule } from '../product-photo/product-photo.module';

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    ProductPhotoModule,
    ProductFormPageRoutingModule
  ],
  declarations: [ProductFormPage]
})
export class ProductFormPageModule {}
