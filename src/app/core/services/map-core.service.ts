import { Injectable } from '@angular/core';
import { Map, StyleSpecification } from 'maplibre-gl';

/**
 * Servicio para gestión básica del mapa MapLibre
 * Extraído de MapService para seguir principio de responsabilidad única
 * 
 * Responsabilidades:
 * - Gestión de la instancia del mapa
 * - Cambio de estilos base del mapa
 * - Gestión de leyendas
 */
@Injectable({
  providedIn: 'root'
})
export class MapCoreService {
  private map?: Map;
  private leyendas: any;

  /**
   * Verifica si el mapa está listo para usar
   */
  get isMapReady(): boolean {
    return !!this.map;
  }

  /**
   * Establece la instancia del mapa
   * @param map - Instancia de MapLibre Map
   */
  setMap(map: Map): void {
    this.map = map;
  }

  /**
   * Obtiene la instancia del mapa
   * @returns Instancia del mapa MapLibre
   * @throws Error si el mapa no está listo
   */
  getMap(): Map {
    if (!this.isMapReady) {
      throw new Error('El Mapa no está listo para obtenerlo');
    }
    return this.map!;
  }

  /**
   * Cambia el estilo del mapa (método async)
   * Preserva las capas existentes que no sean del estilo base
   * @param style - Estilo como string (URL) o StyleSpecification
   */
  async setStyle(style: StyleSpecification | string): Promise<void> {
    if (!this.isMapReady) {
      throw new Error('El Mapa no está listo');
    }

    let newStyle: StyleSpecification;

    if (typeof style === 'string') {
      const response = await fetch(style);
      newStyle = await response.json();
    } else {
      this.map?.setStyle(style, { diff: false, validate: true });
      return;
    }

    const currStyle = this.map?.getStyle();
    if (currStyle) {
      const currLayers = currStyle.layers;
      const currSources = currStyle.sources;
      
      if (currLayers && currLayers.length > 0) {
        const baseSourceIds = Object.keys(newStyle.sources || {});
        const filteredLayers = currLayers.filter((l: any) => {
          return l.source && !baseSourceIds.includes(l.source);
        });

        if (currSources) {
          Object.keys(currSources).forEach(sourceId => {
            if (!newStyle.sources[sourceId]) {
              newStyle.sources[sourceId] = currSources[sourceId];
            }
          });
        }
        
        if (filteredLayers.length > 0) {
          newStyle.layers = [
            ...(newStyle.layers || []),
            ...filteredLayers,
          ];
        }
      }
    }
    
    this.map?.setStyle(newStyle, { diff: true, validate: false });
  }

  /**
   * Cambia el estilo del mapa con tiles personalizados
   * @param style - URL de los tiles
   * @param scheme - Esquema de los tiles ('xyz' o 'tms')
   */
  setStyle2(style: string, scheme: string): void {
    if (!this.isMapReady) {
      throw new Error('El Mapa no está listo');
    }
    
    const origStyle: StyleSpecification | undefined = this.map?.getStyle();
    
    if (origStyle) {
      if (origStyle.name === 'Terceros') {
        const origRaster: any = origStyle.sources['raster'];
        origRaster.tiles = [style];
        origRaster.scheme = scheme;
        origStyle.sources['raster'] = origRaster;
      } else {
        // TODO: Manejar otros tipos de estilos
      }
      
      this.map?.setStyle(origStyle);
    }
  }

  /**
   * Obtiene las leyendas del mapa
   * @returns Objeto con leyendas
   */
  getLeyendas(): any {
    return this.leyendas;
  }

  /**
   * Establece las leyendas del mapa
   * @param leyendas - Objeto con leyendas
   */
  setLeyendas(leyendas: any): void {
    this.leyendas = leyendas;
  }
}

