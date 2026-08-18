/**
 * Utilidades para normalizar tipos de datos del backend a tipos de UI
 * Extraído de VisualizadorComponent para reutilización
 */
export class TypeNormalizer {
  /**
   * Normaliza tipos provenientes del backend a tipos de UI
   * @param rawTipo - Tipo crudo del backend (ej: 'character varying', 'int4')
   * @returns Tipo normalizado para UI
   */
  static normalizeTipo(
    rawTipo?: string
  ): 'string' | 'number' | 'date' | 'boolean' | 'geometry' | 'default' {
    if (!rawTipo) return 'default';
    
    const t = String(rawTipo).toLowerCase().trim();

    // Texto
    const stringSet = new Set([
      'string', 'text', 'character varying', 'varchar', 'char', 'uuid', 'citext'
    ]);
    if (stringSet.has(t)) return 'string';

    // Números
    const numberSet = new Set([
      'number', 'integer', 'int', 'int4', 'int8', 'bigint', 'smallint',
      'serial', 'bigserial', 'double', 'double precision', 'float',
      'float4', 'float8', 'decimal', 'numeric', 'real'
    ]);
    if (numberSet.has(t)) return 'number';

    // Fechas
    const dateSet = new Set([
      'date', 'timestamp', 'timestamp without time zone',
      'timestamp with time zone', 'datetime', 'time',
      'time without time zone', 'time with time zone'
    ]);
    if (dateSet.has(t)) return 'date';

    // Booleanos
    if (t === 'boolean' || t === 'bool') return 'boolean';

    // Geometría
    if (t === 'geometry' || t === 'geography') return 'geometry';

    return 'default';
  }

  /**
   * Obtiene el icono FontAwesome para un tipo normalizado
   * @param tipo - Tipo normalizado
   * @returns Clase de icono FontAwesome
   */
  static getIconoTipo(tipo: string): string {
    const iconos: { [key: string]: string } = {
      'string': 'fas fa-font',
      'number': 'fas fa-hashtag',
      'date': 'fas fa-calendar-alt',
      'boolean': 'fas fa-check-circle',
      'geometry': 'fas fa-map-marker-alt'
    };
    return iconos[tipo] || 'fas fa-question-circle';
  }

  /**
   * Obtiene el nombre legible para un tipo normalizado
   * @param tipo - Tipo normalizado
   * @returns Nombre legible en español
   */
  static getNombreTipo(tipo: string): string {
    const nombres: { [key: string]: string } = {
      'string': 'Texto',
      'number': 'Número',
      'date': 'Fecha',
      'boolean': 'Booleano',
      'geometry': 'Geometría'
    };
    return nombres[tipo] || tipo;
  }

  /**
   * Obtiene el icono para un tipo crudo del backend
   * @param rawTipo - Tipo crudo del backend
   * @returns Clase de icono FontAwesome
   */
  static getIconoTipoUI(rawTipo?: string): string {
    return this.getIconoTipo(this.normalizeTipo(rawTipo));
  }

  /**
   * Obtiene el nombre legible para un tipo crudo del backend
   * @param rawTipo - Tipo crudo del backend
   * @returns Nombre legible en español
   */
  static getNombreTipoUI(rawTipo?: string): string {
    return this.getNombreTipo(this.normalizeTipo(rawTipo));
  }
}

