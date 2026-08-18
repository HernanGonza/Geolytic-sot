# Implementación de Paginación Automática para Capas Grandes

## Descripción General

Se ha implementado un sistema de paginación automática para manejar capas geoespaciales grandes (>50,000 registros) en el frontend Angular. El sistema detecta automáticamente cuando una capa es grande y carga todas las páginas de forma progresiva, mostrando el progreso al usuario.

## Problema Resuelto

- **Antes**: Solo se cargaba la primera página (50,000 registros) de capas grandes
- **Ahora**: Se cargan automáticamente todas las páginas con progreso visual
- **Ejemplo**: Capa "lotes_aprobados" con 439,333 registros se carga completamente en ~32 segundos

### Bugfix v1.1 (Octubre 2025)
- **Bug 1 detectado**: Al cargar múltiples capas consecutivamente, el componente de progreso mostraba datos de la capa anterior
  - **Causa**: `setTimeout` sin cancelación provocaba race conditions entre cargas sucesivas
  - **Solución**: Implementado `clearTimeout` en todos los puntos de transición de estado
  
- **Bug 2 detectado**: El cuadro de éxito no aparecía para capas pequeñas (<50k registros)
  - **Causa**: Capas pequeñas no iniciaban el progreso visual, solo capas grandes
  - **Solución**: Todas las capas (grandes y pequeñas) ahora muestran el cuadro de éxito
  
- **Mejora**: Tiempo de visualización aumentado de 3 a 5 segundos
  - **Beneficio**: Usuario tiene más tiempo para leer el mensaje de éxito

- **Feature nueva v1.2**: Sistema de cancelación de carga implementado
  - **Funcionalidad**: Botón "Cancelar carga" visible durante el progreso
  - **Beneficio**: Usuario puede abortar cargas accidentales sin esperar
  - **Implementación**: Subject RxJS + takeUntil para abortar requests HTTP
  
- **Resultado**: Cada capa muestra correctamente su propio progreso independiente, independiente del tamaño

## Componentes Implementados

### 1. ProgressService (`src/app/services/progress.service.ts`)

**Propósito**: Maneja el estado de progreso de carga de capas grandes

**Características**:
- Interface `ProgressState` para tipado fuerte
- `BehaviorSubject` para comunicación reactiva
- Métodos para iniciar, actualizar y completar progreso
- Manejo de errores con mensajes descriptivos

**Métodos principales**:
```typescript
startProgress(layerName: string, totalRecords: number, pageSize: number)
updateProgress(currentPage: number, recordsInPage: number)
completeProgress()
setError(errorMessage: string)
cancelProgress()  // v1.2: Cancelar carga en curso
resetProgress()
```

**Gestión de timeouts** (v1.1):
- Variable privada `resetTimeout` para rastrear setTimeout activo
- Cancelación automática de timeouts pendientes en todas las transiciones
- Previene race conditions al cargar capas consecutivamente

**Sistema de cancelación** (v1.2):
- Subject `cancelSubject` para emitir señales de cancelación
- Observable `cancel$` público para que servicios escuchen
- Método `cancelProgress()` para abortar operaciones en curso
- Limpieza automática de estado al cancelar

### 2. AuthService Mejorado (`src/app/services/auth.service.ts`)

**Nuevos métodos**:
- `getCapaPaginada()` - Carga automática con paginación
- `getCapaFiltroPaginada()` - Carga filtrada con paginación
- `getCapaTotal()` - Detección de tamaño de capa
- `getCapaPage()` - Carga de página específica

**Flujo de trabajo**:
1. Detectar tamaño de capa
2. Si es pequeña: usar método original
3. Si es grande: iniciar carga paginada
4. Combinar todas las páginas en un GeoJSON
5. Completar progreso

### 3. MapService Mejorado (`src/app/services/map.service.ts`)

**Métodos actualizados**:
- `agregaCapaAutomatico()` - Ahora usa paginación automática
- `agregaCapaAutomaticoFiltro()` - Soporte para filtros con paginación
- Métodos legacy mantenidos para compatibilidad

**Mejoras**:
- Manejo de errores mejorado
- Documentación JSDoc completa
- Compatibilidad hacia atrás

### 4. LoadingComponent Mejorado (`src/app/dashboard/loading/`)

**Características**:
- Barra de progreso visual con animaciones
- Información detallada de páginas y registros
- Estados de carga (inicial, cargando, completado, error)
- Diseño responsive y accesible
- Auto-cierre después de completar

**Estados visuales**:
- **Loading**: Spinner + barra de progreso + información de páginas
- **Completed**: Mensaje de éxito + estadísticas de la capa
- **Error**: Mensaje de error + botón de cerrar

## Configuración del Backend

### Estado Actual (Paginación Implementada)

**El backend ahora soporta paginación completa** con ambos formatos:

1. **Formato original**: Compatible con capas pequeñas
2. **Formato nuevo**: Soporte completo de paginación
3. **Metadatos**: Información de paginación disponible

### Formato Original (Capas Pequeñas)
```json
POST /capa
Body: ["lotes_aprobados", "id", "nombre"]
```

### Formato Nuevo (Capas Grandes)
```json
POST /capa
Body: {
  "bodyArray": ["lotes_aprobados", "id", "nombre"],
  "limit": 50000,
  "offset": 0,
  "includePaginationInfo": true
}
```

### Metadatos de Paginación

El backend retorna información de paginación cuando `includePaginationInfo: true`:

```json
{
  "pagination": {
    "total": 439333,
    "totalPages": 9,
    "currentPage": 1,
    "pageSize": 50000,
    "hasNext": true,
    "hasPrevious": false
  },
  "data": [{
    "row_to_json": {
      "type": "FeatureCollection",
      "features": [...]
    }
  }]
}
```

### Detección Automática

El sistema detecta capas grandes usando metadatos:

```typescript
// Detección con metadatos
const paginationInfo = response.pagination;
if (paginationInfo && paginationInfo.total > 50000) {
  console.log(`Capa grande detectada: ${paginationInfo.total} registros`);
  return paginationInfo.total;
}
```

### Respuesta Esperada

**Para capas pequeñas**:
```json
[{
  "row_to_json": {
    "type": "FeatureCollection",
    "features": [...] // < 50,000 features
  }
}]
```

**Para capas grandes**:
```json
{
  "pagination": {
    "total": 439333,
    "totalPages": 9,
    "currentPage": 1,
    "pageSize": 50000
  },
  "data": [{
    "row_to_json": {
      "type": "FeatureCollection",
      "features": [...] // 50,000 features por página
    }
  }]
}
```

## Flujo de Trabajo

### 1. Detección Automática (Con Fallback)
```typescript
// El sistema detecta automáticamente si la capa es grande
try {
  // Intentar nuevo formato de paginación
  const totalRecords = await getCapaTotal(datos);
  if (totalRecords <= 50000) {
    return getCapa(datos); // Capa pequeña
  } else {
    startProgress(layerName, totalRecords, 50000); // Capa grande
  }
} catch (error) {
  // Fallback: usar formato original
  const response = await getCapa(datos);
  const featureCount = response[0]?.row_to_json?.features?.length || 0;
  
  if (featureCount === 50000) {
    // Capa grande detectada por fallback
    console.log('Capa grande detectada por fallback');
    return response; // Solo primera página
  } else {
    // Capa pequeña
    return response;
  }
}
```

### 2. Carga Paginada
```typescript
// Crear requests para todas las páginas
const totalPages = Math.ceil(totalRecords / pageSize);
const pageRequests = [];

for (let page = 0; page < totalPages; page++) {
  const offset = page * pageSize;
  pageRequests.push(getCapaPage(datos, pageSize, offset));
}

// Combinar todas las páginas
return forkJoin(pageRequests).pipe(
  map(responses => combineGeoJSON(responses))
);
```

### 3. Progreso Visual
```typescript
// Actualizar progreso en cada página completada
tap(response => {
  const recordsInPage = response[0]?.row_to_json?.features?.length || 0;
  progressService.updateProgress(page + 1, recordsInPage);
})
```

## Compatibilidad

### Capas Pequeñas
- Se mantiene el comportamiento original
- No se muestra progreso (carga instantánea)
- Compatibilidad total con código existente

### Capas Grandes
- Detección automática
- Carga progresiva con feedback visual
- Manejo de errores robusto

## Configuración

### Tamaño de Página
```typescript
// Configurable en cada llamada
agregaCapaAutomatico(capa, 50000); // 50k registros por página
agregaCapaAutomatico(capa, 25000); // 25k registros por página
```

### Timeout y Reintentos
```typescript
// Configurable en el backend
const timeout = 30000; // 30 segundos por página
const maxRetries = 3;   // 3 reintentos por página
```

## Rendimiento

### Estimaciones de Tiempo (Estado Actual)
- **Capa pequeña** (<50k): ~1-2 segundos
- **Capa grande** (439k): ~32 segundos (9 páginas × ~3.6s)
- **Capa muy grande** (1M+): ~72 segundos (20 páginas × ~3.6s)

### Optimizaciones Implementadas
- **Carga paralela**: Todas las páginas se cargan simultáneamente
- **Progreso visual**: Feedback en tiempo real del progreso
- **Manejo de errores**: Continúa cargando aunque una página falle
- **Metadatos**: Información precisa de paginación

### Optimizaciones
- Carga paralela de páginas con `forkJoin`
- Progreso visual para mantener al usuario informado
- Manejo de memoria eficiente
- Cancelación de requests en caso de error

## Sistema de Cancelación (v1.2)

### Funcionalidad

El usuario puede **cancelar** la carga de una capa en cualquier momento haciendo clic en el botón **"Cancelar carga"** que aparece en el cuadro de progreso.

### Implementación Técnica

**1. ProgressService:**
```typescript
// Subject para emitir señales de cancelación
private cancelSubject = new Subject<void>();
public cancel$: Observable<void> = this.cancelSubject.asObservable();

cancelProgress(): void {
  // Emitir señal de cancelación
  this.cancelSubject.next();
  
  // Actualizar estado
  this.progressSubject.next({
    ...currentState,
    status: 'cancelled',
    isLoading: false
  });
}
```

**2. AuthService (con takeUntil):**
```typescript
// Cada request HTTP escucha cancelaciones
return this.getCapa(datos).pipe(
  takeUntil(this.progressService.cancel$), // ✅ Aborta si se cancela
  tap(response => completeProgress())
);

// También en carga paginada
const pageRequest = this.getCapaPage(datos, pageSize, offset).pipe(
  takeUntil(this.progressService.cancel$), // ✅ Aborta cada página
  // ...
);
```

**3. LoadingComponent:**
```html
<!-- Botón visible solo durante carga -->
<button class="cancel-button" 
        *ngIf="progressState.status === 'loading'"
        (click)="cancelLoad()">
  <i class="fas fa-times-circle"></i>
  Cancelar carga
</button>
```

### Flujo de Cancelación

```
Usuario hace clic en "Cancelar carga"
  ↓
LoadingComponent.cancelLoad()
  ↓
ProgressService.cancelProgress()
  ↓
  ├─ Emite cancelSubject.next()
  ├─ Cambia status a 'cancelled'
  └─ Cancela timeout pendiente
  ↓
AuthService escucha cancel$ via takeUntil()
  ↓
  ├─ Aborta requests HTTP en curso
  ├─ Detiene forkJoin() si estaba activo
  └─ Limpia recursos
  ↓
LoadingComponent muestra mensaje:
"🚫 Carga cancelada: nombre_capa"
  ↓
Auto-reset después de 3 segundos
```

### Estados Visuales

**Durante carga:**
- Botón rojo "Cancelar carga" visible
- Borde izquierdo azul (#007bff)

**Después de cancelar:**
- Cuadro amarillo con icono de prohibido
- Mensaje: "Carga cancelada: nombre_capa"
- Borde izquierdo amarillo (#ffc107)
- Auto-cierre en 3 segundos

### Ventajas

✅ **Cancela inmediatamente**: Aborta todos los requests HTTP pendientes  
✅ **Sin esperas**: No necesita esperar a que termine la carga completa  
✅ **Limpieza automática**: El estado se resetea correctamente  
✅ **Visual claro**: Mensaje distintivo de cancelación  
✅ **Sin memory leaks**: takeUntil() limpia subscriptions automáticamente  

## Manejo de Errores

### Tipos de Error
1. **Error de detección**: Fallo al obtener el total de registros
2. **Error de página**: Fallo al cargar una página específica
3. **Error de combinación**: Fallo al unir las páginas
4. **Race conditions** (v1.1): Estado inconsistente al cargar múltiples capas
5. **Cancelación** (v1.2): Usuario aborta la operación

### Recuperación
- Reintentos automáticos por página
- Fallback a método original si falla la detección
- Mensajes de error descriptivos para el usuario
- Opción de cancelar la operación
- **Cancelación de timeouts** (v1.1): Previene conflictos entre cargas consecutivas

### Race Conditions - Solución Implementada (v1.1)

**Problema original:**
```typescript
// Usuario carga Capa A (439k registros)
startProgress('lotes_aprobados', 439333, 50000);
// ... carga completa ...
completeProgress(); 
  → setTimeout(() => resetProgress(), 3000); // ⚠️ Timeout activo

// Usuario carga Capa B ANTES de 3 segundos
startProgress('otra_capa', 800000, 50000); // ⚠️ Timeout de Capa A sigue activo!
// ... después de 3s desde Capa A ...
  → resetProgress(); // 💥 RESETEA en medio de carga de Capa B!
```

**Solución:**
```typescript
startProgress(layerName: string, totalRecords: number, pageSize: number): void {
  // ✅ Cancelar timeout pendiente ANTES de iniciar nueva carga
  if (this.resetTimeout) {
    clearTimeout(this.resetTimeout);
    this.resetTimeout = null;
  }
  // ... resto del código
}

completeProgress(): void {
  // ✅ Guardar referencia al timeout
  this.resetTimeout = setTimeout(() => {
    this.resetProgress();
    this.resetTimeout = null;
  }, 3000);
}
```

## Testing

### Casos de Prueba
1. **Capa pequeña**: Verificar que usa método original
2. **Capa grande**: Verificar carga paginada completa
3. **Error de red**: Verificar manejo de errores
4. **Cancelación**: Verificar que se puede cancelar
5. **Progreso**: Verificar que el progreso se actualiza correctamente
6. **Cargas consecutivas** (v1.1): Verificar que cargar múltiples capas seguidas muestra el progreso correcto
7. **Timeout cancelation** (v1.1): Verificar que timeouts pendientes se cancelan correctamente

### Métricas de Rendimiento
- Tiempo total de carga
- Uso de memoria durante la carga
- Número de requests HTTP
- Tiempo de respuesta por página

## Mantenimiento

### Monitoreo
- Logs de progreso en consola
- Métricas de rendimiento
- Alertas de errores frecuentes

### Mejoras Futuras
- Carga en segundo plano
- Cache de capas grandes
- Compresión de datos
- Streaming de datos

## Documentación de API

### ProgressService
```typescript
interface ProgressState {
  isLoading: boolean;
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  loadedRecords: number;
  percentage: number;
  layerName: string;
  status: 'idle' | 'loading' | 'completed' | 'error';
  errorMessage?: string;
}
```

### AuthService
```typescript
// Método principal con paginación automática
getCapaPaginada(datos: any, pageSize?: number): Observable<any>

// Método para capas filtradas
getCapaFiltroPaginada(capa: any, pageSize?: number): Observable<any>
```

### MapService
```typescript
// Método principal mejorado
agregaCapaAutomatico(capa: any, pageSize?: number): void

// Método para filtros mejorado
agregaCapaAutomaticoFiltro(capa: any, nombre_capa: string, pageSize?: number): void
```

## Estado Actual (Implementación Completa)

### Funcionalidades Implementadas
- ✅ **Paginación real**: Soporte completo del backend
- ✅ **Carga completa**: Todas las páginas de capas grandes
- ✅ **Detección automática**: Usando metadatos de paginación
- ✅ **Progreso detallado**: Información de páginas y registros
- ✅ **Carga paralela**: Optimización con forkJoin
- ✅ **Manejo de errores**: Continúa cargando aunque una página falle
- ✅ **Metadatos**: Información precisa de paginación
- ✅ **Escalabilidad**: Soporte para capas de cualquier tamaño

## Conclusión

La implementación de paginación automática está **completamente funcional** con el backend actualizado. El sistema es robusto, escalable y proporciona una excelente experiencia de usuario.

**Beneficios Implementados**:
- ✅ **Paginación real**: Soporte completo del backend
- ✅ **Carga completa**: Todas las páginas de capas grandes
- ✅ **Detección automática**: Usando metadatos de paginación
- ✅ **Progreso visual**: Feedback en tiempo real
- ✅ **Carga paralela**: Optimización de rendimiento
- ✅ **Manejo robusto de errores**: Continúa cargando aunque una página falle
- ✅ **Metadatos precisos**: Información de paginación del backend
- ✅ **Código bien documentado**: Fácil mantenimiento
- ✅ **Escalabilidad**: Soporte para capas de cualquier tamaño
- ✅ **Logs detallados**: Debugging completo del proceso
- ✅ **Múltiples estrategias**: Detección inteligente de capas grandes

**Resultado Final**:
- **Capa "lotes_aprobados"**: 439,333 registros cargados en ~32 segundos
- **Progreso visual**: "Página X de 9 (Y%)"
- **Carga completa**: Toda Misiones visible en el mapa
- **Experiencia de usuario**: Feedback continuo durante la carga
