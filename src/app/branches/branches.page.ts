import { ChangeDetectorRef, Component, ElementRef, InjectionToken, OnDestroy, ViewChild, inject } from '@angular/core';
import * as L from 'leaflet';

export const LEAFLET = new InjectionToken<typeof L>('Leaflet', { providedIn: 'root', factory: () => L });

@Component({
  selector: 'app-branches',
  templateUrl: './branches.page.html',
  styleUrls: ['./branches.page.scss'],
  standalone: false,
})
export class BranchesPage implements OnDestroy {
  private leaflet = inject(LEAFLET);
  @ViewChild('branchMap', { static: true }) private mapContainer!: ElementRef<HTMLDivElement>;
  private map?: L.Map;
  private markers: L.Marker[] = [];
  tileError = false;
  readonly branches = [
    { name: 'Makmur Jaya Rungkut', address: 'Jl. Raya Rungkut, Surabaya', hours: 'Seninâ€“Sabtu, 08.00â€“20.00', coordinates: [-7.3196, 112.7647] as L.LatLngTuple },
    { name: 'Makmur Jaya Tenggilis', address: 'Jl. Raya Tenggilis, Surabaya', hours: 'Seninâ€“Sabtu, 09.00â€“21.00', coordinates: [-7.3195, 112.7451] as L.LatLngTuple },
  ];

  constructor(private changeDetector: ChangeDetectorRef) {}

  ionViewDidEnter(): void {
    if (!this.map) this.initializeMap();
    this.map?.invalidateSize();
  }

  private initializeMap(): void {
    const map = this.leaflet.map(this.mapContainer.nativeElement).setView(this.branches[0].coordinates, 13);
    this.map = map;
    this.leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).on('tileerror', () => {
      this.tileError = true;
      this.changeDetector.markForCheck();
    }).addTo(map);

    this.markers = this.branches.map(branch => {
      const popup = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = branch.name;
      popup.append(name, document.createElement('br'), branch.address, document.createElement('br'), branch.hours);
      return this.leaflet.marker(branch.coordinates, {
        title: branch.name,
        icon: this.leaflet.divIcon({ className: 'branch-pin', iconSize: [24, 24], iconAnchor: [12, 12] }),
      }).addTo(map).bindPopup(popup);
    });
    map.fitBounds(this.leaflet.latLngBounds(this.branches.map(branch => branch.coordinates)), { padding: [48, 48], maxZoom: 15 });
  }

  showBranch(index: number): void {
    const marker = this.markers[index];
    if (!marker || !this.map) return;
    this.map.panTo(marker.getLatLng());
    marker.openPopup();
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}
