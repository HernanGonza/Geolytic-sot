# Fase 2: Refactorización de Servicios - Plan Detallado

## 🎯 Objetivo

Dividir `AuthService` (855 líneas) y `MapService` (1255 líneas) en servicios más pequeños y especializados, siguiendo el principio de responsabilidad única (SRP).

---

## 📊 Análisis de AuthService

### Métodos Identificados por Dominio:

#### 🔐 Autenticación (2 métodos)
- `login(datos)`
- `CambioPass(datos)`

#### 📍 Capas - CRUD (8 métodos)
- `getCapas(datos)`
- `getCapasListado(datos)`
- `getAtributoByCapa(capa)`
- `getCapaId(id)`
- `saveCapas(datos)`
- `editCapas(datos)`
- `delCapa(id)`
- `altaCapas(datos)`
- `bajaCapas(datos)`

#### 📍 Capas - Obtención de Datos (4 métodos)
- `getCapa(datos)` - Método original
- `getCapaPaginada(datos, pageSize)` - Con paginación automática
- `getCapaFiltro(datos)` - Con filtros
- `getCapaFiltroPaginada(capa, pageSize)` - Con filtros y paginación

#### 📍 Capas - Paginación (6 métodos privados)
- `getCapaTotal(datos)` - Obtener total de registros
- `getCapaPage(datos, limit, offset)` - Obtener página específica
- `loadPagesSequentially(...)` - Carga secuencial fallback
- `detectLargeLayerFallback(datos)` - Detección fallback
- `getCapaFiltroTotal(capa)` - Total de capa filtrada
- `getCapaFiltroPage(capa, limit, offset)` - Página de capa filtrada

#### 👥 Usuarios (12 métodos)
- `getUsuarios()`
- `getUsuario(id)`
- `createUsuario(usuario)`
- `updateUsuario(id, usuario)`
- `deleteUsuario(id)`
- `getCapasUsuario(id_usuario)`
- `getCapasUsuarioNulos(id_usuario)`
- `saveCapasUsuario(datos)`
- `deleteCapasUsuario(id_usuario)`
- `resetPassUsuario(id)`
- `registerUsuario(usuario)`
- `recuperoUsuario(usuario)`
- `getCapasBloc(id)`
- `grabaCapasBloc(datos)`

#### 🔑 Roles (9 métodos)
- `getRoles()`
- `getRol(id)`
- `createRol(rol)`
- `updateRol(rol)`
- `deleteRol(id)`
- `getCapasRol(id_rol)`
- `getCapasRolNulos(id_rol)`
- `deleteCapasRol(id_rol)`
- `saveCapasRol(datos)`

#### 📋 Otros (5 métodos)
- `getQuejas()`
- `getNodos()`
- `getSource(dato)`
- `saveAgendas(datos)`
- `editAgendas(datos)`
- `delAgenda(id)`

#### 🔧 Utilidades (1 método privado)
- `normalizeToFeatureCollection(input)` - Normalización GeoJSON

---

## 📊 Análisis de MapService

### Métodos Identificados por Responsabilidad:

#### 🗺️ Gestión Básica del Mapa (7 métodos)
- `setMap(map)`
- `getMap()`
- `get isMapReady`
- `setStyle(style)`
- `setStyle2(style, scheme)`
- `getLeyendas()`
- `setLeyendas(leyendas)`

#### 📍 Gestión de Capas (10 métodos)
- `agregaListaCapa(detalleCapa)`
- `getListaCapas()`
- `agregaCapaWMS(nombrecapa, URL, layer)`
- `agregaCapaPunto(nombrecapa, datos, atributos, estilo?)`
- `agregaCapaLinea(nombrecapa, datos, atributos, estilo?)`
- `agregaCapaPolig(nombrecapa, datos, atributos, estilo?)`
- `quitarCapa(idcapa)`
- `alternarCapa(idcapa, visible)`
- `agregaCapaAutomatico(capa, pageSize?)`
- `agregaCapaAutomaticoFiltro(capa, nombre_capa, pageSize?)`
- `agregaCapaCORTE(to_json, doruce)`
- `agregaCapaDemo()` - Método demo

#### 🎨 Gestión de Estilos (13 métodos)
- `cambiarTransparencia(idcapa, valor)`
- `cambiarColor(idcapa, valor, tipo)`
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

#### 💬 Gestión de Popups (1 método)
- `agregarPopUp(nombrecapa, atributos)`

#### 🔧 Utilidades Privadas (5 métodos)
- `generarColor()`
- `getDashArray(lineStyle?)`
- `setPaintPropertyDebounced(layerId, property, value, delayMs?)`
- `buildColorExpression(atributo, mapeoColores)`
- `normalizeGeoJSON(input)`

---

## 🏗️ Estructura de Servicios Nuevos

### Servicios a Crear desde AuthService:

1. **`core/services/auth.service.ts`** (refactorizado)
   - Solo autenticación: `login()`, `CambioPass()`

2. **`features/capas/services/capas.service.ts`** (nuevo)
   - CRUD de capas
   - Obtención de datos de capas
   - Atributos de capas

3. **`features/capas/services/capas-pagination.service.ts`** (nuevo)
   - Lógica de paginación
   - Detección de capas grandes
   - Carga paralela/secuencial

4. **`features/usuarios/services/usuarios.service.ts`** (nuevo)
   - CRUD de usuarios
   - Gestión de capas de usuarios

5. **`features/roles/services/roles.service.ts`** (nuevo)
   - CRUD de roles
   - Gestión de capas de roles

### Servicios a Crear desde MapService:

1. **`core/services/map-core.service.ts`** (nuevo)
   - Gestión básica del mapa
   - Estilos básicos

2. **`features/map/services/layer.service.ts`** (nuevo)
   - Gestión de capas del mapa
   - Agregar/quitar capas
   - Lista de capas

3. **`features/map/services/style.service.ts`** (nuevo)
   - Gestión de estilos
   - Plantillas de estilo
   - Colores por atributo

4. **`features/map/services/popup.service.ts`** (nuevo)
   - Gestión de popups
   - Eventos de capas

---

## 📋 Plan de Implementación

### Paso 1: Crear CapasService
- [ ] Crear `features/capas/services/capas.service.ts`
- [ ] Mover métodos CRUD de capas
- [ ] Mover métodos de obtención de datos
- [ ] Usar `GeoJsonUtil` para normalización
- [ ] Actualizar componentes que usan estos métodos

### Paso 2: Crear CapasPaginationService
- [ ] Crear `features/capas/services/capas-pagination.service.ts`
- [ ] Mover métodos de paginación
- [ ] Mantener dependencia con `ProgressService`
- [ ] Actualizar `CapasService` para usar paginación

### Paso 3: Crear UsuariosService
- [ ] Crear `features/usuarios/services/usuarios.service.ts`
- [ ] Mover métodos CRUD de usuarios
- [ ] Actualizar `UsuariosComponent`

### Paso 4: Crear RolesService
- [ ] Crear `features/roles/services/roles.service.ts`
- [ ] Mover métodos CRUD de roles
- [ ] Actualizar `RolesComponent`

### Paso 5: Refactorizar AuthService
- [ ] Dejar solo métodos de autenticación
- [ ] Mantener compatibilidad temporal (deprecated)
- [ ] Actualizar `LoginComponent`

### Paso 6: Crear MapCoreService
- [ ] Crear `core/services/map-core.service.ts`
- [ ] Mover gestión básica del mapa
- [ ] Actualizar componentes que inicializan el mapa

### Paso 7: Crear LayerService
- [ ] Crear `features/map/services/layer.service.ts`
- [ ] Mover gestión de capas
- [ ] Usar `GeoJsonUtil` para normalización
- [ ] Actualizar componentes que agregan capas

### Paso 8: Crear StyleService
- [ ] Crear `features/map/services/style.service.ts`
- [ ] Mover gestión de estilos
- [ ] Actualizar componentes que cambian estilos

### Paso 9: Crear PopupService
- [ ] Crear `features/map/services/popup.service.ts`
- [ ] Mover gestión de popups
- [ ] Actualizar componentes

### Paso 10: Actualizar MapService (temporal)
- [ ] Mantener MapService como proxy temporal
- [ ] Marcar métodos como deprecated
- [ ] Delegar a nuevos servicios

---

## ⚠️ Estrategia de Migración

### Enfoque Gradual
1. **Crear nuevos servicios** con métodos movidos
2. **Mantener servicios antiguos** como proxy temporal
3. **Actualizar componentes gradualmente**
4. **Eliminar servicios antiguos** después de migración completa

### Compatibilidad Temporal
```typescript
// AuthService (temporal - deprecated)
@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(
    private capasService: CapasService,
    private usuariosService: UsuariosService,
    // ...
  ) {}
  
  // Delegar a nuevos servicios
  getCapas(datos: any) {
    return this.capasService.getCapas(datos);
  }
  
  getUsuarios() {
    return this.usuariosService.getUsuarios();
  }
}
```

---

## 📝 Orden de Implementación Recomendado

1. ✅ **CapasService** - Más usado, impacto alto
2. ✅ **CapasPaginationService** - Depende de CapasService
3. ✅ **UsuariosService** - Independiente, fácil de migrar
4. ✅ **RolesService** - Independiente, fácil de migrar
5. ✅ **AuthService refactorizado** - Solo autenticación
6. ✅ **MapCoreService** - Base para otros servicios de mapa
7. ✅ **LayerService** - Más usado en componentes
8. ✅ **StyleService** - Usado frecuentemente
9. ✅ **PopupService** - Menos crítico
10. ✅ **MapService refactorizado** - Proxy temporal

---

## ✅ Checklist de Validación

Después de cada servicio creado:
- [ ] Servicio compila sin errores
- [ ] Métodos funcionan correctamente
- [ ] Componentes actualizados funcionan
- [ ] No hay regresiones
- [ ] Tests pasan (si existen)

---

## 🎯 Resultado Esperado

Al finalizar la Fase 2:

✅ AuthService: ~50 líneas (solo autenticación)  
✅ CapasService: ~200 líneas  
✅ CapasPaginationService: ~300 líneas  
✅ UsuariosService: ~150 líneas  
✅ RolesService: ~120 líneas  
✅ MapCoreService: ~100 líneas  
✅ LayerService: ~400 líneas  
✅ StyleService: ~350 líneas  
✅ PopupService: ~100 líneas  

**Total**: Servicios más pequeños, mantenibles y testables

