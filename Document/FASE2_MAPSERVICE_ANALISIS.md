# Fase 2: Análisis de MapService - Refactorización

## 📊 Análisis Profundo de MapService (1255 líneas)

### Estructura Actual

#### 🗺️ **Gestión Básica del Mapa** (7 métodos)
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

#### 📍 **Gestión de Capas** (12 métodos)
- `agregaListaCapa(detalleCapa)` - Agrega capa a lista interna
- `getListaCapas()` - Obtiene lista de capas
- `agregaCapaWMS(nombrecapa, URL, layer)` - Agrega capa WMS (Promise)
- `agregaCapaPunto(nombrecapa, datos, atributos, estilo?)` - Agrega capa de puntos
- `agregaCapaLinea(nombrecapa, datos, atributos, estilo?)` - Agrega capa de líneas
- `agregaCapaPolig(nombrecapa, datos, atributos, estilo?)` - Agrega capa de polígonos
- `quitarCapa(idcapa)` - Quita capa del mapa y lista
- `alternarCapa(idcapa, visible)` - Alterna visibilidad de capa
- `agregaCapaAutomatico(capa, pageSize?)` - Agrega capa con paginación automática
- `agregaCapaAutomaticoFiltro(capa, nombre_capa, pageSize?)` - Agrega capa filtrada
- `agregaCapaCORTE(to_json, doruce)` - Método específico para cortes
- `agregaCapaDemo()` - Método demo (carga múltiples capas)

**Estado interno**:
- `private listacapas2: Capa[]` - Lista de capas activas

**Dependencias**:
- `AuthService` - Para obtener datos de capas (`getCapaPaginada`, `getCapaFiltroPaginada`)

---

#### 🎨 **Gestión de Estilos** (13 métodos)
- `cambiarTransparencia(idcapa, valor)` - Cambia opacidad
- `cambiarColor(idcapa, valor, tipo)` - Cambia color básico
- `seleccionaColor(idcapa, valor, tipo)` - Selecciona color
- `cambiarGrosorLinea(idcapa, grosor)` - Cambia grosor de línea
- `cambiarTipoLinea(idcapa, tipo)` - Cambia tipo de línea (sólida/punteada/discontinua)
- `cambiarGrosorBorde(idcapa, grosor)` - Cambia grosor de borde (polígonos)
- `cambiarColorBorde(idcapa, color)` - Cambia color de borde
- `cambiarRadioCirculo(idcapa, radio)` - Cambia radio de círculo (puntos)
- `cambiarGrosorBordeCirculo(idcapa, grosor)` - Cambia grosor de borde de círculo
- `aplicarPlantillaEstilo(idcapa, nombrePlantilla)` - Aplica plantilla predefinida
- `aplicarColorPorAtributo(idcapa, atributo, mapeoColores)` - Colores dinámicos por atributo
- `removerColorPorAtributo(idcapa, colorSolido)` - Remueve colores por atributo
- `obtenerEstiloActual(idcapa, tipoCapa)` - Obtiene estilo actual de una capa
- `getPlantillaEstilo(nombre)` - Obtiene plantilla de estilo

**Estado interno**:
- `private plantillasEstilo` - Plantillas predefinidas (default, bold, subtle, vibrant)
- `private paintDebounceTimers` - Timers para debounce de cambios de estilo

**Métodos privados**:
- `setPaintPropertyDebounced()` - Debounce para cambios frecuentes
- `buildColorExpression()` - Construye expresión de color por atributo
- `getDashArray()` - Convierte tipo de línea a dash-array

---

#### 💬 **Gestión de Popups** (1 método)
- `agregarPopUp(nombrecapa, atributos)` - Agrega popup a capa
  - Maneja eventos click, mouseenter, mouseleave
  - Soporta Point, LineString, Polygon
  - Muestra imágenes si el atributo contiene "jpg"
  - Botón especial para atributo 'source'

---

#### 🔧 **Utilidades** (2 métodos públicos, 3 privados)
**Públicos**:
- `generarColor()` - Genera color aleatorio
- `normalizeGeoJSON(input)` - Normaliza GeoJSON (privado pero usado internamente)

**Privados**:
- `getDashArray(lineStyle?)` - Convierte estilo de línea a dash-array
- `setPaintPropertyDebounced()` - Debounce para setPaintProperty
- `buildColorExpression()` - Construye expresión de MapLibre para colores

---

## 🔍 Análisis de Uso en Componentes

### Componentes que usan MapService:

1. **CapasComponent**:
   - `alternarCapa()`, `cambiarTransparencia()`, `cambiarColor()`, `quitarCapa()`
   - `obtenerEstiloActual()`, `aplicarPlantillaEstilo()`, `cambiarGrosorLinea()`, `cambiarTipoLinea()`
   - `cambiarColorBorde()`, `cambiarGrosorBorde()`, `cambiarRadioCirculo()`, `cambiarGrosorBordeCirculo()`
   - `aplicarColorPorAtributo()`

2. **VisualizadorcapasComponent**:
   - `getListaCapas()`, `agregaListaCapa()`, `agregaCapaAutomatico()`

3. **VisualizadorComponent**:
   - `getListaCapas()`, `setStyle()`, `setStyle2()`, `agregaCapaWMS()`, `agregaListaCapa()`
   - `agregaCapaAutomaticoFiltro()`, `agregaCapaCORTE()`, `setMap()`, `setLeyendas()`

4. **MapslibreComponent**:
   - `setStyle()`, `setStyle2()`, `agregaCapaWMS()`, `agregaListaCapa()`, `setMap()`, `setLeyendas()`

5. **CapassComponent**:
   - `getListaCapas()`, `agregaCapaDemo()`, `agregaListaCapa()`

6. **NavbarComponent**:
   - `getMap()` - Solo para resize

---

## 🏗️ Plan de Refactorización

### Servicios a Crear:

#### 1. **MapCoreService** (`core/services/map-core.service.ts`)
**Responsabilidad**: Gestión básica del mapa y estilos base

**Métodos**:
- `setMap(map)`
- `getMap()`
- `get isMapReady`
- `setStyle(style)` - async
- `setStyle2(style, scheme)`
- `getLeyendas()`
- `setLeyendas(leyendas)`

**Estado**:
- `private map?: Map`
- `private leyendas: any`

---

#### 2. **LayerService** (`features/map/services/layer.service.ts`)
**Responsabilidad**: Gestión de capas del mapa (agregar, quitar, alternar)

**Métodos**:
- `agregaListaCapa(detalleCapa)` - Gestión de lista
- `getListaCapas()` - Obtener lista
- `agregaCapaWMS(nombrecapa, URL, layer)` - WMS
- `agregaCapaPunto(nombrecapa, datos, atributos, estilo?)` - Puntos
- `agregaCapaLinea(nombrecapa, datos, atributos, estilo?)` - Líneas
- `agregaCapaPolig(nombrecapa, datos, atributos, estilo?)` - Polígonos
- `quitarCapa(idcapa)` - Quitar capa
- `alternarCapa(idcapa, visible)` - Visibilidad
- `agregaCapaAutomatico(capa, pageSize?)` - Con paginación
- `agregaCapaAutomaticoFiltro(capa, nombre_capa, pageSize?)` - Con filtros
- `agregaCapaCORTE(to_json, doruce)` - Específico
- `agregaCapaDemo()` - Demo

**Dependencias**:
- `MapCoreService` - Para acceso al mapa
- `CapasService` - Para obtener datos de capas
- `PopupService` - Para agregar popups
- `StyleService` - Para aplicar estilos iniciales

**Estado**:
- `private listacapas2: Capa[]`

---

#### 3. **StyleService** (`features/map/services/style.service.ts`)
**Responsabilidad**: Gestión de estilos de capas

**Métodos**:
- `cambiarTransparencia(idcapa, valor)`
- `cambiarColor(idcapa, valor, tipo)`
- `seleccionaColor(idcapa, valor, tipo)`
- `cambiarGrosorLinea(idcapa, grosor)`
- `cambiarTipoLinea(idcapa, tipo)`
- `cambiarGrosorBorde(idcapa, grosor)`
- `cambiarColorBorde(idcapa, color)`
- `cambiarRadioCirculo(idcapa, radio)`
- `cambiarGrosorBordeCirculo(idcapa, grosor)`
- `aplicarPlantillaEstilo(idcapa, nombrePlantilla)`
- `aplicarColorPorAtributo(idcapa, atributo, mapeoColores)`
- `removerColorPorAtributo(idcapa, colorSolido)`
- `obtenerEstiloActual(idcapa, tipoCapa)`
- `getPlantillaEstilo(nombre)`

**Métodos privados**:
- `setPaintPropertyDebounced()`
- `buildColorExpression()`
- `getDashArray()`

**Dependencias**:
- `MapCoreService` - Para acceso al mapa
- `LayerService` - Para actualizar lista de capas

**Estado**:
- `private plantillasEstilo`
- `private paintDebounceTimers`

---

#### 4. **PopupService** (`features/map/services/popup.service.ts`)
**Responsabilidad**: Gestión de popups e interacciones

**Métodos**:
- `agregarPopUp(nombrecapa, atributos)` - Agrega popup a capa

**Dependencias**:
- `MapCoreService` - Para acceso al mapa

---

#### 5. **MapUtilsService** (`shared/services/map-utils.service.ts`)
**Responsabilidad**: Utilidades compartidas

**Métodos**:
- `generarColor()` - Genera color aleatorio
- `normalizeGeoJSON(input)` - Normaliza GeoJSON (usar GeoJsonUtil si existe)

---

## 📋 Orden de Implementación

1. ✅ **MapCoreService** - Base para todo
2. ✅ **MapUtilsService** - Utilidades compartidas
3. ✅ **PopupService** - Independiente, usado por LayerService
4. ✅ **StyleService** - Usado por LayerService para estilos iniciales
5. ✅ **LayerService** - Depende de los anteriores
6. ✅ **MapService refactorizado** - Proxy temporal

---

## ⚠️ Consideraciones Importantes

1. **Dependencias Circulares**: Evitar entre servicios
   - MapCoreService → No depende de otros
   - LayerService → Depende de MapCoreService, PopupService, StyleService
   - StyleService → Depende de MapCoreService, LayerService (solo para actualizar lista)
   - PopupService → Depende solo de MapCoreService

2. **Estado Compartido**:
   - `listacapas2` debe estar en LayerService
   - `map` debe estar en MapCoreService
   - `plantillasEstilo` debe estar en StyleService

3. **Compatibilidad Temporal**:
   - MapService mantendrá métodos delegando a nuevos servicios
   - Migración gradual de componentes

4. **Normalización GeoJSON**:
   - Usar `GeoJsonUtil` si existe, sino crear método en MapUtilsService

