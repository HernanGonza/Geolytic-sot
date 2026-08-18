import { FeatureCollection } from 'geojson';
import { Filtro } from '../utils/filter-builder.util';

export interface SnapshotBundleView {
  center: [number, number];
  zoom: number;
}

export type SnapshotBundleLayer =
  | SnapshotBundleVectorBaseLayer
  | SnapshotBundleVectorDerivedLayer
  | SnapshotBundleWmsLayer;

export interface SnapshotBundleVectorBaseLayer {
  kind: 'vector_base';
  /** Identificador/nombre de la capa base */
  name: string;
  /** Tipo raw (POINT/MULTIPOLYGON/MULTILINESTRING) */
  geometryType: string;
  /** Lista de atributos para popups (strings) */
  atributos: string[];
  /** Dataset completo (FeatureCollection) */
  geojson: FeatureCollection;
  /** Visibilidad inicial */
  visible: boolean;
}

export interface SnapshotBundleVectorDerivedLayer {
  kind: 'vector_derived';
  /** Nombre/ID de la capa filtrada */
  name: string;
  /** Nombre/ID de la capa sobre la que se aplican los filtros (base o filtrada) */
  parentName: string;
  /** Tipo raw (POINT/MULTIPOLYGON/MULTILINESTRING) */
  geometryType: string;
  /** Filtros en formato UI (se evaluarán client-side) */
  filtros: Filtro[];
  /** Visibilidad inicial */
  visible: boolean;
}

export interface SnapshotBundleWmsLayer {
  kind: 'wms';
  name: string;
  url: string;
  layer: string;
  visible: boolean;
}

export interface SnapshotBundle {
  v: 1;
  baseMapId?: string;
  view?: SnapshotBundleView;
  layers: SnapshotBundleLayer[];
}

export interface CreateSnapshotResponse {
  snapshotId: string;
  expiresAt?: string;
}


