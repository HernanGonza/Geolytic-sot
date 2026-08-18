import { Injectable } from '@angular/core';

/**
 * Servicio de utilidades para mapas
 * Extraído de MapService para reutilización
 */
@Injectable({
  providedIn: 'root'
})
export class MapUtilsService {
  /**
   * Genera un color hexadecimal aleatorio
   * @returns Color en formato hexadecimal (#RRGGBB)
   */
  generarColor(): string {
    const letters = '0123456789ABCDEF';
    let rndcolor = '#';
    for (let i = 0; i < 6; i++) {
      rndcolor += letters[Math.floor(Math.random() * 16)];
    }
    return rndcolor;
  }

  /**
   * Convierte un estilo de línea a dash-array de MapLibre
   * @param lineStyle - Tipo de línea ('solid', 'dashed', 'dotted')
   * @returns Array de números para dash-array o undefined para sólida
   */
  getDashArray(lineStyle?: 'solid' | 'dashed' | 'dotted'): number[] | undefined {
    switch (lineStyle) {
      case 'dashed':
        return [5, 3];
      case 'dotted':
        return [1, 2];
      case 'solid':
      default:
        return undefined;
    }
  }

  /**
   * Construye expresión de MapLibre para colores por atributo
   * @param atributo - Nombre del atributo
   * @param mapeoColores - Objeto con mapeo de valores a colores
   * @returns Expresión de MapLibre para usar en paint properties
   */
  buildColorExpression(atributo: string, mapeoColores: { [value: string]: string }): any {
    const matchExpression: any = ['match', ['get', atributo]];
    
    Object.entries(mapeoColores).forEach(([valor, color]) => {
      matchExpression.push(valor);
      matchExpression.push(color);
    });
    
    // Color por defecto si no coincide ningún valor
    matchExpression.push('#808080');
    
    return matchExpression;
  }
}

