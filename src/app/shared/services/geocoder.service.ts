import { Injectable } from '@angular/core';

/**
 * Servicio para manejar geocodificación usando Nominatim (OpenStreetMap)
 * Elimina duplicación de código entre componentes de mapa
 */
@Injectable({
  providedIn: 'root'
})
export class GeocoderService {

  private readonly NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';
  private readonly DEFAULT_COUNTRY = 'Argentina';

  /**
   * Crea la configuración del API de geocodificación para MaplibreGeocoder
   * @returns Objeto con métodos forwardGeocode y reverseGeocode
   */
  createGeocoderApi(): any {
    return {
      forwardGeocode: async (config: { query: string; }) => {
        return this.forwardGeocode(config.query);
      },
      reverseGeocode: async (config: { query: any; }) => {
        // MaplibreGeocoder pasa query como array [lon, lat]
        // El tipo puede variar, así que lo manejamos de forma flexible
        let coords: number[];
        if (Array.isArray(config.query) && config.query.length >= 2) {
          coords = [config.query[0], config.query[1]];
        } else {
          // Fallback si el formato no es el esperado
          console.warn('Formato de coordenadas no reconocido en reverseGeocode:', config.query);
          coords = [0, 0];
        }
        return this.reverseGeocode(coords);
      }
    };
  }

  /**
   * Realiza búsqueda de direcciones (geocodificación directa)
   * @param query - Término de búsqueda
   * @returns Objeto con features encontradas
   */
  async forwardGeocode(query: string): Promise<{ features: any[] }> {
    const features: any[] = [];
    try {
      const request = `${this.NOMINATIM_BASE_URL}/search?q=${encodeURIComponent(query)},${this.DEFAULT_COUNTRY}&format=geojson&polygon_geojson=1&addressdetails=1`;
      const response = await fetch(request);
      const geojson = await response.json();
      
      for (let feature of geojson.features) {
        const center = this.calculateCenter(feature.bbox);
        const point = {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: center
          },
          place_name: feature.properties.display_name,
          properties: feature.properties,
          text: feature.properties.display_name,
          place_type: ['place'],
          center: center
        };
        features.push(point);
      }
    } catch (e) {
      console.error(`Error en forwardGeocode: ${e}`);
    }

    return {
      features: features
    };
  }

  /**
   * Realiza búsqueda inversa por coordenadas (reverse geocoding)
   * @param query - Array con coordenadas [longitud, latitud]
   * @returns Objeto con features encontradas
   */
  async reverseGeocode(query: number[]): Promise<{ features: any[] }> {
    const features: any[] = [];
    try {
      const [lon, lat] = query;
      const request = `${this.NOMINATIM_BASE_URL}/reverse?lat=${lat}&lon=${lon}&format=geojson&polygon_geojson=1&addressdetails=1`;
      const response = await fetch(request);
      const geojson = await response.json();
      
      for (let feature of geojson.features) {
        const center = this.calculateCenter(feature.bbox);
        const point = {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: center
          },
          place_name: feature.properties.display_name,
          properties: feature.properties,
          text: feature.properties.display_name,
          place_type: ['place'],
          center: center
        };
        features.push(point);
      }
    } catch (e) {
      console.error(`Error en reverseGeocode: ${e}`);
    }

    return {
      features: features
    };
  }

  /**
   * Calcula el centro de un bounding box
   * @param bbox - Bounding box [minLon, minLat, maxLon, maxLat]
   * @returns Coordenadas del centro [lon, lat]
   */
  private calculateCenter(bbox: number[]): number[] {
    if (!bbox || bbox.length !== 4) {
      return [0, 0];
    }
    return [
      bbox[0] + (bbox[2] - bbox[0]) / 2,
      bbox[1] + (bbox[3] - bbox[1]) / 2
    ];
  }
}

