# Sistema de Logging - Geolytic-sot

## 📋 Resumen

Se ha implementado un sistema de logging centralizado y no invasivo que permite tener visibilidad del flujo de la aplicación en la consola, especialmente para las operaciones de **capas**, **usuarios** y **roles**.

## 🎯 Características

- ✅ **Niveles de log configurables**: DEBUG, INFO, WARN, ERROR
- ✅ **Contextos para agrupar logs**: CAPAS, USUARIOS, ROLES, MAP, AUTH, GENERAL
- ✅ **Configuración por ambiente**: Más verboso en desarrollo, menos en producción
- ✅ **No invasivo**: Solo muestra logs relevantes según configuración
- ✅ **Agrupación de logs**: Para operaciones complejas
- ✅ **Timestamps opcionales**: Solo en desarrollo

## 🔧 Configuración

### Environment

El sistema de logging se configura en los archivos de environment:

**`src/environments/environment.ts`** (Desarrollo):
```typescript
export const environment = {
  production: false,
  api: 'http://localhost:9800',
  logging: {
    level: 'DEBUG', // DEBUG, INFO, WARN, ERROR, NONE
    enabled: true
  }
};
```

**`src/environments/environment.prod.ts`** (Producción):
```typescript
export const environment = {
  production: true,
  api: 'http://localhost:9800',
  logging: {
    level: 'WARN', // Solo warnings y errores en producción
    enabled: true
  }
};
```

### Niveles de Log

- **DEBUG**: Información detallada para depuración (solo desarrollo)
- **INFO**: Información general sobre el flujo de la aplicación
- **WARN**: Advertencias que no impiden el funcionamiento
- **ERROR**: Errores que requieren atención
- **NONE**: Deshabilitar todos los logs

## 📝 Uso

### Inyección del Servicio

```typescript
import { LoggerService, LogContext } from '../../../shared/services/logger.service';

constructor(
  private logger: LoggerService
) {}
```

### Métodos Disponibles

#### 1. Logs Básicos

```typescript
// DEBUG - Solo visible en desarrollo o cuando el nivel está en DEBUG
this.logger.debug(LogContext.CAPAS, 'Mensaje de depuración', { datos: 'opcionales' });

// INFO - Información general
this.logger.info(LogContext.USUARIOS, 'Usuario creado', { id: 123, username: 'juan' });

// WARN - Advertencias
this.logger.warn(LogContext.ROLES, 'Rol no encontrado', { id: 456 });

// ERROR - Errores
this.logger.error(LogContext.CAPAS, 'Error al cargar capa', error);
```

#### 2. Logs Agrupados (Útiles para operaciones complejas)

```typescript
// Iniciar grupo
this.logger.group(LogContext.CAPAS, 'Cargando capa: mi_capa', true); // true = collapsed

// ... operaciones ...

// Cerrar grupo
this.logger.groupEnd();
```

#### 3. Logs de Tiempo (Para medir performance)

```typescript
// Iniciar medición
this.logger.time(LogContext.CAPAS, 'Carga de capa');

// ... operación ...

// Finalizar medición
this.logger.timeEnd(LogContext.CAPAS, 'Carga de capa');
```

#### 4. Logs de Tabla (Para datos estructurados)

```typescript
this.logger.table(LogContext.USUARIOS, usuarios, 'Lista de usuarios');
```

## 📊 Logs Implementados

### CapasService

Los siguientes métodos tienen logs implementados:

- ✅ `getAtributoByCapa()` - Logs de intentos y éxito
- ✅ `getCapaPaginada()` - Logs detallados del proceso de carga paginada
- ✅ `getCapaFiltroPaginada()` - Logs del proceso de carga con filtros

**Ejemplo de salida:**
```
[CAPAS] [DEBUG] Iniciando carga de capa { layerName: 'mi_capa', datos: [...], pageSize: 50000 }
[CAPAS] [INFO] Total de registros detectado { layerName: 'mi_capa', totalRecords: 150000 }
[CAPAS] [INFO] Capa grande detectada, iniciando carga paginada { layerName: 'mi_capa', totalRecords: 150000, totalPages: 3 }
[CAPAS] [DEBUG] Creando request para página { page: 1, totalPages: 3, offset: 0 }
[CAPAS] [DEBUG] Página completada { page: 1, totalPages: 3, recordsInPage: 50000 }
...
[CAPAS] [INFO] Capa cargada exitosamente { layerName: 'mi_capa', totalRecords: 150000 }
```

### UsuariosService

Los siguientes métodos tienen logs implementados:

- ✅ `getUsuarios()` - Log de obtención y conteo
- ✅ `getUsuario()` - Log con ID y username
- ✅ `createUsuario()` - Log de creación con datos del usuario
- ✅ `updateUsuario()` - Log de actualización
- ✅ `deleteUsuario()` - Log de eliminación (WARN)
- ✅ `saveCapasUsuario()` - Log de asignación de capas

**Ejemplo de salida:**
```
[USUARIOS] [DEBUG] Obteniendo lista de usuarios
[USUARIOS] [INFO] Usuarios obtenidos exitosamente { count: 25 }
[USUARIOS] [INFO] Creando nuevo usuario { username: 'juan', email: 'juan@example.com' }
[USUARIOS] [INFO] Usuario creado exitosamente { username: 'juan', id: 123 }
```

### RolesService

Los siguientes métodos tienen logs implementados:

- ✅ `getRoles()` - Log de obtención y conteo
- ✅ `getRol()` - Log con ID y descripción
- ✅ `createRol()` - Log de creación
- ✅ `updateRol()` - Log de actualización
- ✅ `deleteRol()` - Log de eliminación (WARN)
- ✅ `saveCapasRol()` - Log de asignación de capas

**Ejemplo de salida:**
```
[ROLES] [DEBUG] Obteniendo rol por ID { id: 1 }
[ROLES] [INFO] Rol obtenido exitosamente { id: 1, descripcion: 'Administrador' }
[ROLES] [INFO] Creando nuevo rol { descripcion: 'Editor' }
[ROLES] [INFO] Rol creado exitosamente { descripcion: 'Editor', id: 5 }
```

## 🎨 Contextos Disponibles

```typescript
enum LogContext {
  CAPAS = 'CAPAS',      // Operaciones con capas
  USUARIOS = 'USUARIOS', // Operaciones con usuarios
  ROLES = 'ROLES',      // Operaciones con roles
  MAP = 'MAP',          // Operaciones del mapa
  AUTH = 'AUTH',        // Autenticación
  GENERAL = 'GENERAL'    // Logs generales
}
```

## 🔍 Filtrado de Logs

Puedes filtrar logs por contexto en la consola del navegador usando:

- **Chrome DevTools**: Usa el filtro `[CAPAS]` o `[USUARIOS]` en la consola
- **Firefox DevTools**: Similar a Chrome

## ⚙️ Configuración Avanzada

### Cambiar nivel de log en tiempo de ejecución

```typescript
import { LoggerService, LogLevel } from './shared/services/logger.service';

constructor(private logger: LoggerService) {
  // Cambiar a nivel INFO (ocultar DEBUG)
  this.logger.setLevel(LogLevel.INFO);
  
  // Deshabilitar completamente
  this.logger.setEnabled(false);
  
  // Mostrar solo logs de CAPAS y USUARIOS
  this.logger.setContexts([LogContext.CAPAS, LogContext.USUARIOS]);
}
```

## 📈 Mejores Prácticas

1. **Usar el contexto correcto**: Siempre especifica el contexto apropiado
2. **Nivel apropiado**: 
   - DEBUG para información detallada de depuración
   - INFO para eventos importantes del flujo
   - WARN para situaciones inesperadas pero manejables
   - ERROR para errores que requieren atención
3. **Incluir datos relevantes**: Pasa objetos con información útil para debugging
4. **Usar grupos para operaciones complejas**: Facilita la lectura en la consola
5. **No loggear información sensible**: Evita passwords, tokens, etc.

## 🚀 Próximos Pasos

Para agregar logs a otros servicios o componentes:

1. Importar `LoggerService` y `LogContext`
2. Inyectar en el constructor
3. Agregar logs estratégicos en puntos clave:
   - Inicio de operaciones importantes
   - Éxito de operaciones
   - Errores
   - Cambios de estado significativos

## 📝 Ejemplo Completo

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { LoggerService, LogContext } from '../../../shared/services/logger.service';

@Injectable({
  providedIn: 'root'
})
export class MiServicio {
  constructor(
    private httpClient: HttpClient,
    private logger: LoggerService
  ) {}

  obtenerDatos(id: number): Observable<any> {
    this.logger.group(LogContext.GENERAL, `Obteniendo datos: ${id}`, true);
    this.logger.debug(LogContext.GENERAL, 'Iniciando request', { id });
    
    return this.httpClient.get(`/api/datos/${id}`).pipe(
      tap(data => {
        this.logger.info(LogContext.GENERAL, 'Datos obtenidos exitosamente', { id, count: data.length });
        this.logger.groupEnd();
      }),
      catchError(error => {
        this.logger.error(LogContext.GENERAL, 'Error al obtener datos', { id, error });
        this.logger.groupEnd();
        throw error;
      })
    );
  }
}
```

---

**Fecha de Implementación:** 2024
**Versión:** 1.0.0

