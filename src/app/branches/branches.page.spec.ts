import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { BranchesPage, LEAFLET } from './branches.page';

const leaflet = (() => {
  const markers: { popup?: HTMLElement; openPopup: ReturnType<typeof vi.fn> }[] = [];
  const tileEvent = { error: () => {} };
  const map = { setView: vi.fn().mockReturnThis(), invalidateSize: vi.fn(), fitBounds: vi.fn(), panTo: vi.fn(), remove: vi.fn() };
  return { markers, tileEvent, map };
})();

const mapProvider = {
  map: () => leaflet.map,
  tileLayer: () => ({
    on: (_event: string, callback: () => void) => {
      leaflet.tileEvent.error = callback;
      return { addTo: () => undefined };
    },
  }),
  marker: (coordinates: [number, number]) => {
    const marker = {
      popup: undefined as HTMLElement | undefined,
      addTo: () => marker,
      bindPopup: (popup: HTMLElement) => { marker.popup = popup; return marker; },
      getLatLng: () => coordinates,
      openPopup: vi.fn(),
    };
    leaflet.markers.push(marker);
    return marker;
  },
  divIcon: () => ({}),
  latLngBounds: (coordinates: [number, number][]) => coordinates,
};

describe('BranchesPage', () => {
  let fixture: ComponentFixture<BranchesPage>;

  beforeEach(() => {
    leaflet.markers.length = 0;
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [{ provide: LEAFLET, useValue: mapProvider }],
    });
    fixture = TestBed.createComponent(BranchesPage);
    fixture.detectChanges();
    fixture.componentInstance.ionViewDidEnter();
  });

  it('sets up both marker popups and opens the selected branch', () => {
    expect(leaflet.markers).toHaveLength(2);
    fixture.componentInstance.branches.forEach((branch, index) => {
      const marker = leaflet.markers[index];
      expect(marker.popup?.textContent).toContain(branch.name);
      expect(marker.popup?.textContent).toContain(branch.address);
      expect(marker.popup?.textContent).toContain(branch.hours);
      fixture.componentInstance.showBranch(index);
      expect(marker.openPopup).toHaveBeenCalled();
    });
    fixture.componentInstance.ionViewDidEnter();
    expect(leaflet.markers).toHaveLength(2);
  });

  it('keeps branch details visible after a tile failure', () => {
    leaflet.tileEvent.error();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Peta dasar tidak dapat dimuat');
    expect(fixture.nativeElement.textContent).toContain('Makmur Jaya Rungkut');
    expect(fixture.nativeElement.textContent).toContain('Makmur Jaya Tenggilis');
  });
});
