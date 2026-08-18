# Fase 3: Migración de Componentes - Plan Detallado

## 🎯 Objetivo

Migrar componentes para usar los nuevos servicios especializados directamente, eliminando dependencias de `AuthService` y `MapService` legacy.

---

## 📊 Análisis de Componentes

### Componentes que usan MapService:

#### 1. **CapasComponent** (408 líneas)
**Uso actual**:
- `MapService.alternarCapa()` → `LayerService.alternarCapa()`
- `MapService.cambiarTransparencia()` → `StyleService.cambiarTransparencia()`
- `MapService.cambiarColor()` → `StyleService.cambiarColor()`
- `MapService.quitarCapa()` → `LayerService.quitarCapa()`
- `MapService.obtenerEstiloActual()` → `StyleService.obtenerEstiloActual()`
- `MapService.aplicarPlantillaEstilo()` → `StyleService.aplicarPlantillaEstilo()`
- `MapService.cambiarGrosorLinea()` → `StyleService.cambiarGrosorLinea()`
- `MapService.cambiarTipoLinea()` → `StyleService.cambiarTipoLinea()`
- `MapService.cambiarColorBorde()` → `StyleService.cambiarColorBorde()`
- `MapService.cambiarGrosorBorde()` → `StyleService.cambiarGrosorBorde()`
- `MapService.cambiarRadioCirculo()` → `StyleService.cambiarRadioCirculo()`
- `MapService.cambiarGrosorBordeCirculo()` → `StyleService.cambiarGrosorBordeCirculo()`
- `MapService.aplicarColorPorAtributo()` → `StyleService.aplicarColorPorAtributo()`
- `MapService.removerColorPorAtributo()` → `StyleService.removerColorPorAtributo()`

**Uso de AuthService**:
- `AuthService.getAtributoByCapa()` → `CapasService.getAtributoByCapa()`

**Prioridad**: 🔴 ALTA (más usado para estilos)

---

#### 2. **VisualizadorcapasComponent** (114 líneas)
**Uso actual**:
- `MapService.getListaCapas()` → `LayerService.getListaCapas()`
- `MapService.agregaListaCapa()` → `LayerService.agregaListaCapa()`
- `MapService.agregaCapaAutomatico()` → `LayerService.agregaCapaAutomatico()`

**Uso de AuthService**:
- `AuthService.getCapas()` → `CapasService.getCapas()`

**Prioridad**: 🔴 ALTA (gestión principal de capas)

---

#### 3. **VisualizadorComponent** (1175 líneas)
**Uso actual**:
- `MapService.getListaCapas()` → `LayerService.getListaCapas()`
- `MapService.setStyle()` → `MapCoreService.setStyle()`
- `MapService.setStyle2()` → `MapCoreService.setStyle2()`
- `MapService.agregaCapaWMS()` → `LayerService.agregaCapaWMS()`
- `MapService.agregaListaCapa()` → `LayerService.agregaListaCapa()`
- `MapService.agregaCapaAutomaticoFiltro()` → `LayerService.agregaCapaAutomaticoFiltro()`
- `MapService.agregaCapaCORTE()` → `LayerService.agregaCapaCORTE()`
- `MapService.setMap()` → `MapCoreService.setMap()`
- `MapService.setLeyendas()` → `MapCoreService.setLeyendas()`
- `MapService.isMapReady` → `MapCoreService.isMapReady`
- `MapService.getMap()` → `MapCoreService.getMap()`

**Uso de AuthService**:
- `AuthService.getSource()` → Mantener en AuthService (método específico)
- `AuthService.getNodos()` → Mantener en AuthService (método específico)

**Prioridad**: 🔴 ALTA (componente principal del mapa)

---

#### 4. **MapslibreComponent** (492 líneas)
**Uso actual**:
- `MapService.setStyle()` → `MapCoreService.setStyle()`
- `MapService.setStyle2()` → `MapCoreService.setStyle2()`
- `MapService.agregaCapaWMS()` → `LayerService.agregaCapaWMS()`
- `MapService.agregaListaCapa()` → `LayerService.agregaListaCapa()`
- `MapService.setMap()` → `MapCoreService.setMap()`
- `MapService.setLeyendas()` → `MapCoreService.setLeyendas()`
- `MapService.isMapReady` → `MapCoreService.isMapReady`

**Uso de AuthService**:
- `AuthService.getNodos()` → Mantener en AuthService (método específico)

**Prioridad**: 🟡 MEDIA (componente alternativo del mapa)

---

#### 5. **CapassComponent** (59 líneas)
**Uso actual**:
- `MapService.getListaCapas()` → `LayerService.getListaCapas()`
- `MapService.agregaCapaDemo()` → `LayerService.agregaCapaDemo()`
- `MapService.agregaListaCapa()` → `LayerService.agregaListaCapa()`

**Prioridad**: 🟢 BAJA (componente demo)

---

#### 6. **NavbarComponent**
**Uso actual**:
- `MapService.getMap()` → `MapCoreService.getMap()` (solo para resize)

**Prioridad**: 🟢 BAJA (uso mínimo)

---

### Componentes que usan AuthService:

#### 7. **UsuariosComponent**
**Uso actual**:
- `AuthService.getCapasListado()` → `CapasService.getCapasListado()`
- `AuthService.getRoles()` → `RolesService.getRoles()`
- `AuthService.getUsuarios()` → `UsuariosService.getUsuarios()`
- `AuthService.getCapasBloc()` → `UsuariosService.getCapasBloc()`
- `AuthService.createUsuario()` → `UsuariosService.createUsuario()`
- `AuthService.updateUsuario()` → `UsuariosService.updateUsuario()`
- `AuthService.deleteUsuario()` → `UsuariosService.deleteUsuario()`
- `AuthService.saveCapasUsuario()` → `UsuariosService.saveCapasUsuario()`
- `AuthService.getCapasUsuario()` → `UsuariosService.getCapasUsuario()`
- `AuthService.getCapasUsuarioNulos()` → `UsuariosService.getCapasUsuarioNulos()`
- `AuthService.deleteCapasUsuario()` → `UsuariosService.deleteCapasUsuario()`

**Prioridad**: 🔴 ALTA (gestión completa de usuarios)

---

#### 8. **RolesComponent**
**Uso actual**:
- `AuthService.getRoles()` → `RolesService.getRoles()`
- `AuthService.getCapasRol()` → `RolesService.getCapasRol()`
- `AuthService.getCapasRolNulos()` → `RolesService.getCapasRolNulos()`
- `AuthService.deleteCapasRol()` → `RolesService.deleteCapasRol()`
- `AuthService.getCapasRoles()` → `RolesService.getCapasRoles()` (verificar si existe)
- `AuthService.deleteRol()` → `RolesService.deleteRol()`
- `AuthService.createRol()` → `RolesService.createRol()`
- `AuthService.updateRol()` → `RolesService.updateRol()`
- `AuthService.saveCapasRol()` → `RolesService.saveCapasRol()`

**Prioridad**: 🔴 ALTA (gestión completa de roles)

---

#### 9. **AbmcapasComponent**
**Uso actual**:
- `AuthService.getCapasListado()` → `CapasService.getCapasListado()`
- `AuthService.bajaCapas()` → `CapasService.bajaCapas()`
- `AuthService.altaCapas()` → `CapasService.altaCapas()`

**Prioridad**: 🟡 MEDIA (ABM de capas)

---

#### 10. **MapsViewComponent**
**Uso actual**:
- `AuthService.getNodos()` → Mantener en AuthService (método específico)

**Prioridad**: 🟢 BAJA (componente alternativo)

---

## 🔍 Análisis de Código Duplicado

### Patrones Duplicados Identificados:

1. **Lógica de cambio de estilo** (duplicada en `VisualizadorComponent` y `MapslibreComponent`)
   - Método `changeStyle()` casi idéntico
   - Configuración de tiles duplicada
   - Creación de estilo duplicada

2. **Lógica de inicialización del mapa** (duplicada en `VisualizadorComponent` y `MapslibreComponent`)
   - Configuración de controles similar
   - Manejo de eventos similar

3. **Lógica de filtros de capas** (posible duplicación)
   - Construcción de payload de filtros

---

## 📋 Plan de Migración por Prioridad

### Fase 3.1: Componentes de Alta Prioridad

#### 1. **CapasComponent** (Primero)
- Migrar a `StyleService` para todos los métodos de estilo
- Migrar a `LayerService` para `quitarCapa()` y `alternarCapa()`
- Migrar `AuthService.getAtributoByCapa()` a `CapasService.getAtributoByCapa()`

#### 2. **VisualizadorcapasComponent** (Segundo)
- Migrar a `LayerService` para gestión de capas
- Migrar `AuthService.getCapas()` a `CapasService.getCapas()`

#### 3. **VisualizadorComponent** (Tercero)
- Migrar a `MapCoreService` para gestión del mapa
- Migrar a `LayerService` para gestión de capas
- Extraer lógica duplicada de `changeStyle()` a utilidad compartida

#### 4. **UsuariosComponent** (Cuarto)
- Migrar a `UsuariosService` para todos los métodos de usuarios
- Migrar a `CapasService` para `getCapasListado()`
- Migrar a `RolesService` para `getRoles()`

#### 5. **RolesComponent** (Quinto)
- Migrar a `RolesService` para todos los métodos de roles
- Migrar a `CapasService` si usa métodos de capas

---

### Fase 3.2: Componentes de Media/Baja Prioridad

#### 6. **MapslibreComponent**
- Migrar a `MapCoreService` y `LayerService`
- Extraer lógica duplicada de `changeStyle()`

#### 7. **AbmcapasComponent**
- Migrar a `CapasService`

#### 8. **CapassComponent**
- Migrar a `LayerService`

#### 9. **NavbarComponent**
- Migrar a `MapCoreService.getMap()`

---

## 🛠️ Estrategia de Migración

### Paso a Paso:

1. **Actualizar imports** en el componente
2. **Inyectar nuevos servicios** en el constructor
3. **Reemplazar llamadas** método por método
4. **Eliminar dependencias** de servicios legacy
5. **Verificar funcionamiento**
6. **Eliminar imports** no utilizados

### Ejemplo de Migración:

```typescript
// ANTES
constructor(
  private MapService: MapService,
  private AuthService: AuthService
) {}

cambiarColor(color: string) {
  this.MapService.cambiarColor(this.capa.nombre, color, this.capa.tipo);
}

// DESPUÉS
constructor(
  private styleService: StyleService,
  private capasService: CapasService
) {}

cambiarColor(color: string) {
  this.styleService.cambiarColor(this.capa.nombre, color, this.capa.tipo);
}
```

---

## ⚠️ Consideraciones

1. **Métodos específicos en AuthService**:
   - `getNodos()` - Mantener en AuthService (específico del dominio)
   - `getSource()` - Mantener en AuthService (específico del dominio)
   - `getQuejas()` - Mantener en AuthService (específico del dominio)

2. **Compatibilidad temporal**:
   - Los servicios legacy seguirán funcionando durante la migración
   - Migración gradual componente por componente

3. **Código duplicado**:
   - Extraer lógica común después de migrar
   - Crear utilidades compartidas si es necesario

---

## ✅ Checklist de Migración

Para cada componente:
- [ ] Imports actualizados
- [ ] Servicios inyectados correctamente
- [ ] Todas las llamadas migradas
- [ ] Dependencias legacy eliminadas
- [ ] Componente funciona correctamente
- [ ] Sin errores de compilación
- [ ] Sin errores de linter

---

## 📊 Resultado Esperado

Al finalizar la Fase 3.1:
- ✅ 5 componentes principales migrados
- ✅ Dependencias de servicios legacy eliminadas
- ✅ Código más mantenible y testeable
- ✅ Servicios legacy listos para deprecación completa

