import { Injectable, Optional } from '@angular/core';
import { MapCoreService } from '../../../core/services/map-core.service';
import { StorageService } from '../../../core/services/storage.service';
import { LayerService } from './layer.service';
import { MapUtilsService } from '../../../shared/services/map-utils.service';

/**
 * Servicio para gestión de estilos de capas del mapa
 * Extraído de MapService para seguir principio de responsabilidad única
 */
@Injectable({
  providedIn: 'root'
})
export class StyleService {
  private paintDebounceTimers: Record<string, any> = {};

  // Plantillas de estilo predefinidas
  private plantillasEstilo: Record<string, any> = {
    default: {
      name: 'default',
      displayName: 'Por Defecto',
      description: 'Estilo estándar como cuando se carga la capa inicialmente',
      // Valores para líneas (MULTILINESTRING)
      lineWidth: 3, // Grosor por defecto
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 1.0, // Sin transparencia
      // Valores para polígonos (MULTIPOLYGON)
      fillOpacity: 1.0, // Sin transparencia
      borderWidth: 1, // Grosor por defecto
      borderColor: '#000000',
      fillAntialias: true,
      // Valores para puntos (POINT)
      circleRadius: 5,
      circleStrokeWidth: 0, // Sin borde por defecto
      circleStroke: '#000000',
      circleOpacity: 1.0 // Sin transparencia
    },
    bold: {
      name: 'bold',
      displayName: 'Negrita',
      description: 'Estilo destacado con bordes gruesos',
      lineWidth: 6,
      fillOpacity: 0.8,
      circleRadius: 8,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 3,
      borderColor: '#000000',
      circleStrokeWidth: 2,
      fillAntialias: true
    },
    subtle: {
      name: 'subtle',
      displayName: 'Sutil',
      description: 'Estilo discreto para capas de fondo',
      lineWidth: 2,
      fillOpacity: 0.3,
      circleRadius: 4,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#666666',
      circleStrokeWidth: 0.5,
      fillAntialias: true
    },
    vibrant: {
      name: 'vibrant',
      displayName: 'Vibrante',
      description: 'Estilo llamativo con alta opacidad',
      lineWidth: 5,
      fillOpacity: 0.9,
      circleRadius: 7,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 2,
      borderColor: '#000000',
      circleStrokeWidth: 2,
      fillAntialias: true
    },
    // Plantillas específicas para polígonos (fill)
    outlined: {
      name: 'outlined',
      displayName: 'Solo Contorno',
      description: 'Solo muestra el borde, sin relleno',
      lineWidth: 3,
      fillOpacity: 0,
      circleRadius: 5,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 2,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    transparent: {
      name: 'transparent',
      displayName: 'Transparente',
      description: 'Relleno muy transparente, ideal para superposición',
      lineWidth: 3,
      fillOpacity: 0.15,
      circleRadius: 5,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#333333',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    solid: {
      name: 'solid',
      displayName: 'Sólido',
      description: 'Relleno Completamente Opaco',
      lineWidth: 3,
      fillOpacity: 1.0,
      circleRadius: 5,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 0,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    dashed_outline: {
      name: 'dashed_outline',
      displayName: 'Contorno Discontinuo',
      description: 'Borde discontinuo con relleno',
      lineWidth: 3,
      fillOpacity: 0.6,
      circleRadius: 5,
      lineStyle: 'dashed' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 2,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    thick_border: {
      name: 'thick_border',
      displayName: 'Borde Grueso',
      description: 'Borde muy grueso para destacar',
      lineWidth: 3,
      fillOpacity: 0.7,
      circleRadius: 5,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 5,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    // Plantillas específicas para círculos (POINT)
    circle_default: {
      name: 'circle_default',
      displayName: 'Por Defecto',
      description: 'Estilo estándar para puntos',
      circleRadius: 5,
      circleStrokeWidth: 0,
      circleStroke: '#000000',
      circleOpacity: 1.0,
      lineWidth: 3,
      fillOpacity: 1.0,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#000000',
      fillAntialias: true
    },
    circle_small: {
      name: 'circle_small',
      displayName: 'Pequeño',
      description: 'Punto pequeño y discreto',
      circleRadius: 3,
      circleStrokeWidth: 0.5,
      circleStroke: '#666666',
      circleOpacity: 0.9,
      lineWidth: 3,
      fillOpacity: 1.0,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#000000',
      fillAntialias: true
    },
    circle_medium: {
      name: 'circle_medium',
      displayName: 'Mediano',
      description: 'Tamaño medio para visibilidad equilibrada',
      circleRadius: 6,
      circleStrokeWidth: 1,
      circleStroke: '#000000',
      circleOpacity: 1.0,
      lineWidth: 3,
      fillOpacity: 1.0,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#000000',
      fillAntialias: true
    },
    circle_large: {
      name: 'circle_large',
      displayName: 'Grande',
      description: 'Punto grande para destacar',
      circleRadius: 10,
      circleStrokeWidth: 1.5,
      circleStroke: '#000000',
      circleOpacity: 1.0,
      lineWidth: 3,
      fillOpacity: 1.0,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#000000',
      fillAntialias: true
    },
    circle_bold: {
      name: 'circle_bold',
      displayName: 'Negrita',
      description: 'Punto con borde grueso para destacar',
      circleRadius: 7,
      circleStrokeWidth: 3,
      circleStroke: '#000000',
      circleOpacity: 1.0,
      lineWidth: 3,
      fillOpacity: 1.0,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#000000',
      fillAntialias: true
    },
    circle_outlined: {
      name: 'circle_outlined',
      displayName: 'Solo Contorno',
      description: 'Solo muestra el borde sin relleno',
      circleRadius: 6,
      circleStrokeWidth: 2,
      circleStroke: '#000000',
      circleOpacity: 0,
      lineWidth: 3,
      fillOpacity: 1.0,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#000000',
      fillAntialias: true
    },
    circle_transparent: {
      name: 'circle_transparent',
      displayName: 'Transparente',
      description: 'Punto con opacidad reducida',
      circleRadius: 5,
      circleStrokeWidth: 1,
      circleStroke: '#666666',
      circleOpacity: 0.5,
      lineWidth: 3,
      fillOpacity: 1.0,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#000000',
      fillAntialias: true
    },
    circle_colored_border: {
      name: 'circle_colored_border',
      displayName: 'Borde de Color',
      description: 'Punto con borde de color destacado',
      circleRadius: 6,
      circleStrokeWidth: 2,
      circleStroke: '#FF0000',
      circleOpacity: 1.0,
      lineWidth: 3,
      fillOpacity: 1.0,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      borderWidth: 1,
      borderColor: '#000000',
      fillAntialias: true
    },
    // Plantillas específicas para líneas (MULTILINESTRING)
    line_default: {
      name: 'line_default',
      displayName: 'Por Defecto',
      description: 'Estilo estándar para líneas',
      lineWidth: 5,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 1.0,
      circleRadius: 5,
      fillOpacity: 1.0,
      borderWidth: 1,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    line_thin: {
      name: 'line_thin',
      displayName: 'Delgada',
      description: 'Línea delgada y discreta',
      lineWidth: 2,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 1.0,
      circleRadius: 5,
      fillOpacity: 1.0,
      borderWidth: 1,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    line_medium: {
      name: 'line_medium',
      displayName: 'Mediana',
      description: 'Grosor medio para visibilidad equilibrada',
      lineWidth: 5,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 1.0,
      circleRadius: 5,
      fillOpacity: 1.0,
      borderWidth: 1,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    line_thick: {
      name: 'line_thick',
      displayName: 'Gruesa',
      description: 'Línea gruesa para destacar',
      lineWidth: 8,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 1.0,
      circleRadius: 5,
      fillOpacity: 1.0,
      borderWidth: 1,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    line_bold: {
      name: 'line_bold',
      displayName: 'Negrita',
      description: 'Línea muy gruesa para destacar',
      lineWidth: 10,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 1.0,
      circleRadius: 5,
      fillOpacity: 1.0,
      borderWidth: 1,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    line_dashed: {
      name: 'line_dashed',
      displayName: 'Discontinua',
      description: 'Línea discontinua estándar',
      lineWidth: 5,
      lineStyle: 'dashed' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 1.0,
      circleRadius: 5,
      fillOpacity: 1.0,
      borderWidth: 1,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    line_dotted: {
      name: 'line_dotted',
      displayName: 'Punteada',
      description: 'Línea punteada para límites',
      lineWidth: 4,
      lineStyle: 'dotted' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 1.0,
      circleRadius: 5,
      fillOpacity: 1.0,
      borderWidth: 1,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    line_thick_dashed: {
      name: 'line_thick_dashed',
      displayName: 'Gruesa Discontinua',
      description: 'Línea gruesa con estilo discontinuo',
      lineWidth: 8,
      lineStyle: 'dashed' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 1.0,
      circleRadius: 5,
      fillOpacity: 1.0,
      borderWidth: 1,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    },
    line_transparent: {
      name: 'line_transparent',
      displayName: 'Transparente',
      description: 'Línea con opacidad reducida',
      lineWidth: 5,
      lineStyle: 'solid' as 'solid' | 'dashed' | 'dotted',
      lineOpacity: 0.5,
      circleRadius: 5,
      fillOpacity: 1.0,
      borderWidth: 1,
      borderColor: '#000000',
      circleStrokeWidth: 1,
      fillAntialias: true
    }
  };

  // Plantillas personalizadas guardadas en localStorage
  private plantillasPersonalizadasKey = 'geolytic_plantillas_personalizadas';

  constructor(
    private mapCoreService: MapCoreService,
    private mapUtils: MapUtilsService,
    private storageService: StorageService,
    @Optional() private layerService?: LayerService
  ) {}

  /**
   * Obtiene una plantilla de estilo por nombre
   * @param nombre - Nombre de la plantilla
   * @returns Plantilla de estilo o plantilla por defecto
   */
  getPlantillaEstilo(nombre: string): any {
    // Primero buscar en plantillas personalizadas
    const personalizadas = this.obtenerPlantillasPersonalizadas();
    if (personalizadas[nombre]) {
      return personalizadas[nombre];
    }
    // Luego en plantillas predefinidas
    return this.plantillasEstilo[nombre] || this.plantillasEstilo['default'];
  }

  /**
   * Obtiene todas las plantillas disponibles (predefinidas + personalizadas)
   * @param tipoCapa - Tipo de capa para filtrar plantillas relevantes ('line', 'fill', 'circle')
   * @returns Array de plantillas con información completa
   */
  obtenerTodasLasPlantillas(tipoCapa?: string): any[] {
    const todas: any[] = [];
    
    // Agregar plantillas predefinidas
    Object.values(this.plantillasEstilo).forEach(plantilla => {
      todas.push({ ...plantilla, isCustom: false });
    });
    
    // Agregar plantillas personalizadas
    const personalizadas = this.obtenerPlantillasPersonalizadas();
    Object.values(personalizadas).forEach(plantilla => {
      todas.push({ ...plantilla, isCustom: true });
    });
    
    // Filtrar por tipo de capa si se especifica
    if (tipoCapa) {
      return todas.filter(p => {
        // Identificar si es una plantilla específica (tiene prefijo circle_, line_, etc.)
        const esEspecificaCircle = p.name.startsWith('circle_');
        const esEspecificaLine = p.name.startsWith('line_');
        // Plantillas específicas de fill (polígonos) - no tienen prefijo pero son específicas
        const plantillasFillEspecificas = ['outlined', 'transparent', 'solid', 'dashed_outline', 'thick_border'];
        const esEspecificaFill = plantillasFillEspecificas.includes(p.name);
        // Plantillas genéricas (excluyendo 'default' que debe estar disponible para todos)
        const esGenerica = ['bold', 'subtle', 'vibrant'].includes(p.name);
        // La plantilla 'default' debe estar disponible para todos los tipos
        const esDefault = p.name === 'default';
        
        // Para fill, mostrar plantillas específicas de fill + la plantilla default
        if (tipoCapa === 'fill') {
          return !esEspecificaCircle && !esEspecificaLine && (esEspecificaFill || esDefault);
        }
        // Para circle, mostrar plantillas específicas de círculos + la plantilla default
        if (tipoCapa === 'circle') {
          return esEspecificaCircle || esDefault;
        }
        // Para line, mostrar plantillas específicas de líneas + la plantilla default
        if (tipoCapa === 'line') {
          return esEspecificaLine || esDefault;
        }
        // Por defecto, mostrar todas
        return true;
      });
    }
    
    return todas;
  }

  /**
   * Guarda una plantilla personalizada
   * @param nombre - Nombre único de la plantilla
   * @param plantilla - Objeto con la configuración de la plantilla
   */
  guardarPlantillaPersonalizada(nombre: string, plantilla: any): void {
    const personalizadas = this.obtenerPlantillasPersonalizadas();
    personalizadas[nombre] = {
      ...plantilla,
      name: nombre,
      isCustom: true,
      createdAt: new Date().toISOString()
    };
    
    try {
      this.storageService.setItem(this.plantillasPersonalizadasKey, personalizadas);
    } catch (error) {
      console.error('[StyleService] Error guardando plantilla personalizada:', error);
      throw new Error('No se pudo guardar la plantilla. Verifique que localStorage esté disponible.');
    }
  }

  /**
   * Elimina una plantilla personalizada
   * @param nombre - Nombre de la plantilla a eliminar
   */
  eliminarPlantillaPersonalizada(nombre: string): void {
    const personalizadas = this.obtenerPlantillasPersonalizadas();
    delete personalizadas[nombre];
    
    try {
      this.storageService.setItem(this.plantillasPersonalizadasKey, personalizadas);
    } catch (error) {
      console.error('[StyleService] Error eliminando plantilla personalizada:', error);
    }
  }

  /**
   * Obtiene todas las plantillas personalizadas guardadas
   * @returns Objeto con las plantillas personalizadas
   */
  obtenerPlantillasPersonalizadas(): Record<string, any> {
    try {
      return this.storageService.getItemAsObject<Record<string, any>>(this.plantillasPersonalizadasKey) || {};
    } catch (error) {
      console.error('[StyleService] Error obteniendo plantillas personalizadas:', error);
      return {};
    }
  }

  /**
   * Cambia la transparencia/opacidad de una capa
   * @param idcapa - ID de la capa
   * @param valor - Valor de opacidad (0-1)
   */
  cambiarTransparencia(idcapa: string, valor: string): void {
    const map = this.mapCoreService.getMap();
    const layer: any = map.getLayer(idcapa);
    
    if (!layer) {
      console.warn('[StyleService.cambiarTransparencia] Capa no encontrada:', idcapa);
      return;
    }
    
    const tipo = layer.type;
    this.setPaintPropertyDebounced(idcapa, tipo + '-opacity', parseFloat(valor));
    
    // Sincronizar opacidad del borde de polígonos si existe outline
    if (tipo === 'fill') {
      const outlineId = idcapa + '-outline';
      if (map.getLayer(outlineId)) {
        this.setPaintPropertyDebounced(outlineId, 'line-opacity', parseFloat(valor));
      }
    }
  }

  /**
   * Cambia el color de una capa
   * @param idcapa - ID de la capa
   * @param valor - Color en formato hexadecimal
   * @param tipo - Tipo de capa ('circle', 'line', 'fill')
   */
  cambiarColor(idcapa: string, valor: string, tipo: any): void {
    try {
      const map = this.mapCoreService.getMap();
      if (map.getLayer(idcapa)) {
        this.setPaintPropertyDebounced(idcapa, tipo + '-color', valor);
      }
    } catch (error) {
      console.error('[StyleService.cambiarColor] Error:', error);
    }
  }

  /**
   * Selecciona un color para una capa
   * @deprecated Usar cambiarColor() en su lugar. Este método es un alias que será removido.
   * @param idcapa - ID de la capa
   * @param valor - Color en formato hexadecimal
   * @param tipo - Tipo de capa
   */
  seleccionaColor(idcapa: string, valor: string, tipo: any): void {
    // Delegar a cambiarColor que tiene mejor manejo de errores
    this.cambiarColor(idcapa, valor, tipo);
  }

  /**
   * Cambia el grosor de línea
   * @param idcapa - ID de la capa
   * @param grosor - Grosor en píxeles
   */
  cambiarGrosorLinea(idcapa: string, grosor: number): void {
    const map = this.mapCoreService.getMap();
    const layer: any = map.getLayer(idcapa);
    
    if (!layer) {
      console.warn('[StyleService.cambiarGrosorLinea] Capa no encontrada:', idcapa);
      return;
    }
    
    const tipo = layer.type;
    if (tipo === 'line') {
      map.setPaintProperty(idcapa, 'line-width', grosor);
    }
    
    // Actualizar en la lista de capas (si LayerService está disponible)
    if (this.layerService) {
      this.updateLayerStyleProperty(idcapa, 'lineWidth', grosor);
    }
  }

  /**
   * Cambia el tipo de línea (sólida, punteada, discontinua)
   * @param idcapa - ID de la capa
   * @param tipo - Tipo de línea ('solid', 'dashed', 'dotted')
   */
  cambiarTipoLinea(idcapa: string, tipo: 'solid' | 'dashed' | 'dotted'): void {
    const map = this.mapCoreService.getMap();
    if (!map.getLayer(idcapa)) return;
    
    const tipoLayer = map.getLayer(idcapa).type;
    if (tipoLayer === 'line') {
      const dashArray = this.mapUtils.getDashArray(tipo);
      
      // Para líneas sólidas, remover la propiedad dasharray
      if (tipo === 'solid') {
        map.setPaintProperty(idcapa, 'line-dasharray', undefined);
      } else {
        map.setPaintProperty(idcapa, 'line-dasharray', dashArray);
      }
    }
    
    // Actualizar en la lista de capas (si LayerService está disponible)
    if (this.layerService) {
      this.updateLayerStyleProperty(idcapa, 'lineStyle', tipo);
    }
  }

  /**
   * Cambia el grosor del borde de polígonos
   * @param idcapa - ID de la capa
   * @param grosor - Grosor en píxeles
   */
  cambiarGrosorBorde(idcapa: string, grosor: number): void {
    const map = this.mapCoreService.getMap();
    if (!map.getLayer(idcapa)) return;
    
    const tipo = map.getLayer(idcapa).type;
    if (tipo === 'fill') {
      // Asegurar existencia de outline y actualizar grosor
      const outlineId = idcapa + '-outline';
      if (!map.getLayer(outlineId)) {
        const src = (map.getLayer(idcapa) as any).source as string;
        const initOutlineColor = (map.getPaintProperty(idcapa, 'fill-outline-color') as any) || '#000000';
        map.addLayer({
          id: outlineId,
          type: 'line',
          source: src,
          paint: {
            'line-color': initOutlineColor as any,
            'line-width': grosor,
            'line-opacity': 1
          }
        });
      }
      this.setPaintPropertyDebounced(outlineId, 'line-width', grosor);
    }
    
    // Actualizar en la lista de capas (si LayerService está disponible)
    if (this.layerService) {
      this.updateLayerStyleProperty(idcapa, 'borderWidth', grosor);
    }
  }

  /**
   * Cambia el color del borde
   * @param idcapa - ID de la capa
   * @param color - Color en formato hexadecimal
   */
  cambiarColorBorde(idcapa: string, color: string): void {
    const map = this.mapCoreService.getMap();
    if (!map.getLayer(idcapa)) return;
    
    const tipo = map.getLayer(idcapa).type;
    if (tipo === 'fill') {
      this.setPaintPropertyDebounced(idcapa, 'fill-outline-color', color);
      const outlineId = idcapa + '-outline';
      if (map.getLayer(outlineId)) {
        this.setPaintPropertyDebounced(outlineId, 'line-color', color);
      }
    } else if (tipo === 'circle') {
      this.setPaintPropertyDebounced(idcapa, 'circle-stroke-color', color);
    }
    
    // Actualizar en la lista de capas (si LayerService está disponible)
    if (this.layerService) {
      const capa = this.layerService.getListaCapas().find(c => c.nombre === idcapa);
      if (capa && capa.estiloPersonalizado) {
        if (tipo === 'fill') {
          capa.estiloPersonalizado.borderColor = color;
        } else if (tipo === 'circle') {
          capa.estiloPersonalizado.circleStroke = color;
        }
      }
    }
  }

  /**
   * Cambia el radio de círculo (puntos)
   * @param idcapa - ID de la capa
   * @param radio - Radio en píxeles
   */
  cambiarRadioCirculo(idcapa: string, radio: number): void {
    const map = this.mapCoreService.getMap();
    if (!map.getLayer(idcapa)) return;
    
    const tipo = map.getLayer(idcapa).type;
    if (tipo === 'circle') {
      this.setPaintPropertyDebounced(idcapa, 'circle-radius', radio);
    }
    
    // Actualizar en la lista de capas (si LayerService está disponible)
    if (this.layerService) {
      this.updateLayerStyleProperty(idcapa, 'circleRadius', radio);
    }
  }

  /**
   * Cambia el grosor del borde de círculo
   * @param idcapa - ID de la capa
   * @param grosor - Grosor en píxeles
   */
  cambiarGrosorBordeCirculo(idcapa: string, grosor: number): void {
    const map = this.mapCoreService.getMap();
    if (!map.getLayer(idcapa)) return;
    
    const tipo = map.getLayer(idcapa).type;
    if (tipo === 'circle') {
      this.setPaintPropertyDebounced(idcapa, 'circle-stroke-width', grosor);
    }
    
    // Actualizar en la lista de capas (si LayerService está disponible)
    if (this.layerService) {
      this.updateLayerStyleProperty(idcapa, 'circleStrokeWidth', grosor);
    }
  }

  /**
   * Aplica una plantilla de estilo predefinida a una capa
   * @param idcapa - ID de la capa
   * @param nombrePlantilla - Nombre de la plantilla ('default', 'bold', 'subtle', 'vibrant')
   */
  aplicarPlantillaEstilo(idcapa: string, nombrePlantilla: string): void {
    const map = this.mapCoreService.getMap();
    if (!map.getLayer(idcapa)) return;
    
    const tipo = map.getLayer(idcapa).type;
    
    // Usar la plantilla directamente (la plantilla "default" tiene valores para todos los tipos)
    const plantilla = this.getPlantillaEstilo(nombrePlantilla);
    if (!plantilla) return;
    
    try {
      if (tipo === 'line') {
        // Aplicar todas las propiedades de línea
        if (plantilla.lineWidth !== undefined) {
          map.setPaintProperty(idcapa, 'line-width', plantilla.lineWidth);
        }
        if (plantilla.lineStyle !== undefined) {
          const dashArray = this.mapUtils.getDashArray(plantilla.lineStyle);
          if (dashArray) {
            map.setPaintProperty(idcapa, 'line-dasharray', dashArray);
          } else {
            map.setPaintProperty(idcapa, 'line-dasharray', undefined);
          }
        }
        if (plantilla.lineOpacity !== undefined) {
          map.setPaintProperty(idcapa, 'line-opacity', plantilla.lineOpacity);
        }
      } else if (tipo === 'fill') {
        // Aplicar todas las propiedades de fill
        map.setPaintProperty(idcapa, 'fill-opacity', plantilla.fillOpacity);
        
        // Aplicar color y grosor del borde
        if (plantilla.borderColor !== undefined) {
          map.setPaintProperty(idcapa, 'fill-outline-color', plantilla.borderColor);
        }
        
        // Aplicar grosor del borde (usando capa outline)
        if (plantilla.borderWidth !== undefined) {
          const outlineId = idcapa + '-outline';
          if (map.getLayer(outlineId)) {
            map.setPaintProperty(outlineId, 'line-width', plantilla.borderWidth);
            if (plantilla.borderColor !== undefined) {
              map.setPaintProperty(outlineId, 'line-color', plantilla.borderColor);
            }
          } else if (plantilla.borderWidth > 0) {
            // Crear outline si no existe y el grosor es mayor a 0
            const src = (map.getLayer(idcapa) as any).source as string;
            const fillOpacity = plantilla.fillOpacity !== undefined ? plantilla.fillOpacity : 1;
            map.addLayer({
              id: outlineId,
              type: 'line',
              source: src,
              paint: {
                'line-color': plantilla.borderColor || '#000000',
                'line-width': plantilla.borderWidth,
                'line-opacity': fillOpacity
              }
            });
          }
        }
        
        // Aplicar antialiasing si está definido
        if (plantilla.fillAntialias !== undefined) {
          map.setPaintProperty(idcapa, 'fill-antialias', plantilla.fillAntialias);
        }
      } else if (tipo === 'circle') {
        // Aplicar todas las propiedades de círculo
        if (plantilla.circleRadius !== undefined) {
          map.setPaintProperty(idcapa, 'circle-radius', plantilla.circleRadius);
        }
        if (plantilla.circleStrokeWidth !== undefined) {
          map.setPaintProperty(idcapa, 'circle-stroke-width', plantilla.circleStrokeWidth);
        }
        if (plantilla.circleStroke !== undefined) {
          map.setPaintProperty(idcapa, 'circle-stroke-color', plantilla.circleStroke);
        }
        if (plantilla.circleOpacity !== undefined) {
          map.setPaintProperty(idcapa, 'circle-opacity', plantilla.circleOpacity);
        }
      }
      
      // Actualizar en la lista de capas (si LayerService está disponible)
      if (this.layerService) {
        const capa = this.layerService.getListaCapas().find(c => c.nombre === idcapa);
        if (capa) {
          capa.plantillaEstilo = nombrePlantilla;
          if (!capa.estiloPersonalizado) {
            capa.estiloPersonalizado = {};
          }
          
          if (tipo === 'line') {
            if (plantilla.lineWidth !== undefined) {
              capa.estiloPersonalizado.lineWidth = plantilla.lineWidth;
            }
            if (plantilla.lineStyle !== undefined) {
              capa.estiloPersonalizado.lineStyle = plantilla.lineStyle;
            }
          } else if (tipo === 'fill') {
            capa.transparencia = plantilla.fillOpacity;
            if (plantilla.borderColor !== undefined) {
              capa.estiloPersonalizado.borderColor = plantilla.borderColor;
            }
            if (plantilla.borderWidth !== undefined) {
              capa.estiloPersonalizado.borderWidth = plantilla.borderWidth;
            }
          } else if (tipo === 'circle') {
            if (plantilla.circleRadius !== undefined) {
              capa.estiloPersonalizado.circleRadius = plantilla.circleRadius;
            }
            if (plantilla.circleStrokeWidth !== undefined) {
              capa.estiloPersonalizado.circleStrokeWidth = plantilla.circleStrokeWidth;
            }
            if (plantilla.circleStroke !== undefined) {
              capa.estiloPersonalizado.circleStroke = plantilla.circleStroke;
            }
          }
        }
      }
    } catch (error) {
      console.error('[StyleService] Error aplicando plantilla:', error);
    }
  }

  /**
   * Aplica colores por atributo (color dinámico basado en valores de atributos)
   * @param idcapa - ID de la capa
   * @param atributo - Nombre del atributo a usar para colorear
   * @param mapeoColores - Objeto con mapeo de valores a colores
   */
  aplicarColorPorAtributo(idcapa: string, atributo: string, mapeoColores: { [value: string]: string }): void {
    const map = this.mapCoreService.getMap();
    if (!map.getLayer(idcapa)) return;
    
    const tipo = map.getLayer(idcapa).type;
    
    // Construir la expresión de MapLibre para colores dinámicos
    const matchExpression = this.mapUtils.buildColorExpression(atributo, mapeoColores);
    
    try {
      if (tipo === 'line') {
        map.setPaintProperty(idcapa, 'line-color', matchExpression);
      } else if (tipo === 'fill') {
        map.setPaintProperty(idcapa, 'fill-color', matchExpression);
        // Sincronizar color del outline con el mismo mapeo
        const outlineId = idcapa + '-outline';
        if (map.getLayer(outlineId)) {
          map.setPaintProperty(outlineId, 'line-color', matchExpression);
        } else {
          // Crear outline si no existe
          const src = (map.getLayer(idcapa) as any).source as string;
          const outlineOpacity = Number(map.getPaintProperty(idcapa, 'fill-opacity') as any) || 1;
          map.addLayer({
            id: outlineId,
            type: 'line',
            source: src,
            paint: {
              'line-color': matchExpression,
              'line-width': this.getPlantillaEstilo('default').borderWidth,
              'line-opacity': outlineOpacity
            }
          });
        }
      } else if (tipo === 'circle') {
        map.setPaintProperty(idcapa, 'circle-color', matchExpression);
      }
      
      // Actualizar en la lista de capas (si LayerService está disponible)
      if (this.layerService) {
        const capa = this.layerService.getListaCapas().find(c => c.nombre === idcapa);
        if (capa) {
          if (!capa.estiloPersonalizado) {
            capa.estiloPersonalizado = {};
          }
          capa.estiloPersonalizado.colorByAttribute = {
            attribute: atributo,
            colors: mapeoColores
          };
        }
      }
    } catch (error) {
      console.error('[StyleService] Error aplicando colores por atributo:', error);
    }
  }

  /**
   * Remueve colores por atributo y vuelve a color sólido
   * @param idcapa - ID de la capa
   * @param colorSolido - Color sólido a aplicar
   */
  removerColorPorAtributo(idcapa: string, colorSolido: string): void {
    const map = this.mapCoreService.getMap();
    if (!map.getLayer(idcapa)) return;
    
    const tipo = map.getLayer(idcapa).type;
    
    try {
      if (tipo === 'line') {
        map.setPaintProperty(idcapa, 'line-color', colorSolido);
      } else if (tipo === 'fill') {
        map.setPaintProperty(idcapa, 'fill-color', colorSolido);
        const outlineId = idcapa + '-outline';
        if (map.getLayer(outlineId)) {
          map.setPaintProperty(outlineId, 'line-color', colorSolido);
        }
      } else if (tipo === 'circle') {
        map.setPaintProperty(idcapa, 'circle-color', colorSolido);
      }
      
      // Actualizar en la lista de capas (si LayerService está disponible)
      if (this.layerService) {
        const capa = this.layerService.getListaCapas().find(c => c.nombre === idcapa);
        if (capa && capa.estiloPersonalizado) {
          delete capa.estiloPersonalizado.colorByAttribute;
        }
      }
    } catch (error) {
      console.error('[StyleService] Error removiendo colores por atributo:', error);
    }
  }

  /**
   * Obtiene el color actual de una capa del mapa
   * @param idcapa - ID de la capa
   * @param tipoCapa - Tipo de capa ('line', 'fill', 'circle')
   * @returns Color en formato hexadecimal o null si no se puede obtener
   */
  obtenerColorActual(idcapa: string, tipoCapa: string): string | null {
    const map = this.mapCoreService.getMap();
    if (!map || !map.getLayer(idcapa)) {
      console.warn('[StyleService.obtenerColorActual] Mapa o capa no disponible:', { idcapa, tipoCapa });
      return null;
    }

    try {
      let colorProperty: any = null;
      let propertyName = '';
      
      if (tipoCapa === 'line') {
        propertyName = 'line-color';
        colorProperty = map.getPaintProperty(idcapa, propertyName);
      } else if (tipoCapa === 'fill') {
        propertyName = 'fill-color';
        colorProperty = map.getPaintProperty(idcapa, propertyName);
      } else if (tipoCapa === 'circle') {
        propertyName = 'circle-color';
        colorProperty = map.getPaintProperty(idcapa, propertyName);
      } else {
        return null;
      }

      // Si no hay propiedad de color, devolver null
      if (colorProperty === null || colorProperty === undefined) {
        return null;
      }

      // Si es una expresión (array), no podemos obtener el color directamente
      if (Array.isArray(colorProperty)) {
        // Es una expresión de MapLibre (como color por atributo)
        // En este caso, devolver null para usar el color de la capa
        return null;
      }

      // Si es un string (color hexadecimal), devolverlo directamente
      if (typeof colorProperty === 'string' && colorProperty.startsWith('#')) {
        return colorProperty.toUpperCase();
      }

      // Si es un color en formato rgb/rgba, convertir a hex
      if (typeof colorProperty === 'string' && (colorProperty.startsWith('rgb') || colorProperty.startsWith('rgba'))) {
        return this.rgbToHex(colorProperty);
      }

      // Si es un objeto con propiedades r, g, b (formato de MapLibre con valores 0-1)
      if (typeof colorProperty === 'object' && colorProperty !== null && 'r' in colorProperty && 'g' in colorProperty && 'b' in colorProperty) {
        const r = Math.round((colorProperty.r as number) * 255);
        const g = Math.round((colorProperty.g as number) * 255);
        const b = Math.round((colorProperty.b as number) * 255);
        const hexColor = '#' + [r, g, b].map(x => {
          const hex = Math.max(0, Math.min(255, x)).toString(16).toUpperCase();
          return hex.length === 1 ? '0' + hex : hex;
        }).join('');
        return hexColor;
      }

      // Log solo si es un formato no reconocido (para debugging)
      if (colorProperty !== null && colorProperty !== undefined) {
        console.warn('[StyleService.obtenerColorActual] Formato de color no reconocido:', { idcapa, tipoCapa, colorProperty, type: typeof colorProperty });
      }
      return null;
    } catch (error) {
      console.error('[StyleService.obtenerColorActual] Error obteniendo color actual:', { idcapa, tipoCapa, error });
      return null;
    }
  }

  /**
   * Convierte un color RGB/RGBA a hexadecimal
   * @param rgb - Color en formato rgb() o rgba()
   * @returns Color en formato hexadecimal
   */
  private rgbToHex(rgb: string): string {
    // Manejar diferentes formatos: rgb(255,0,0), rgba(255,0,0,0.5), etc.
    const match = rgb.match(/\d+/g);
    if (!match || match.length < 3) {
      return '#000000';
    }
    
    const r = parseInt(match[0]);
    const g = parseInt(match[1]);
    const b = parseInt(match[2]);
    
    // Validar que los valores estén en rango válido
    const validR = Math.max(0, Math.min(255, r));
    const validG = Math.max(0, Math.min(255, g));
    const validB = Math.max(0, Math.min(255, b));
    
    return '#' + [validR, validG, validB].map(x => {
      const hex = x.toString(16).toUpperCase();
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }

  /**
   * Obtiene el estilo actual de una capa del mapa
   * @param idcapa - ID de la capa
   * @param tipoCapa - Tipo de capa ('line', 'fill', 'circle')
   * @returns Objeto con propiedades de estilo actuales
   */
  obtenerEstiloActual(idcapa: string, tipoCapa: string): any {
    const map = this.mapCoreService.getMap();
    if (!map.getLayer(idcapa)) {
      return {};
    }

    const estiloActual: any = {};

    try {
      if (tipoCapa === 'line') {
        estiloActual.lineWidth = map.getPaintProperty(idcapa, 'line-width') || 5;
        const dashArray = map.getPaintProperty(idcapa, 'line-dasharray') as number[] | undefined;
        
        // Determinar el tipo de línea basado en el dashArray
        if (!dashArray || !Array.isArray(dashArray) || dashArray.length === 0) {
          estiloActual.lineStyle = 'solid';
        } else if (JSON.stringify(dashArray) === JSON.stringify([5, 3])) {
          estiloActual.lineStyle = 'dashed';
        } else if (JSON.stringify(dashArray) === JSON.stringify([1, 2])) {
          estiloActual.lineStyle = 'dotted';
        } else {
          estiloActual.lineStyle = 'solid';
        }
        estiloActual.lineOpacity = map.getPaintProperty(idcapa, 'line-opacity') !== undefined 
          ? map.getPaintProperty(idcapa, 'line-opacity') 
          : 1.0;
      } else if (tipoCapa === 'fill') {
        estiloActual.fillOpacity = map.getPaintProperty(idcapa, 'fill-opacity') || this.plantillasEstilo['default'].fillOpacity;
        estiloActual.borderColor = map.getPaintProperty(idcapa, 'fill-outline-color') || '#000000';
        // Leer grosor desde capa outline si existe
        const outlineId = idcapa + '-outline';
        if (map.getLayer(outlineId)) {
          estiloActual.borderWidth = map.getPaintProperty(outlineId, 'line-width') || this.plantillasEstilo['default'].borderWidth;
        } else {
          estiloActual.borderWidth = this.getPlantillaEstilo('default').borderWidth;
        }
        estiloActual.fillAntialias = map.getPaintProperty(idcapa, 'fill-antialias') !== false;
      } else if (tipoCapa === 'circle') {
        estiloActual.circleRadius = map.getPaintProperty(idcapa, 'circle-radius') || 5;
        estiloActual.circleStroke = map.getPaintProperty(idcapa, 'circle-stroke-color') || '#000000';
        estiloActual.circleStrokeWidth = map.getPaintProperty(idcapa, 'circle-stroke-width') || 0;
        estiloActual.circleOpacity = map.getPaintProperty(idcapa, 'circle-opacity') !== undefined 
          ? map.getPaintProperty(idcapa, 'circle-opacity') 
          : 1.0;
      }
    } catch (error) {
      console.error('[StyleService] Error obteniendo estilo actual:', error);
    }

    return estiloActual;
  }

  /**
   * Debounce para setPaintProperty en cambios frecuentes (sliders)
   * @private
   */
  private setPaintPropertyDebounced(layerId: string, property: string, value: any, delayMs: number = 32): void {
    const key = `${layerId}::${property}`;
    if (this.paintDebounceTimers[key]) {
      clearTimeout(this.paintDebounceTimers[key]);
    }
    this.paintDebounceTimers[key] = setTimeout(() => {
      const map = this.mapCoreService.getMap();
      if (!map.getLayer(layerId)) return;
      try {
        map.setPaintProperty(layerId, property, value);
      } catch (error) {
        console.error('[StyleService] Error en setPaintProperty:', error);
      }
      delete this.paintDebounceTimers[key];
    }, delayMs);
  }


  /**
   * Actualiza una propiedad de estilo en la lista de capas
   * @private
   */
  private updateLayerStyleProperty(idcapa: string, property: string, value: any): void {
    if (!this.layerService) return;
    const capa = this.layerService.getListaCapas().find(c => c.nombre === idcapa);
    if (capa) {
      if (!capa.estiloPersonalizado) {
        capa.estiloPersonalizado = {};
      }
      (capa.estiloPersonalizado as any)[property] = value;
    }
  }
}

