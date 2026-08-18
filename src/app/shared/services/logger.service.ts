import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Niveles de logging disponibles
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4
}

/**
 * Contextos de logging para agrupar mensajes
 */
export enum LogContext {
  CAPAS = 'CAPAS',
  USUARIOS = 'USUARIOS',
  ROLES = 'ROLES',
  MAP = 'MAP',
  AUTH = 'AUTH',
  GENERAL = 'GENERAL'
}

/**
 * Configuración de logging
 */
interface LoggerConfig {
  level: LogLevel;
  enabled: boolean;
  showTimestamp: boolean;
  showContext: boolean;
  contexts: LogContext[];
}

/**
 * Servicio centralizado de logging
 * 
 * Características:
 * - Niveles de log configurables (DEBUG, INFO, WARN, ERROR)
 * - Contextos para agrupar logs (CAPAS, USUARIOS, ROLES, etc.)
 * - Configuración por ambiente (más verboso en desarrollo)
 * - No invasivo: solo muestra logs relevantes según configuración
 * 
 * @example
 * ```typescript
 * constructor(private logger: LoggerService) {}
 * 
 * this.logger.debug(LogContext.CAPAS, 'Cargando capa', { nombre: 'mi_capa' });
 * this.logger.info(LogContext.USUARIOS, 'Usuario creado', { id: 123 });
 * this.logger.warn(LogContext.ROLES, 'Rol no encontrado', { id: 456 });
 * this.logger.error(LogContext.CAPAS, 'Error al cargar capa', error);
 * ```
 */
@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  private config: LoggerConfig;

  constructor() {
    // Configuración por defecto según ambiente
    const logLevel = (environment as any).logging?.level || (environment.production ? 'WARN' : 'DEBUG');
    const levelMap: { [key: string]: LogLevel } = {
      'DEBUG': LogLevel.DEBUG,
      'INFO': LogLevel.INFO,
      'WARN': LogLevel.WARN,
      'ERROR': LogLevel.ERROR,
      'NONE': LogLevel.NONE
    };

    this.config = {
      level: levelMap[logLevel] || (environment.production ? LogLevel.WARN : LogLevel.DEBUG),
      enabled: (environment as any).logging?.enabled !== false,
      showTimestamp: !environment.production,
      showContext: true,
      contexts: Object.values(LogContext) // Todos los contextos habilitados por defecto
    };
  }

  /**
   * Configura el nivel de logging
   * @param level - Nivel mínimo a mostrar
   */
  setLevel(level: LogLevel): void {
    this.config.level = level;
  }

  /**
   * Habilita o deshabilita el logging
   * @param enabled - true para habilitar, false para deshabilitar
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
  }

  /**
   * Configura qué contextos mostrar
   * @param contexts - Array de contextos a mostrar
   */
  setContexts(contexts: LogContext[]): void {
    this.config.contexts = contexts;
  }

  /**
   * Verifica si un nivel debe mostrarse según la configuración
   */
  private shouldLog(level: LogLevel, context: LogContext): boolean {
    if (!this.config.enabled) {
      return false;
    }

    if (level < this.config.level) {
      return false;
    }

    if (!this.config.contexts.includes(context)) {
      return false;
    }

    return true;
  }

  /**
   * Formatea el mensaje de log
   */
  private formatMessage(
    level: string,
    context: LogContext,
    message: string,
    data?: any
  ): string {
    const parts: string[] = [];

    if (this.config.showTimestamp) {
      const timestamp = new Date().toISOString();
      parts.push(`[${timestamp}]`);
    }

    if (this.config.showContext) {
      parts.push(`[${context}]`);
    }

    parts.push(`[${level}]`, message);

    return parts.join(' ');
  }

  /**
   * Log de nivel DEBUG - Información detallada para depuración
   * Solo visible en desarrollo o cuando el nivel está en DEBUG
   */
  debug(context: LogContext, message: string, data?: any): void {
    if (!this.shouldLog(LogLevel.DEBUG, context)) {
      return;
    }

    const formattedMessage = this.formatMessage('DEBUG', context, message);
    
    if (data !== undefined) {
      console.debug(formattedMessage, data);
    } else {
      console.debug(formattedMessage);
    }
  }

  /**
   * Log de nivel INFO - Información general sobre el flujo de la aplicación
   */
  info(context: LogContext, message: string, data?: any): void {
    if (!this.shouldLog(LogLevel.INFO, context)) {
      return;
    }

    const formattedMessage = this.formatMessage('INFO', context, message);
    
    if (data !== undefined) {
      console.info(formattedMessage, data);
    } else {
      console.info(formattedMessage);
    }
  }

  /**
   * Log de nivel WARN - Advertencias que no impiden el funcionamiento
   */
  warn(context: LogContext, message: string, data?: any): void {
    if (!this.shouldLog(LogLevel.WARN, context)) {
      return;
    }

    const formattedMessage = this.formatMessage('WARN', context, message);
    
    if (data !== undefined) {
      console.warn(formattedMessage, data);
    } else {
      console.warn(formattedMessage);
    }
  }

  /**
   * Log de nivel ERROR - Errores que requieren atención
   */
  error(context: LogContext, message: string, error?: any): void {
    if (!this.shouldLog(LogLevel.ERROR, context)) {
      return;
    }

    const formattedMessage = this.formatMessage('ERROR', context, message);
    
    if (error) {
      console.error(formattedMessage, error);
    } else {
      console.error(formattedMessage);
    }
  }

  /**
   * Log agrupado - Útil para operaciones complejas
   * Agrupa múltiples logs bajo un mismo contexto
   */
  group(context: LogContext, label: string, collapsed: boolean = false): void {
    if (!this.shouldLog(LogLevel.DEBUG, context)) {
      return;
    }

    const formattedLabel = this.config.showContext 
      ? `[${context}] ${label}`
      : label;

    if (collapsed) {
      console.groupCollapsed(formattedLabel);
    } else {
      console.group(formattedLabel);
    }
  }

  /**
   * Cierra un grupo de logs
   */
  groupEnd(): void {
    console.groupEnd();
  }

  /**
   * Log de tabla - Útil para mostrar datos estructurados
   */
  table(context: LogContext, data: any, label?: string): void {
    if (!this.shouldLog(LogLevel.DEBUG, context)) {
      return;
    }

    if (label) {
      const formattedLabel = this.config.showContext 
        ? `[${context}] ${label}`
        : label;
      console.log(formattedLabel);
    }
    
    console.table(data);
  }

  /**
   * Log de tiempo - Útil para medir performance
   */
  time(context: LogContext, label: string): void {
    if (!this.shouldLog(LogLevel.DEBUG, context)) {
      return;
    }

    const formattedLabel = this.config.showContext 
      ? `[${context}] ${label}`
      : label;
    
    console.time(formattedLabel);
  }

  /**
   * Finaliza un log de tiempo
   */
  timeEnd(context: LogContext, label: string): void {
    if (!this.shouldLog(LogLevel.DEBUG, context)) {
      return;
    }

    const formattedLabel = this.config.showContext 
      ? `[${context}] ${label}`
      : label;
    
    console.timeEnd(formattedLabel);
  }
}

