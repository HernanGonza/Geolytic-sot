export interface LayerSnapshotV1 {
  v: 1;
  snapshotName: string;
  baseMapId?: string;
  view?: { center: [number, number]; zoom: number };
  capaFiltroPayload: any;
  geometryType: string;
}

export interface SnapshotLayerV2 {
  /** Nombre que se usará como id/nombre de capa en el mapa (read-only) */
  name: string;
  /** Payload para /capaFiltro (FilterBuilder.buildFilterPayload). Si es null/undefined, es una capa base sin filtros */
  payload?: any;
  /** Tipo de geometría raw (POINT/MULTIPOLYGON/MULTILINESTRING) */
  geometryType: string;
  /** Nombre de la capa base (necesario cuando payload es null/undefined) */
  baseLayerName?: string;
  /** Atributos de la capa base (opcional, se obtendrán del backend si no se proporcionan) */
  atributos?: string[];
}

export interface LayerSnapshotV2 {
  v: 2;
  baseMapId?: string;
  view?: { center: [number, number]; zoom: number };
  /** Capas generadas por filtros (una o muchas) */
  layers: SnapshotLayerV2[];
}

export type AnyLayerSnapshot = LayerSnapshotV1 | LayerSnapshotV2;

function toBase64Url(input: string): string {
  // btoa requiere latin1; codificamos a UTF-8 primero.
  const utf8 = encodeURIComponent(input).replace(/%([0-9A-F]{2})/g, (_, p1) =>
    String.fromCharCode(parseInt(p1, 16))
  );
  const b64 = btoa(utf8);
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): string {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (b64.length % 4)) % 4;
  const padded = b64 + '='.repeat(padLen);
  const latin1 = atob(padded);
  const utf8 = Array.prototype.map
    .call(latin1, (c: string) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
    .join('');
  return decodeURIComponent(utf8);
}

export class SnapshotUtil {
  static encode(snapshot: AnyLayerSnapshot): string {
    return toBase64Url(JSON.stringify(snapshot));
  }

  static decode(encoded: string): AnyLayerSnapshot {
    const raw = fromBase64Url(encoded);
    const parsed = JSON.parse(raw);
    if (!parsed || (parsed.v !== 1 && parsed.v !== 2)) {
      throw new Error('Snapshot inválido');
    }
    if (parsed.v === 1) {
      if (!parsed.snapshotName || !parsed.capaFiltroPayload || !parsed.geometryType) {
        throw new Error('Snapshot inválido');
      }
      return parsed as LayerSnapshotV1;
    }
    // v2
    if (!Array.isArray(parsed.layers)) {
      throw new Error('Snapshot inválido');
    }
    // Permitir arrays vacíos para snapshots sin capas (solo vista del mapa)
    return parsed as LayerSnapshotV2;
  }
}


