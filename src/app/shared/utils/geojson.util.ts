import { FeatureCollection, Feature, Geometry } from 'geojson';
import * as turf from '@turf/turf';

/**
 * Utilidades para normalizar y validar GeoJSON
 * Extraído de AuthService y MapService para reutilización
 */
export class GeoJsonUtil {
  /**
   * Normaliza distintas formas de respuesta del backend a un FeatureCollection válido
   * @param input - Datos en cualquier formato (string, array, objeto)
   * @returns FeatureCollection normalizado
   * @throws Error si no se puede convertir a FeatureCollection válido
   */
  static normalizeToFeatureCollection(input: any): FeatureCollection {
    if (!input) {
      throw new Error('GeoJSON vacío o indefinido');
    }

    // Si ya es FeatureCollection válido
    if (input.type === 'FeatureCollection' && Array.isArray(input.features)) {
      return input as FeatureCollection;
    }

    // Si viene como string JSON
    if (typeof input === 'string') {
      try {
        const parsed = JSON.parse(input);
        return this.normalizeToFeatureCollection(parsed);
      } catch {
        throw new Error('Respuesta es string no parseable a JSON');
      }
    }

    // Si trae un array de features
    if (Array.isArray(input)) {
      return {
        type: 'FeatureCollection',
        features: input as Feature[]
      };
    }

    // Si trae { features: [...] } sin type
    if (input && Array.isArray(input.features)) {
      return {
        type: 'FeatureCollection',
        features: input.features as Feature[]
      };
    }

    // Si es un Feature suelto
    if (input && input.type === 'Feature' && input.geometry) {
      return {
        type: 'FeatureCollection',
        features: [input as Feature]
      };
    }

    // Si es un Geometry suelto
    if (input && input.type && input.coordinates) {
      return {
        type: 'FeatureCollection',
        features: [{
          type: 'Feature',
          properties: {},
          geometry: input as Geometry
        }]
      };
    }

    throw new Error('Objeto no convertible a FeatureCollection');
  }

  /**
   * Valida que un objeto sea un FeatureCollection válido
   * @param input - Objeto a validar
   * @returns true si es válido, false en caso contrario
   */
  static validateGeoJSON(input: any): boolean {
    try {
      const normalized = this.normalizeToFeatureCollection(input);
      return normalized.type === 'FeatureCollection' && 
             Array.isArray(normalized.features);
    } catch {
      return false;
    }
  }

  /**
   * Combina múltiples FeatureCollections en uno solo
   * @param collections - Array de FeatureCollections a combinar
   * @returns FeatureCollection combinado
   */
  static mergeFeatureCollections(...collections: FeatureCollection[]): FeatureCollection {
    const allFeatures: Feature[] = [];
    
    collections.forEach(collection => {
      if (collection && collection.features) {
        allFeatures.push(...collection.features);
      }
    });

    return {
      type: 'FeatureCollection',
      features: allFeatures
    };
  }

  /**
   * Extrae features de una respuesta del backend en formato antiguo
   * Compatible con el formato: [{ row_to_json: FeatureCollection }]
   * @param response - Respuesta del backend
   * @returns FeatureCollection extraído
   */
  static extractFromBackendResponse(response: any): FeatureCollection {
    if (Array.isArray(response) && response[0]?.row_to_json) {
      return this.normalizeToFeatureCollection(response[0].row_to_json);
    }
    
    if (response?.data?.[0]?.row_to_json) {
      return this.normalizeToFeatureCollection(response.data[0].row_to_json);
    }

    return this.normalizeToFeatureCollection(response);
  }

  /**
   * Simplifica geometrías de un FeatureCollection usando el algoritmo de Douglas-Peucker
   * Útil para optimizar el renderizado de capas grandes reduciendo el número de vértices
   * @param featureCollection - FeatureCollection a simplificar
   * @param tolerance - Tolerancia de simplificación (0-1). Valores más altos = más simplificación
   * @param highQuality - Si es true, usa algoritmo de alta calidad (más lento pero mejor resultado)
   * @returns FeatureCollection simplificado
   */
  static simplifyGeometry(
    featureCollection: FeatureCollection, 
    tolerance: number = 0.01, 
    highQuality: boolean = false
  ): FeatureCollection {
    try {
      if (!featureCollection || !featureCollection.features || featureCollection.features.length === 0) {
        return featureCollection;
      }

      // Usar turf.simplify para simplificar el FeatureCollection
      const simplified = turf.simplify(featureCollection, { 
        tolerance, 
        highQuality 
      });

      return simplified as FeatureCollection;
    } catch (error) {
      console.warn('[GeoJsonUtil] Error simplificando geometría, retornando original:', error);
      return featureCollection;
    }
  }

  /**
   * Cuenta el número de features en un FeatureCollection
   * @param featureCollection - FeatureCollection a contar
   * @returns Número de features
   */
  static countFeatures(featureCollection: FeatureCollection): number {
    if (!featureCollection || !featureCollection.features) {
      return 0;
    }
    return featureCollection.features.length;
  }

  /**
   * Determina si una capa es grande y necesita optimizaciones
   * @param featureCollection - FeatureCollection a evaluar
   * @param threshold - Umbral de features para considerar una capa grande (default: 10000)
   * @returns true si la capa es grande
   */
  static isLargeLayer(featureCollection: FeatureCollection, threshold: number = 10000): boolean {
    return this.countFeatures(featureCollection) > threshold;
  }
}

