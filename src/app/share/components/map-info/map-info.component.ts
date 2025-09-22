// map-info.component.ts
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal, Input, Output, EventEmitter } from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';

export interface MapPosition {
  latitude: number;
  longitude: number;
}

export interface MapConfig {
  initialCenter?: [number, number];
  initialZoom?: number;
  accessToken: string;
}

@Component({
  selector: 'app-map-info',
  standalone: true,
  imports: [CommonModule, CardModule, TagModule, ButtonModule],
  templateUrl: './map-info.component.html',
  styleUrls: ['./map-info.component.scss']
})
export class MapInfoComponent implements OnInit, OnDestroy {
  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef;
  
  @Input() config: MapConfig = {
    initialCenter: [-98.54818, 40.00811],
    initialZoom: 3.2,
    accessToken: 'pk.eyJ1Ijoib2xpdmVydmx6IiwiYSI6ImNtZW5rZng3djE2OTMyam9hMG80bXh6bHgifQ.SRpK6tafQerVOz0qd7PJXw'
  };
  
  @Input() showControls: boolean = true;
  @Input() showPositionInfo: boolean = true;
  @Input() mapHeight: string = 'h-120';
  
  @Output() positionSelected = new EventEmitter<MapPosition>();
  @Output() mapMoved = new EventEmitter<{ center: [number, number]; zoom: number }>();

  private map: any;
  private platformId = inject(PLATFORM_ID);

  // Signals para el estado del mapa
  center = signal<[number, number]>(this.config.initialCenter || [-98.54818, 40.00811]);
  zoom = signal<number>(this.config.initialZoom || 3.2);
  selectedPosition = signal<[number, number] | null>(null);

  async ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      await this.initializeMap();
    }
  }

  private async initializeMap() {
    try {
      const mapboxgl = (await import('mapbox-gl')).default;

      this.map = new mapboxgl.Map({
        accessToken: this.config.accessToken,
        container: this.mapContainer.nativeElement,
        center: this.center(),
        zoom: this.zoom(),
        style: 'mapbox://styles/mapbox/streets-v12'
      });

      // Eventos del mapa
      this.map.on('move', () => {
        const newCenter = this.map.getCenter();
        const newZoom = this.map.getZoom();
        
        this.center.set([newCenter.lng, newCenter.lat]);
        this.zoom.set(newZoom);
        
        this.mapMoved.emit({
          center: [newCenter.lng, newCenter.lat],
          zoom: newZoom
        });
      });

      this.map.on('click', (e: any) => {
        const coordinates: [number, number] = [e.lngLat.lng, e.lngLat.lat];
        this.selectedPosition.set(coordinates);
        
        
        // Emitir evento
        this.positionSelected.emit({
          latitude: coordinates[1],
          longitude: coordinates[0]
        });
        /* console.log('Posición seleccionada:', coordinates);  */
      });

      // Cargar el mapa completamente
      this.map.on('load', () => {
        console.log('Mapa cargado correctamente');
      });

    } catch (error) {
      console.error('Error al inicializar el mapa:', error);
    }
  }


  // Métodos públicos para control del mapa
  resetView() {
    if (this.map) {
      const initialCenter = this.config.initialCenter || [-98.54818, 40.00811];
      const initialZoom = this.config.initialZoom || 3.2;
      
      this.map.flyTo({
        center: initialCenter,
        zoom: initialZoom,
        duration: 1000
      });
    }
  }

  clearSelection() {
    this.selectedPosition.set(null);
    
    // Emitir evento de limpieza
    this.positionSelected.emit({
      latitude: 0,
      longitude: 0
    });
  }

  centerOnPosition() {
    const position = this.selectedPosition();
    if (position && this.map) {
      this.map.flyTo({
        center: position,
        zoom: 13,
        duration: 3000
      });
    }
  }


  // Método para obtener la posición actual
  getCurrentPosition(): MapPosition | null {
    const pos = this.selectedPosition();
    if (pos) {
      return {
        latitude: pos[1],
        longitude: pos[0]
      };
    }
    return null;
  }

  // Método para establecer una posición programáticamente
  setPosition(position: MapPosition) {
    const coordinates: [number, number] = [position.longitude, position.latitude];
    this.selectedPosition.set(coordinates);
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
    }
  }
}