/**
 * Utilidades para construir y validar filtros de capas
 * Extraído de VisualizadorComponent para reutilización
 */

/**
 * Tipo de dato normalizado para atributos
 */
export type TipoAtributo = 'string' | 'number' | 'date' | 'boolean' | 'geometry' | 'default';

/**
 * Tipo de operador de filtro
 */
export type OperadorFiltro = '=' | '>' | '<' | '>=' | '<=' | '<>' | 'LIKE' | 'ILIKE';

/**
 * Interfaz para atributos de capa
 */
export interface Atributo {
  nombre: string;
  tipo: string; // Tipo raw del backend, se normaliza con normalizeTipo()
}

/**
 * Interfaz para filtros configurados por el usuario
 */
export interface Filtro {
  atributo: Atributo | null;
  operador: OperadorFiltro | string;
  valor: any;
  valor2?: any; // Para rangos de fecha
}

/**
 * Interfaz para reglas de filtro del backend
 */
export interface FilterRule {
  field: string;
  op: string;
  value: any;
}

/**
 * Interfaz para el payload completo de filtros
 */
export interface FilterPayload {
  capa: string;
  pk: string;
  atributos: string[];
  filters: {
    combinator: 'AND' | 'OR';
    rules: FilterRule[];
  };
  orderBy?: Array<{ field: string; dir: 'asc' | 'desc' }>;
}

export class FilterBuilder {
  /**
   * Normaliza tipos provenientes del backend a tipos de UI
   * @param rawTipo - Tipo raw del backend
   * @returns Tipo normalizado
   */
  static normalizeTipo(rawTipo?: string): TipoAtributo {
    if (!rawTipo) return 'default';
    const t = String(rawTipo).toLowerCase().trim();

    // Texto
    const stringSet = new Set([
      'string', 'text', 'character varying', 'varchar', 'char', 'uuid', 'citext'
    ]);
    if (stringSet.has(t)) return 'string';

    // Números
    const numberSet = new Set([
      'number', 'integer', 'int', 'int4', 'int8', 'bigint', 'smallint', 'serial', 'bigserial',
      'double', 'double precision', 'float', 'float4', 'float8', 'decimal', 'numeric', 'real'
    ]);
    if (numberSet.has(t)) return 'number';

    // Fechas
    const dateSet = new Set([
      'date', 'timestamp', 'timestamp without time zone', 'timestamp with time zone',
      'datetime', 'time', 'time without time zone', 'time with time zone'
    ]);
    if (dateSet.has(t)) return 'date';

    // Booleanos
    if (t === 'boolean' || t === 'bool') return 'boolean';

    // Geometría
    if (t === 'geometry' || t === 'geography') return 'geometry';

    return 'default';
  }

  /**
   * Obtiene el nombre legible de un tipo
   * @param tipo - Tipo normalizado
   * @returns Nombre legible del tipo
   */
  static getNombreTipo(tipo: TipoAtributo): string {
    const nombres: { [key in TipoAtributo]: string } = {
      'string': 'Texto',
      'number': 'Número',
      'date': 'Fecha',
      'boolean': 'Booleano',
      'geometry': 'Geometría',
      'default': 'Desconocido'
    };
    return nombres[tipo] || tipo;
  }

  /**
   * Obtiene el icono de FontAwesome para un tipo
   * @param tipo - Tipo normalizado
   * @returns Clase de icono
   */
  static getIconoTipo(tipo: TipoAtributo): string {
    const iconos: { [key in TipoAtributo]: string } = {
      'string': 'fas fa-font',
      'number': 'fas fa-hashtag',
      'date': 'fas fa-calendar-alt',
      'boolean': 'fas fa-check-circle',
      'geometry': 'fas fa-map-marker-alt',
      'default': 'fas fa-question-circle'
    };
    return iconos[tipo] || 'fas fa-question-circle';
  }

  /**
   * Obtiene el tipo UI desde un tipo raw del backend
   * @param rawTipo - Tipo raw del backend
   * @returns Tipo normalizado
   */
  static getTipoUI(rawTipo?: string): TipoAtributo {
    return this.normalizeTipo(rawTipo);
  }

  /**
   * Obtiene el nombre legible desde un tipo raw del backend
   * @param rawTipo - Tipo raw del backend
   * @returns Nombre legible
   */
  static getNombreTipoUI(rawTipo?: string): string {
    return this.getNombreTipo(this.normalizeTipo(rawTipo));
  }

  /**
   * Obtiene el icono desde un tipo raw del backend
   * @param rawTipo - Tipo raw del backend
   * @returns Clase de icono
   */
  static getIconoTipoUI(rawTipo?: string): string {
    return this.getIconoTipo(this.normalizeTipo(rawTipo));
  }

  /**
   * Construye el payload de filtros para enviar al backend
   * @param filtros - Array de filtros configurados por el usuario
   * @param capa - Objeto con información de la capa
   * @returns Payload formateado para el backend
   */
  static buildFilterPayload(filtros: Filtro[], capa: any): FilterPayload {
    const pk = (capa && (capa.pk || capa.PK)) ? (capa.pk || capa.PK) : 'id';
    
    // Extraer nombres de atributos: puede venir como array de strings o array de objetos Atributo
    let atributos: string[] = [];
    if (Array.isArray(capa.atributos)) {
      atributos = capa.atributos
        .map((attr: any) => {
          // Si es un objeto con propiedad 'nombre', extraer el nombre
          if (attr && typeof attr === 'object' && attr.nombre) {
            return attr.nombre;
          }
          // Si es un string, usarlo directamente
          if (typeof attr === 'string') {
            return attr;
          }
          return null;
        })
        .filter((attr: string | null): attr is string => attr !== null && attr !== 'geom');
    }

    const rules: FilterRule[] = [];
    
    filtros.forEach((f: Filtro) => {
      if (!f?.atributo?.nombre) return;
      
      const field = f.atributo.nombre;
      const tipoNormalizado = this.normalizeTipo(f.atributo.tipo);
      const op = (f.operador || '=') as string;

      if (tipoNormalizado === 'date') {
        // Para fechas, crear dos reglas (>= y <=)
        if (f.valor) {
          rules.push({ field, op: '>=', value: f.valor });
        }
        if (f.valor2) {
          rules.push({ field, op: '<=', value: f.valor2 });
        }
      } else {
        let value = f.valor;
        
        // Para LIKE e ILIKE, agregar wildcards si no los tiene
        if ((op === 'LIKE' || op === 'ILIKE') && typeof value === 'string') {
          const hasWildcards = value.includes('%');
          value = hasWildcards ? value : `%${value}%`;
        }
        
        rules.push({ field, op, value });
      }
    });

    const nombreCapa = capa?.nombre || capa?.capa;

    return {
      capa: nombreCapa,
      pk,
      atributos,
      filters: {
        combinator: 'AND',
        rules
      },
      orderBy: [{ field: pk, dir: 'asc' }]
    };
  }

  /**
   * Normaliza las reglas de filtros
   * @param filtros - Array de filtros
   * @returns Array de reglas normalizadas
   */
  static normalizeFilterRules(filtros: Filtro[]): FilterRule[] {
    const rules: FilterRule[] = [];
    
    filtros.forEach((f: Filtro) => {
      if (!f?.atributo?.nombre) return;
      
      const field = f.atributo.nombre;
      const tipoNormalizado = this.normalizeTipo(f.atributo.tipo);
      const op = (f.operador || '=') as string;

      if (tipoNormalizado === 'date') {
        if (f.valor) {
          rules.push({ field, op: '>=', value: f.valor });
        }
        if (f.valor2) {
          rules.push({ field, op: '<=', value: f.valor2 });
        }
      } else {
        let value = f.valor;
        if ((op === 'LIKE' || op === 'ILIKE') && typeof value === 'string') {
          const hasWildcards = value.includes('%');
          value = hasWildcards ? value : `%${value}%`;
        }
        rules.push({ field, op, value });
      }
    });

    return rules;
  }

  /**
   * Valida que los filtros estén completos
   * @param filtros - Array de filtros a validar
   * @returns true si todos los filtros están completos, false en caso contrario
   */
  static validateFilters(filtros: Filtro[]): boolean {
    if (!Array.isArray(filtros) || filtros.length === 0) {
      return false;
    }

    return filtros.every((f: Filtro) => {
      if (!f || !f.atributo || !f.atributo.nombre) return false;
      
      const tipoNormalizado = this.normalizeTipo(f.atributo.tipo);
      
      if (tipoNormalizado === 'date') {
        return !!(f.valor && f.valor2);
      }
      
      const v = f.valor;
      if (v === null || v === undefined) return false;
      if (typeof v === 'string' && v.trim() === '') return false;
      
      return true;
    });
  }

  /**
   * Genera un nombre único para una capa filtrada
   * @param capaNombre - Nombre de la capa original
   * @param filtros - Array de filtros aplicados
   * @param contador - Contador opcional para asegurar unicidad
   * @returns Nombre de capa filtrada
   */
  static buildFilterName(
    capaNombre: string,
    filtros: Filtro[],
    contador?: number
  ): string {
    const attrNames: string[] = filtros
      .map((f: Filtro) => f?.atributo?.nombre)
      .filter((n: string | undefined): n is string => !!n);
    
    const uniqueAttrNames = Array.from(new Set(attrNames));
    const attrSegmentRaw = uniqueAttrNames.length > 0 
      ? uniqueAttrNames.join('_') 
      : 'filtrado';
    
    const attrSegment = attrSegmentRaw
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9_]+/g, '');
    
    let nombreCapaFiltrada = `${capaNombre}_${attrSegment}`;
    
    if (contador !== undefined) {
      nombreCapaFiltrada = `${nombreCapaFiltrada}_${contador}`;
    }
    
    return nombreCapaFiltrada;
  }
}

