import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment.prod';
import { LoggerService, LogContext } from '../../../shared/services/logger.service';

/**
 * Servicio para gestión de usuarios
 * Extraído de AuthService para seguir principio de responsabilidad única
 */
@Injectable({
  providedIn: 'root'
})
export class UsuariosService {
  constructor(
    private httpClient: HttpClient,
    private logger: LoggerService
  ) {}

  /**
   * Obtiene todos los usuarios
   * @returns Observable con lista de usuarios
   */
  getUsuarios(): Observable<any> {
    this.logger.debug(LogContext.USUARIOS, 'Obteniendo lista de usuarios');
    return this.httpClient.get(environment.api + '/usuarios').pipe(
      tap(usuarios => {
        const count = Array.isArray(usuarios) ? usuarios.length : 'N/A';
        this.logger.info(LogContext.USUARIOS, 'Usuarios obtenidos exitosamente', { count });
      }),
      catchError(error => {
        this.logger.error(LogContext.USUARIOS, 'Error al obtener usuarios', error);
        throw error;
      })
    );
  }

  /**
   * Obtiene un usuario por ID
   * @param id - ID del usuario
   * @returns Observable con datos del usuario
   */
  getUsuario(id: number): Observable<any> {
    this.logger.debug(LogContext.USUARIOS, 'Obteniendo usuario por ID', { id });
    return this.httpClient.get(environment.api + '/usuarios/' + id).pipe(
      tap(usuario => {
        const usuarioData = usuario as any;
        this.logger.info(LogContext.USUARIOS, 'Usuario obtenido exitosamente', { id, username: usuarioData?.username });
      }),
      catchError(error => {
        this.logger.error(LogContext.USUARIOS, 'Error al obtener usuario', { id, error });
        throw error;
      })
    );
  }

  /**
   * Crea un nuevo usuario
   * @param usuario - Datos del usuario a crear
   * @returns Observable con resultado
   */
  createUsuario(usuario: any): Observable<any> {
    this.logger.info(LogContext.USUARIOS, 'Creando nuevo usuario', { username: usuario?.username, email: usuario?.email });
    return this.httpClient.post<any>(environment.api + '/usuarios/', usuario).pipe(
      tap(result => {
        this.logger.info(LogContext.USUARIOS, 'Usuario creado exitosamente', { 
          username: usuario?.username, 
          id: result?.id_usuario || result?.id 
        });
      }),
      catchError(error => {
        this.logger.error(LogContext.USUARIOS, 'Error al crear usuario', { username: usuario?.username, error });
        throw error;
      })
    );
  }

  /**
   * Actualiza un usuario existente
   * @param id - ID del usuario
   * @param usuario - Datos del usuario a actualizar
   * @returns Observable con resultado
   */
  updateUsuario(id: number, usuario: any): Observable<any> {
    const userId = usuario.id_usuario || id;
    this.logger.info(LogContext.USUARIOS, 'Actualizando usuario', { id: userId, username: usuario?.username });
    return this.httpClient.put<any>(environment.api + `/usuarios/${userId}`, usuario).pipe(
      tap(result => {
        this.logger.info(LogContext.USUARIOS, 'Usuario actualizado exitosamente', { id: userId });
      }),
      catchError(error => {
        this.logger.error(LogContext.USUARIOS, 'Error al actualizar usuario', { id: userId, error });
        throw error;
      })
    );
  }

  /**
   * Elimina un usuario
   * @param id - ID del usuario a eliminar
   * @returns Observable con resultado
   */
  deleteUsuario(id: number): Observable<any> {
    this.logger.warn(LogContext.USUARIOS, 'Eliminando usuario', { id });
    return this.httpClient.delete<any>(environment.api + `/usuarios/${id}`).pipe(
      tap(() => {
        this.logger.info(LogContext.USUARIOS, 'Usuario eliminado exitosamente', { id });
      }),
      catchError(error => {
        this.logger.error(LogContext.USUARIOS, 'Error al eliminar usuario', { id, error });
        throw error;
      })
    );
  }

  /**
   * Obtiene las capas asignadas a un usuario
   * @param id_usuario - ID del usuario
   * @returns Observable con lista de capas del usuario
   */
  getCapasUsuario(id_usuario: number): Observable<any> {
    return this.httpClient.get(environment.api + '/capasusuarios/' + id_usuario);
  }

  /**
   * Obtiene las capas no asignadas a un usuario
   * @param id_usuario - ID del usuario
   * @returns Observable con lista de capas disponibles
   */
  getCapasUsuarioNulos(id_usuario: number): Observable<any> {
    return this.httpClient.get(environment.api + '/capasusuariosnulos/' + id_usuario);
  }

  /**
   * Asigna capas a un usuario
   * @param datos - Objeto con id_usuario y nombre_capa
   * @returns Observable con resultado
   */
  saveCapasUsuario(datos: any): Observable<any> {
    this.logger.info(LogContext.USUARIOS, 'Asignando capas a usuario', { 
      id_usuario: datos?.id_usuario, 
      capa: datos?.nombre_capa 
    });
    return this.httpClient.post<any>(environment.api + '/savecapasusuario/', datos).pipe(
      tap(() => {
        this.logger.info(LogContext.USUARIOS, 'Capas asignadas exitosamente', { 
          id_usuario: datos?.id_usuario 
        });
      }),
      catchError(error => {
        this.logger.error(LogContext.USUARIOS, 'Error al asignar capas a usuario', { 
          id_usuario: datos?.id_usuario, 
          error 
        });
        throw error;
      })
    );
  }

  /**
   * Elimina la asignación de capas de un usuario
   * @param id_usuario - ID del usuario
   * @returns Observable con resultado
   */
  deleteCapasUsuario(id_usuario: number): Observable<any> {
    return this.httpClient.delete(environment.api + '/deletecapasusuarios/' + id_usuario);
  }

  /**
   * Resetea la contraseña de un usuario
   * @param id - ID del usuario
   * @returns Observable con resultado
   */
  resetPassUsuario(id: number): Observable<any> {
    return this.httpClient.get(environment.api + '/usuarios/reset-password/' + id);
  }

  /**
   * Registra un nuevo usuario (público)
   * @param usuario - Datos del usuario a registrar
   * @returns Observable con resultado
   */
  registerUsuario(usuario: any): Observable<any> {
    const defaultRole = 4; // ID del rol por defecto
    const defaultDominio = 1; // ID del dominio por defecto
    usuario.id_rol = defaultRole;
    usuario.id_dominio = defaultDominio;
    return this.httpClient.post<any>(environment.api + '/usuarios/register', usuario);
  }

  /**
   * Recupera cuenta de usuario
   * @param usuario - Datos del usuario para recuperación
   * @returns Observable con resultado
   */
  recuperoUsuario(usuario: any): Observable<any> {
    const defaultRole = 4; // ID del rol por defecto
    const defaultDominio = 1; // ID del dominio por defecto
    usuario.id_rol = defaultRole;
    usuario.id_dominio = defaultDominio;
    return this.httpClient.post<any>(environment.api + '/usuarios/recupero', usuario);
  }

  /**
   * Obtiene las capas bloqueadas de un usuario
   * @param id - ID del usuario
   * @returns Observable con lista de capas bloqueadas
   */
  getCapasBloc(id: number): Observable<any> {
    return this.httpClient.get(environment.api + '/usuarios/capasbloc/' + id);
  }

  /**
   * Graba las capas bloqueadas de un usuario
   * @param datos - Objeto con id_usuario y capas
   * @returns Observable con resultado
   */
  grabaCapasBloc(datos: any): Observable<any> {
    return this.httpClient.post<any>(environment.api + '/usuarios/grabaCapasBloc', datos);
  }
}

