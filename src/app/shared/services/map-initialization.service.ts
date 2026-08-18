import { Injectable } from '@angular/core';
import { MapCoreService } from '../../core/services/map-core.service';
import { GeocoderService } from './geocoder.service';
import {
  RasterLayerSpecification,
  RasterSourceSpecification,
  StyleSpecification,
  Map as MapLibreMap,
  AttributionControl
} from 'maplibre-gl';
import maplibregl from 'maplibre-gl';
import { MaplibreLegendControl } from "@watergis/maplibre-gl-legend";
import MaplibreGeocoder from "@maplibre/maplibre-gl-geocoder";
import MeasuresControl from 'maplibre-gl-measures';
import ARLocale from '../locales/AR_locale';
import { MaplibreExportControl, Size, PageOrientation, Format, DPI } from '@watergis/maplibre-gl-export';
import Swal from 'sweetalert2';
import { Modal } from 'bootstrap';

/**
 * Configuración para inicialización del mapa
 */
export interface MapInitConfig {
  containerId: string;
  initialStyle?: string | StyleSpecification;
  center?: [number, number];
  zoom?: number;
  layerId?: string;
  showLegend?: boolean;
  legendTargets?: any;
  showMeasures?: boolean;
  showExport?: boolean;
  showCustomControls?: boolean;
  onMapLoad?: (map: MapLibreMap) => void;
}

/**
 * Configuración para controles de medidas
 */
export interface MeasuresConfig {
  onCreate?: (feature: any) => void;
  onRender?: (feature: any) => void;
}

/**
 * Servicio para inicialización y configuración común del mapa MapLibre
 * Elimina duplicación de código entre componentes que usan mapas
 */
@Injectable({
  providedIn: 'root'
})
export class MapInitializationService {
  private readonly SVG_LAYERS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/></svg>';
  private readonly SVG_GLOBE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/></svg>';
  private readonly SVG_PLUS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>';
  private readonly SVG_MINUS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
  private readonly SVG_NORTH = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5l5 9H7l5-9z"/></svg>';
  private readonly SVG_TARGET = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/></svg>';
  private readonly SVG_FULLSCREEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9V3h6"/><path d="M15 3h6v6"/><path d="M3 15v6h6"/><path d="M15 21h6v-6"/></svg>';

  constructor(
    private mapCoreService: MapCoreService,
    private geocoderService: GeocoderService
  ) {}

  /**
   * Obtiene la configuración de estilo inicial basado en layerId
   */
  getInitialStyle(layerId: string): string | StyleSpecification {
    if (layerId === 'streets') {
      return 'https://demotiles.maplibre.org/style.json';
    }

    if (layerId === 'OSM') {
      const tiles = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
      const source: RasterSourceSpecification = {
        type: 'raster',
        tiles: [tiles],
        minzoom: 0,
        maxzoom: 19,
        scheme: 'xyz',
        tileSize: 256,
      };
      
      const layer: RasterLayerSpecification = {
        id: 'Bases',
        type: 'raster',
        source: 'raster',
        layout: {
          visibility: 'visible',
        },
        paint: {
          'raster-opacity': 1.0,
        },
      };

      return {
        version: 8,
        name: 'Terceros',
        sprite: 'https://demotiles.maplibre.org/styles/osm-bright-gl-style/sprite',
        glyphs: 'https://fonts.openmaptiles.org/{fontstack}/{range}.pbf',
        sources: {
          raster: source,
        },
        layers: [layer],
      };
    }

    return 'https://demotiles.maplibre.org/style.json';
  }

  /**
   * Obtiene la configuración de tiles y scheme para un layerId
   */
  getTilesConfig(layerId: string): { tiles: string; scheme: 'xyz' | 'tms' } | null {
    const configs: { [key: string]: { tiles: string; scheme: 'xyz' | 'tms' } } = {
      'OSM': { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', scheme: 'xyz' },
      'argenmap': { tiles: 'https://wms.ign.gob.ar/geoserver/gwc/service/tms/1.0.0/capabaseargenmap@EPSG%3A3857@png/{z}/{x}/{y}.png', scheme: 'tms' },
      'argenmapgris': { tiles: 'https://wms.ign.gob.ar/geoserver/gwc/service/tms/1.0.0/mapabase_gris@EPSG%3A3857@png/{z}/{x}/{y}.png', scheme: 'tms' },
      'argenmaposcuro': { tiles: 'https://wms.ign.gob.ar/geoserver/gwc/service/tms/1.0.0/argenmap_oscuro@EPSG%3A3857@png/{z}/{x}/{y}.png', scheme: 'tms' },
      'argenmaptopo': { tiles: 'https://wms.ign.gob.ar/geoserver/gwc/service/tms/1.0.0/mapabase_topo@EPSG%3A3857@png/{z}/{x}/{y}.png', scheme: 'tms' },
      'watermark': { tiles: 'https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png', scheme: 'xyz' },
      'arcgis': { tiles: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', scheme: 'xyz' },
      'GSatelite': { tiles: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', scheme: 'xyz' }
    };

    return configs[layerId] || null;
  }

  /**
   * Inicializa un mapa MapLibre con configuración estándar
   */
  initializeMap(config: MapInitConfig): MapLibreMap {
    const initialStyle = config.initialStyle || this.getInitialStyle(config.layerId || 'streets');
    const center = config.center || [-53.67774734, -26.60424243];
    const zoom = config.zoom || 7.5;

    const map = new maplibregl.Map({
      container: config.containerId,
      style: initialStyle,
      center: center,
      zoom: zoom,
      locale: ARLocale
    });

    this.addStandardControls(map, config);

    map.on('error', (e: any) => {
      if (e.error && e.error.status === 503) {
        Swal.fire({
          icon: 'warning',
          title: 'Problema con el estilo del mapa',
          text: 'El servicio de tiles no está disponible temporalmente. Por favor, intenta con otro estilo.',
          timer: 5000,
          showConfirmButton: true
        });
      } else if (e.error && e.error.status) {
        console.error('Error al cargar tiles:', e.error);
      }
    });

    this.mapCoreService.setMap(map);

    map.on('load', () => {
      this.mapCoreService.setMap(map);
      if (config.legendTargets) {
        this.mapCoreService.setLeyendas(config.legendTargets);
      }

      if (config.showMeasures) {
        this.addMeasuresControl(map, config);
      }

      if (config.onMapLoad) {
        config.onMapLoad(map);
      }
    });

    return map;
  }

  /**
   * Agrega controles estándar al mapa
   */
  private addStandardControls(map: MapLibreMap, config: MapInitConfig): void {
    const geocoder_api = this.geocoderService.createGeocoderApi();
    map.addControl(
      new MaplibreGeocoder(geocoder_api, {
        maplibregl: maplibregl,
        placeholder: 'Buscar...',
        limit: 3,
        popup: true,
        collapsed: true,
        reverseGeocode: true,
        types: 'address,poi,neighborhood,place'
      }), 'top-left'
    );

    map.addControl(new maplibregl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true
      },
      trackUserLocation: true
    }), 'top-left');

    map.addControl(new maplibregl.NavigationControl({
      visualizePitch: true
    }), 'top-left');

    map.addControl(new AttributionControl({}));

    const scale = new maplibregl.ScaleControl({
      maxWidth: 100,
      unit: 'metric'
    });
    map.addControl(scale);

    map.addControl(new maplibregl.FullscreenControl({}));

    if (config.showExport !== false) {
      const ctrlImprimir = new MaplibreExportControl({
        PageSize: Size.A4,
        PageOrientation: PageOrientation.Portrait,
        Format: Format.PNG,
        DPI: DPI[96],
        Crosshair: true,
        PrintableArea: true,
        Local: 'es'
      });
      map.addControl(ctrlImprimir, 'top-left');
    }

    if (config.showCustomControls !== false) {
      this.addCustomControls(map);
    }

    setTimeout(() => this.applyUnifiedIcons(), 0);
  }

  /**
   * Agrega control de medidas al mapa
   */
  private addMeasuresControl(map: MapLibreMap, config: MapInitConfig): void {
    const measure_opt: any = {
      lang: {
        areaMeasurementButtonTitle: 'Medir area',
        lengthMeasurementButtonTitle: 'Medir distancia',
        clearMeasurementsButtonTitle: 'Borrar mediciones',
      },
      units: 'metric',
      style: {
        text: {
          radialOffset: 0.9,
          letterSpacing: 0.05,
          color: '#000000',
          haloColor: '#fff',
          haloWidth: 1.5,
        },
        common: {
          midPointRadius: 3,
          midPointColor: '#D20C0C',
          midPointHaloRadius: 5,
          midPointHaloColor: '#FFF',
        },
        areaMeasurement: {
          fillColor: '#D20C0C',
          fillOutlineColor: '#D20C0C',
          fillOpacity: 0.01,
          lineWidth: 2,
        },
        lengthMeasurement: {
          lineWidth: 2,
          lineColor: "#D20C0C",
        },
      }
    };

    const addMeasuresControlWhenStyleLoaded = () => {
      if (map.isStyleLoaded()) {
        try {
          const ctrlMedir = new MeasuresControl(measure_opt);
          map.addControl(ctrlMedir, "top-left");
        } catch (error) {
          console.warn('Error al agregar control de medidas:', error);
        }
      } else {
        map.once('style.load', () => {
          try {
            const ctrlMedir = new MeasuresControl(measure_opt);
            map.addControl(ctrlMedir, "top-left");
          } catch (error) {
            console.warn('Error al agregar control de medidas:', error);
          }
        });
      }
    };

    addMeasuresControlWhenStyleLoaded();
  }

  /**
   * Agrega controles personalizados (WMS modal, Capas base)
   */
  private addCustomControls(map: MapLibreMap): void {
    const svgLayers = this.SVG_LAYERS;
    const svgGlobe = this.SVG_GLOBE;
    
    const buildCtrlButton = (svgMarkup: string, title: string, onClick: () => void) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ml-ctrl-btn';
      button.title = title;
      button.setAttribute('aria-label', title);
      button.innerHTML = svgMarkup;
      button.onclick = onClick;
      return button;
    };

    const ctrlWMSModal: maplibregl.IControl = {
      onAdd(map: MapLibreMap): HTMLElement {
        const container = document.createElement('div');
        container.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
        const button = buildCtrlButton(
          svgLayers,
          'Agregar capa WMS externa',
          () => {
            const modalElement = document.getElementById('WMSModal');
            if (modalElement) {
              const modal = Modal.getInstance(modalElement) || new Modal(modalElement);
              modal.show();
            }
          }
        );
        container.appendChild(button);
        return container;
      },
      onRemove() {}
    };

    const ctrlCapaBase: maplibregl.IControl = {
      onAdd(map: MapLibreMap): HTMLElement {
        const container = document.createElement('div');
        container.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
        const button = buildCtrlButton(
          svgGlobe,
          'Capas base',
          () => {
            const modalElement = document.getElementById('miModalCapasBase');
            if (modalElement) {
              const modal = Modal.getInstance(modalElement) || new Modal(modalElement);
              modal.show();
            }
          }
        );
        container.appendChild(button);
        return container;
      },
      onRemove() {}
    };

    map.addControl(ctrlCapaBase, 'top-left');
    map.addControl(ctrlWMSModal, 'top-left');
  }

  /**
   * Unifica iconos de controles nativos con SVG inline
   */
  private applyUnifiedIcons(): void {
    const setIcon = (selector: string, svgMarkup: string, title?: string) => {
      const el = document.querySelector(selector) as HTMLButtonElement | null;
      if (el) {
        if (title) {
          el.title = title;
          el.setAttribute('aria-label', title);
        }
        el.innerHTML = svgMarkup;
      }
    };

    setIcon('.mapboxgl-ctrl-zoom-in', this.SVG_PLUS, 'Acercar');
    setIcon('.mapboxgl-ctrl-zoom-out', this.SVG_MINUS, 'Alejar');
    setIcon('.mapboxgl-ctrl-fullscreen', this.SVG_FULLSCREEN, 'Pantalla completa');
  }

  /**
   * Cambia el estilo del mapa según el layerId
   */
  async changeStyle(layerId: string): Promise<void> {
    if (!this.mapCoreService.isMapReady) {
      console.warn('El mapa no está listo aún, no se puede cambiar el estilo');
      return;
    }

    if (layerId === 'streets') {
      const style = 'https://demotiles.maplibre.org/style.json';
      try {
        await this.mapCoreService.setStyle(style);
      } catch (error) {
        console.error('Error al cambiar estilo:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar estilo',
          text: 'No se pudo cargar el estilo del mapa. Por favor, intenta nuevamente.',
          timer: 4000
        });
      }
      return;
    }

    const tilesConfig = this.getTilesConfig(layerId);
    if (!tilesConfig) {
      console.warn(`No se encontraron tiles para el layerId: ${layerId}`);
      return;
    }

    const map = this.mapCoreService.getMap();
    const currentStyle = map.getStyle();
    
    if (currentStyle && currentStyle.name === 'Terceros') {
      this.mapCoreService.setStyle2(tilesConfig.tiles, tilesConfig.scheme);
    } else {
      const source: RasterSourceSpecification = {
        type: 'raster',
        tiles: [tilesConfig.tiles],
        minzoom: 0,
        maxzoom: 19,
        scheme: tilesConfig.scheme,
        tileSize: 256,
      };
      
      const layer: RasterLayerSpecification = {
        id: 'Bases',
        type: 'raster',
        source: 'raster',
        layout: {
          visibility: 'visible',
        },
        paint: {
          'raster-opacity': 1.0,
        },
      };

      const style: StyleSpecification = {
        version: 8,
        name: 'Terceros',
        sprite: 'https://demotiles.maplibre.org/styles/osm-bright-gl-style/sprite',
        glyphs: 'https://fonts.openmaptiles.org/{fontstack}/{range}.pbf',
        sources: {
          raster: source,
        },
        layers: [layer],
      };
      
      try {
        await this.mapCoreService.setStyle(style);
      } catch (error) {
        console.error('Error al cambiar estilo:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar estilo',
          text: 'No se pudo cargar el estilo del mapa. Por favor, intenta con otro estilo.',
          timer: 4000
        });
      }
    }
  }

  /**
   * Configura el botón de toggle para la lista de capas
   */
  setupLayersToggleButton(map: MapLibreMap): void {
    const listaCapasButton = document.createElement("button");
    listaCapasButton.classList.add("maplibregl-ctrl-icon");
    listaCapasButton.classList.add("mapboxgl-ctrl-icon");
    listaCapasButton.classList.add("maplibregl-ctrl-group");
    listaCapasButton.classList.add("maplibregl-ctrl");
    listaCapasButton.classList.add("mapboxgl-ctrl-group");
    listaCapasButton.classList.add("ctrl-layers-btn");
    listaCapasButton.classList.add("ml-ctrl-btn");
    listaCapasButton.setAttribute('title', 'Ver/ocultar capas');
    listaCapasButton.setAttribute('aria-label', 'Ver u ocultar capas');
    listaCapasButton.style.backgroundImage = 'none';
    listaCapasButton.innerHTML = this.SVG_LAYERS;
    
    listaCapasButton.addEventListener("click", () => {
      listaCapasButton.style.display = "none";
      const todos = document.getElementsByClassName('capas-item')[0] as HTMLDivElement | null;
      if (todos) {
        todos.style.display = "flex";
      }
    });

    const listaDeCapasButton = document.getElementsByClassName('capas-item-close-button')[0];
    if (listaDeCapasButton) {
      listaDeCapasButton.addEventListener("click", () => {
        listaCapasButton.style.display = "inline-table";
        const todos = document.getElementsByClassName('capas-item')[0] as HTMLDivElement | null;
        if (todos) {
          todos.style.display = "none";
        }
      });
    }

    const capasdiv = document.getElementsByClassName('capas-item')[0] as HTMLDivElement | null;
    if (capasdiv) {
      capasdiv.setAttribute('class', 'capas-item maplibregl-ctrl maplibregl-ctrl-group mapboxgl-ctrl mapboxgl-ctrl-group');
      const ctrldiv = document.getElementsByClassName('maplibregl-ctrl-top-right');
      if (ctrldiv[0]) {
        ctrldiv[0].appendChild(listaCapasButton);
        ctrldiv[0].appendChild(capasdiv);
      }
    }
  }
}

