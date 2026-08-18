# Fase 2: Refactorización de MapService - Cambios Realizados

## 📋 Resumen

Se ha completado la refactorización de `MapService` (1255 líneas) dividiéndolo en servicios especializados siguiendo el principio de responsabilidad única.

---

## 🆕 Servicios Creados

### 1. **MapCoreService** (`src/app/core/services/map-core.service.ts`)
**Responsabilidad**: Gestión básica del mapa MapLibre

**Métodos**:
- `setMap(map)` - Establece instancia del mapa
- `getMap()` - Obtiene instancia del mapa
- `get isMapReady` - Verifica si el mapa está listo
- `setStyle(style)` - Cambia estilo del mapa (async)
- `setStyle2(style, scheme)` - Cambia estilo con tiles personalizados
- `getLeyendas()` - Obtiene leyendas
- `setLeyendas(leyendas)` - Establece leyendas

**Estado interno**:
- `private map?: Map` - Instancia del mapa MapLibre
- `private leyendas: any` - Leyendas del mapa

---

### 2. **LayerService** (`src/app/features/map/services/layer.service.ts`)
**Responsabilidad**: Gestión de capas del mapa

**Métodos**:
- `agregaListaCapa(detalleCapa)` - Agrega capa a lista interna
- `getListaCapas()` - Obtiene lista de capas activas
- `agregaCapaWMS(nombrecapa, URL, layer)` - Agrega capa WMS
- `agregaCapaPunto(nombrecapa, datos, atributos, estilo?)` - Agrega capa de puntos
- `agregaCapaLinea(nombrecapa, datos, atributos, estilo?)` - Agrega capa de líneas
- `agregaCapaPolig(nombrecapa, datos, atributos, estilo?)` - Agrega capa de polígonos
- `quitarCapa(idcapa)` - Quita capa del mapa y lista
- `alternarCapa(idcapa, visible)` - Alterna visibilidad de capa
- `agregaCapaAutomatico(capa, pageSize?)` - Agrega capa con paginación automática
- `agregaCapaAutomaticoFiltro(capa, nombre_capa, pageSize?)` - Agrega capa filtrada
- `agregaCapaCORTE(to_json, doruce)` - Método específico para cortes
- `agregaCapaDemo()` - Método demo

**Dependencias**:
- `MapCoreService` - Para acceso al mapa
- `CapasService` - Para obtener datos de capas
- `PopupService` - Para agregar popups
- `MapUtilsService` - Para generar colores y dash arrays

**Estado interno**:
- `private listacapas2: Capa[]` - Lista de capas activas

---

### 3. **StyleService** (`src/app/features/map/services/style.service.ts`)
**Responsabilidad**: Gestión de estilos de capas

**Métodos**:
- `cambiarTransparencia(idcapa, valor)` - Cambia opacidad
- `cambiarColor(idcapa, valor, tipo)` - Cambia color básico
- `seleccionaColor(idcapa, valor, tipo)` - Selecciona color
- `cambiarGrosorLinea(idcapa, grosor)` - Cambia grosor de línea
- `cambiarTipoLinea(idcapa, tipo)` - Cambia tipo de línea
- `cambiarGrosorBorde(idcapa, grosor)` - Cambia grosor de borde
- `cambiarColorBorde(idcapa, color)` - Cambia color de borde
- `cambiarRadioCirculo(idcapa, radio)` - Cambia radio de círculo
- `cambiarGrosorBordeCirculo(idcapa, grosor)` - Cambia grosor de borde de círculo
- `aplicarPlantillaEstilo(idcapa, nombrePlantilla)` - Aplica plantilla predefinida
- `aplicarColorPorAtributo(idcapa, atributo, mapeoColores)` - Colores dinámicos
- `removerColorPorAtributo(idcapa, colorSolido)` - Remueve colores por atributo
- `obtenerEstiloActual(idcapa, tipoCapa)` - Obtiene estilo actual
- `getPlantillaEstilo(nombre)` - Obtiene plantilla de estilo

**Dependencias**:
- `MapCoreService` - Para acceso al mapa
- `MapUtilsService` - Para utilidades de estilo
- `LayerService` (opcional) - Para actualizar lista de capas

**Estado interno**:
- `private plantillasEstilo` - Plantillas predefinidas
- `private paintDebounceTimers` - Timers para debounce

---

### 4. **PopupService** (`src/app/features/map/services/popup.service.ts`)
**Responsabilidad**: Gestión de popups e interacciones

**Métodos**:
- `agregarPopUp(nombrecapa, atributos)` - Agrega popup a capa

**Dependencias**:
- `MapCoreService` - Para acceso al mapa

---

### 5. **MapUtilsService** (`src/app/shared/services/map-utils.service.ts`)
**Responsabilidad**: Utilidades compartidas

**Métodos**:
- `generarColor()` - Genera color aleatorio
- `getDashArray(lineStyle?)` - Convierte estilo de línea a dash-array
- `buildColorExpression(atributo, mapeoColores)` - Construye expresión de color por atributo

---

## 🔄 MapService Refactorizado

`MapService` ahora actúa como un **proxy de compatibilidad** que delega todas las llamadas a los nuevos servicios especializados.

**Estructura**:
- Todos los métodos públicos mantienen la misma firma
- Cada método delega a su servicio correspondiente
- Se mantiene compatibilidad total con código existente
- Se marca como `@deprecated` para indicar migración futura

**Métodos delegados**:
- **MapCoreService**: `isMapReady`, `setMap()`, `getMap()`, `setStyle()`, `setStyle2()`, `getLeyendas()`, `setLeyendas()`
- **LayerService**: `agregaListaCapa()`, `getListaCapas()`, `agregaCapaWMS()`, `agregaCapaPunto()`, `agregaCapaLinea()`, `agregaCapaPolig()`, `quitarCapa()`, `alternarCapa()`, `agregaCapaAutomatico()`, `agregaCapaAutomaticoFiltro()`, `agregaCapaCORTE()`, `agregaCapaDemo()`
- **StyleService**: `cambiarTransparencia()`, `cambiarColor()`, `seleccionaColor()`, `cambiarGrosorLinea()`, `cambiarTipoLinea()`, `cambiarGrosorBorde()`, `cambiarColorBorde()`, `cambiarRadioCirculo()`, `cambiarGrosorBordeCirculo()`, `aplicarPlantillaEstilo()`, `aplicarColorPorAtributo()`, `removerColorPorAtributo()`, `obtenerEstiloActual()`, `getPlantillaEstilo()`
- **PopupService**: `agregarPopUp()`
- **MapUtilsService**: `generarColor()`

---

## 📊 Estadísticas

### Antes:
- **1 servicio monolítico**: `MapService` (1255 líneas)
- **Múltiples responsabilidades mezcladas**
- **Difícil de mantener y testear**

### Después:
- **5 servicios especializados**:
  - `MapCoreService`: ~100 líneas
  - `LayerService`: ~650 líneas
  - `StyleService`: ~500 líneas
  - `PopupService`: ~100 líneas
  - `MapUtilsService`: ~50 líneas
- **MapService refactorizado**: ~200 líneas (solo delegación)
- **Total**: ~1600 líneas (incluye documentación y estructura)

### Beneficios:
- ✅ **Separación de responsabilidades**
- ✅ **Código más mantenible**
- ✅ **Más fácil de testear**
- ✅ **Reutilización de servicios**
- ✅ **Compatibilidad total con código existente**

---

## 🔗 Dependencias entre Servicios

```
MapCoreService (sin dependencias)
    ↑
    ├── LayerService
    │   ├── MapCoreService
    │   ├── CapasService
    │   ├── PopupService
    │   └── MapUtilsService
    │
    ├── StyleService
    │   ├── MapCoreService
    │   ├── MapUtilsService
    │   └── LayerService (opcional, para actualizar lista)
    │
    └── PopupService
        └── MapCoreService

MapUtilsService (sin dependencias)
```

**Nota**: `StyleService` tiene `LayerService` como dependencia opcional para evitar dependencias circulares. Angular puede resolver esto correctamente usando `@Optional()`.

---

## ✅ Compatibilidad

- ✅ **Todos los componentes existentes siguen funcionando**
- ✅ **No se requieren cambios en componentes**
- ✅ **MapService mantiene la misma API pública**
- ✅ **Migración gradual posible**

---

## 📝 Próximos Pasos (Opcional)

1. **Migración gradual**: Actualizar componentes para usar servicios directamente
2. **Eliminación de MapService**: Una vez migrados todos los componentes
3. **Tests unitarios**: Agregar tests para cada servicio
4. **Documentación**: Completar JSDoc en métodos públicos

---

## 🎯 Objetivos Cumplidos

- ✅ Separación de responsabilidades
- ✅ Código más mantenible
- ✅ Servicios reutilizables
- ✅ Compatibilidad total
- ✅ Sin breaking changes

