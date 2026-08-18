import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { MapCoreService } from '../../../core/services/map-core.service';
import { LayerService } from '../../map/services/layer.service';
import { CapasService } from '../../capas/services/capas.service';
import { ErrorHandlerService } from '../../../shared/services/error-handler.service';
import { 
  AnyLayerSnapshot, 
  LayerSnapshotV2, 
  SnapshotLayerV2, 
  SnapshotUtil,
  LayerSnapshotV1
} from '../../../shared/utils/snapshot.util';
import { GeometryTypeConverter } from '../../../shared/utils/geometry-type-converter.util';
import { Capa } from '../../../shared/models/capa.model';
import { Map as MapLibreMap } from 'maplibre-gl';
import Swal from 'sweetalert2';
import { SnapshotApiService } from './snapshot-api.service';
import { FilterBuilder, Filtro } from '../../../shared/utils/filter-builder.util';
import { firstValueFrom } from 'rxjs';
import { StorageService } from '../../../core/services/storage.service';
import { PublicMapCreateRequest, PublicMapCreateResponse, PublicMapFilters, PublicMapGetResponse } from '../../../shared/models/public-map-snapshot.model';

/**
 * Servicio para gestión de snapshots de capas
 * Responsabilidades:
 * - Construir snapshots desde capas actuales
 * - Cargar snapshots en el mapa
 * - Generar y copiar links de snapshots
 */
@Injectable({
  providedIn: 'root'
})
export class SnapshotService {
  constructor(
    private layerService: LayerService,
    private mapCoreService: MapCoreService,
    private capasService: CapasService,
    private router: Router,
    private errorHandler: ErrorHandlerService,
    private snapshotApi: SnapshotApiService,
    private storageService: StorageService
  ) {}

  /**
   * Construye un snapshot desde las capas actuales visibles
   */
  buildSnapshotFromCurrentLayers(baseMapId: string): LayerSnapshotV2 | null {
    const lista = this.layerService.getListaCapas?.() || [];
    const capasVisibles = (lista as any[]).filter((c: any) => c?.visible);
    
    if (capasVisibles.length === 0) {
      // Permitir snapshot sin capas (solo vista del mapa)
      const map = this.mapCoreService.isMapReady ? this.mapCoreService.getMap() : undefined;
      const view = map
        ? { center: [map.getCenter().lng, map.getCenter().lat] as [number, number], zoom: map.getZoom() }
        : undefined;
      return {
        v: 2,
        baseMapId,
        view,
        layers: []
      };
    }

    const layers: SnapshotLayerV2[] = [];
    
    capasVisibles.forEach((c: any) => {
      if (c?.isFiltered && c?.snapshotFilter?.payload && c?.snapshotFilter?.geometryType) {
        // Capa con filtros
        layers.push({
          name: String(c.nombre),
          payload: c.snapshotFilter.payload,
          geometryType: String(c.snapshotFilter.geometryType)
        });
      } else if (!c?.isFiltered) {
        // Capa base sin filtros
        const geometryType = c?.snapshotFilter?.geometryType 
          ? String(c.snapshotFilter.geometryType)
          : GeometryTypeConverter.uiToBackend(c?.tipo || 'line');
        
        layers.push({
          name: String(c.nombre),
          payload: undefined,
          geometryType,
          baseLayerName: String(c.nombre)
        });
      }
    });

    const map = this.mapCoreService.isMapReady ? this.mapCoreService.getMap() : undefined;
    const view = map
      ? { center: [map.getCenter().lng, map.getCenter().lat] as [number, number], zoom: map.getZoom() }
      : undefined;

    return {
      v: 2,
      baseMapId,
      view,
      layers
    };
  }

  private flattenFilterChainRules(layerName: string): Array<{ field: string; op: string; value: any }> {
    // Recolectar filtros desde la capa actual hacia sus parents (encadenado)
    const rules: Array<{ field: string; op: string; value: any }> = [];
    const visited = new Set<string>();
    let current: string | undefined = layerName;

    while (current && !visited.has(current)) {
      visited.add(current);
      const meta = this.layerService.getLayerMeta(current);
      if (meta?.filtros && meta.filtros.length > 0) {
        const normalized = FilterBuilder.normalizeFilterRules(meta.filtros);
        normalized.forEach((r) => rules.push({ field: r.field, op: r.op, value: r.value }));
      }
      current = meta?.parent;
    }

    return rules;
  }

  /**
   * Construye el payload requerido por /guardar-mapa-publico usando TODAS las capas visibles.
   * Opción 1: el backend materializa data (consulta BD) y cachea el resultado para el GET público.
   *
   * Nota: soporta múltiples capas filtradas sobre la misma capa base (mismo nombrecapa) porque el backend
   * devuelve cada entrada con su filtro asociado; el front desambiguará por índice al renderizar.
   */
  buildPublicMapCreateRequest(expiresInDays: number = 30): { ok: boolean; payload?: PublicMapCreateRequest; reason?: string } {
    const id_usuario = this.storageService.getIdAsNumber();
    if (id_usuario === null) return { ok: false, reason: 'No se pudo determinar el id de usuario.' };

    const lista = this.layerService.getListaCapas?.() || [];
    const visibles = (lista as any[]).filter((c: any) => c?.visible);

    const capas: PublicMapCreateRequest['capas'] = [];

    for (const c of visibles) {
      if (!c) continue;
      if (c.tipo === 'raster') {
        // Este contrato backend no contempla WMS. Se omite.
        continue;
      }

      const name = String(c.nombre);
      const meta = this.layerService.getLayerMeta(name);

      // Base layer name: para capas filtradas enviamos el root (tabla/capa real)
      const baseName = meta?.root ? String(meta.root) : name;

      const rules = meta?.isFiltered ? this.flattenFilterChainRules(name) : [];
      const filters: PublicMapFilters = {
        combinator: 'AND',
        rules
      };

      capas.push({ nombrecapa: baseName, filters });
    }

    const nombre = `Snapshot ${new Date().toISOString()}`;

    return {
      ok: true,
      payload: {
        id_usuario,
        nombre,
        expiresInDays,
        capas
      }
    };
  }

  /**
   * Carga un mapa público (GET /obtener-mapa-publico/:token) renderizando data directamente.
   * No consulta BD desde el front (solo usa el data devuelto).
   */
  loadPublicMapSnapshot(res: PublicMapGetResponse, map: MapLibreMap): Array<{ id: string; label: string; visible: boolean }> {
    const uiLayers: Array<{ id: string; label: string; visible: boolean }> = [];
    const capas = Array.isArray(res?.capas) ? res.capas : [];
    if (capas.length === 0) return uiLayers;

    // Deduplicar IDs: si vienen varias entradas con mismo nombrecapa, renombrar con sufijo _1, _2...
    const counts = new Map<string, number>();

    for (const entry of capas) {
      const baseName = String(entry?.nombrecapa || 'capa');
      const idx = (counts.get(baseName) || 0) + 1;
      counts.set(baseName, idx);

      const displayName = idx === 1 ? baseName : `${baseName}_${idx}`;
      const geojson = entry?.data;
      if (!geojson) continue;

      // Inferir geometría desde el GeoJSON (primer feature)
      let geom: 'POINT' | 'MULTIPOLYGON' | 'MULTILINESTRING' = 'MULTILINESTRING';
      const first = Array.isArray((geojson as any).features) ? (geojson as any).features[0] : undefined;
      const gtype = first?.geometry?.type;
      if (gtype === 'Point' || gtype === 'MultiPoint') geom = 'POINT';
      else if (gtype === 'Polygon' || gtype === 'MultiPolygon') geom = 'MULTIPOLYGON';
      else geom = 'MULTILINESTRING';

      const atributos = this.layerService.getCachedAtributos(displayName).map((a) => a.nombre).filter((n) => n && n !== 'geom');
      // Si no hay cache (primera vez), inferimos atributos desde data rápidamente
      const attrs = atributos.length > 0 ? atributos : (() => {
        const keys = new Set<string>();
        const fs = Array.isArray((geojson as any).features) ? (geojson as any).features : [];
        const sample = Math.min(fs.length, 200);
        for (let i = 0; i < sample; i++) {
          const p = fs[i]?.properties;
          if (p && typeof p === 'object') Object.keys(p).forEach((k) => keys.add(k));
        }
        return Array.from(keys).filter((k) => k && k !== 'geom');
      })();

      // Registrar base desde snapshot (cache + mapa)
      this.layerService.registerVectorBaseLayerFromSnapshot({
        name: displayName,
        geometryTypeRaw: geom,
        geojson: geojson as any,
        atributos: attrs,
        visible: true
      });

      uiLayers.push({ id: displayName, label: displayName, visible: true });
    }

    return uiLayers;
  }

  /**
   * Carga las capas de un snapshot en el mapa
   */
  loadSnapshotLayers(
    snapshot: AnyLayerSnapshot,
    map: MapLibreMap
  ): Array<{ id: string; label: string; visible: boolean }> {
    // Normalizar a formato v2
    const layersToLoad: SnapshotLayerV2[] = snapshot.v === 1
      ? [{
          name: (snapshot as any).snapshotName,
          payload: (snapshot as any).capaFiltroPayload,
          geometryType: (snapshot as any).geometryType
        }]
      : (snapshot as LayerSnapshotV2).layers;

    // Deduplicar capas base por nombre
    const baseLoaded = new Set<string>();
    const uiLayers: Array<{ id: string; label: string; visible: boolean }> = [];

    layersToLoad.forEach((layerSnap) => {
      // Si no tiene payload, es una capa base sin filtros
      if (!layerSnap.payload) {
        const baseLayerName = layerSnap.baseLayerName || layerSnap.name;
        if (!baseLoaded.has(String(baseLayerName))) {
          baseLoaded.add(String(baseLayerName));
          // Usar atributos del snapshot si están disponibles, sino se obtendrán del backend
          const atributosSnapshot = layerSnap.atributos && layerSnap.atributos.length > 0 
            ? layerSnap.atributos 
            : undefined;
          this.registerBaseLayer(baseLayerName, layerSnap.geometryType, uiLayers, atributosSnapshot);
        }
        return;
      }

      // Capa con filtros
      const baseLayerName = (layerSnap.payload && layerSnap.payload.capa) || undefined;
      const pk = (layerSnap.payload && layerSnap.payload.pk) || 'id';
      const atributosRaw = (layerSnap.payload && layerSnap.payload.atributos) || [];
      const atributos: string[] = Array.isArray(atributosRaw) ? atributosRaw.map((a: any) => String(a)) : [];
      const atributosOrdenados: string[] = [pk, ...atributos.filter((a) => a && a !== pk && a !== 'geom')];

      if (baseLayerName && !baseLoaded.has(String(baseLayerName))) {
        baseLoaded.add(String(baseLayerName));
        this.registerBaseLayer(baseLayerName, layerSnap.geometryType, uiLayers, atributosOrdenados);
      }

      // Registrar y cargar capa filtrada
      const payload = { ...(layerSnap.payload || {}), type: layerSnap.geometryType };
      this.layerService.agregaListaCapa({
        id: 0,
        nombre: layerSnap.name,
        color: '#123456',
        visible: true,
        descripcion: layerSnap.name,
        transparencia: 0.75,
        tipo: GeometryTypeConverter.backendToUi(layerSnap.geometryType),
        isFiltered: true
      });
      uiLayers.push({ id: layerSnap.name, label: layerSnap.name, visible: true });
      // Legacy: este formato depende de backend (/capaFiltro). Mantener para compatibilidad histórica.
      // Los snapshots bubble nuevos usan snapshotId + bundle (sin DB).
      this.layerService.agregaCapaAutomaticoFiltro(payload, layerSnap.name);
    });

    return uiLayers;
  }

  /**
   * Registra una capa base en la lista interna
   * Si no se proporcionan atributos o solo se proporciona ['id'], obtiene todos los atributos del backend
   */
  private registerBaseLayer(
    baseLayerName: string,
    geometryType: string,
    uiLayers: Array<{ id: string; label: string; visible: boolean }>,
    atributos?: string[]
  ): void {
    this.layerService.agregaListaCapa({
      id: 0,
      nombre: String(baseLayerName),
      color: '#123456',
      visible: true,
      descripcion: String(baseLayerName),
      transparencia: 0.75,
      tipo: GeometryTypeConverter.backendToUi(geometryType),
      isFiltered: false
    });
    uiLayers.push({ id: String(baseLayerName), label: String(baseLayerName), visible: true });

    // Si no hay atributos o solo hay 'id', obtener todos los atributos del backend
    const needsAttributes = !atributos || atributos.length === 0 || (atributos.length === 1 && atributos[0] === 'id');
    
    if (needsAttributes) {
      // Obtener atributos del backend
      this.capasService.getAtributoByCapa(baseLayerName).subscribe({
        next: (res: any) => {
          const atributosFromBackend = Array.isArray(res?.atributos) 
            ? res.atributos.map((attr: any) => {
                // Extraer nombre del atributo si viene como objeto
                if (attr && typeof attr === 'object' && attr.nombre) {
                  return attr.nombre;
                }
                return String(attr);
              }).filter((attr: string) => attr && attr !== 'geom')
            : ['id'];
          
          // Agregar la capa con los atributos obtenidos
          try {
            this.layerService.agregaCapaAutomatico({
              nombre: baseLayerName,
              atributos: atributosFromBackend,
              type: geometryType
            });
          } catch (e) {
            console.warn('[SnapshotService] Error al agregar capa con atributos del backend:', e);
          }
        },
        error: (err) => {
          // Si falla obtener atributos, usar solo 'id' como fallback
          console.warn('[SnapshotService] No se pudieron obtener atributos de la capa, usando solo id:', err);
          try {
            this.layerService.agregaCapaAutomatico({
              nombre: baseLayerName,
              atributos: ['id'],
              type: geometryType
            });
          } catch (e) {
            console.warn('[SnapshotService] Error al agregar capa con atributos por defecto:', e);
          }
        }
      });
    } else {
      // Usar los atributos proporcionados
      try {
        this.layerService.agregaCapaAutomatico({
          nombre: baseLayerName,
          atributos,
          type: geometryType
        });
      } catch (e) {
        console.warn('[SnapshotService] Error al agregar capa:', e);
      }
    }
  }

  /**
   * Genera un link de snapshot y lo copia al portapapeles o lo muestra
   */
  async generateSnapshotLink(baseMapId: string): Promise<void> {
    const built = this.buildPublicMapCreateRequest(30);
    if (!built.ok || !built.payload) {
      this.errorHandler.showErrorToast(built.reason || 'No se pudo generar el snapshot.', 'Snapshot');
      return;
    }

    let created: PublicMapCreateResponse;
    try {
      created = await firstValueFrom(this.snapshotApi.createPublicMapSnapshot(built.payload));
    } catch (e: any) {
      this.errorHandler.showErrorToast('No se pudo guardar el snapshot en el servidor.', 'Snapshot');
      return;
    }

    const token = created?.token;
    if (!token) {
      this.errorHandler.showErrorToast('El servidor no devolvió token para el mapa público.', 'Snapshot');
      return;
    }

    const tree = this.router.createUrlTree(['/dashboard/visualizador'], {
      queryParams: { publicToken: token }
    });
    const url = window.location.origin + this.router.serializeUrl(tree);

    // Intentar copiar al portapapeles; si falla, mostrar el link para copiar manualmente.
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        this.errorHandler.showSuccessToast('Link copiado al portapapeles.', 'Snapshot');
        return;
      }
    } catch {}

    Swal.fire({
      icon: 'info',
      title: 'Link de snapshot',
      html: `<div style="text-align:left;word-break:break-all;"><small>${url}</small></div>`,
      confirmButtonText: 'Cerrar'
    });
  }

  /**
   * Aplica la vista (centro y zoom) de un snapshot al mapa
   */
  applySnapshotView(snapshot: AnyLayerSnapshot, map: MapLibreMap): void {
    const view = (snapshot as any).view;
    if (view?.center && typeof view?.zoom === 'number') {
      map.setCenter(view.center);
      map.setZoom(view.zoom);
    }
  }
}

