/**
 * Utilidad para convertir entre tipos de geometría del backend y tipos de UI
 */
export class GeometryTypeConverter {
  /**
   * Convierte tipo de geometría del backend (MULTIPOLYGON, POINT, etc.) a tipo de UI (fill, circle, line)
   */
  static backendToUi(geometryType: string): string {
    if (geometryType === 'MULTIPOLYGON') return 'fill';
    if (geometryType === 'POINT') return 'circle';
    return 'line';
  }

  /**
   * Convierte tipo de UI (fill, circle, line) a tipo de geometría del backend
   */
  static uiToBackend(uiType: string): string {
    if (uiType === 'fill') return 'MULTIPOLYGON';
    if (uiType === 'circle') return 'POINT';
    return 'MULTILINESTRING';
  }

  /**
   * Normaliza un tipo de geometría raw del backend a tipo de UI
   * Maneja variaciones comunes
   */
  static normalizeToUi(geometryType: string | undefined | null): string {
    if (!geometryType) return 'line';
    const normalized = String(geometryType).toUpperCase();
    return this.backendToUi(normalized);
  }
}

