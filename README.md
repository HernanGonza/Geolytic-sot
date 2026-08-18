# Geolytic SOT - Sistema de Visualización Geoespacial

Sistema web completo para visualización, gestión y análisis de datos geoespaciales. Plataforma Angular profesional que permite cargar, visualizar y analizar capas geoespaciales mediante una interfaz intuitiva y potente.

##  Características Principales

### Visualización de Mapas
- **Motor de renderizado avanzado**: Basado en MapLibre GL JS para renderizado de alto rendimiento
- **Múltiples estilos base**: Soporte para OpenStreetMap, Argenmap y estilos personalizados
- **Capas vectoriales y raster**: Visualización de GeoJSON y servicios WMS externos
- **Optimizaciones automáticas**: Clustering, simplificación geométrica y paginación inteligente para capas grandes
- **Controles interactivos**: Zoom, pan, rotación y navegación fluida

### Gestión de Capas
- **Carga automática**: Sistema de paginación automática para capas con miles de features
- **Filtros avanzados**: Sistema completo de filtrado por atributos con múltiples operadores
- **Estilos personalizables**: Control de color, transparencia, grosor, tipo de línea y bordes
- **Visibilidad dinámica**: Alternancia rápida de visibilidad de capas
- **Gestión de múltiples capas**: Carga simultánea y gestión independiente de múltiples capas

### Análisis Espacial
- **Herramientas de medición**: Medición de distancias y áreas directamente en el mapa
- **Geocodificación**: Búsqueda de ubicaciones mediante geocoder integrado
- **Popups informativos**: Visualización de atributos al hacer clic en features
- **Exportación de mapas**: Exportación de vistas del mapa en diferentes formatos

### Sistema de Usuarios y Permisos
- **Autenticación segura**: Sistema de autenticación basado en JWT
- **Gestión de usuarios**: CRUD completo de usuarios con roles y permisos
- **Control de acceso**: Sistema de roles y permisos granulares
- **Recuperación de contraseña**: Sistema completo de recuperación de credenciales

### Interfaz de Usuario
- **Diseño responsive**: Interfaz adaptable a diferentes tamaños de pantalla
- **Panel de capas**: Gestión visual de capas con controles intuitivos
- **Modales interactivos**: Formularios y diálogos para configuración avanzada
- **Notificaciones**: Sistema de notificaciones toast y diálogos de confirmación
- **Carga asíncrona**: Indicadores de progreso para operaciones de larga duración

##  Stack Tecnológico

### Frontend
- **Angular 13**: Framework principal
- **TypeScript**: Lenguaje de programación
- **MapLibre GL JS**: Motor de mapas
- **RxJS**: Programación reactiva
- **Bootstrap 5**: Framework CSS
- **AdminLTE**: Template administrativo
- **SweetAlert2**: Diálogos y notificaciones

### Librerías Geoespaciales
- **@turf/turf**: Análisis y manipulación geoespacial
- **maplibre-gl-measures**: Herramientas de medición
- **@watergis/maplibre-gl-export**: Exportación de mapas
- **@watergis/maplibre-gl-legend**: Generación de leyendas

### Herramientas de Desarrollo
- **Angular CLI**: Herramientas de desarrollo
- **Karma + Jasmine**: Testing unitario
- **TypeScript**: Tipado estático

##  Arquitectura del Proyecto

El proyecto sigue una arquitectura modular basada en features, separando responsabilidades en capas bien definidas:

```
src/app/
├── core/                          # Servicios singleton y guards
│   ├── services/
│   │   ├── auth.service.ts       # Autenticación y autorización
│   │   ├── map-core.service.ts   # Gestión básica del mapa
│   │   └── storage.service.ts    # Gestión de almacenamiento local
│   └── guards/
│       └── auth.guard.ts         # Guard de autenticación
│
├── features/                      # Módulos de funcionalidad
│   ├── capas/
│   │   ├── services/
│   │   │   ├── capas.service.ts           # CRUD de capas
│   │   │   └── capas-pagination.service.ts # Paginación automática
│   │   └── models/
│   │       └── capa.model.ts
│   ├── map/
│   │   ├── services/
│   │   │   ├── layer.service.ts    # Gestión de capas del mapa
│   │   │   ├── style.service.ts    # Gestión de estilos
│   │   │   └── popup.service.ts    # Gestión de popups
│   │   └── components/
│   ├── usuarios/
│   │   └── services/
│   │       └── usuarios.service.ts # Gestión de usuarios
│   └── roles/
│       └── services/
│           └── roles.service.ts    # Gestión de roles
│
├── shared/                        # Recursos compartidos
│   ├── services/
│   │   ├── error-handler.service.ts  # Manejo centralizado de errores
│   │   ├── wms.service.ts            # Servicios WMS
│   │   ├── geocoder.service.ts       # Geocodificación
│   │   └── domain.service.ts         # Métodos específicos del dominio
│   ├── utils/
│   │   ├── geojson.util.ts           # Utilidades GeoJSON
│   │   ├── filter-builder.util.ts     # Construcción de filtros
│   │   └── form-validation.util.ts   # Validación de formularios
│   └── models/                      # Modelos compartidos
│
├── dashboard/                     # Componentes del dashboard
│   ├── visualizador/              # Componente principal de visualización
│   ├── visualizadorcapas/         # Panel de gestión de capas
│   ├── capas/                     # Lista y controles de capas
│   ├── usuarios/                  # Gestión de usuarios
│   ├── roles/                     # Gestión de roles
│   └── mapslibre/                 # Selector de estilos base
│
└── interceptors/
    └── error.interceptor.ts      # Interceptor HTTP para errores
```

##  Instalación y Configuración

### Requisitos Previos
- Node.js 14.x o superior
- npm 6.x o superior
- Angular CLI 13.x

### Instalación

1. **Clonar el repositorio**
```bash
git clone <repository-url>
cd Geolytic-sot
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**

Editar `src/environments/environment.ts` y `src/environments/environment.prod.ts`:

```typescript
export const environment = {
  production: false,
  api: 'http://localhost:9800'  // URL del backend
};
```

4. **Iniciar servidor de desarrollo**
```bash
npm start
# o
ng serve
```

La aplicación estará disponible en `http://localhost:4200`

### Build de Producción

```bash
ng build --configuration production
```

Los archivos compilados se generarán en `dist/geolytic/`

##  Uso Básico

### Inicio de Sesión
1. Acceder a la aplicación
2. Ingresar credenciales de usuario
3. El sistema redirige automáticamente al dashboard

### Cargar una Capa
1. Navegar al panel de capas
2. Seleccionar una capa del listado
3. La capa se carga automáticamente en el mapa
4. Usar los controles del panel para gestionar visibilidad y estilos

### Aplicar Filtros
1. Seleccionar una capa activa
2. Configurar filtros en el panel de filtros
3. Seleccionar atributo, operador y valor
4. Aplicar filtros para actualizar la visualización

### Cambiar Estilo Base
1. Acceder al selector de estilos base
2. Seleccionar entre OpenStreetMap, Argenmap u otros estilos disponibles
3. El mapa se actualiza automáticamente

### Agregar Capa WMS Externa
1. Abrir el modal de agregar capa WMS
2. Ingresar nombre, URL del servicio y nombre de la capa
3. La capa se agrega al mapa y queda disponible en el panel

##  Servicios Principales

### MapCoreService
Gestión básica del mapa MapLibre:
- `setMap(map)`: Establece la instancia del mapa
- `getMap()`: Obtiene la instancia del mapa
- `setStyle(style)`: Cambia el estilo base del mapa
- `setStyle2(style, scheme)`: Cambia estilo con tiles personalizados

### LayerService
Gestión de capas del mapa:
- `agregaCapaAutomatico(capa, pageSize?)`: Carga capa con paginación automática
- `agregaCapaAutomaticoFiltro(capa, nombre_capa, pageSize?)`: Carga capa con filtros
- `agregaCapaWMS(nombrecapa, URL, layer)`: Agrega capa WMS externa
- `quitarCapa(idcapa)`: Elimina capa del mapa
- `alternarCapa(idcapa, visible)`: Alterna visibilidad de capa

### StyleService
Gestión de estilos de capas:
- `cambiarTransparencia(idcapa, valor)`: Ajusta opacidad
- `cambiarColor(idcapa, valor, tipo)`: Cambia color de capa
- `cambiarGrosorLinea(idcapa, valor)`: Ajusta grosor de líneas
- `aplicarColorPorAtributo(idcapa, atributo)`: Aplica colores según atributo

### CapasService
Gestión de datos de capas:
- `getCapas()`: Obtiene lista de capas del usuario
- `getCapaPaginada(id, page, pageSize)`: Obtiene capa paginada
- `getCapaFiltroPaginada(id, nombre_capa, page, pageSize)`: Obtiene capa filtrada paginada
- `getAtributosCapa(id)`: Obtiene atributos de una capa

### ErrorHandlerService
Manejo centralizado de errores:
- `showError(error, defaultMessage, onConfirm?)`: Muestra error en diálogo
- `showErrorToast(message, title?)`: Muestra error en toast
- `showSuccessToast(message, title?)`: Muestra éxito en toast
- `extractErrorMessage(error, defaultMessage)`: Extrae mensaje de error

##  Testing

El proyecto incluye suite completa de tests unitarios:

```bash
# Ejecutar tests
npm test

# Ejecutar tests con cobertura
ng test --code-coverage
```

### Cobertura de Tests
- Servicios core: MapCoreService, AuthService, StorageService
- Servicios de features: LayerService, StyleService, PopupService, CapasService
- Componentes principales: Dashboard, Capas, Visualizador
- Interceptores: ErrorInterceptor

##  Características Avanzadas

### Optimizaciones de Rendimiento
- **Paginación automática**: Carga incremental de capas grandes
- **Clustering**: Agrupación automática de puntos cercanos
- **Simplificación geométrica**: Reducción automática de complejidad en zoom bajo
- **Carga paralela**: Carga simultánea de múltiples páginas cuando es posible

### Sistema de Filtros
- **Múltiples operadores**: Igual, diferente, mayor que, menor que, contiene, entre
- **Tipos de datos**: Soporte para texto, números, fechas y booleanos
- **Filtros múltiples**: Combinación de múltiples condiciones
- **Persistencia**: Filtros guardados por capa

### Gestión de Estilos
- **Plantillas predefinidas**: Estilos guardados y reutilizables
- **Colores por atributo**: Asignación automática de colores según valores
- **Estilos personalizados**: Control completo de apariencia visual
- **Transparencia dinámica**: Ajuste en tiempo real

##  Seguridad

- **Autenticación JWT**: Tokens seguros para sesiones
- **Guards de ruta**: Protección de rutas sensibles
- **Interceptores HTTP**: Manejo centralizado de autenticación
- **Validación de formularios**: Validación tanto en cliente como servidor
- **Sanitización de datos**: Prevención de inyecciones

##  Convenciones de Código

### Nomenclatura
- **Servicios**: `*.service.ts` con sufijo `Service`
- **Componentes**: `*.component.ts` con sufijo `Component`
- **Modelos**: `*.model.ts` con sufijo `Model`
- **Utilidades**: `*.util.ts` con sufijo `Util`

### Estructura de Servicios
- Servicios core: Funcionalidad singleton global
- Servicios de features: Funcionalidad específica de módulo
- Servicios compartidos: Utilidades reutilizables

### IDs de Capas
- Formato: `src{NombreDeCapa}`
- Tipos soportados: `circle` (puntos), `line` (líneas), `fill` (polígonos), `raster` (WMS/tiles)

##  Compatibilidad

- **Navegadores**: Chrome, Firefox, Safari, Edge (últimas versiones)
- **Dispositivos**: Desktop, Tablet, Mobile (responsive)
- **Resoluciones**: Optimizado para resoluciones desde 1024x768


##  Soporte

Para soporte técnico o consultas, contactar al equipo de desarrollo.

---

**Geolytic SOT** - Sistema de Visualización Geoespacial Profesional
