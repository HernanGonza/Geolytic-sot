/**
 * Modelos para plantillas de estilo y estilos actuales de capas
 */

/**
 * Tipo de línea permitido
 */
export type TipoLinea = 'solid' | 'dashed' | 'dotted';

/**
 * Interfaz para plantillas de estilo (predefinidas y personalizadas)
 */
export interface PlantillaEstilo {
  name: string;
  displayName: string;
  description?: string;
  isCustom: boolean;
  
  // Propiedades para líneas (MULTILINESTRING)
  lineWidth?: number;
  lineStyle?: TipoLinea;
  lineOpacity?: number;
  
  // Propiedades para polígonos (MULTIPOLYGON)
  fillOpacity?: number;
  borderWidth?: number;
  borderColor?: string;
  fillAntialias?: boolean;
  
  // Propiedades para puntos (POINT)
  circleRadius?: number;
  circleStrokeWidth?: number;
  circleStroke?: string;
  circleOpacity?: number;
}

/**
 * Interfaz para el estilo actual de una capa
 * Representa el estado actual de los estilos aplicados a una capa
 */
export interface EstiloActual {
  // Propiedades para líneas
  lineWidth?: number;
  lineStyle?: TipoLinea;
  lineOpacity?: number;
  
  // Propiedades para polígonos
  fillOpacity?: number;
  borderWidth?: number;
  borderColor?: string;
  
  // Propiedades para puntos
  circleRadius?: number;
  circleStrokeWidth?: number;
  circleStroke?: string;
  circleOpacity?: number;
}

/**
 * Interfaz para crear una nueva plantilla personalizada
 * Todas las propiedades son requeridas para permitir configuración completa
 */
export interface NuevaPlantilla {
  nombre: string;
  displayName: string;
  descripcion: string;
  
  // Propiedades para polígonos
  fillOpacity: number;
  borderWidth: number;
  borderColor: string;
  fillAntialias: boolean;
  
  // Propiedades para puntos
  circleRadius: number;
  circleStrokeWidth: number;
  circleStroke: string;
  circleOpacity: number;
  
  // Propiedades para líneas
  lineWidth: number;
  lineStyle: TipoLinea;
  lineOpacity: number;
}

