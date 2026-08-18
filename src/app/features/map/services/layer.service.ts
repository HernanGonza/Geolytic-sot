import { Injectable } from '@angular/core';
import { Capa } from '../../../shared/models/capa.model';
import { MapCoreService } from '../../../core/services/map-core.service';
import { CapasService } from '../../capas/services/capas.service';
import { PopupService } from './popup.service';
import { MapUtilsService } from '../../../shared/services/map-utils.service';
import { GeoJsonUtil } from '../../../shared/utils/geojson.util';
import { ErrorHandlerService } from '../../../shared/services/error-handler.service';
import { Feature, FeatureCollection } from 'geojson';
import Swal from 'sweetalert2';
import { Atributo, Filtro } from '../../../shared/utils/filter-builder.util';

/**
 * Servicio para gestión de capas del mapa
 * Extraído de MapService para seguir principio de responsabilidad única
 * 
 * Responsabilidades:
 * - Agregar/quitar capas del mapa
 * - Gestión de lista de capas activas
 * - Carga automática de capas con paginación
 * - Optimizaciones de renderizado para capas grandes
 */
@Injectable({
  providedIn: 'root'
})
export class LayerService {
  private listacapas2: Capa[] = [];

  /**
   * Cache en memoria de datos GeoJSON por capa (base y filtradas).
   * No se persiste: al recargar la página se pierde todo.
   */
  private readonly layerDataCache = new Map<string, FeatureCollection>();

  /**
   * Estado de carga por capa. Sirve para bloquear filtros mientras carga.
   */
  private readonly layerState = new Map<string, 'loading' | 'ready' | 'error'>();

  /**
   * Metadata para encadenado y eliminación en cascada.
   */
  private readonly layerMeta = new Map<
    string,
    {
      isFiltered: boolean;
      parent?: string;
      root: string;
      lastUsedAt: number;
      featureCount: number;
      geometryTypeRaw?: string;
      filtros?: Filtro[];
    }
  >();
  
  // Umbral para considerar una capa grande (requiere optimizaciones)
  private readonly LARGE_LAYER_THRESHOLD = 10000;
  
  // Configuración de clustering para puntos
  private readonly CLUSTER_CONFIG = {
    enabled: true,
    maxZoom: 14,        // Máximo zoom donde se aplica clustering
    radius: 50,         // Radio de clustering en píxeles
    minPoints: 2        // Mínimo de puntos para crear cluster
  };
  
  // Configuración de optimización de sources GeoJSON
  private readonly SOURCE_OPTIMIZATION = {
    buffer: 128,        // Buffer en tiles (reduce features procesadas fuera del viewport)
    tolerance: 0.375,   // Tolerancia de simplificación automática (0-1)
    maxzoom: 14         // Máximo zoom para simplificación automática
  };

  constructor(
    private mapCoreService: MapCoreService,
    private capasService: CapasService,
    private popupService: PopupService,
    private mapUtils: MapUtilsService,
    private errorHandler: ErrorHandlerService
  ) {}

  private now(): number {
    return Date.now();
  }

  private touchLayer(name: string): void {
    const m = this.layerMeta.get(name);
    if (m) {
      m.lastUsedAt = this.now();
      this.layerMeta.set(name, m);
    }
  }

  /**
   * Marca una capa como lista y cachea sus datos (FeatureCollection).
   */
  private cacheLayerData(
    layerName: string,
    data: FeatureCollection,
    meta: { isFiltered: boolean; parent?: string; root?: string; geometryTypeRaw?: string; filtros?: Filtro[] }
  ): void {
    const fc = GeoJsonUtil.normalizeToFeatureCollection(data);
    this.layerDataCache.set(layerName, fc);
    this.layerState.set(layerName, 'ready');
    const existing = this.layerMeta.get(layerName);
    this.layerMeta.set(layerName, {
      isFiltered: meta.isFiltered,
      parent: meta.parent,
      root: meta.root || existing?.root || layerName,
      lastUsedAt: this.now(),
      featureCount: Array.isArray(fc.features) ? fc.features.length : 0,
      geometryTypeRaw: meta.geometryTypeRaw || existing?.geometryTypeRaw,
      filtros: meta.filtros || existing?.filtros
    });
  }

  /**
   * Registra (cachea) una capa base vectorial proveniente de un snapshot bundle,
   * y la agrega al mapa. No consulta backend.
   */
  registerVectorBaseLayerFromSnapshot(params: {
    name: string;
    geometryTypeRaw: string; // POINT | MULTIPOLYGON | MULTILINESTRING
    geojson: FeatureCollection;
    atributos: string[];
    visible: boolean;
  }): void {
    const name = String(params.name);
    const geom = String(params.geometryTypeRaw || '');
    const attrs = Array.isArray(params.atributos) ? params.atributos.filter((a) => a && a !== 'geom') : [];
    const fc = GeoJsonUtil.normalizeToFeatureCollection(params.geojson);

    // Agregar al mapa (idempotente por capa, ya que agregaCapa* usa getSource/setData)
    if (geom === 'MULTIPOLYGON') {
      this.agregaCapaPolig(name, fc, attrs);
    } else if (geom === 'POINT') {
      this.agregaCapaPunto(name, fc, attrs);
    } else {
      this.agregaCapaLinea(name, fc, attrs);
    }

    // Cachear para filtros derivados
    this.cacheLayerData(name, fc, {
      isFiltered: false,
      root: name,
      geometryTypeRaw: geom
    });

    // Registrar en lista (UI)
    this.agregaListaCapa({
      id: 0,
      nombre: name,
      color: '#123456',
      visible: !!params.visible,
      descripcion: name,
      transparencia: 0.75,
      tipo: (geom === 'MULTIPOLYGON' ? 'fill' : (geom === 'POINT' ? 'circle' : 'line')),
      isFiltered: false
    });

    // Aplicar visibilidad inicial
    try {
      this.alternarCapa(name, !!params.visible);
    } catch {}
  }

  /**
   * Devuelve el FeatureCollection cacheado para una capa (si existe).
   */
  getCachedGeoJson(layerName: string): FeatureCollection | null {
    if (!this.isLayerReadyForClientFilter(layerName)) return null;
    return this.layerDataCache.get(layerName) || null;
  }

  /**
   * Devuelve metadata interna (solo lectura) útil para snapshots.
   */
  getLayerMeta(layerName: string): {
    isFiltered: boolean;
    parent?: string;
    root: string;
    featureCount: number;
    geometryTypeRaw?: string;
    filtros?: Filtro[];
  } | null {
    const m = this.layerMeta.get(layerName);
    if (!m) return null;
    return {
      isFiltered: m.isFiltered,
      parent: m.parent,
      root: m.root,
      featureCount: m.featureCount,
      geometryTypeRaw: m.geometryTypeRaw,
      filtros: m.filtros ? JSON.parse(JSON.stringify(m.filtros)) : undefined
    };
  }

  /**
   * Devuelve true si la capa está lista y existe en cache (filtrable sin BD).
   */
  isLayerReadyForClientFilter(layerName: string): boolean {
    return this.layerState.get(layerName) === 'ready' && this.layerDataCache.has(layerName);
  }

  /**
   * Validación básica: que los filtros "tengan sentido" con los datos en memoria.
   * No hace fallback a backend.
   */
  canApplyClientFilters(
    sourceLayerName: string,
    filtros: Filtro[]
  ): { ok: boolean; reason?: string } {
    if (!sourceLayerName) return { ok: false, reason: 'No se pudo determinar la capa origen.' };
    if (!Array.isArray(filtros) || filtros.length === 0) return { ok: false, reason: 'No hay filtros para aplicar.' };

    if (!this.isLayerReadyForClientFilter(sourceLayerName)) {
      const st = this.layerState.get(sourceLayerName);
      if (st === 'loading') return { ok: false, reason: 'La capa todavía está cargando. Esperá a que termine para filtrar.' };
      return { ok: false, reason: 'La capa no está disponible en memoria para filtrar sin BD.' };
    }

    const fc = this.layerDataCache.get(sourceLayerName);
    const features = fc?.features || [];

    // Armar set de keys de properties (muestreo acotado para performance)
    const keys = new Set<string>();
    const sampleSize = Math.min(features.length, 200);
    for (let i = 0; i < sampleSize; i++) {
      const p = (features[i] as any)?.properties;
      if (p && typeof p === 'object') {
        Object.keys(p).forEach((k) => keys.add(k));
      }
    }

    for (const f of filtros) {
      const attr = f?.atributo?.nombre;
      const op = String(f?.operador || '=').toUpperCase();
      if (!attr) return { ok: false, reason: 'Hay un filtro sin atributo seleccionado.' };
      if (keys.size > 0 && !keys.has(attr)) {
        return { ok: false, reason: `El atributo "${attr}" no existe en la capa origen.` };
      }

      const tipoRaw = String(f?.atributo?.tipo || '').toLowerCase();
      const isDate = tipoRaw.includes('date') || tipoRaw.includes('timestamp') || tipoRaw.includes('time');
      const isNumber = ['number','integer','int','int4','int8','bigint','smallint','serial','bigserial','double','double precision','float','float4','float8','decimal','numeric','real']
        .includes(tipoRaw);

      if ((op === 'LIKE' || op === 'ILIKE') && isNumber) {
        return { ok: false, reason: `El operador ${op} no es compatible con el atributo numérico "${attr}".` };
      }
      if (isDate) {
        if (!f?.valor || !f?.valor2) return { ok: false, reason: `El filtro de fecha "${attr}" requiere un rango (desde y hasta).` };
      } else {
        if (f?.valor === null || f?.valor === undefined || (typeof f.valor === 'string' && f.valor.trim() === '')) {
          return { ok: false, reason: `El filtro "${attr}" no tiene valor.` };
        }
      }
    }

    return { ok: true };
  }

  private parseDateLike(v: any): number | null {
    if (v === null || v === undefined) return null;
    // Si ya es Date
    if (v instanceof Date) {
      const t = v.getTime();
      return isNaN(t) ? null : t;
    }
    const s = String(v).trim();
    if (!s) return null;
    const t = Date.parse(s);
    return isNaN(t) ? null : t;
  }

  private escapeRegExp(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private compileLikePattern(pattern: string, caseInsensitive: boolean): RegExp {
    // LIKE/ILIKE del backend usa % como wildcard. Convertimos a regex seguro.
    const parts = String(pattern ?? '').split('%').map((p) => this.escapeRegExp(p));
    const re = '^' + parts.join('.*') + '$';
    return new RegExp(re, caseInsensitive ? 'i' : undefined);
  }

  private matchesFeature(feature: Feature, filtros: Filtro[], compiled?: Array<any>): boolean {
    const props: any = (feature as any)?.properties || {};
    const rules = compiled || filtros.map((f) => ({ f }));

    for (let i = 0; i < rules.length; i++) {
      const r = rules[i];
      const f: Filtro = r.f || r;
      const field = f?.atributo?.nombre;
      if (!field) continue;
      const op = String(f?.operador || '=').toUpperCase();
      const raw = props?.[field];

      // Fechas: tratamos rango inclusivo (>= valor y <= valor2)
      const tipoRaw = String(f?.atributo?.tipo || '').toLowerCase();
      const isDate = tipoRaw.includes('date') || tipoRaw.includes('timestamp') || tipoRaw.includes('time');

      if (isDate) {
        const fv = this.parseDateLike(raw);
        const from = this.parseDateLike(f.valor);
        const to = this.parseDateLike((f as any).valor2);
        if (fv === null || from === null || to === null) return false;
        if (fv < from || fv > to) return false;
        continue;
      }

      // LIKE / ILIKE
      if (op === 'LIKE' || op === 'ILIKE') {
        const re: RegExp = r.re || this.compileLikePattern(String(f.valor ?? ''), op === 'ILIKE');
        const s = raw === null || raw === undefined ? '' : String(raw);
        if (!re.test(s)) return false;
        continue;
      }

      // Comparaciones generales: intentar number si ambos son number-like
      const left = raw;
      const right = f.valor;

      const leftNum = left === null || left === undefined ? null : Number(left);
      const rightNum = right === null || right === undefined ? null : Number(right);
      const bothNumeric = leftNum !== null && rightNum !== null && !isNaN(leftNum) && !isNaN(rightNum);

      switch (op) {
        case '=':
          if (bothNumeric) {
            if (leftNum !== rightNum) return false;
          } else {
            if (String(left ?? '') !== String(right ?? '')) return false;
          }
          break;
        case '<>':
          if (bothNumeric) {
            if (leftNum === rightNum) return false;
          } else {
            if (String(left ?? '') === String(right ?? '')) return false;
          }
          break;
        case '>':
          if (!bothNumeric) return false;
          if (!(leftNum! > rightNum!)) return false;
          break;
        case '<':
          if (!bothNumeric) return false;
          if (!(leftNum! < rightNum!)) return false;
          break;
        case '>=':
          if (!bothNumeric) return false;
          if (!(leftNum! >= rightNum!)) return false;
          break;
        case '<=':
          if (!bothNumeric) return false;
          if (!(leftNum! <= rightNum!)) return false;
          break;
        default:
          // Operador desconocido -> no matchea
          return false;
      }
    }

    return true;
  }

  /**
   * Crea una capa filtrada a partir de otra capa (base o filtrada) usando datos en memoria.
   * Encadenado: la capa origen puede ser ya filtrada si está en cache.
   * No consulta backend.
   */
  createFilteredLayerFromCache(params: {
    sourceLayerName: string;
    filteredLayerName: string;
    filtros: Filtro[];
    geometryType: string; // raw: POINT | MULTIPOLYGON | MULTILINESTRING ...
    atributos: string[];  // atributos a mostrar en popup
  }): { ok: boolean; reason?: string; filteredCount?: number } {
    const { sourceLayerName, filteredLayerName, filtros, geometryType, atributos } = params;

    const can = this.canApplyClientFilters(sourceLayerName, filtros);
    if (!can.ok) return { ok: false, reason: can.reason };

    const src = this.layerDataCache.get(sourceLayerName);
    if (!src) return { ok: false, reason: 'No se encontró el dataset de la capa origen en memoria.' };

    // Compilar LIKE/ILIKE para evitar recompilar por feature
    const compiled = filtros.map((f) => {
      const op = String(f?.operador || '=').toUpperCase();
      if (op === 'LIKE' || op === 'ILIKE') {
        return { f, re: this.compileLikePattern(String(f.valor ?? ''), op === 'ILIKE') };
      }
      return { f };
    });

    const filteredFeatures = (src.features || []).filter((feat) => this.matchesFeature(feat as Feature, filtros, compiled));

    if (!filteredFeatures || filteredFeatures.length === 0) {
      return { ok: true, filteredCount: 0 };
    }

    const filteredFC: FeatureCollection = {
      type: 'FeatureCollection',
      features: filteredFeatures as any
    };

    // Agregar al mapa como una capa nueva (usa mismas optimizaciones/estilo base)
    if (geometryType === 'MULTIPOLYGON') {
      this.agregaCapaPolig(filteredLayerName, filteredFC, atributos);
    } else if (geometryType === 'POINT') {
      this.agregaCapaPunto(filteredLayerName, filteredFC, atributos);
    } else if (geometryType === 'MULTILINESTRING') {
      this.agregaCapaLinea(filteredLayerName, filteredFC, atributos);
    } else {
      // Fallback: intentar como línea
      this.agregaCapaLinea(filteredLayerName, filteredFC, atributos);
    }

    // Cachear filtrada para habilitar encadenado y para evitar recalcular
    const parentMeta = this.layerMeta.get(sourceLayerName);
    const root = parentMeta?.root || sourceLayerName;
    this.cacheLayerData(filteredLayerName, filteredFC, {
      isFiltered: true,
      parent: sourceLayerName,
      root,
      geometryTypeRaw: String(geometryType || ''),
      filtros: JSON.parse(JSON.stringify(filtros || []))
    });
    this.touchLayer(sourceLayerName);
    this.touchLayer(filteredLayerName);

    return { ok: true, filteredCount: filteredFeatures.length };
  }

  /**
   * Determina si una capa necesita optimizaciones basándose en el número de features
   * @param datos - GeoJSON con los datos de la capa
   * @returns true si la capa es grande y necesita optimizaciones
   */
  private shouldOptimizeLayer(datos: any): boolean {
    if (!datos || !datos.features) {
      return false;
    }
    const featureCount = Array.isArray(datos.features) ? datos.features.length : 0;
    return featureCount > this.LARGE_LAYER_THRESHOLD;
  }

  /**
   * Optimiza un FeatureCollection simplificando geometrías según el zoom actual
   * @param datos - FeatureCollection a optimizar
   * @returns FeatureCollection optimizado
   */
  private optimizeGeometryForZoom(datos: FeatureCollection): FeatureCollection {
    try {
      const map = this.mapCoreService.getMap();
      const currentZoom = map.getZoom();
      
      // Simplificar más en zoom bajo, menos en zoom alto
      let tolerance = 0.01; // Valor por defecto
      
      if (currentZoom < 8) {
        tolerance = 0.02; // Simplificación alta en zoom muy bajo
      } else if (currentZoom < 12) {
        tolerance = 0.01; // Simplificación media en zoom medio
      } else {
        // Zoom alto: no simplificar (o simplificación mínima)
        return datos;
      }
      
      return GeoJsonUtil.simplifyGeometry(datos, tolerance, false);
    } catch (error) {
      console.warn('[LayerService] Error optimizando geometría, usando datos originales:', error);
      return datos;
    }
  }

  /**
   * Crea configuración optimizada para un source GeoJSON
   * @param datos - GeoJSON con los datos
   * @param isLargeLayer - Si la capa es grande
   * @param enableClustering - Si se debe habilitar clustering (solo para puntos)
   * @returns Configuración del source optimizada
   */
  private createOptimizedSourceConfig(
    datos: any, 
    isLargeLayer: boolean, 
    enableClustering: boolean = false
  ): any {
    const baseConfig: any = {
      type: 'geojson',
      data: datos
    };

    if (isLargeLayer) {
      // Aplicar optimizaciones de buffer y tolerance
      baseConfig.buffer = this.SOURCE_OPTIMIZATION.buffer;
      baseConfig.tolerance = this.SOURCE_OPTIMIZATION.tolerance;
      // No aplicar maxzoom aquí - puede ocultar la capa en zooms altos
      // baseConfig.maxzoom = this.SOURCE_OPTIMIZATION.maxzoom;
      
      // Clustering solo para puntos
      if (enableClustering) {
        baseConfig.cluster = this.CLUSTER_CONFIG.enabled;
        baseConfig.clusterMaxZoom = this.CLUSTER_CONFIG.maxZoom;
        baseConfig.clusterRadius = this.CLUSTER_CONFIG.radius;
        baseConfig.clusterMinPoints = this.CLUSTER_CONFIG.minPoints;
      }
    }

    return baseConfig;
  }

  /**
   * Crea configuración de límites de zoom para una capa
   * @param isLargeLayer - Si la capa es grande
   * @param layerType - Tipo de capa ('circle', 'line', 'fill')
   * @returns Objeto con minzoom y maxzoom
   */
  private getZoomLimits(isLargeLayer: boolean, layerType: string): { minzoom?: number; maxzoom?: number } {
    // No aplicar límites de zoom por defecto - las capas deben mostrarse siempre
    // Los límites de zoom solo se aplican si realmente es necesario para rendimiento extremo
    // Por ahora, retornamos objeto vacío para que las capas siempre sean visibles
    return {};
    
    // Código comentado para referencia futura si se necesita optimización más agresiva:
    /*
    if (!isLargeLayer) {
      return {}; // Sin límites para capas pequeñas
    }

    // Solo aplicar límites muy restrictivos si la capa es extremadamente grande (>100k features)
    const featureCount = this.getFeatureCount(datos);
    if (featureCount > 100000) {
      switch (layerType) {
        case 'circle':
          return { minzoom: 6, maxzoom: 22 };
        case 'line':
          return { minzoom: 7, maxzoom: 22 };
        case 'fill':
          return { minzoom: 8, maxzoom: 22 };
        default:
          return {};
      }
    }
    */
  }

  /**
   * Agrega una capa a la lista interna de capas activas
   * @param detalleCapa - Objeto Capa con información de la capa
   */
  agregaListaCapa(detalleCapa: Capa): void {
    const idx = this.listacapas2.findIndex((c: Capa) => c.nombre === detalleCapa.nombre);
    if (idx !== -1) {
      this.listacapas2[idx] = { ...this.listacapas2[idx], ...detalleCapa } as Capa;
    } else {
      this.listacapas2.push(detalleCapa);
    }

    // Mantener meta mínima para capas que se agregan al listado antes de tener datos cacheados.
    if (!this.layerMeta.has(detalleCapa.nombre)) {
      this.layerMeta.set(detalleCapa.nombre, {
        isFiltered: !!detalleCapa.isFiltered,
        parent: undefined,
        root: detalleCapa.nombre,
        lastUsedAt: this.now(),
        featureCount: 0,
        geometryTypeRaw: undefined,
        filtros: undefined
      });
    }
    // Si todavía no existe estado, asumir "loading" hasta que cacheemos datos (solo para vectoriales).
    if (!this.layerState.has(detalleCapa.nombre)) {
      this.layerState.set(detalleCapa.nombre, 'loading');
    }
  }

  /**
   * Obtiene la lista de capas activas
   * @returns Array de capas activas
   */
  getListaCapas(): Capa[] {
    return this.listacapas2;
  }

  /**
   * Devuelve atributos inferidos desde el dataset cacheado en memoria.
   * Útil para capas filtradas (no existen en backend) y para evitar llamadas al backend.
   */
  getCachedAtributos(layerName: string): Atributo[] {
    if (!this.isLayerReadyForClientFilter(layerName)) return [];
    const fc = this.layerDataCache.get(layerName);
    const features = fc?.features || [];
    if (!features.length) return [];

    // Recolectar keys por muestreo
    const keys = new Set<string>();
    const sampleSize = Math.min(features.length, 500);
    for (let i = 0; i < sampleSize; i++) {
      const p = (features[i] as any)?.properties;
      if (p && typeof p === 'object') {
        Object.keys(p).forEach((k) => keys.add(k));
      }
    }

    const keyList = Array.from(keys).filter((k) => k && k !== 'geom');
    keyList.sort((a, b) => a.localeCompare(b));

    const inferType = (key: string): string => {
      // Buscar primer valor no nulo para inferir tipo
      for (let i = 0; i < sampleSize; i++) {
        const p = (features[i] as any)?.properties;
        const v = p ? p[key] : undefined;
        if (v === null || v === undefined) continue;
        if (typeof v === 'boolean') return 'boolean';
        if (typeof v === 'number') return 'number';
        // números como string
        if (typeof v === 'string') {
          const s = v.trim();
          if (!s) return 'string';
          const n = Number(s);
          if (!isNaN(n) && /^-?\d+(\.\d+)?$/.test(s)) return 'number';
          const t = Date.parse(s);
          if (!isNaN(t)) return 'date';
          return 'string';
        }
        // fallback: string
        return 'string';
      }
      return 'string';
    };

    return keyList.map((k) => ({ nombre: k, tipo: inferType(k) }));
  }

  /**
   * Obtiene el tipo UI ('line'|'circle'|'fill'|'raster') desde el listado actual.
   */
  getUiTipoFromList(layerName: string): string | undefined {
    const c = (this.listacapas2 || []).find((x) => x?.nombre === layerName);
    return c?.tipo;
  }

  /**
   * Agrega una capa WMS al mapa
   * @param nombrecapa - Nombre de la capa
   * @param URL - URL del servidor WMS
   * @param layer - Nombre de la capa en el servidor WMS
   * @returns Promise que se resuelve cuando la capa se agrega exitosamente
   */
  agregaCapaWMS(nombrecapa: string, URL: string, layer: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (!this.mapCoreService.isMapReady) {
        reject('El Mapa no está listo para agregar WMSs');
        return;
      }

      const map = this.mapCoreService.getMap();
      const sourceId = 'src' + nombrecapa;
      const layerId = nombrecapa;
      const tileURL = `${URL}?bbox={bbox-epsg-3857}&format=image/png&service=WMS&version=1.1.1&request=GetMap&srs=EPSG:3857&transparent=true&width=256&height=256&layers=${layer}&styles=`;

      try {
        // Si ya existe, reemplazar de forma segura
        if (map.getLayer(layerId)) {
          map.removeLayer(layerId);
        }
        if (map.getSource(sourceId)) {
          map.removeSource(sourceId);
        }

        map.addSource(sourceId, {
          type: 'raster',
          tiles: [tileURL],
          tileSize: 256
        });

        map.addLayer({
          id: layerId,
          type: 'raster',
          source: sourceId,
          paint: {}
        });

        const onError = (e: any) => {
          if (e.error) {
            this.errorHandler.showError('Algo salió mal al cargar la capa', 'Error');
            map.off('error', onError);
            reject('Error en los tiles de la capa');
          } else {
            resolve(true);
          }
        };

        map.on('error', onError);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Agrega una capa de puntos al mapa
   * @param nombrecapa - Nombre/ID de la capa
   * @param datos - GeoJSON con los datos
   * @param atributos - Array de nombres de atributos para el popup
   * @param estilo - Objeto con propiedades de estilo opcionales
   */
  agregaCapaPunto(nombrecapa: string, datos: any, atributos: string[], estilo?: any): void {
    if (!this.mapCoreService.isMapReady) {
      throw new Error('El Mapa no está listo para agregar capa punto');
    }

    const map = this.mapCoreService.getMap();
    const rndcolor = this.mapUtils.generarColor();

    // Normalizar datos a FeatureCollection
    const normalizedData = GeoJsonUtil.normalizeToFeatureCollection(datos);
    
    // Detectar si es capa grande y necesita optimizaciones
    const isLargeLayer = this.shouldOptimizeLayer(normalizedData);
    
    // Optimizar geometría si es necesario (simplificación según zoom)
    let optimizedData = normalizedData;
    if (isLargeLayer) {
      optimizedData = this.optimizeGeometryForZoom(normalizedData);
    }

    // Agregar/actualizar la fuente de datos (idempotente)
    const sourceIdPunto = 'src' + nombrecapa;
    const layerIdPunto = nombrecapa;
    const existingSourcePunto: any = map.getSource(sourceIdPunto);
    
    if (existingSourcePunto && 'setData' in existingSourcePunto) {
      existingSourcePunto.setData(optimizedData);
    } else if (!existingSourcePunto) {
      // Crear configuración optimizada del source con clustering si es capa grande
      const sourceConfig = this.createOptimizedSourceConfig(
        optimizedData, 
        isLargeLayer, 
        true // Habilitar clustering para puntos grandes
      );
      map.addSource(sourceIdPunto, sourceConfig);
    }

    // Obtener valores de estilo o usar valores por defecto
    const circleRadius = estilo?.circleRadius || 5;
    const circleStrokeWidth = estilo?.circleStrokeWidth || 0;
    const circleStroke = estilo?.circleStroke || '#000000';
    const colorExpression = estilo?.colorByAttribute
      ? this.mapUtils.buildColorExpression(estilo.colorByAttribute.attribute, estilo.colorByAttribute.colors)
      : rndcolor;

    // Obtener límites de zoom para capas grandes
    const zoomLimits = this.getZoomLimits(isLargeLayer, 'circle');

    // Agregar capa con la fuente de datos (si no existe)
    let addedCircleLayer = false;
    if (!map.getLayer(layerIdPunto)) {
      const layerConfig: any = {
        'id': nombrecapa,
        'type': 'circle',
        'source': sourceIdPunto,
        ...zoomLimits, // Agregar límites de zoom si es capa grande
        'paint': {
          'circle-radius': circleRadius,
          'circle-color': colorExpression,
          'circle-opacity': 1,
          'circle-stroke-width': circleStrokeWidth,
          'circle-stroke-color': circleStroke
        }
      };
      
      map.addLayer(layerConfig);
      addedCircleLayer = true;
    }

    // Si hay clustering, agregar capa de clusters (solo para capas grandes)
    if (isLargeLayer && !map.getLayer(nombrecapa + '-cluster')) {
      // Capa de clusters (círculos agrupados)
      map.addLayer({
        id: nombrecapa + '-cluster',
        type: 'circle',
        source: sourceIdPunto,
        filter: ['has', 'point_count'],
        ...zoomLimits,
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#51bbd6',
            100,
            '#f1f075',
            750,
            '#f28cb1'
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            20,
            100,
            30,
            750,
            40
          ],
          'circle-opacity': 0.8,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#fff'
        }
      });

      // Capa de etiquetas de clusters (número de puntos)
      map.addLayer({
        id: nombrecapa + '-cluster-count',
        type: 'symbol',
        source: sourceIdPunto,
        filter: ['has', 'point_count'],
        ...zoomLimits,
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
          'text-size': 12
        },
        paint: {
          'text-color': '#000'
        }
      });
    }

    // Agregar popup a la capa solo en la primera alta
    if (addedCircleLayer) {
      this.popupService.agregarPopUp(nombrecapa, atributos);
    }
  }

  /**
   * Agrega una capa de líneas al mapa
   * @param nombrecapa - Nombre/ID de la capa
   * @param datos - GeoJSON con los datos
   * @param atributos - Array de nombres de atributos para el popup
   * @param estilo - Objeto con propiedades de estilo opcionales
   */
  agregaCapaLinea(nombrecapa: string, datos: any, atributos: string[], estilo?: any): void {
    if (!this.mapCoreService.isMapReady) {
      throw new Error('El Mapa no está listo para agregar capa linea');
    }

    const map = this.mapCoreService.getMap();
    const rndcolor = this.mapUtils.generarColor();

    // Normalizar datos a FeatureCollection
    const normalizedData = GeoJsonUtil.normalizeToFeatureCollection(datos);
    
    // Detectar si es capa grande y necesita optimizaciones
    const isLargeLayer = this.shouldOptimizeLayer(normalizedData);
    
    // Optimizar geometría si es necesario (simplificación según zoom)
    let optimizedData = normalizedData;
    if (isLargeLayer) {
      optimizedData = this.optimizeGeometryForZoom(normalizedData);
    }

    // Agregar/actualizar la fuente de datos (idempotente)
    const sourceIdLinea = 'src' + nombrecapa;
    const layerIdLinea = nombrecapa;
    const existingSourceLinea: any = map.getSource(sourceIdLinea);
    
    if (existingSourceLinea && 'setData' in existingSourceLinea) {
      existingSourceLinea.setData(optimizedData);
    } else if (!existingSourceLinea) {
      // Crear configuración optimizada del source
      const sourceConfig = this.createOptimizedSourceConfig(
        optimizedData, 
        isLargeLayer, 
        false // No clustering para líneas
      );
      map.addSource(sourceIdLinea, sourceConfig);
    }

    // Obtener valores de estilo o usar valores por defecto
    const lineWidth = estilo?.lineWidth || 5;
    const dashArray = this.mapUtils.getDashArray(estilo?.lineStyle);
    const colorExpression = estilo?.colorByAttribute
      ? this.mapUtils.buildColorExpression(estilo.colorByAttribute.attribute, estilo.colorByAttribute.colors)
      : rndcolor;

    // Obtener límites de zoom para capas grandes
    const zoomLimits = this.getZoomLimits(isLargeLayer, 'line');

    // Agregar capa con la fuente de datos
    const layerConfig: any = {
      'id': nombrecapa,
      'type': 'line',
      'source': sourceIdLinea,
      ...zoomLimits, // Agregar límites de zoom si es capa grande
      'paint': {
        'line-width': lineWidth,
        'line-color': colorExpression,
        'line-opacity': 1
      }
    };

    // Agregar dasharray solo si no es undefined
    if (dashArray) {
      layerConfig.paint['line-dasharray'] = dashArray;
    }

    // Agregar simplificación de líneas para capas grandes
    if (isLargeLayer) {
      layerConfig.paint['line-simplify'] = 0.5; // Simplificación de líneas (0-1)
    }

    let addedLineLayer = false;
    if (!map.getLayer(layerIdLinea)) {
      map.addLayer(layerConfig);
      addedLineLayer = true;
    }

    // Agregar popup a la capa solo en la primera alta
    if (addedLineLayer) {
      this.popupService.agregarPopUp(nombrecapa, atributos);
    }
  }

  /**
   * Agrega una capa de polígonos al mapa
   * @param nombrecapa - Nombre/ID de la capa
   * @param datos - GeoJSON con los datos
   * @param atributos - Array de nombres de atributos para el popup
   * @param estilo - Objeto con propiedades de estilo opcionales
   */
  agregaCapaPolig(nombrecapa: string, datos: any, atributos: string[], estilo?: any): void {
    if (!this.mapCoreService.isMapReady) {
      throw new Error('El Mapa no está listo para agregar capa de poligonos');
    }

    const map = this.mapCoreService.getMap();
    const rndcolor = this.mapUtils.generarColor();
    const borderColor = estilo?.borderColor || this.mapUtils.generarColor();

    // Normalizar datos a FeatureCollection
    const normalizedData = GeoJsonUtil.normalizeToFeatureCollection(datos);
    
    // Detectar si es capa grande y necesita optimizaciones
    const isLargeLayer = this.shouldOptimizeLayer(normalizedData);
    
    // Optimizar geometría si es necesario (simplificación según zoom)
    let optimizedData = normalizedData;
    if (isLargeLayer) {
      optimizedData = this.optimizeGeometryForZoom(normalizedData);
    }

    // Agregar/actualizar la fuente de datos (idempotente)
    const sourceIdPolig = 'src' + nombrecapa;
    const layerIdPolig = nombrecapa;
    const existingSourcePolig: any = map.getSource(sourceIdPolig);
    
    if (existingSourcePolig && 'setData' in existingSourcePolig) {
      existingSourcePolig.setData(optimizedData);
    } else if (!existingSourcePolig) {
      // Crear configuración optimizada del source
      const sourceConfig = this.createOptimizedSourceConfig(
        optimizedData, 
        isLargeLayer, 
        false // No clustering para polígonos
      );
      map.addSource(sourceIdPolig, sourceConfig);
    }

    // Obtener valores de estilo o usar valores por defecto
    const fillOpacity = estilo?.fillOpacity !== undefined ? estilo.fillOpacity : 1;
    const borderWidth = estilo?.borderWidth !== undefined ? estilo.borderWidth : 1;
    const colorExpression = estilo?.colorByAttribute
      ? this.mapUtils.buildColorExpression(estilo.colorByAttribute.attribute, estilo.colorByAttribute.colors)
      : rndcolor;

    // Obtener límites de zoom para capas grandes
    const zoomLimits = this.getZoomLimits(isLargeLayer, 'fill');

    // Agregar capa con la fuente de datos (si no existe)
    let addedFillLayer = false;
    if (!map.getLayer(layerIdPolig)) {
      map.addLayer({
        'id': nombrecapa,
        'type': 'fill',
        'source': sourceIdPolig,
        ...zoomLimits, // Agregar límites de zoom si es capa grande
        'paint': {
          'fill-color': colorExpression,
          'fill-opacity': fillOpacity,
          'fill-outline-color': borderColor
        }
      });
      addedFillLayer = true;
    }

    // Agregar capa de borde separada SOLO si borderWidth > 0 (optimización)
    // Esto evita renderizar una capa adicional innecesaria cuando no hay borde
    if (borderWidth > 0 && !map.getLayer(nombrecapa + '-outline')) {
      map.addLayer({
        id: nombrecapa + '-outline',
        type: 'line',
        source: sourceIdPolig,
        ...zoomLimits, // Agregar límites de zoom también al outline
        paint: {
          'line-color': borderColor,
          'line-width': borderWidth,
          'line-opacity': fillOpacity // Sincronizar opacidad con el fill
        }
      });
    }

    // Agregar popup a la capa solo en la primera alta
    if (addedFillLayer) {
      this.popupService.agregarPopUp(nombrecapa, atributos);
    }
  }

  /**
   * Alterna la visibilidad de una capa
   * @param idcapa - ID de la capa
   * @param visible - true para visible, false para oculta
   */
  alternarCapa(idcapa: string, visible: boolean): void {
    const map = this.mapCoreService.getMap();
    const visibility = visible ? 'visible' : 'none';
    
    // Alternar capa principal
    if (map.getLayer(idcapa)) {
      map.setLayoutProperty(idcapa, 'visibility', visibility);
    }
    
    // Alternar outline si existe (polígonos)
    const outlineId = idcapa + '-outline';
    if (map.getLayer(outlineId)) {
      map.setLayoutProperty(outlineId, 'visibility', visibility);
    }
    
    // Alternar capas de clusters si existen (puntos con clustering)
    const clusterId = idcapa + '-cluster';
    const clusterCountId = idcapa + '-cluster-count';
    if (map.getLayer(clusterId)) {
      map.setLayoutProperty(clusterId, 'visibility', visibility);
    }
    if (map.getLayer(clusterCountId)) {
      map.setLayoutProperty(clusterCountId, 'visibility', visibility);
    }
  }

  /**
   * Quita una capa del mapa y de la lista
   * @param idcapa - ID de la capa a quitar
   */
  quitarCapa(idcapa: string): void {
    // Eliminación en cascada (hijos filtrados) + liberar memoria cache
    const descendants = this.getDescendants(idcapa);
    // Primero borrar hijos (de más profundo a más superficial)
    descendants.reverse().forEach((child) => this.removeLayerInternal(child));
    this.removeLayerInternal(idcapa);
  }

  private getDescendants(rootName: string): string[] {
    const result: string[] = [];
    const visit = (parent: string) => {
      for (const [name, meta] of this.layerMeta.entries()) {
        if (meta.parent === parent) {
          result.push(name);
          visit(name);
        }
      }
    };
    visit(rootName);
    return result;
  }

  private removeLayerInternal(layerName: string): void {
    const map = this.mapCoreService.getMap();
    const sourceId = 'src' + layerName;

    try {
      // Remover la capa principal si existe
      if (map.getLayer(layerName)) {
        map.removeLayer(layerName);
      }
      
      // Remover outline si existe (polígonos)
      const outlineId = layerName + '-outline';
      if (map.getLayer(outlineId)) {
        map.removeLayer(outlineId);
      }
      
      // Remover capas de clusters si existen (puntos con clustering)
      const clusterId = layerName + '-cluster';
      const clusterCountId = layerName + '-cluster-count';
      if (map.getLayer(clusterId)) {
        map.removeLayer(clusterId);
      }
      if (map.getLayer(clusterCountId)) {
        map.removeLayer(clusterCountId);
      }

      // Remover la fuente si existe (esto también elimina los clusters)
      if (map.getSource(sourceId)) {
        map.removeSource(sourceId);
      }
    } catch (err) {
      // Evitar que errores en MapLibre rompan el flujo de la app
      console.warn('[LayerService] No se pudo quitar la capa o la fuente:', layerName, err);
    }

    // Remover de la lista interna
    const indice = this.listacapas2.findIndex((item: any) => item.nombre === layerName);
    if (indice !== -1) {
      this.listacapas2.splice(indice, 1);
    }

    // Liberar memoria cache/meta/estado
    this.layerDataCache.delete(layerName);
    this.layerState.delete(layerName);
    this.layerMeta.delete(layerName);
  }

  /**
   * Limpia todas las capas cargadas por el usuario del mapa y libera cache.
   * Se usa al salir del visualizador / recargar página.
   */
  clearAllLayersAndCache(): void {
    const list = (this.listacapas2 || []).slice();
    // Borrar en cascada desde cada root (quitarCapa ya maneja cascada)
    list.forEach((c) => {
      try {
        this.quitarCapa(c.nombre);
      } catch {}
    });

    // Asegurar limpieza total (por si quedaron huérfanas)
    this.listacapas2 = [];
    this.layerDataCache.clear();
    this.layerMeta.clear();
    this.layerState.clear();
  }

  /**
   * Agrega una capa automáticamente con soporte de paginación
   * Detecta automáticamente si la capa es grande y carga todas las páginas
   * 
   * @param capa - Objeto con información de la capa (nombre, type, atributos)
   * @param pageSize - Tamaño de página para paginación (por defecto 50000)
   */
  agregaCapaAutomatico(capa: any, pageSize: number = 50000): void {
    console.log('=== [LayerService] agregaCapaAutomatico INICIADO ===');
    console.log('Capa recibida:', capa);
    console.log('PageSize:', pageSize);

    // Preparar datos de la capa (filtrar atributo 'geom' si existe)
    const datos_capa = [capa.nombre, ...capa.atributos.filter((attr: string) => attr !== 'geom')];
    console.log('Datos de capa preparados:', datos_capa);

    // Marcar como loading mientras trae y combina páginas
    this.layerState.set(capa?.nombre, 'loading');

    // Usar CapasService para obtener datos con paginación automática
    console.log('=== LLAMANDO A CapasService.getCapaPaginada ===');
    this.capasService.getCapaPaginada(datos_capa, pageSize).subscribe({
      next: (res: any) => {
        console.log('=== [LayerService] RESPUESTA RECIBIDA ===');
        console.log('Response completa:', res);
        
        let datos = res[0]?.row_to_json;
        // Normalizar y cachear para filtros client-side (sin BD)
        try {
          const fc = GeoJsonUtil.normalizeToFeatureCollection(datos);
          this.cacheLayerData(capa.nombre, fc, {
            isFiltered: false,
            root: capa.nombre,
            geometryTypeRaw: String(capa?.type || ''),
          });
          datos = fc;
        } catch (e) {
          this.layerState.set(capa?.nombre, 'error');
        }
        console.log('Datos extraídos:', datos);
        console.log('Número de features:', datos?.features?.length);

        // Procesar datos para agregar al mapa
        const nombrecapa = datos_capa[0];
        const pk = datos_capa[1];
        console.log('Nombre de capa:', nombrecapa);
        console.log('PK:', pk);
        console.log('Tipo de capa:', capa.type);

        // Determinar tipo de geometría y agregar capa correspondiente
        if (capa.type === 'MULTIPOLYGON') {
          console.log('Agregando capa de polígonos');
          this.agregaCapaPolig(capa.nombre, datos, datos_capa.slice(2));
        } else if (capa.type === 'POINT') {
          console.log('Agregando capa de puntos');
          this.agregaCapaPunto(capa.nombre, datos, datos_capa.slice(2));
        } else if (capa.type === 'MULTILINESTRING') {
          console.log('Agregando capa de líneas');
          this.agregaCapaLinea(capa.nombre, datos, datos_capa.slice(2));
        }

        console.log('=== [LayerService] CAPA AGREGADA EXITOSAMENTE ===');
      },
      error: (err) => {
        console.error('=== [LayerService] ERROR EN CARGA ===');
        console.error('Error completo:', err);
        console.error('Error message:', err.message);
        console.error('Error status:', err.status);

        // Manejo mejorado de errores con información específica
        const isNormalized422 = err && err.code === 422;
        const message = isNormalized422
          ? (err.message || 'Solicitud no procesable (422).')
          : `Ocurrió un error al cargar la capa ${capa.nombre}`;

        console.error('Mensaje de error para mostrar:', message);

        this.errorHandler.showError(
          message + ' Si el problema persiste, contacte al administrador del sistema.',
          'Error de Carga'
        );
        this.layerState.set(capa?.nombre, 'error');
      }
    });
  }

  /**
   * Agrega una capa con filtros y soporte de paginación
   * Detecta automáticamente si la capa filtrada es grande y carga todas las páginas
   * 
   * @param capa - Objeto con información de la capa y filtros
   * @param nombre_capa - Nombre de la capa filtrada
   * @param pageSize - Tamaño de página para paginación (por defecto 50000)
   */
  agregaCapaAutomaticoFiltro(capa: any, nombre_capa: string, pageSize: number = 50000): void {
    // datos_capa: [nombre, pk, ...atributos visibles]
    // El payload ya viene con atributos como array de strings desde FilterBuilder.buildFilterPayload
    const pk = (capa && (capa.pk || capa.PK)) ? (capa.pk || capa.PK) : 'id';
    
    // Los atributos vienen del payload como array de strings
    // Si viene como array de objetos, extraer los nombres
    let atributos: string[] = [];
    if (Array.isArray(capa.atributos)) {
      atributos = capa.atributos
        .map((attr: any) => {
          if (attr && typeof attr === 'object' && attr.nombre) {
            return attr.nombre;
          }
          if (typeof attr === 'string') {
            return attr;
          }
          return null;
        })
        .filter((attr: string | null): attr is string => attr !== null && attr !== 'geom');
    }
    
    const datos_capa = [nombre_capa, pk, ...atributos];
    
    if (typeof window !== 'undefined') {
      console.debug('[LayerService.agregaCapaAutomaticoFiltro] Preparando capa:', {
        nombre_capa,
        pk,
        atributos,
        datos_capa,
        tipo: capa.type
      });
    }

    // Usar CapasService para obtener datos con paginación automática para capas filtradas
    this.capasService.getCapaFiltroPaginada(capa, pageSize).subscribe({
      next: (res: any) => {
        // getCapaFiltroPaginada retorna directamente un FeatureCollection
        // No necesita extracción de row_to_json como en agregaCapaAutomatico
        let datos = res;
        
        // Validar/normalizar a FeatureCollection antes de agregar al mapa
        try {
          datos = GeoJsonUtil.normalizeToFeatureCollection(datos);
          if (typeof window !== 'undefined') {
            console.debug('[LayerService.agregaCapaAutomaticoFiltro] datos normalizados:', {
              type: datos?.type,
              features: Array.isArray(datos?.features) ? datos.features.length : 'n/a',
              nombre_capa: nombre_capa,
              atributos: datos_capa.slice(2)
            });
          }
          
          // Validar que hay features antes de agregar
          if (!datos || !datos.features || datos.features.length === 0) {
            console.warn('[LayerService.agregaCapaAutomaticoFiltro] No hay features en los datos filtrados');
            Swal.fire({
              icon: 'info',
              title: 'Sin resultados',
              text: `No se encontraron registros que coincidan con los filtros aplicados para la capa "${nombre_capa}".`
            });
            return;
          }
        } catch (e: any) {
          console.warn('[LayerService.agregaCapaAutomaticoFiltro] datos inválidos recibidos para añadir al mapa', e);
          this.errorHandler.showError(
            'La respuesta del servidor no es un GeoJSON válido. No se pudo agregar la capa filtrada.',
            'Datos inválidos'
          );
          return;
        }

        // Determinar tipo de geometría y agregar capa correspondiente
        // Usar el mismo nombre de capa que se pasó como parámetro
        if (capa.type === 'MULTIPOLYGON') {
          this.agregaCapaPolig(nombre_capa, datos, datos_capa.slice(2));
        } else if (capa.type === 'POINT') {
          this.agregaCapaPunto(nombre_capa, datos, datos_capa.slice(2));
        } else if (capa.type === 'MULTILINESTRING') {
          this.agregaCapaLinea(nombre_capa, datos, datos_capa.slice(2));
        } else {
          console.warn('[LayerService.agregaCapaAutomaticoFiltro] Tipo de geometría no reconocido:', capa.type);
          // Intentar agregar como línea por defecto si no se reconoce el tipo
          this.agregaCapaLinea(nombre_capa, datos, datos_capa.slice(2));
        }
      },
      error: (err) => {
        // Manejo mejorado de errores con información específica
        const isNormalized422 = err && err.code === 422;
        const message = isNormalized422
          ? (err.message || 'Solicitud no procesable (422).')
          : `Ocurrió un error al cargar la capa filtrada ${nombre_capa}`;

        this.errorHandler.showError(
          message + ' Si el problema persiste, contacte al administrador del sistema.',
          'Error de Carga'
        );
      }
    });
  }

  /**
   * Método específico para agregar capa de cortes
   * @param to_json - GeoJSON con datos de cortes
   * @param doruce - ID o identificador del corte
   */
  agregaCapaCORTE(to_json: any, doruce: any): void {
    const rutas = ['Corte' + doruce, 'id', 'diametro', 'material', 'fecha', 'profundida', 'longitud'];
    const nombrecapa = rutas.shift()!;
    const pk = rutas.shift();
    
    this.agregaCapaLinea('Corte' + doruce, to_json, rutas);
    
    // Actualizar leyendas (esto debería estar en MapCoreService, pero por compatibilidad)
    const leyendas = this.mapCoreService.getLeyendas();
    if (leyendas) {
      leyendas.nombrecapa = 'Corte' + doruce;
    }
  }

  /**
   * Método demo para cargar múltiples capas de ejemplo
   * @deprecated Solo para pruebas/demos
   */
  agregaCapaDemo(): void {
    // Red de distribución
    const red = ['red', 'id', 'tipo', 'comentario', 'diametro', 'material', 'fecha', 'profundida', 'longitud', 'source'];
    this.capasService.getCapa(red).subscribe({
      next: (res: any) => {
        const datos = res[0]?.row_to_json;
        const nombrecapa = red[0];
        const pk = red[1];
        this.agregaCapaLinea('Red de distribucion', datos, red.slice(2));
        const leyendas = this.mapCoreService.getLeyendas();
        if (leyendas) {
          leyendas.red = 'Red de distribucion';
        }
      },
      error: (err) => {
        const isNormalized422 = err && err.code === 422;
        const message = isNormalized422 ? (err.message || 'Solicitud no procesable (422).') : 'Ocurrió un error al cargar la capa';
        this.errorHandler.showError(message, 'Error');
      }
    });

    // Rutas nacionales
    const rutas = ['rutas_nacionales', 'id', 'codigo', 'caracteris'];
    this.capasService.getCapa(rutas).subscribe({
      next: (res: any) => {
        const datos = res[0]?.row_to_json;
        const nombrecapa = rutas[0];
        const pk = rutas[1];
        this.agregaCapaLinea('Rutas Nacionales', datos, rutas.slice(2));
        const leyendas = this.mapCoreService.getLeyendas();
        if (leyendas) {
          leyendas.nombrecapa = 'Rutas Nacionales';
        }
      },
      error: (err) => {
        const isNormalized422 = err && err.code === 422;
        const message = isNormalized422 ? (err.message || 'Solicitud no procesable (422).') : 'Ocurrió un error al cargar la capa';
        this.errorHandler.showError(message, 'Error');
      }
    });

    // Rutas provinciales primarias
    const rutas_prov_primaria = ['rutas_prov_primaria', 'id', 'codigo', 'caracteris'];
    this.capasService.getCapa(rutas_prov_primaria).subscribe({
      next: (res: any) => {
        const datos = res[0]?.row_to_json;
        const nombrecapa = rutas_prov_primaria[0];
        const pk = rutas_prov_primaria[1];
        this.agregaCapaLinea('Rutas Prov Primaria', datos, rutas_prov_primaria.slice(2));
        const leyendas = this.mapCoreService.getLeyendas();
        if (leyendas) {
          leyendas.nombrecapa = 'Rutas Prov Primaria';
        }
      },
      error: (err) => {
        const isNormalized422 = err && err.code === 422;
        const message = isNormalized422 ? (err.message || 'Solicitud no procesable (422).') : 'Ocurrió un error al cargar la capa';
        this.errorHandler.showError(message, 'Error');
      }
    });

    // Rutas provinciales secundarias
    const rutas_prov_secundaria = ['rutas_prov_secundaria', 'id', 'codigo', 'caracteris'];
    this.capasService.getCapa(rutas_prov_secundaria).subscribe({
      next: (res: any) => {
        const datos = res[0]?.row_to_json;
        const nombrecapa = rutas_prov_secundaria[0];
        const pk = rutas_prov_secundaria[1];
        this.agregaCapaLinea('Rutas Prov Secundaria', datos, rutas_prov_secundaria.slice(2));
        const leyendas = this.mapCoreService.getLeyendas();
        if (leyendas) {
          leyendas.nombrecapa = 'Rutas Prov Secundaria';
        }
      },
      error: (err) => {
        const isNormalized422 = err && err.code === 422;
        const message = isNormalized422 ? (err.message || 'Solicitud no procesable (422).') : 'Ocurrió un error al cargar la capa';
        this.errorHandler.showError(message, 'Error');
      }
    });

    // Forestación
    const forestacion_rec_demo = ['forestacion_rec_demo', 'id', 'superficie', 'especie'];
    this.capasService.getCapa(forestacion_rec_demo).subscribe({
      next: (res: any) => {
        const datos = res[0]?.row_to_json;
        const nombrecapa = forestacion_rec_demo[0];
        const pk = forestacion_rec_demo[1];
        this.agregaCapaPolig('Forestacion', datos, forestacion_rec_demo.slice(2));
        const leyendas = this.mapCoreService.getLeyendas();
        if (leyendas) {
          leyendas.forestacion_rec_demo = 'Forestacion';
        }
      },
      error: (err) => {
        const isNormalized422 = err && err.code === 422;
        const message = isNormalized422 ? (err.message || 'Solicitud no procesable (422).') : 'Ocurrió un error al cargar la capa';
        this.errorHandler.showError(message, 'Error');
      }
    });

    // Puntos
    const puntos = ['puntos_red', 'id', 'Tipo'];
    this.capasService.getCapa(puntos).subscribe({
      next: (res: any) => {
        const datos = res[0]?.row_to_json;
        const nombrecapa = puntos[0];
        const pk = puntos[1];
        this.agregaCapaPunto('Puntosred', datos, puntos.slice(2));
        const leyendas = this.mapCoreService.getLeyendas();
        if (leyendas) {
          leyendas.puntos = 'Puntosred';
        }
      },
      error: (err) => {
        const isNormalized422 = err && err.code === 422;
        const message = isNormalized422 ? (err.message || 'Solicitud no procesable (422).') : 'Ocurrió un error al cargar la capa';
        this.errorHandler.showError(message, 'Error');
      }
    });
  }
}

