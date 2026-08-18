import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of, throwError } from 'rxjs';
import { map, catchError, switchMap, tap, takeUntil } from 'rxjs/operators';
import { environment } from '../../../../environments/environment.prod';
import { GeoJsonUtil } from '../../../shared/utils/geojson.util';
import { ProgressService } from '../../../services/progress.service';
import { CapasPaginationService } from './capas-pagination.service';
import { LoggerService, LogContext } from '../../../shared/services/logger.service';

/**
 * Servicio para gestión de capas (CRUD y obtención de datos)
 * Extraído de AuthService para seguir principio de responsabilidad única
 */
@Injectable({
  providedIn: 'root'
})
export class CapasService {
  constructor(
    private httpClient: HttpClient,
    private paginationService: CapasPaginationService,
    private progressService: ProgressService,
    private logger: LoggerService
  ) {}

  /**
   * Obtiene el listado de capas con filtros opcionales
   * @param datos - Filtros para el listado
   * @returns Observable con listado de capas
   */
  getCapas(datos: any): Observable<any> {
    return this.httpClient.post(environment.api + '/capas', datos);
  }

  /**
   * Obtiene el listado de capas con filtros avanzados
   * @param datos - Array de filtros
   * @returns Observable con listado de capas
   */
  getCapasListado(datos: any[]): Observable<any> {
    return this.httpClient.post(environment.api + '/capas_listado', { filtros: datos });
  }

  /**
   * Obtiene los atributos de una capa específica
   * Intenta múltiples variantes del nombre (mayúsculas, minúsculas, encoded)
   * @param capa - Nombre de la capa
   * @returns Observable con atributos de la capa
   */
  getAtributoByCapa(capa: string): Observable<any> {
    const variantsRaw = [
      capa,
      capa?.toLowerCase?.(),
      capa?.toUpperCase?.()
    ].filter(Boolean) as string[];

    const encodedVariants = variantsRaw.map(v => encodeURIComponent(v));
    const variants = Array.from(new Set<string>([...variantsRaw, ...encodedVariants]));

    const tryVariant = (index: number): Observable<any> => {
      if (index >= variants.length) {
        return throwError(() => ({ status: 404, message: 'Capa no encontrada en atributos' }));
      }
      const candidate = variants[index];
      const url = environment.api + '/atributocapa/' + candidate;
      this.logger.debug(LogContext.CAPAS, `Intentando obtener atributos de capa`, { variant: candidate, url });
      return this.httpClient.get(url).pipe(
        map((res) => {
          this.logger.debug(LogContext.CAPAS, `Atributos obtenidos exitosamente`, { variant: candidate });
          return res;
        }),
        catchError((err) => {
          if (err?.status === 404) {
            return tryVariant(index + 1);
          }
          return throwError(() => err);
        })
      );
    };

    return tryVariant(0);
  }

  /**
   * Obtiene una capa por su ID
   * @param id - ID de la capa
   * @returns Observable con datos de la capa
   */
  getCapaId(id: any): Observable<any> {
    return this.httpClient.get(environment.api + '/capa/' + id);
  }

  /**
   * Guarda una nueva capa
   * @param datos - Datos de la capa a guardar
   * @returns Observable con resultado
   */
  saveCapas(datos: any): Observable<any> {
    return this.httpClient.post(environment.api + '/capas', datos);
  }

  /**
   * Edita una capa existente
   * @param datos - Datos de la capa a editar
   * @returns Observable con resultado
   */
  editCapas(datos: any): Observable<any> {
    return this.httpClient.put(environment.api + '/capa', datos);
  }

  /**
   * Elimina una capa
   * @param id - ID de la capa a eliminar
   * @returns Observable con resultado
   */
  delCapa(id: any): Observable<any> {
    return this.httpClient.delete(environment.api + '/capa/' + id);
  }

  /**
   * Activa/reactiva una capa
   * @param datos - Datos con id y nombre de la capa
   * @returns Observable con resultado
   */
  altaCapas(datos: any): Observable<any> {
    return this.httpClient.post(environment.api + '/reactivar_geometry_estado', datos);
  }

  /**
   * Desactiva una capa (da de baja)
   * @param datos - Datos con id y nombre de la capa
   * @returns Observable con resultado
   */
  bajaCapas(datos: any): Observable<any> {
    return this.httpClient.post(environment.api + '/geometry_estado', datos);
  }

  /**
   * Método original para obtener capa (mantiene compatibilidad con capas pequeñas)
   * @param datos - Array con nombre de capa y atributos
   * @returns Observable con datos de la capa
   */
  getCapa(datos: any): Observable<any> {
    return this.httpClient.post(environment.api + '/capa', datos);
  }

  /**
   * Método para obtener capa con filtros (mantiene compatibilidad)
   * @param datos - Objeto con información de la capa y filtros
   * @returns Observable con datos de la capa filtrada normalizada
   */
  getCapaFiltro(datos: any): Observable<any> {
    return this.httpClient.post(environment.api + '/capaFiltro', datos).pipe(
      map((response: any) => {
        const data = response?.data;
        const fc = GeoJsonUtil.normalizeToFeatureCollection(data);
        if (typeof window !== 'undefined') {
          console.debug('[CapasService.getCapaFiltro] data normalized:', {
            type: fc?.type,
            features: Array.isArray(fc?.features) ? fc.features.length : 'n/a'
          });
        }
        return fc;
      })
    );
  }

  /**
   * Método mejorado para obtener capa con soporte de paginación automática
   * Detecta automáticamente si la capa es grande y carga todas las páginas
   * @param datos - Array con nombre de capa y atributos
   * @param pageSize - Tamaño de página (por defecto 50000)
   * @returns Observable con datos completos de la capa
   */
  getCapaPaginada(datos: any, pageSize: number = 50000): Observable<any> {
    const layerName = datos[0];

    this.logger.group(LogContext.CAPAS, `Cargando capa: ${layerName}`, true);
    this.logger.debug(LogContext.CAPAS, `Iniciando carga de capa`, { layerName, datos, pageSize });

    // Primero, hacer una llamada para obtener el total de registros
    return this.paginationService.getCapaTotal(datos).pipe(
      switchMap(totalRecords => {
        this.logger.info(LogContext.CAPAS, `Total de registros detectado`, { layerName, totalRecords });

        // Si la capa es pequeña (<= pageSize), usar método original pero CON progreso
        if (totalRecords <= pageSize) {
          this.logger.debug(LogContext.CAPAS, `Capa pequeña detectada, usando método original`, { 
            layerName, 
            totalRecords, 
            pageSize 
          });
          
          // Iniciar progreso incluso para capas pequeñas (1 página)
          this.progressService.startProgress(layerName, totalRecords, pageSize);
          
          return this.getCapa(datos).pipe(
            takeUntil(this.progressService.cancel$), // Escuchar cancelaciones
            tap(response => {
              // Actualizar progreso como completado
              this.progressService.updateProgress(1, totalRecords);
              this.progressService.completeProgress();
              this.logger.info(LogContext.CAPAS, `Capa cargada exitosamente`, { layerName, totalRecords });
              this.logger.groupEnd();
            }),
            catchError(error => {
              // No mostrar error si fue cancelado
              const currentState = this.progressService.getCurrentProgress();
              if (currentState.status === 'cancelled') {
                this.logger.warn(LogContext.CAPAS, `Carga cancelada por el usuario`, { layerName });
                this.logger.groupEnd();
                return throwError(() => new Error('Operación cancelada'));
              }
              this.progressService.setError(`Error al cargar ${layerName}: ${error.message}`);
              this.logger.error(LogContext.CAPAS, `Error al cargar capa pequeña`, { layerName, error });
              this.logger.groupEnd();
              return throwError(() => error);
            })
          );
        }

        // Si la capa es grande, iniciar carga paginada
        const totalPages = Math.ceil(totalRecords / pageSize);
        this.logger.info(LogContext.CAPAS, `Capa grande detectada, iniciando carga paginada`, { 
          layerName, 
          totalRecords, 
          totalPages, 
          pageSize 
        });

        this.progressService.startProgress(layerName, totalRecords, pageSize);

        // Intentar carga paralela primero, si falla usar carga secuencial
        this.logger.debug(LogContext.CAPAS, `Iniciando carga paralela`, { totalPages });
        
        // Crear requests para todas las páginas
        const pageRequests: Observable<any>[] = [];

        for (let page = 0; page < totalPages; page++) {
          const offset = page * pageSize;
          this.logger.debug(LogContext.CAPAS, `Creando request para página`, { 
            page: page + 1, 
            totalPages, 
            offset 
          });
          
          const pageRequest = this.paginationService.getCapaPage(datos, pageSize, offset).pipe(
            takeUntil(this.progressService.cancel$), // Escuchar cancelaciones en cada página
            tap(response => {
              // Actualizar progreso cuando se completa cada página
              const recordsInPage = response[0]?.row_to_json?.features?.length || 0;
              const paginationInfo = response.pagination || response[0]?.pagination;

              this.logger.debug(LogContext.CAPAS, `Página completada`, { 
                page: page + 1, 
                totalPages, 
                recordsInPage 
              });
              
              this.progressService.updateProgress(page + 1, recordsInPage);
            }),
            catchError(error => {
              this.logger.warn(LogContext.CAPAS, `Error en página`, { 
                page: page + 1, 
                totalPages, 
                error 
              });
              
              // Si fue cancelado, propagar el error
              const currentState = this.progressService.getCurrentProgress();
              if (currentState.status === 'cancelled') {
                return throwError(() => new Error('Operación cancelada'));
              }
              
              // Continuar con las otras páginas aunque una falle
              return of(null);
            })
          );
          pageRequests.push(pageRequest);
        }

        // Combinar todas las páginas usando forkJoin
        return forkJoin(pageRequests).pipe(
          takeUntil(this.progressService.cancel$), // Escuchar cancelaciones en forkJoin
          map(pageResponses => {
            this.logger.debug(LogContext.CAPAS, `Combinando respuestas de páginas`, { 
              totalPages: pageResponses.length 
            });
            
            // Combinar todas las features de todas las páginas
            const allFeatures: any[] = [];
            let totalLoadedRecords = 0;

            let successfulPages = 0;
            let failedPages = 0;
            
            pageResponses.forEach((response, index) => {
              if (response && response[0]?.row_to_json?.features) {
                const features = response[0].row_to_json.features;
                allFeatures.push(...features);
                totalLoadedRecords += features.length;
                successfulPages++;
                this.logger.debug(LogContext.CAPAS, `Página procesada`, { 
                  page: index + 1, 
                  recordsCount: features.length 
                });
              } else {
                failedPages++;
                this.logger.warn(LogContext.CAPAS, `Página sin datos o inválida`, { page: index + 1 });
              }
            });
            
            this.logger.info(LogContext.CAPAS, `Resumen de carga paralela`, { 
              successfulPages, 
              failedPages, 
              totalPages 
            });
            
            // Si más de la mitad de las páginas fallaron, usar carga secuencial
            if (failedPages > totalPages / 2) {
              this.logger.warn(LogContext.CAPAS, `Demasiadas páginas fallaron, usando carga secuencial`, { 
                failedPages, 
                totalPages 
              });
              throw new Error(`Demasiadas páginas fallaron: ${failedPages}/${totalPages}`);
            }

            this.logger.info(LogContext.CAPAS, `Resumen de carga`, { 
              totalLoadedRecords, 
              totalFeatures: allFeatures.length 
            });

            // Crear GeoJSON combinado
            const combinedGeoJSON = {
              type: "FeatureCollection",
              features: allFeatures
            };

            // Completar progreso
            this.progressService.completeProgress();

            this.logger.info(LogContext.CAPAS, `Capa cargada exitosamente`, { 
              layerName, 
              totalRecords: allFeatures.length 
            });
            this.logger.groupEnd();

            // Retornar en el formato esperado por el frontend
            return [{
              row_to_json: combinedGeoJSON
            }];
          }),
          catchError(error => {
            this.logger.error(LogContext.CAPAS, `Error en carga paginada`, { layerName, error });
            
            // Si fue cancelado, no intentar fallback
            const currentState = this.progressService.getCurrentProgress();
            if (currentState.status === 'cancelled') {
              this.logger.warn(LogContext.CAPAS, `Carga cancelada, no se intenta fallback`, { layerName });
              this.logger.groupEnd();
              return throwError(() => new Error('Operación cancelada por el usuario'));
            }
            
            this.logger.info(LogContext.CAPAS, `Intentando carga secuencial como fallback`, { layerName });
            
            // Fallback: usar carga secuencial
            return this.paginationService.loadPagesSequentially(datos, totalPages, pageSize, layerName);
          })
        );
      }),
      catchError(error => {
        this.logger.error(LogContext.CAPAS, `Error en detección de tamaño`, { layerName, error });
        this.progressService.setError(`Error al detectar tamaño de ${layerName}: ${error.message}`);

        // Fallback: usar método original
        this.logger.info(LogContext.CAPAS, `Usando fallback: método original`, { layerName });
        this.logger.groupEnd();
        return this.getCapa(datos);
      })
    );
  }

  /**
   * Método mejorado para obtener capa con filtros y soporte de paginación
   * Detecta automáticamente si la capa filtrada es grande y carga todas las páginas
   * 
   * @param capa - Objeto con información de la capa y filtros
   * @param pageSize - Tamaño de página (por defecto 50000)
   * @returns Observable con datos completos de la capa filtrada
   */
  getCapaFiltroPaginada(capa: any, pageSize: number = 50000): Observable<any> {
    const layerName = capa.capa || capa.nombre || 'capa_filtrada';
    
    this.logger.group(LogContext.CAPAS, `Cargando capa filtrada: ${layerName}`, true);
    this.logger.debug(LogContext.CAPAS, `Iniciando carga de capa con filtros`, { layerName, filtros: capa });
    
    // Primero, hacer una llamada para obtener el total de registros filtrados
    return this.paginationService.getCapaFiltroTotal(capa).pipe(
      switchMap(totalRecords => {
        this.logger.info(LogContext.CAPAS, `Total de registros filtrados detectado`, { layerName, totalRecords });
        
        // Si la capa filtrada es pequeña (<= pageSize), usar método original
        if (totalRecords <= pageSize) {
          this.logger.debug(LogContext.CAPAS, `Capa filtrada pequeña, usando método original`, { 
            layerName, 
            totalRecords 
          });
          this.logger.groupEnd();
          return this.getCapaFiltro(capa);
        }
        
        // Si la capa filtrada es grande, iniciar carga paginada
        const totalPages = Math.ceil(totalRecords / pageSize);
        this.logger.info(LogContext.CAPAS, `Capa filtrada grande, iniciando carga paginada`, { 
          layerName, 
          totalRecords, 
          totalPages 
        });
        
        this.progressService.startProgress(`${layerName}_filtrada`, totalRecords, pageSize);
        
        const pageRequests: Observable<any>[] = [];
        
        // Crear requests para todas las páginas
        for (let page = 0; page < totalPages; page++) {
          const offset = page * pageSize;
          this.logger.debug(LogContext.CAPAS, `Creando request para página filtrada`, { 
            page: page + 1, 
            totalPages, 
            offset 
          });
          
          const pageRequest = this.paginationService.getCapaFiltroPage(capa, pageSize, offset).pipe(
            tap((response) => {
              // Actualizar progreso cuando se completa cada página
              const recordsInPage = response?.features?.length || 0;
              this.logger.debug(LogContext.CAPAS, `Página filtrada completada`, { 
                page: page + 1, 
                recordsInPage 
              });
              this.progressService.updateProgress(page + 1, recordsInPage);
            })
          );
          pageRequests.push(pageRequest);
        }
        
        // Combinar todas las páginas usando forkJoin
        return forkJoin(pageRequests).pipe(
          map((pageResponses: any[]) => {
            // Combinar todas las features de todas las páginas
            const allFeatures: any[] = [];
            
            pageResponses.forEach((response: any, index) => {
              if (response?.features) {
                allFeatures.push(...response.features);
                this.logger.debug(LogContext.CAPAS, `Página filtrada procesada`, { 
                  page: index + 1, 
                  recordsCount: response.features.length 
                });
              }
            });
            
            // Crear GeoJSON combinado
            const combinedGeoJSON = {
              type: "FeatureCollection",
              features: allFeatures
            };
            
            // Completar progreso
            this.progressService.completeProgress();
            
            this.logger.info(LogContext.CAPAS, `Capa filtrada cargada exitosamente`, { 
              layerName, 
              totalRecords: allFeatures.length 
            });
            this.logger.groupEnd();
            
            // Retornar FeatureCollection directo
            return combinedGeoJSON;
          }),
          catchError(error => {
            // Manejar errores de paginación
            this.logger.error(LogContext.CAPAS, `Error en carga paginada de capa filtrada`, { layerName, error });
            this.progressService.setError(`Error al cargar ${layerName} filtrada: ${error.message}`);
            this.logger.groupEnd();
            return throwError(() => error);
          })
        );
      }),
      catchError(error => {
        // Manejar errores en la detección de tamaño
        this.logger.error(LogContext.CAPAS, `Error en detección de tamaño de capa filtrada`, { layerName, error });
        this.progressService.setError(`Error al detectar tamaño de ${layerName} filtrada: ${error.message}`);
        this.logger.groupEnd();
        return throwError(() => error);
      })
    );
  }
}

