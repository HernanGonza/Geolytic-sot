import { Injectable } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { LayerService } from '../../features/map/services/layer.service';
import { ErrorHandlerService } from './error-handler.service';

/**
 * Servicio para manejar formularios y configuración WMS
 * Elimina duplicación de código entre componentes que usan WMS
 */
@Injectable({
  providedIn: 'root'
})
export class WmsService {
  constructor(
    private layerService: LayerService,
    private errorHandler: ErrorHandlerService
  ) {}

  /**
   * Crea un FormGroup para configuración WMS sin valores por defecto
   * @param fb - Instancia de FormBuilder (debe ser inyectada por el componente)
   * @param defaultValues - Valores por defecto opcionales
   * @returns FormGroup configurado
   */
  createWmsForm(fb: FormBuilder, defaultValues?: Partial<{nombreWMS: string, URLWMS: string, capaWMS: string}>): FormGroup {
    const values = defaultValues || {};
    
    return fb.group({
      nombreWMS: [values.nombreWMS || '', Validators.required],
      URLWMS: [values.URLWMS || '', [Validators.required, Validators.pattern(/^https?:\/\/.+/)]],
      capaWMS: [values.capaWMS || '', Validators.required]
    });
  }


  /**
   * Valida si una URL WMS es válida
   * @param url - URL a validar
   * @returns true si la URL es válida
   */
  isValidWmsUrl(url: string): boolean {
    if (!url) return false;
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * Construye la URL completa del servicio WMS con parámetros
   * @param baseUrl - URL base del servicio WMS
   * @param layerName - Nombre de la capa
   * @param params - Parámetros adicionales opcionales
   * @returns URL completa
   */
  buildWmsUrl(
    baseUrl: string, 
    layerName: string, 
    params?: Record<string, string>
  ): string {
    const url = new URL(baseUrl);
    url.searchParams.set('service', 'WMS');
    url.searchParams.set('version', '1.1.0');
    url.searchParams.set('request', 'GetMap');
    url.searchParams.set('layers', layerName);
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });
    }
    
    return url.toString();
  }

  /**
   * Agrega una capa WMS al mapa con toda la lógica necesaria
   * Encapsula la lógica duplicada entre VisualizadorComponent y MapslibreComponent
   * @param nombrecapa - Nombre de la capa
   * @param URL - URL del servidor WMS
   * @param layer - Nombre de la capa en el servidor WMS
   * @param targets - Objeto targets donde se agregará la capa
   * @param formWMS - FormGroup con los valores del formulario WMS
   * @param includeExtraFields - Si incluir plantillaEstilo y estiloPersonalizado (para MapslibreComponent)
   * @returns Promise que se resuelve cuando la capa se agrega exitosamente
   */
  async addWmsLayerToMap(
    nombrecapa: string,
    URL: string,
    layer: string,
    targets: any,
    formWMS: FormGroup,
    includeExtraFields: boolean = false
  ): Promise<void> {
    try {
      await this.layerService.agregaCapaWMS(nombrecapa, URL, layer);

      Object.defineProperty(targets, nombrecapa, {
        value: nombrecapa,
        enumerable: true,
        configurable: true
      });

      const datosWMS: any = {
        id: 2,
        nombre: formWMS.value.nombreWMS,
        color: '',
        visible: true,
        descripcion: 'Capa WMS externa',
        transparencia: 0.75,
        tipo: 'raster',
        wms: {
          url: URL,
          layer
        }
      };

      if (includeExtraFields) {
        datosWMS.plantillaEstilo = undefined;
        datosWMS.estiloPersonalizado = undefined;
      }

      this.layerService.agregaListaCapa(datosWMS);

      this.errorHandler.showSuccessToast(
        `La capa "${nombrecapa}" se agregó correctamente`,
        'Capa agregada'
      );
    } catch (error) {
      this.errorHandler.showErrorToast(
        'No se pudo agregar la capa. Verifique la URL y el nombre del recurso.',
        'Error al cargar la capa WMS'
      );
      throw error;
    }
  }
}

