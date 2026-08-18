import { Injectable } from '@angular/core';

/**
 * Servicio centralizado para gestión de almacenamiento local
 * Abstrae el acceso a localStorage para facilitar mantenimiento, testing y cambios futuros
 * 
 * Beneficios:
 * - Un solo lugar para cambiar la estrategia de almacenamiento
 * - Validación y tipado fuerte
 * - Fácil de testear (mockeable)
 * - Consistencia en toda la aplicación
 */
@Injectable({
  providedIn: 'root'
})
export class StorageService {
  // Claves constantes para evitar errores de tipeo
  private readonly TOKEN_KEY = 'token';
  private readonly ID_KEY = 'id';
  private readonly ROL_KEY = 'rol';
  private readonly USUARIO_KEY = 'usuario';
  private readonly FILTROS_POR_CAPA_KEY = 'filtrosPorCapa';

  /**
   * Verifica si localStorage está disponible
   * Útil para entornos sin navegador (SSR, tests)
   */
  private isStorageAvailable(): boolean {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  }

  // ========== MÉTODOS DE AUTENTICACIÓN ==========

  /**
   * Guarda el token de autenticación
   * @param token - Token JWT o similar
   */
  setToken(token: string): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.setItem(this.TOKEN_KEY, token);
    } catch (error) {
      console.error('[StorageService] Error guardando token:', error);
    }
  }

  /**
   * Obtiene el token de autenticación
   * @returns Token almacenado o null si no existe
   */
  getToken(): string | null {
    if (!this.isStorageAvailable()) return null;
    try {
      return localStorage.getItem(this.TOKEN_KEY);
    } catch (error) {
      console.error('[StorageService] Error obteniendo token:', error);
      return null;
    }
  }

  /**
   * Elimina el token de autenticación
   */
  removeToken(): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.removeItem(this.TOKEN_KEY);
    } catch (error) {
      console.error('[StorageService] Error eliminando token:', error);
    }
  }

  /**
   * Guarda el ID del usuario
   * @param id - ID del usuario (puede ser string o number)
   */
  setId(id: string | number): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.setItem(this.ID_KEY, String(id));
    } catch (error) {
      console.error('[StorageService] Error guardando ID:', error);
    }
  }

  /**
   * Obtiene el ID del usuario
   * @returns ID como string o null si no existe
   */
  getId(): string | null {
    if (!this.isStorageAvailable()) return null;
    try {
      return localStorage.getItem(this.ID_KEY);
    } catch (error) {
      console.error('[StorageService] Error obteniendo ID:', error);
      return null;
    }
  }

  /**
   * Obtiene el ID del usuario como número
   * @returns ID como number o null si no existe o no es válido
   */
  getIdAsNumber(): number | null {
    const id = this.getId();
    if (!id) return null;
    const num = Number(id);
    return isNaN(num) ? null : num;
  }

  /**
   * Elimina el ID del usuario
   */
  removeId(): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.removeItem(this.ID_KEY);
    } catch (error) {
      console.error('[StorageService] Error eliminando ID:', error);
    }
  }

  /**
   * Guarda el rol del usuario
   * @param rol - ID del rol (puede ser string o number)
   */
  setRol(rol: string | number): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.setItem(this.ROL_KEY, String(rol));
    } catch (error) {
      console.error('[StorageService] Error guardando rol:', error);
    }
  }

  /**
   * Obtiene el rol del usuario como string
   * @returns Rol como string o null si no existe
   */
  getRol(): string | null {
    if (!this.isStorageAvailable()) return null;
    try {
      return localStorage.getItem(this.ROL_KEY);
    } catch (error) {
      console.error('[StorageService] Error obteniendo rol:', error);
      return null;
    }
  }

  /**
   * Obtiene el rol del usuario como número
   * @returns Rol como number o null si no existe o no es válido
   */
  getRolAsNumber(): number | null {
    const rol = this.getRol();
    if (!rol) return null;
    const num = Number(rol);
    return isNaN(num) ? null : num;
  }

  /**
   * Elimina el rol del usuario
   */
  removeRol(): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.removeItem(this.ROL_KEY);
    } catch (error) {
      console.error('[StorageService] Error eliminando rol:', error);
    }
  }

  /**
   * Guarda el nombre del usuario
   * @param usuario - Nombre del usuario
   */
  setUsuario(usuario: string): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.setItem(this.USUARIO_KEY, usuario);
    } catch (error) {
      console.error('[StorageService] Error guardando usuario:', error);
    }
  }

  /**
   * Obtiene el nombre del usuario
   * @returns Nombre del usuario o null si no existe
   */
  getUsuario(): string | null {
    if (!this.isStorageAvailable()) return null;
    try {
      return localStorage.getItem(this.USUARIO_KEY);
    } catch (error) {
      console.error('[StorageService] Error obteniendo usuario:', error);
      return null;
    }
  }

  /**
   * Elimina el nombre del usuario
   */
  removeUsuario(): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.removeItem(this.USUARIO_KEY);
    } catch (error) {
      console.error('[StorageService] Error eliminando usuario:', error);
    }
  }

  /**
   * Limpia todos los datos de autenticación
   * Equivalente a logout
   */
  clearAuth(): void {
    this.removeToken();
    this.removeId();
    this.removeRol();
    this.removeUsuario();
  }

  /**
   * Verifica si el usuario está autenticado
   * @returns true si existe un token, false en caso contrario
   */
  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  // ========== MÉTODOS DE FILTROS ==========

  /**
   * Guarda los filtros por capa
   * @param filtrosPorCapa - Objeto con filtros organizados por nombre de capa
   */
  setFiltrosPorCapa(filtrosPorCapa: Record<string, any>): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.setItem(this.FILTROS_POR_CAPA_KEY, JSON.stringify(filtrosPorCapa));
    } catch (error) {
      console.error('[StorageService] Error guardando filtros por capa:', error);
    }
  }

  /**
   * Obtiene los filtros por capa
   * @returns Objeto con filtros organizados por nombre de capa o objeto vacío si no existe
   */
  getFiltrosPorCapa(): Record<string, any> {
    if (!this.isStorageAvailable()) return {};
    try {
      const filtrosStr = localStorage.getItem(this.FILTROS_POR_CAPA_KEY);
      return filtrosStr ? JSON.parse(filtrosStr) : {};
    } catch (error) {
      console.error('[StorageService] Error obteniendo filtros por capa:', error);
      return {};
    }
  }

  /**
   * Elimina los filtros por capa
   */
  removeFiltrosPorCapa(): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.removeItem(this.FILTROS_POR_CAPA_KEY);
    } catch (error) {
      console.error('[StorageService] Error eliminando filtros por capa:', error);
    }
  }

  // ========== MÉTODOS GENÉRICOS ==========

  /**
   * Guarda un valor genérico en localStorage
   * @param key - Clave del valor
   * @param value - Valor a guardar (será serializado a JSON si es objeto)
   */
  setItem(key: string, value: any): void {
    if (!this.isStorageAvailable()) return;
    try {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      localStorage.setItem(key, serialized);
    } catch (error) {
      console.error(`[StorageService] Error guardando ${key}:`, error);
    }
  }

  /**
   * Obtiene un valor genérico de localStorage
   * @param key - Clave del valor
   * @returns Valor almacenado o null si no existe
   */
  getItem(key: string): string | null {
    if (!this.isStorageAvailable()) return null;
    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.error(`[StorageService] Error obteniendo ${key}:`, error);
      return null;
    }
  }

  /**
   * Obtiene un valor genérico de localStorage y lo parsea como JSON
   * @param key - Clave del valor
   * @returns Valor parseado o null si no existe o no es válido
   */
  getItemAsObject<T = any>(key: string): T | null {
    const item = this.getItem(key);
    if (!item) return null;
    try {
      return JSON.parse(item) as T;
    } catch (error) {
      console.error(`[StorageService] Error parseando ${key}:`, error);
      return null;
    }
  }

  /**
   * Elimina un valor genérico de localStorage
   * @param key - Clave del valor a eliminar
   */
  removeItem(key: string): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`[StorageService] Error eliminando ${key}:`, error);
    }
  }

  /**
   * Limpia todo el localStorage
   * ⚠️ Usar con precaución - elimina TODOS los datos
   */
  clear(): void {
    if (!this.isStorageAvailable()) return;
    try {
      localStorage.clear();
    } catch (error) {
      console.error('[StorageService] Error limpiando localStorage:', error);
    }
  }
}

