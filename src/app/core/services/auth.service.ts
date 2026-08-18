import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.prod';
import { StorageService } from './storage.service';

/**
 * Servicio de autenticación
 * Maneja únicamente autenticación y cambio de contraseña
 * 
 * Para otros métodos, usar los servicios especializados:
 * - CapasService: Gestión de capas
 * - UsuariosService: Gestión de usuarios
 * - RolesService: Gestión de roles
 * - DomainService: Métodos específicos del dominio (getNodos, getSource)
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  constructor(
    private httpClient: HttpClient,
    private storageService: StorageService
  ) {}

  /**
   * Inicia sesión de usuario
   * @param datos - Objeto con usuario y password
   * @returns Observable con token y datos del usuario
   */
  login(datos: any): Observable<any> {
    return this.httpClient.post(environment.api + '/login', datos);
  }

  /**
   * Cambia la contraseña del usuario
   * @param datos - Objeto con datos para cambio de contraseña
   * @returns Observable con resultado
   */
  CambioPass(datos: any): Observable<any> {
    return this.httpClient.post(environment.api + '/cambiopass', datos);
  }

  /**
   * Cierra sesión del usuario
   * Elimina todos los datos de autenticación del almacenamiento
   */
  logout(): void {
    this.storageService.clearAuth();
  }

  /**
   * Verifica si el usuario está autenticado
   * @returns true si hay token, false en caso contrario
   */
  isAuthenticated(): boolean {
    return this.storageService.isAuthenticated();
  }

  /**
   * Obtiene el token de autenticación
   * @returns Token almacenado o null
   */
  getToken(): string | null {
    return this.storageService.getToken();
  }

  /**
   * Login externo usando JWT del sistema externo
   * Envía el token externo en el header Authorization para que el backend lo valide
   * @param externalToken - JWT del sistema externo
   * @returns Observable con token de Geolytic y datos del usuario
   */
  externalLogin(externalToken: string): Observable<any> {
    return this.httpClient.post(
      environment.api + '/auth/login',
      {}, // Body vacío, el token va en el header
      {
        headers: {
          'Authorization': `Bearer ${externalToken}`
        }
      }
    );
  }
}

