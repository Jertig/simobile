import { ChangeDetectorRef, Component, InjectionToken, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { combineLatest, finalize } from 'rxjs';
import { apiMessage } from '../api';
import { Product } from '../product.model';
import { ProductService } from '../product.service';

const requiredName = [Validators.required, Validators.maxLength(120), Validators.pattern(/\S/)];
const price = [Validators.required, Validators.pattern(/^\d{1,10}(\.\d{1,2})?$/), Validators.min(0.01)];
const stock = [Validators.required, Validators.pattern(/^\d+$/), Validators.min(0), Validators.max(1_000_000)];

export const PRODUCT_CAMERA = new InjectionToken<typeof Camera>('Product camera', {
  providedIn: 'root',
  factory: () => Camera,
});

@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.page.html',
  styleUrls: ['./product-form.page.scss'],
  standalone: false,
})
export class ProductFormPage implements OnInit {
  private builder = inject(FormBuilder).nonNullable;
  private route = inject(ActivatedRoute);
  private changeDetector = inject(ChangeDetectorRef);
  private camera = inject(PRODUCT_CAMERA);
  readonly products = inject(ProductService);
  readonly form = this.builder.group({
    name: ['', requiredName],
    category: ['', Validators.maxLength(80)],
    purchasePrice: ['', price],
    sellingPrice: ['', price],
    stock: [0, stock],
    imageUrl: ['', [Validators.maxLength(500), Validators.pattern(/^https?:\/\/\S+$/i)]],
  });
  private viewData = combineLatest([this.route.params, this.products.state$]).pipe(takeUntilDestroyed());
  private loadedProduct: Product | null = null;
  private photoBase64 = '';
  private removePhoto = false;
  productId = 0;
  savedId = 0;
  submitted = false;
  message = '';
  cameraMessage = '';
  error = '';
  missingProduct = false;
  saving = false;
  capturing = false;
  preview = '';
  imageFailed = false;

  ngOnInit(): void {
    this.viewData.subscribe(([params, state]) => {
      const id = params['id'] === undefined ? 0 : Number(params['id']);
      if (!Object.is(id, this.productId)) {
        this.productId = id;
        this.resetForm();
      }
      const formId = this.productId !== 0 ? this.productId : this.savedId;
      if (formId !== 0 && !this.loadedProduct && !state.loading) {
        this.loadedProduct = this.products.getProductById(formId);
        this.missingProduct = !this.loadedProduct;
        if (this.loadedProduct) this.fillForm(this.loadedProduct);
      }
      this.changeDetector.markForCheck();
    });
    this.products.refresh();
  }

  ionViewWillEnter(): void {
    this.resetForm();
    this.products.refresh(true);
  }

  resetForm(): void {
    this.form.reset();
    this.submitted = false;
    this.message = '';
    this.cameraMessage = '';
    this.error = '';
    this.savedId = 0;
    this.loadedProduct = null;
    this.missingProduct = false;
    this.photoBase64 = '';
    this.removePhoto = false;
    this.preview = '';
    this.imageFailed = false;
  }

  get hasProduct(): boolean {
    return !!this.loadedProduct;
  }

  reloadProduct(): void {
    this.loadedProduct = null;
    this.missingProduct = false;
    this.error = '';
    this.products.refresh(true);
  }

  private fillForm(product: Product): void {
    this.form.reset({
      name: product.name, category: product.category,
      purchasePrice: String(product.purchasePrice), sellingPrice: String(product.sellingPrice),
      stock: product.stock, imageUrl: product.imageUrl,
    });
  }

  get imagePreview(): string {
    if (this.imageFailed) return 'assets/no-image.jpg';
    if (this.preview) return this.preview;
    const product = this.loadedProduct;
    if (product?.imageFile && !this.removePhoto) return this.products.imageUrl(product);
    return this.form.controls.imageUrl.valid ? this.form.controls.imageUrl.value : '';
  }

  showError(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.dirty || control.touched || this.submitted);
  }

  async takePhoto(): Promise<void> {
    if (this.capturing || this.saving) return;
    this.capturing = true;
    this.cameraMessage = '';
    try {
      if (!Capacitor.isPluginAvailable('Camera')) {
        this.cameraMessage = 'Kamera tidak didukung pada perangkat ini.';
        return;
      }
      if (Capacitor.isNativePlatform()) {
        let permissions = await this.camera.checkPermissions();
        if (permissions.camera === 'prompt' || permissions.camera === 'prompt-with-rationale') {
          permissions = await this.camera.requestPermissions({ permissions: ['camera'] });
        }
        if (permissions.camera !== 'granted') {
          this.cameraMessage = 'Izin kamera ditolak. Aktifkan izin kamera di pengaturan perangkat.';
          return;
        }
      }
      const photo = await this.camera.getPhoto({
        source: CameraSource.Camera, resultType: CameraResultType.Base64, quality: 75,
        width: 1280, height: 1280, saveToGallery: false, webUseInput: false,
      });
      const format = photo.format.toLowerCase() === 'jpg' ? 'jpeg' : photo.format.toLowerCase();
      this.setPhoto(photo.base64String ?? '', 'image/' + format);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      if (/cancel|dismiss/i.test(reason)) this.cameraMessage = 'Pengambilan foto dibatalkan.';
      else if (/notallowed|denied|permission/i.test(reason)) this.cameraMessage = 'Izin kamera ditolak. Periksa pengaturan perangkat atau browser.';
      else this.cameraMessage = 'Kamera tidak dapat dibuka. Periksa kamera atau pilih file foto.';
    } finally {
      this.capturing = false;
      this.changeDetector.markForCheck();
    }
  }

  async selectPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || this.saving || this.capturing) return;
    input.value = '';
    this.cameraMessage = '';
    if (file.size > 3 * 1024 * 1024) {
      this.cameraMessage = 'Foto maksimal 3 MB.';
      return;
    }
    this.capturing = true;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      this.setPhoto(dataUrl.split(',')[1] ?? '', file.type);
    } catch {
      this.cameraMessage = 'File foto tidak dapat dibaca.';
    } finally {
      this.capturing = false;
      this.changeDetector.markForCheck();
    }
  }

  private setPhoto(base64: string, mime: string): void {
    if (!/^image\/(jpeg|png|webp)$/.test(mime) || !base64) {
      this.cameraMessage = 'Gunakan foto JPEG, PNG, atau WebP.';
    } else if (base64.length > 4_194_304) {
      this.cameraMessage = 'Foto maksimal 3 MB.';
    } else {
      this.imageFailed = false;
      this.photoBase64 = base64;
      this.preview = 'data:' + mime + ';base64,' + base64;
      this.removePhoto = false;
    }
  }

  clearPhoto(): void {
    this.photoBase64 = '';
    this.preview = '';
    this.imageFailed = false;
    this.removePhoto = true;
    this.form.controls.imageUrl.setValue('');
  }

  saveProduct(): void {
    this.submitted = true;
    if (this.form.invalid || this.missingProduct || this.saving || this.capturing || this.products.current.offline) return;
    const values = this.form.getRawValue();
    const existing = this.loadedProduct;
    this.saving = true;
    this.error = '';
    this.message = '';
    this.products.saveProduct({
      ...values, purchasePrice: Number(values.purchasePrice), sellingPrice: Number(values.sellingPrice),
      stock: Number(values.stock),
    }, existing?.id ?? 0, existing?.version ?? 0, this.photoBase64, this.removePhoto).pipe(finalize(() => {
      this.saving = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: product => {
        this.loadedProduct = product;
        this.savedId = product.id;
        this.photoBase64 = '';
        this.preview = '';
        this.removePhoto = false;
        this.message = 'Produk berhasil disimpan.';
      },
      error: error => {
        this.error = apiMessage(error);
        this.products.refresh(true);
      },
    });
  }
}
