import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment.prod';
import { LoggerService, LogContext } from '../../../shared/services/logger.service';

/**
 * Servicio para gestión de roles
 * Extraído de AuthService para seguir principio de responsabilidad única
 */
@Injectable({
  providedIn: 'root'
})
export class RolesService {
  constructor(
    private httpClient: HttpClient,
    private logger: LoggerService
  ) {}

  /**
   * Obtiene todos los roles
   * @returns Observable con lista de roles
   */
  getRoles(): Observable<any> {
    this.logger.debug(LogContext.ROLES, 'Obteniendo lista de roles');
    return this.httpClient.get(environment.api + '/roles').pipe(
      tap(roles => {
        const count = Array.isArray(roles) ? roles.length : 'N/A';
        this.logger.info(LogContext.ROLES, 'Roles obtenidos exitosamente', { count });
      }),
      catchError(error => {
        this.logger.error(LogContext.ROLES, 'Error al obtener roles', error);
        throw error;
      })
    );
  }

  /**
   * Obtiene un rol por ID
   * @param id - ID del rol
   * @returns Observable con datos del rol
   */
  getRol(id: number): Observable<any> {
    this.logger.debug(LogContext.ROLES, 'Obteniendo rol por ID', { id });
    return this.httpClient.get(environment.api + '/roles/' + id).pipe(
      tap(rol => {
        const rolData = rol as any;
        this.logger.info(LogContext.ROLES, 'Rol obtenido exitosamente', { 
          id, 
          descripcion: rolData?.descripcion 
        });
      }),
      catchError(error => {
        this.logger.error(LogContext.ROLES, 'Error al obtener rol', { id, error });
        throw error;
      })
    );
  }

  /**
   * Crea un nuevo rol
   * @param rol - Datos del rol a crear
   * @returns Observable con resultado
   */
  createRol(rol: any): Observable<any> {
    this.logger.info(LogContext.ROLES, 'Creando nuevo rol', { descripcion: rol?.descripcion });
    return this.httpClient.post<any>(environment.api + '/roles/', rol).pipe(
      tap(result => {
        this.logger.info(LogContext.ROLES, 'Rol creado exitosamente', { 
          descripcion: rol?.descripcion, 
          id: result?.id_rol || result?.id 
        });
      }),
      catchError(error => {
        this.logger.error(LogContext.ROLES, 'Error al crear rol', { descripcion: rol?.descripcion, error });
        throw error;
      })
    );
  }

  /**
   * Actualiza un rol existente
   * @param rol - Datos del rol a actualizar (debe incluir id_rol)
   * @returns Observable con resultado
   */
  updateRol(rol: any): Observable<any> {
    this.logger.info(LogContext.ROLES, 'Actualizando rol', { 
      id: rol.id_rol, 
      descripcion: rol?.descripcion 
    });
    return this.httpClient.put<any>(environment.api + `/roles/${rol.id_rol}`, rol).pipe(
      tap(() => {
        this.logger.info(LogContext.ROLES, 'Rol actualizado exitosamente', { id: rol.id_rol });
      }),
      catchError(error => {
        this.logger.error(LogContext.ROLES, 'Error al actualizar rol', { id: rol.id_rol, error });
        throw error;
      })
    );
  }

  /**
   * Elimina un rol
   * @param id - ID del rol a eliminar
   * @returns Observable con resultado
   */
  deleteRol(id: number): Observable<any> {
    this.logger.warn(LogContext.ROLES, 'Eliminando rol', { id });
    return this.httpClient.delete<any>(environment.api + `/roles/${id}`).pipe(
      tap(() => {
        this.logger.info(LogContext.ROLES, 'Rol eliminado exitosamente', { id });
      }),
      catchError(error => {
        this.logger.error(LogContext.ROLES, 'Error al eliminar rol', { id, error });
        throw error;
      })
    );
  }

  /**
   * Obtiene las capas asignadas a un rol
   * @param id_rol - ID del rol
   * @returns Observable con lista de capas del rol
   */
  getCapasRol(id_rol: number): Observable<any> {
    return this.httpClient.get(environment.api + '/capasroles/' + id_rol);
  }

  /**
   * Obtiene las capas no asignadas a un rol
   * @param id_rol - ID del rol
   * @returns Observable con lista de capas disponibles
   */
  getCapasRolNulos(id_rol: number): Observable<any> {
    return this.httpClient.get(environment.api + '/capasrolesnulos/' + id_rol);
  }

  /**
   * Elimina todas las asignaciones de capas de un rol
   * @param id_rol - ID del rol
   * @returns Observable con resultado
   */
  deleteCapasRol(id_rol: number): Observable<any> {
    return this.httpClient.delete(environment.api + '/deletecapasroles/' + id_rol);
  }

  /**
   * Asigna capas a un rol
   * @param datos - Objeto con id_rol y capas
   * @returns Observable con resultado
   */
  saveCapasRol(datos: any): Observable<any> {
    this.logger.info(LogContext.ROLES, 'Asignando capas a rol', { 
      id_rol: datos?.id_rol, 
      capasCount: Array.isArray(datos?.capas) ? datos.capas.length : 'N/A' 
    });
    return this.httpClient.post<any>(environment.api + '/savecapasrol/', datos).pipe(
      tap(() => {
        this.logger.info(LogContext.ROLES, 'Capas asignadas a rol exitosamente', { 
          id_rol: datos?.id_rol 
        });
      }),
      catchError(error => {
        this.logger.error(LogContext.ROLES, 'Error al asignar capas a rol', { 
          id_rol: datos?.id_rol, 
          error 
        });
        throw error;
      })
    );
  }
}

