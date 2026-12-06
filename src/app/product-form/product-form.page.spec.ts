import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { BehaviorSubject } from 'rxjs';
import { apiProviders, flushCatalog, http, productsEndpoint, seedProducts } from '../testing';
import { PRODUCT_CAMERA, ProductFormPage } from './product-form.page';

describe('ProductFormPage', () => {
  let fixture: ComponentFixture<ProductFormPage>;
  let component: ProductFormPage;
  let params: BehaviorSubject<{ id?: string }>;
  let camera: { getPhoto: ReturnType<typeof vi.fn>; checkPermissions: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    params = new BehaviorSubject<{ id?: string }>({});
    camera = { getPhoto: vi.fn(), checkPermissions: vi.fn() };
    TestBed.configureTestingModule({ imports: [RouterModule.forRoot([])],
      providers: [...apiProviders(), { provide: ActivatedRoute, useValue: { params } },
        { provide: PRODUCT_CAMERA, useValue: camera }] });
    fixture = TestBed.createComponent(ProductFormPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await flushCatalog();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    http().verify();
  });

  function validForm() {
    component.form.setValue({ name: 'Susu', category: 'Minuman', purchasePrice: '5000',
      sellingPrice: '7000', stock: 4, imageUrl: '' });
  }

  async function respondToCreate(id: number) {
    const request = http().expectOne({ method: 'POST', url: productsEndpoint });
    const body = new URLSearchParams(request.request.body);
    expect(body.get('purchasePrice')).toBe('5000');
    expect(body.get('sellingPrice')).toBe('7000');
    request.flush({ ...seedProducts[0], id, name: body.get('name'), stock: 4 });
    await flushCatalog();
    return body;
  }

  it('saves a valid product and uses its returned ID to prevent another create', async () => {
    validForm();
    component.saveProduct();
    await respondToCreate(11);
    expect(component.savedId).toBe(11);
    component.saveProduct();
    const update = http().expectOne({ method: 'PUT', url: productsEndpoint + '?id=11' });
    update.flush({ ...seedProducts[0], id: 11, name: 'Susu', version: 2 });
    await flushCatalog();
  });

  const invalidFields = [
    ['name', ''], ['name', '   '], ['purchasePrice', '0'], ['purchasePrice', '-1'], ['purchasePrice', 'huruf'],
    ['sellingPrice', '0'], ['sellingPrice', '-1'], ['sellingPrice', 'huruf'], ['stock', -1], ['stock', 1.5],
  ] as const;

  for (const [field, value] of invalidFields) {
    it('rejects invalid ' + field + ' ' + value + ' while preserving other fields', () => {
      validForm();
      component.form.patchValue({ [field]: value });
      component.saveProduct();
      expect(component.form.controls[field].invalid).toBe(true);
      expect(component.showError(field)).toBe(true);
      expect(component.form.value.category).toBe('Minuman');
      expect(component.form.value.imageUrl).toBe('');
    });
  }

  it('updates the requested product with current version and validated values', async () => {
    params.next({ id: '2' });
    expect(component.form.value.name).toBe('Gula Pasir 1 kg');
    component.form.patchValue({ name: 'Gula baru', stock: 0, sellingPrice: '20000' });
    component.saveProduct();
    const request = http().expectOne({ method: 'PUT', url: productsEndpoint + '?id=2' });
    const body = new URLSearchParams(request.request.body);
    expect(body.get('name')).toBe('Gula baru');
    expect(body.get('stock')).toBe('0');
    expect(body.get('sellingPrice')).toBe('20000');
    expect(body.get('version')).toBe('1');
    request.flush({ ...seedProducts[1], name: 'Gula baru', stock: 0, sellingPrice: 20000, version: 2 });
    await flushCatalog();
  });

  it('starts a new product when the cached add page reopens', async () => {
    validForm();
    component.saveProduct();
    await respondToCreate(11);
    component.ionViewWillEnter();
    await flushCatalog();
    expect(component.savedId).toBe(0);
    expect(component.form.value.name).toBe('');
    validForm();
    component.form.patchValue({ name: 'Susu kedua' });
    component.saveProduct();
    expect((await respondToCreate(12)).get('name')).toBe('Susu kedua');
  });

  it('does not save an unknown product ID', () => {
    params.next({ id: '999' });
    validForm();
    component.saveProduct();
    expect(component.missingProduct).toBe(true);
    http().expectNone({ method: 'POST', url: productsEndpoint });
  });

  it('shows field errors through submit and keeps valid text in the rendered form', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('ion-input[formControlName="category"]');
    input.value = 'Minuman';
    input.dispatchEvent(new CustomEvent('ionInput'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nama produk wajib diisi');
    expect(input.value).toBe('Minuman');
  });

  it('previews an actual Camera API result and submits its Base64 payload', async () => {
    vi.spyOn(Capacitor, 'isPluginAvailable').mockReturnValue(true);
    camera.getPhoto.mockResolvedValue({ format: 'jpeg', base64String: 'YWJj', saved: false });
    await component.takePhoto();
    expect(camera.getPhoto).toHaveBeenCalledWith(expect.objectContaining({ source: CameraSource.Camera, resultType: CameraResultType.Base64 }));
    expect(component.imagePreview).toBe('data:image/jpeg;base64,YWJj');
    validForm();
    component.saveProduct();
    expect((await respondToCreate(11)).get('photoBase64')).toBe('YWJj');
  });

  it('handles denied native permissions without opening the camera', async () => {
    vi.spyOn(Capacitor, 'isPluginAvailable').mockReturnValue(true);
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    camera.checkPermissions.mockResolvedValue({ camera: 'denied', photos: 'denied' });
    await component.takePhoto();
    expect(camera.getPhoto).not.toHaveBeenCalled();
    expect(component.cameraMessage).toContain('Izin kamera ditolak');
    expect(component.capturing).toBe(false);
  });

  it('handles cancellation without overwriting the current preview', async () => {
    vi.spyOn(Capacitor, 'isPluginAvailable').mockReturnValue(true);
    camera.getPhoto.mockRejectedValue(new Error('User cancelled photos app'));
    component.form.controls.imageUrl.setValue('https://example.com/product.png');
    await component.takePhoto();
    expect(component.imagePreview).toBe('https://example.com/product.png');
    expect(component.cameraMessage).toContain('dibatalkan');
  });
});
