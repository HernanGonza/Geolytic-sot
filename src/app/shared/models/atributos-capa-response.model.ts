/**
 * Modelos para respuestas de atributos de capas
 */
import { Atributo } from '../../shared/utils/filter-builder.util';

/**
 * Respuesta del servicio al obtener atributos de una capa
 */
export interface AtributosCapaResponse {
  atributos: Atributo[];
  nombre?: string;
  capa?: string;
  type?: string; // Tipo de geometría: 'MULTIPOLYGON', 'POINT', 'MULTILINESTRING', etc.
  // Cualquier otra propiedad adicional que pueda venir del backend
  [key: string]: any;
}

