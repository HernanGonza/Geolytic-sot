import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of, throwError } from 'rxjs';
import { map, catchError, switchMap, tap, takeUntil } from 'rxjs/operators';
import { environment } from '../../../../environments/environment.prod';
import { ProgressService } from '../../../services/progress.service';
import { GeoJsonUtil } from '../../../shared/utils/geojson.util';

/**
 * Servicio para manejo de paginación de capas grandes
 * Extraído de AuthService para separar responsabilidades
 */
@Injectable({
  providedIn: 'root'
})
export class CapasPaginationService {
  constructor(
    private httpClient: HttpClient,
    private progressService: ProgressService
  ) {}

  /**
   * Obtiene el total de registros de una capa usando metadatos de paginación
   * @param datos - Array con nombre de capa y atributos
   * @returns Observable con el número total de registros
   */
  getCapaTotal(datos: any): Observable<number> {
    console.log('=== [CapasPaginationService] ENTRANDO A getCapaTotal ===');
    
    // Usar el nuevo formato con metadatos de paginación
    const countRequest = {
      bodyArray: datos,
      limit: 1,
      offset: 0,
      includePaginationInfo: true // Solicitar metadatos de paginación
    };
    
    console.log('Request para obtener total:', countRequest);
    console.log('URL:', environment.api + '/capa');
    
    return this.httpClient.post(environment.api + '/capa', countRequest).pipe(
      switchMap((response: any) => {
        console.log('=== RESPUESTA COMPLETA DEL BACKEND ===');
        console.log('Response completa:', response);
        
        // El backend retorna metadatos de paginación
        const paginationInfo = response.pagination;
        console.log('Pagination info:', paginationInfo);
        console.log('Pagination info totalRecords:', paginationInfo?.totalRecords);
        
        if (paginationInfo && paginationInfo.totalRecords) {
          console.log(`Total de registros detectado desde metadatos: ${paginationInfo.totalRecords}`);
          return of(paginationInfo.totalRecords);
        }
        
        // Fallback: contar features si no hay metadatos
        const features = response.data?.[0]?.row_to_json?.features || [];
        const featureCount = features.length;
        console.log(`Features encontradas: ${featureCount}`);
        
        // Si tiene exactamente 50,000 features, probablemente es una capa grande
        if (featureCount === 50000) {
          console.log(`=== CAPA GRANDE DETECTADA POR NÚMERO DE FEATURES: ${featureCount} ===`);
          console.log('Usando estimación conservadora para capa grande');
          return of(500000); // Estimación conservadora que asegura carga de todas las páginas
        }
        
        console.log(`Capa pequeña detectada: ${featureCount} features`);
        return of(featureCount);
      }),
      catchError(error => {
        console.error('=== ERROR EN getCapaTotal ===');
        console.error('Error completo:', error);
        console.warn('Error al obtener metadatos de paginación, usando fallback:', error);
        
        // Fallback: Intentar con el formato original
        console.log('=== USANDO FALLBACK detectLargeLayerFallback ===');
        return this.detectLargeLayerFallback(datos).pipe(
          tap(result => {
            console.log('=== RESULTADO DEL FALLBACK ===');
            console.log('Resultado:', result);
            console.log('Tipo:', typeof result);
          })
        );
      })
    );
  }

  /**
   * Método fallback para detectar capas grandes usando el formato original
   * @param datos - Array con nombre de capa y atributos
   * @returns Observable con el número total de registros estimado
   */
  private detectLargeLayerFallback(datos: any): Observable<number> {
    console.log('=== USANDO MÉTODO FALLBACK PARA DETECCIÓN ===');
    console.log('Datos enviados al backend:', datos);
    
    // Hacer una llamada con el formato original para verificar si funciona
    return this.httpClient.post(environment.api + '/capa', datos).pipe(
      map((response: any) => {
        console.log('=== RESPUESTA DEL FALLBACK ===');
        console.log('Response completa:', response);
        
        // Si la respuesta es exitosa, contar las features
        const features = response[0]?.row_to_json?.features || [];
        const featureCount = features.length;
        console.log(`Features encontradas en fallback: ${featureCount}`);
        
        // Si tiene exactamente 50000 features, probablemente es una capa grande paginada
        if (featureCount === 50000) {
          console.log(`=== CAPA ${datos[0]} DETECTADA COMO GRANDE (${featureCount} features en primera página) ===`);
          return 500000; // Estimación conservadora para forzar paginación completa
        }
        
        // Si tiene menos de 50000, es una capa pequeña
        console.log(`Capa ${datos[0]} detectada como pequeña (${featureCount} features)`);
        return featureCount;
      }),
      catchError(error => {
        console.error('Error en detección fallback:', error);
        // Si todo falla, asumir que es una capa pequeña
        return of(1);
      })
    );
  }

  /**
   * Obtiene una página específica de una capa usando paginación real
   * @param datos - Array con nombre de capa y atributos
   * @param limit - Tamaño de página
   * @param offset - Desplazamiento para la paginación
   * @returns Observable con datos de la página
   */
  getCapaPage(datos: any, limit: number, offset: number): Observable<any> {
    // Usar el nuevo formato de paginación del backend
    const pageRequest = {
      bodyArray: datos,
      limit: limit,
      offset: offset,
      includePaginationInfo: true // Solicitar metadatos de paginación
    };
    
    return this.httpClient.post(environment.api + '/capa', pageRequest).pipe(
      map((response: any) => {
        // Log de información de la página
        const paginationInfo = response.pagination;
        if (paginationInfo) {
          console.log(`Página cargada: ${paginationInfo.currentPage}/${paginationInfo.totalPages} (${paginationInfo.totalRecords} total)`);
        }
        
        // Retornar en el formato esperado por el frontend (compatible con el formato original)
        return [{
          row_to_json: response.data?.[0]?.row_to_json
        }];
      }),
      catchError(error => {
        console.error(`Error al cargar página (offset: ${offset}, limit: ${limit}):`, error);
        
        // Fallback: Si es la primera página (offset=0), usar método original
        if (offset === 0) {
          console.warn('Usando método original para primera página');
          return this.httpClient.post(environment.api + '/capa', datos);
        } else {
          // Para páginas adicionales, retornar error
          return throwError(() => new Error(`Error al cargar página ${Math.floor(offset / limit) + 1}`));
        }
      })
    );
  }

  /**
   * Carga páginas secuencialmente como fallback cuando la carga paralela falla
   * @param datos - Array con nombre de capa y atributos
   * @param totalPages - Número total de páginas
   * @param pageSize - Tamaño de página
   * @param layerName - Nombre de la capa
   * @returns Observable con datos completos de la capa
   */
  loadPagesSequentially(datos: any, totalPages: number, pageSize: number, layerName: string): Observable<any> {
    console.log(`=== INICIANDO CARGA SECUENCIAL DE ${totalPages} PÁGINAS ===`);
    
    const allFeatures: any[] = [];
    let loadedPages = 0;
    
    // Crear un Observable que cargue las páginas una por una
    return new Observable(observer => {
      const loadNextPage = (pageIndex: number) => {
        if (pageIndex >= totalPages) {
          // Todas las páginas cargadas
          console.log(`=== CARGA SECUENCIAL COMPLETADA ===`);
          console.log(`Total de features cargadas: ${allFeatures.length}`);
          
          const combinedGeoJSON = {
            type: "FeatureCollection",
            features: allFeatures
          };
          
          this.progressService.completeProgress();
          
          observer.next([{
            row_to_json: combinedGeoJSON
          }]);
          observer.complete();
          return;
        }
        
        const offset = pageIndex * pageSize;
        console.log(`Cargando página ${pageIndex + 1}/${totalPages} secuencialmente (offset: ${offset})`);
        
        this.getCapaPage(datos, pageSize, offset).subscribe({
          next: (response) => {
            if (response && response[0]?.row_to_json?.features) {
              const features = response[0].row_to_json.features;
              allFeatures.push(...features);
              loadedPages++;
              
              console.log(`Página ${pageIndex + 1} cargada: ${features.length} registros`);
              this.progressService.updateProgress(pageIndex + 1, features.length);
              
              // Continuar con la siguiente página
              setTimeout(() => loadNextPage(pageIndex + 1), 100); // Pequeña pausa entre páginas
            } else {
              console.warn(`Página ${pageIndex + 1} sin datos, continuando...`);
              setTimeout(() => loadNextPage(pageIndex + 1), 100);
            }
          },
          error: (error) => {
            console.error(`Error en página ${pageIndex + 1} secuencial:`, error);
            console.log(`Continuando con página ${pageIndex + 2}...`);
            
            // Continuar con la siguiente página aunque esta falle
            setTimeout(() => loadNextPage(pageIndex + 1), 100);
          }
        });
      };
      
      // Iniciar carga desde la primera página
      loadNextPage(0);
    });
  }

  /**
   * Obtiene el total de registros de una capa filtrada sin cargar los datos
   * @param capa - Objeto con información de la capa y filtros
   * @returns Observable con el número total de registros filtrados
   */
  getCapaFiltroTotal(capa: any): Observable<number> {
    // Hacer una llamada con limit=1 para obtener solo el conteo
    const countRequest = {
      ...capa,
      limit: 1,
      offset: 0,
      countOnly: true // Flag para indicar que solo queremos el conteo
    };
    
    return this.httpClient.post(environment.api + '/capaFiltro', countRequest).pipe(
      map((response: any) => {
        // El backend debería retornar el total en el header o en la respuesta
        // Por ahora, asumimos que viene en response.total
        return response.total || response[0]?.total || 1;
      }),
      catchError(error => {
        // Si falla la detección, asumir que es una capa pequeña
        console.warn('No se pudo detectar el tamaño de la capa filtrada, asumiendo capa pequeña:', error);
        return of(1);
      })
    );
  }

  /**
   * Obtiene una página específica de una capa filtrada
   * @param capa - Objeto con información de la capa y filtros
   * @param limit - Tamaño de página
   * @param offset - Desplazamiento para la paginación
   * @returns Observable con datos de la página filtrada
   */
  getCapaFiltroPage(capa: any, limit: number, offset: number): Observable<any> {
    const pageRequest = {
      ...capa,
      limit: limit,
      offset: offset
    };
    
    return this.httpClient.post(environment.api + '/capaFiltro', pageRequest).pipe(
      map((response: any) => {
        const data = response?.data;
        // Usar GeoJsonUtil para normalización
        const fc = GeoJsonUtil.normalizeToFeatureCollection(data);
        if (typeof window !== 'undefined') {
          console.debug('[CapasPaginationService.getCapaFiltroPage] data normalized:', {
            type: fc?.type,
            features: Array.isArray(fc?.features) ? fc.features.length : 'n/a'
          });
        }
        return fc;
      })
    );
  }
}

