# Análisis de Código Duplicado - Geolytic-sot

## Resumen Ejecutivo

Este documento presenta un análisis exhaustivo del código duplicado encontrado en la aplicación Angular. Se identificaron **8 categorías principales** de duplicación que afectan la mantenibilidad y escalabilidad del proyecto.

---

## 1. Geocoder API - Duplicación Completa

### Archivos Afectados:
- `src/app/dashboard/visualizador/visualizador.component.ts` (líneas 600-677)
- `src/app/dashboard/mapslibre/mapslibre.component.ts` (líneas 165-242)

### Descripción:
El código completo para configurar el geocoder de OpenStreetMap está duplicado entre ambos componentes. Incluye:
- `forwardGeocode`: Búsqueda de direcciones
- `reverseGeocode`: Búsqueda inversa por coordenadas
- Configuración idéntica del `MaplibreGeocoder`

### Impacto:
- **~80 líneas duplicadas** por componente
- Mantenimiento duplicado si cambia la API de Nominatim
- Riesgo de inconsistencias entre componentes

### Recomendación:
Crear un servicio `GeocoderService` en `src/app/shared/services/geocoder.service.ts` que encapsule esta lógica.

---

## 2. Controles de Mapa Maplibre - Duplicación Parcial

### Archivos Afectados:
- `src/app/dashboard/visualizador/visualizador.component.ts` (líneas 692-714, 716-750)
- `src/app/dashboard/mapslibre/mapslibre.component.ts` (líneas 256-315)

### Código Duplicado:
```typescript
// Controles idénticos en ambos componentes:
map.addControl(new maplibregl.GeolocateControl({...}));
map.addControl(new maplibregl.NavigationControl({...}));
map.addControl(new AttributionControl({...}));
map.addControl(new maplibregl.ScaleControl({...}));
map.addControl(new maplibregl.FullscreenControl({...}));
map.addControl(new MeasuresControl(measure_opt));
map.addControl(new MaplibreExportControl({...}));
```

### Impacto:
- **~100 líneas duplicadas**
- Configuración de medidas duplicada
- Configuración de exportación duplicada

### Recomendación:
Crear un método `setupMapControls()` en `MapCoreService` o un servicio dedicado `MapControlsService`.

---

## 3. AR_locale - Archivo Duplicado

### Archivos Afectados:
- `src/app/dashboard/visualizador/AR_locale.ts`
- `src/app/dashboard/mapslibre/AR_locale.ts`

### Descripción:
Archivo idéntico con traducciones al español para controles de Maplibre.

### Impacto:
- Mantenimiento duplicado de traducciones
- Riesgo de inconsistencias

### Recomendación:
Mover a `src/app/shared/locales/AR_locale.ts` y importar desde un solo lugar.

---

## 4. Formularios WMS - Duplicación

### Archivos Afectados:
- `src/app/dashboard/visualizador/visualizador.component.ts` (líneas 63-67, 103-107)
- `src/app/dashboard/mapslibre/mapslibre.component.ts` (líneas 39-40, 48-52)
- `src/app/dashboard/sidebar/sidebar.component.ts` (líneas 24-36)

### Código Duplicado:
```typescript
this.form_WMS = this.fromWMS.group({
  nombreWMS: ['vueLO'],
  URLWMS: ['https://imagenes.ign.gob.ar/geoserver/gwc/service/wms'],
  capaWMS: ['mosaicos_vuelos_vant']
});
```

### Impacto:
- Configuración de formulario duplicada en 3 lugares
- Valores por defecto hardcodeados

### Recomendación:
Crear un servicio `WmsService` que maneje la configuración y validación de formularios WMS.

---

## 5. Patrones CRUD - Duplicación Estructural

### Archivos Afectados:
- `src/app/dashboard/usuarios/usuarios.component.ts`
- `src/app/dashboard/roles/roles.component.ts`
- `src/app/dashboard/abmcapas/abmcapas.component.ts`

### Patrones Duplicados:

#### 5.1 Confirmación de Eliminación
**Usuarios** (líneas 157-194) y **Roles** (líneas 132-166) tienen código casi idéntico:
```typescript
Swal.fire({
  title: '¿Estás seguro?',
  text: 'Esta acción eliminará el [usuario/rol] permanentemente',
  icon: 'warning',
  showCancelButton: true,
  confirmButtonColor: '#d33',
  cancelButtonColor: '#3085d6',
  confirmButtonText: 'Sí, eliminar',
  cancelButtonText: 'Cancelar'
}).then((result) => {
  if (result.isConfirmed) {
    // Lógica de eliminación similar
  }
});
```

#### 5.2 Manejo de Errores
Patrón idéntico en múltiples componentes:
```typescript
error: (error) => {
  const errorMessage = error?.error?.error || error?.error?.message || 'Error al...';
  Swal.fire({
    title: 'Error',
    text: errorMessage,
    icon: 'error',
    confirmButtonText: 'Ok'
  });
}
```

#### 5.3 Gestión de Capas por Entidad
**Usuarios** y **Roles** tienen métodos casi idénticos:
- `buscarCapasUsuario()` / `buscarCapasRol()`
- `buscarCapasQueNoTienenUsuarios()` / `buscarCapasQueNoTienenRoles()`
- `agregarCapasUsuario()` / `agregarCapasRol()`
- `eliminarCapasUsuario()` / `eliminarCapasRol()`

### Impacto:
- **~200 líneas duplicadas** en total
- Mantenimiento complejo
- Inconsistencias en UX

### Recomendación:
- Crear un servicio genérico `ConfirmationService` para diálogos de confirmación
- Crear un servicio `ErrorHandlerService` para manejo centralizado de errores
- Extraer lógica común de gestión de capas a un servicio compartido

---

## 6. Modales Bootstrap - Patrones Similares

### Archivos Afectados:
- `src/app/dashboard/capas/capas.component.ts` (líneas 243-335, 337-349)
- `src/app/dashboard/visualizador/visualizador.component.ts` (líneas 826-847)

### Código Duplicado:
Ambos componentes tienen lógica similar para:
- Abrir modales Bootstrap
- Limpiar backdrops huérfanos
- Manejar eventos de cierre
- Dispose de instancias

### Impacto:
- Lógica compleja duplicada
- Riesgo de bugs en manejo de modales

### Recomendación:
Crear un servicio `ModalService` que encapsule la lógica de apertura/cierre de modales Bootstrap.

---

## 7. Estilos CSS de Modales - Duplicación

### Archivos Afectados:
- `src/app/dashboard/usuarios/usuarios.component.css` (líneas 194-292)
- `src/app/dashboard/roles/roles.component.css` (líneas 194-292)

### Descripción:
Estilos CSS casi idénticos para modales, solo cambian los prefijos de clase (`usuarios-` vs `roles-`).

### Impacto:
- **~100 líneas CSS duplicadas**
- Mantenimiento de estilos duplicado

### Recomendación:
Extraer estilos comunes a `src/styles.css` o crear un componente base de modal reutilizable.

---

## 8. Inicialización de Mapas - Lógica Duplicada

### Archivos Afectados:
- `src/app/dashboard/visualizador/visualizador.component.ts` (líneas 545-974)
- `src/app/dashboard/mapslibre/mapslibre.component.ts` (líneas 152-493)

### Descripción:
Ambos componentes tienen lógica similar para:
- Crear instancia de mapa Maplibre
- Configurar controles
- Manejar eventos del mapa
- Configurar estilos iniciales

### Impacto:
- **~400 líneas de lógica similar**
- Diferencias sutiles dificultan el mantenimiento

### Recomendación:
Refactorizar para usar `MapCoreService` de manera más consistente y extraer la inicialización común.

---

## 9. Métodos de Capas - Duplicación

### Archivos Afectados:
- `src/app/dashboard/sidebar/sidebar.component.ts` (líneas 99-105)
- `src/app/dashboard/capass/capass.component.ts` (líneas 51-57)

### Código Duplicado:
```typescript
quitarCapa(capa: Capa) {
  const index = this.listacapa.indexOf(capa, 0);
  if (index > -1) {
    this.listacapa.splice(index, 1);
  }
}
```

### Impacto:
- Lógica simple pero duplicada
- Inconsistencias potenciales

### Recomendación:
Usar `LayerService` de manera consistente en lugar de manejar arrays locales.

---

## 10. Configuración de Estilos de Mapa - Duplicación Parcial

### Archivos Afectados:
- `src/app/dashboard/visualizador/visualizador.component.ts` (líneas 419-493)
- `src/app/dashboard/mapslibre/mapslibre.component.ts` (líneas 63-116)

### Descripción:
Ambos tienen métodos `changeStyle()` con lógica similar para cambiar estilos de mapa base, pero con diferencias en la implementación.

### Impacto:
- Lógica similar pero no idéntica
- Difícil mantener consistencia

### Recomendación:
Unificar la lógica en `MapCoreService` o crear un servicio específico para gestión de estilos base.

---

## Estadísticas Generales

| Categoría | Archivos Afectados | Líneas Aprox. Duplicadas | Prioridad |
|-----------|-------------------|-------------------------|-----------|
| Geocoder API | 2 | ~160 | Alta |
| Controles de Mapa | 2 | ~200 | Alta |
| AR_locale | 2 | ~23 | Media |
| Formularios WMS | 3 | ~30 | Media |
| Patrones CRUD | 3 | ~200 | Alta |
| Modales Bootstrap | 2 | ~100 | Media |
| CSS Modales | 2 | ~100 | Baja |
| Inicialización Mapas | 2 | ~400 | Alta |
| Métodos Capas | 2 | ~10 | Baja |
| Estilos Mapa | 2 | ~150 | Media |
| **TOTAL** | **20+** | **~1,373** | - |

---

## Plan de Refactorización Recomendado

### Fase 1: Servicios Compartidos (Alta Prioridad)
1. ✅ Crear `GeocoderService`
2. ✅ Crear `MapControlsService`
3. ✅ Mover `AR_locale.ts` a `shared/locales/`
4. ✅ Crear `WmsService`

### Fase 2: Servicios de Utilidad (Alta Prioridad)
5. ✅ Crear `ConfirmationService` para diálogos
6. ✅ Crear `ErrorHandlerService` para errores
7. ✅ Crear `ModalService` para modales Bootstrap

### Fase 3: Refactorización de Componentes (Media Prioridad)
8. ✅ Unificar inicialización de mapas
9. ✅ Extraer lógica común de gestión de capas
10. ✅ Consolidar estilos CSS comunes

### Fase 4: Limpieza (Baja Prioridad)
11. ✅ Eliminar código duplicado después de refactorización
12. ✅ Actualizar tests unitarios

---

## Beneficios Esperados

- ✅ **Reducción de código**: ~1,373 líneas duplicadas eliminadas
- ✅ **Mantenibilidad**: Cambios en un solo lugar
- ✅ **Consistencia**: Comportamiento uniforme entre componentes
- ✅ **Testabilidad**: Servicios más fáciles de testear
- ✅ **Escalabilidad**: Más fácil agregar nuevas funcionalidades

---

## Notas Adicionales

1. **Archivos Vacíos**: `abmroles.component.ts` y `abmpermisos.component.ts` están prácticamente vacíos. Considerar eliminarlos o implementarlos.

2. **Componentes Similares**: `visualizador.component.ts` y `mapslibre.component.ts` tienen mucha funcionalidad solapada. Considerar consolidarlos o crear una clase base.

3. **Servicios Existentes**: Algunos servicios ya existen (`MapCoreService`, `LayerService`). Evaluar si pueden extenderse en lugar de crear nuevos servicios.

---

**Fecha de Análisis**: 2024
**Versión del Código**: Actual
**Analizado por**: AI Assistant

