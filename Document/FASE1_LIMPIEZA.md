# Fase 1: Limpieza y Preparación - Plan de Implementación

## 🎯 Objetivos de la Fase 1

1. Eliminar código no utilizado (servicios vacíos, imports innecesarios)
2. Crear estructura de carpetas mejorada para futuras refactorizaciones
3. Crear utilidades compartidas básicas
4. Preparar el terreno para las siguientes fases

**Tiempo estimado**: 1-2 días  
**Riesgo**: Bajo  
**Impacto**: Alto (prepara todo para refactorizaciones mayores)

---

## 📁 Nueva Estructura de Carpetas

### Estructura Propuesta

```
src/app/
├── core/                              # Servicios singleton y guards
│   ├── services/
│   │   ├── auth.service.ts           # Solo autenticación (refactorizado)
│   │   ├── map-core.service.ts       # Gestión básica del mapa (nuevo)
│   │   └── progress.service.ts       # Ya existe, mantener
│   └── guards/
│       └── auth.guard.ts              # Renombrar guard.guard.ts
│
├── features/                          # Módulos de funcionalidad
│   ├── capas/
│   │   ├── services/                  # Servicios específicos de capas
│   │   │   ├── capas.service.ts       # CRUD de capas (nuevo)
│   │   │   ├── capas-pagination.service.ts  # Paginación (nuevo)
│   │   │   └── capas-filter.service.ts      # Filtros (nuevo)
│   │   ├── components/                # Componentes específicos de capas
│   │   └── models/
│   │       └── capa.model.ts          # Mover capa.ts aquí
│   │
│   ├── usuarios/
│   │   ├── services/
│   │   │   └── usuarios.service.ts   # CRUD de usuarios (nuevo)
│   │   └── components/
│   │
│   ├── roles/
│   │   ├── services/
│   │   │   └── roles.service.ts      # CRUD de roles (nuevo)
│   │   └── components/
│   │
│   └── map/
│       ├── services/
│       │   ├── layer.service.ts       # Gestión de capas del mapa (nuevo)
│       │   ├── style.service.ts        # Gestión de estilos (nuevo)
│       │   └── popup.service.ts       # Gestión de popups (nuevo)
│       └── components/
│
├── shared/                            # Código compartido
│   ├── utils/
│   │   ├── geojson.util.ts           # Utilidades GeoJSON (nuevo)
│   │   ├── type-normalizer.util.ts   # Normalización de tipos (nuevo)
│   │   └── filter-builder.util.ts    # Construcción de filtros (nuevo)
│   ├── models/
│   │   ├── capa.model.ts              # Interface Capa (mover aquí)
│   │   └── filter.model.ts            # Interfaces de filtros (nuevo)
│   └── components/
│       ├── map-initializer/           # Componente de inicialización (futuro)
│       └── map-controls/              # Componentes de controles (futuro)
│
├── dashboard/                         # Módulo dashboard (mantener estructura actual)
│   ├── components/
│   ├── services/                      # Servicios específicos del dashboard
│   └── dashboard.module.ts
│
├── login/                             # Mantener como está
├── registro-usuarios/                 # Mantener como está
├── recover-password/                   # Mantener como está
├── loader/                            # Mantener como está
│
├── services/                          # ⚠️ DEPRECATED - Migrar gradualmente
│   ├── auth.service.ts               # Mantener temporalmente (deprecated)
│   ├── map.service.ts                # Mantener temporalmente (deprecated)
│   ├── loader.service.ts             # Mantener (está bien)
│   └── guard.guard.ts                 # Mantener temporalmente
│
└── interceptors/                      # Mantener como está
    └── error.interceptor.ts
```

---

## 🗑️ Paso 1: Eliminar Código No Utilizado

### 1.1 Eliminar Servicios Vacíos

#### Archivos a Eliminar:
```bash
src/app/services/http.service.ts
src/app/services/http.service.spec.ts
src/app/services/services.service.ts
src/app/services/services.service.spec.ts
```

#### Verificación antes de eliminar:
```bash
# Buscar referencias a estos servicios
grep -r "HttpService" src/
grep -r "ServicesService" src/
```

**Si no hay referencias**, proceder con la eliminación.

---

### 1.2 Buscar y Eliminar Imports No Utilizados

#### Comandos para verificar:
```bash
# Verificar imports no usados (requiere herramienta externa o IDE)
# En VS Code: usar extensión "TypeScript Importer" o similar
```

#### Archivos a revisar prioritariamente:
- `src/app/dashboard/dashboard.module.ts`
- `src/app/app.module.ts`
- Componentes grandes: `visualizador.component.ts`, `mapslibre.component.ts`

---

### 1.3 Eliminar Métodos Deprecados (si existen)

Buscar métodos marcados con `@deprecated` y verificar si aún se usan:
```bash
grep -r "@deprecated" src/
```

Si no se usan, eliminarlos después de migrar el código que los llama.

---

## 📂 Paso 2: Crear Nueva Estructura de Carpetas

### 2.1 Crear Carpetas Base

```bash
# Desde la raíz del proyecto
mkdir -p src/app/core/services
mkdir -p src/app/core/guards
mkdir -p src/app/features/capas/services
mkdir -p src/app/features/capas/components
mkdir -p src/app/features/capas/models
mkdir -p src/app/features/usuarios/services
mkdir -p src/app/features/usuarios/components
mkdir -p src/app/features/roles/services
mkdir -p src/app/features/roles/components
mkdir -p src/app/features/map/services
mkdir -p src/app/features/map/components
mkdir -p src/app/shared/utils
mkdir -p src/app/shared/models
mkdir -p src/app/shared/components
```

### 2.2 Mover Archivos Existentes

#### Mover Interface Capa:
```bash
# Mover capa.ts a la nueva ubicación
mv src/app/dashboard/capa.ts src/app/shared/models/capa.model.ts
```

#### Renombrar Guard:
```bash
# Renombrar guard.guard.ts a auth.guard.ts
mv src/app/services/guard.guard.ts src/app/core/guards/auth.guard.ts
mv src/app/services/guard.guard.spec.ts src/app/core/guards/auth.guard.spec.ts
```

---

## 🛠️ Paso 3: Crear Utilidades Compartidas

### 3.1 Crear `geojson.util.ts`

**Ubicación**: `src/app/shared/utils/geojson.util.ts`

```typescript
import { FeatureCollection, Feature, Geometry } from 'geojson';

/**
 * Utilidades para normalizar y validar GeoJSON
 */
export class GeoJsonUtil {
  /**
   * Normaliza distintas formas de respuesta del backend a un FeatureCollection válido
   * @param input - Datos en cualquier formato (string, array, objeto)
   * @returns FeatureCollection normalizado
   * @throws Error si no se puede convertir a FeatureCollection válido
   */
  static normalizeToFeatureCollection(input: any): FeatureCollection {
    if (!input) {
      throw new Error('GeoJSON vacío o indefinido');
    }

    // Si ya es FeatureCollection válido
    if (input.type === 'FeatureCollection' && Array.isArray(input.features)) {
      return input as FeatureCollection;
    }

    // Si viene como string JSON
    if (typeof input === 'string') {
      try {
        const parsed = JSON.parse(input);
        return this.normalizeToFeatureCollection(parsed);
      } catch {
        throw new Error('Respuesta es string no parseable a JSON');
      }
    }

    // Si trae un array de features
    if (Array.isArray(input)) {
      return {
        type: 'FeatureCollection',
        features: input as Feature[]
      };
    }

    // Si trae { features: [...] } sin type
    if (input && Array.isArray(input.features)) {
      return {
        type: 'FeatureCollection',
        features: input.features as Feature[]
      };
    }

    // Si es un Feature suelto
    if (input && input.type === 'Feature' && input.geometry) {
      return {
        type: 'FeatureCollection',
        features: [input as Feature]
      };
    }

    // Si es un Geometry suelto
    if (input && input.type && input.coordinates) {
      return {
        type: 'FeatureCollection',
        features: [{
          type: 'Feature',
          properties: {},
          geometry: input as Geometry
        }]
      };
    }

    throw new Error('Objeto no convertible a FeatureCollection');
  }

  /**
   * Valida que un objeto sea un FeatureCollection válido
   * @param input - Objeto a validar
   * @returns true si es válido, false en caso contrario
   */
  static validateGeoJSON(input: any): boolean {
    try {
      const normalized = this.normalizeToFeatureCollection(input);
      return normalized.type === 'FeatureCollection' && 
             Array.isArray(normalized.features);
    } catch {
      return false;
    }
  }

  /**
   * Combina múltiples FeatureCollections en uno solo
   * @param collections - Array de FeatureCollections a combinar
   * @returns FeatureCollection combinado
   */
  static mergeFeatureCollections(...collections: FeatureCollection[]): FeatureCollection {
    const allFeatures: Feature[] = [];
    
    collections.forEach(collection => {
      if (collection && collection.features) {
        allFeatures.push(...collection.features);
      }
    });

    return {
      type: 'FeatureCollection',
      features: allFeatures
    };
  }

  /**
   * Extrae features de una respuesta del backend en formato antiguo
   * Compatible con el formato: [{ row_to_json: FeatureCollection }]
   * @param response - Respuesta del backend
   * @returns FeatureCollection extraído
   */
  static extractFromBackendResponse(response: any): FeatureCollection {
    if (Array.isArray(response) && response[0]?.row_to_json) {
      return this.normalizeToFeatureCollection(response[0].row_to_json);
    }
    
    if (response?.data?.[0]?.row_to_json) {
      return this.normalizeToFeatureCollection(response.data[0].row_to_json);
    }

    return this.normalizeToFeatureCollection(response);
  }
}
```

---

### 3.2 Crear `type-normalizer.util.ts`

**Ubicación**: `src/app/shared/utils/type-normalizer.util.ts`

```typescript
/**
 * Utilidades para normalizar tipos de datos del backend a tipos de UI
 */
export class TypeNormalizer {
  /**
   * Normaliza tipos provenientes del backend a tipos de UI
   * @param rawTipo - Tipo crudo del backend (ej: 'character varying', 'int4')
   * @returns Tipo normalizado para UI
   */
  static normalizeTipo(
    rawTipo?: string
  ): 'string' | 'number' | 'date' | 'boolean' | 'geometry' | 'default' {
    if (!rawTipo) return 'default';
    
    const t = String(rawTipo).toLowerCase().trim();

    // Texto
    const stringSet = new Set([
      'string', 'text', 'character varying', 'varchar', 'char', 'uuid', 'citext'
    ]);
    if (stringSet.has(t)) return 'string';

    // Números
    const numberSet = new Set([
      'number', 'integer', 'int', 'int4', 'int8', 'bigint', 'smallint',
      'serial', 'bigserial', 'double', 'double precision', 'float',
      'float4', 'float8', 'decimal', 'numeric', 'real'
    ]);
    if (numberSet.has(t)) return 'number';

    // Fechas
    const dateSet = new Set([
      'date', 'timestamp', 'timestamp without time zone',
      'timestamp with time zone', 'datetime', 'time',
      'time without time zone', 'time with time zone'
    ]);
    if (dateSet.has(t)) return 'date';

    // Booleanos
    if (t === 'boolean' || t === 'bool') return 'boolean';

    // Geometría
    if (t === 'geometry' || t === 'geography') return 'geometry';

    return 'default';
  }

  /**
   * Obtiene el icono FontAwesome para un tipo normalizado
   * @param tipo - Tipo normalizado
   * @returns Clase de icono FontAwesome
   */
  static getIconoTipo(tipo: string): string {
    const iconos: { [key: string]: string } = {
      'string': 'fas fa-font',
      'number': 'fas fa-hashtag',
      'date': 'fas fa-calendar-alt',
      'boolean': 'fas fa-check-circle',
      'geometry': 'fas fa-map-marker-alt'
    };
    return iconos[tipo] || 'fas fa-question-circle';
  }

  /**
   * Obtiene el nombre legible para un tipo normalizado
   * @param tipo - Tipo normalizado
   * @returns Nombre legible en español
   */
  static getNombreTipo(tipo: string): string {
    const nombres: { [key: string]: string } = {
      'string': 'Texto',
      'number': 'Número',
      'date': 'Fecha',
      'boolean': 'Booleano',
      'geometry': 'Geometría'
    };
    return nombres[tipo] || tipo;
  }

  /**
   * Obtiene el icono para un tipo crudo del backend
   * @param rawTipo - Tipo crudo del backend
   * @returns Clase de icono FontAwesome
   */
  static getIconoTipoUI(rawTipo?: string): string {
    return this.getIconoTipo(this.normalizeTipo(rawTipo));
  }

  /**
   * Obtiene el nombre legible para un tipo crudo del backend
   * @param rawTipo - Tipo crudo del backend
   * @returns Nombre legible en español
   */
  static getNombreTipoUI(rawTipo?: string): string {
    return this.getNombreTipo(this.normalizeTipo(rawTipo));
  }
}
```

---

### 3.3 Crear `filter-builder.util.ts`

**Ubicación**: `src/app/shared/utils/filter-builder.util.ts`

```typescript
/**
 * Utilidades para construir y validar filtros de capas
 */
export interface FilterRule {
  field: string;
  op: string;
  value: any;
}

export interface FilterPayload {
  capa: string;
  pk: string;
  atributos: string[];
  filters: {
    combinator: 'AND' | 'OR';
    rules: FilterRule[];
  };
  orderBy?: Array<{ field: string; dir: 'asc' | 'desc' }>;
}

export class FilterBuilder {
  /**
   * Construye el payload de filtros para enviar al backend
   * @param filtros - Array de filtros configurados por el usuario
   * @param capa - Objeto con información de la capa
   * @returns Payload formateado para el backend
   */
  static buildFilterPayload(filtros: any[], capa: any): FilterPayload {
    const pk = (capa && (capa.pk || capa.PK)) ? (capa.pk || capa.PK) : 'id';
    
    const atributos: string[] = Array.isArray(capa.atributos)
      ? capa.atributos.filter((attr: string) => attr !== 'geom')
      : [];

    const rules: FilterRule[] = [];
    
    filtros.forEach((f: any) => {
      if (!f?.atributo?.nombre) return;
      
      const field = f.atributo.nombre;
      const tipo = f.atributo.tipo;
      const op = f.operador || '=';

      if (tipo === 'date') {
        // Para fechas, crear dos reglas (>= y <=)
        if (f.valor) {
          rules.push({ field, op: '>=', value: f.valor });
        }
        if (f.valor2) {
          rules.push({ field, op: '<=', value: f.valor2 });
        }
      } else {
        let value = f.valor;
        
        // Para LIKE e ILIKE, agregar wildcards si no los tiene
        if ((op === 'LIKE' || op === 'ILIKE') && typeof value === 'string') {
          const hasWildcards = value.includes('%');
          value = hasWildcards ? value : `%${value}%`;
        }
        
        rules.push({ field, op, value });
      }
    });

    const nombreCapa = capa?.nombre || capa?.capa;

    return {
      capa: nombreCapa,
      pk,
      atributos,
      filters: {
        combinator: 'AND',
        rules
      },
      orderBy: [{ field: pk, dir: 'asc' }]
    };
  }

  /**
   * Normaliza las reglas de filtros
   * @param filtros - Array de filtros
   * @returns Array de reglas normalizadas
   */
  static normalizeFilterRules(filtros: any[]): FilterRule[] {
    const rules: FilterRule[] = [];
    
    filtros.forEach((f: any) => {
      if (!f?.atributo?.nombre) return;
      
      const field = f.atributo.nombre;
      const tipo = f.atributo.tipo;
      const op = f.operador || '=';

      if (tipo === 'date') {
        if (f.valor) {
          rules.push({ field, op: '>=', value: f.valor });
        }
        if (f.valor2) {
          rules.push({ field, op: '<=', value: f.valor2 });
        }
      } else {
        let value = f.valor;
        if ((op === 'LIKE' || op === 'ILIKE') && typeof value === 'string') {
          const hasWildcards = value.includes('%');
          value = hasWildcards ? value : `%${value}%`;
        }
        rules.push({ field, op, value });
      }
    });

    return rules;
  }

  /**
   * Valida que los filtros estén completos
   * @param filtros - Array de filtros a validar
   * @returns true si todos los filtros están completos, false en caso contrario
   */
  static validateFilters(filtros: any[]): boolean {
    if (!Array.isArray(filtros) || filtros.length === 0) {
      return false;
    }

    return filtros.every((f: any) => {
      if (!f || !f.atributo || !f.atributo.nombre) return false;
      
      const tipo = f.atributo.tipo;
      
      if (tipo === 'date') {
        return !!(f.valor && f.valor2);
      }
      
      const v = f.valor;
      if (v === null || v === undefined) return false;
      if (typeof v === 'string' && v.trim() === '') return false;
      
      return true;
    });
  }

  /**
   * Genera un nombre único para una capa filtrada
   * @param capaNombre - Nombre de la capa original
   * @param filtros - Array de filtros aplicados
   * @param contador - Contador opcional para asegurar unicidad
   * @returns Nombre de capa filtrada
   */
  static buildFilterName(
    capaNombre: string,
    filtros: any[],
    contador?: number
  ): string {
    const attrNames: string[] = filtros
      .map((f: any) => f?.atributo?.nombre)
      .filter((n: any) => !!n);
    
    const uniqueAttrNames = Array.from(new Set(attrNames));
    const attrSegmentRaw = uniqueAttrNames.length > 0 
      ? uniqueAttrNames.join('_') 
      : 'filtrado';
    
    const attrSegment = attrSegmentRaw
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9_]+/g, '');
    
    let nombreCapaFiltrada = `${capaNombre}_${attrSegment}`;
    
    if (contador !== undefined) {
      nombreCapaFiltrada = `${nombreCapaFiltrada}_${contador}`;
    }
    
    return nombreCapaFiltrada;
  }
}
```

---

## 📝 Paso 4: Actualizar Imports y Referencias

### 4.1 Actualizar Referencias a `capa.ts`

Buscar y reemplazar en todos los archivos:
```typescript
// Antes
import { Capa } from '../dashboard/capa';

// Después
import { Capa } from '../../shared/models/capa.model';
// o
import { Capa } from '@shared/models/capa.model'; // Si configuramos path mapping
```

**Archivos a actualizar:**
- `src/app/dashboard/capas/capas.component.ts`
- `src/app/dashboard/sidebar/sidebar.component.ts`
- `src/app/dashboard/visualizador/visualizador.component.ts`
- `src/app/services/map.service.ts`
- Cualquier otro archivo que importe `capa.ts`

---

### 4.2 Actualizar Referencias a `guard.guard.ts`

Buscar y reemplazar:
```typescript
// Antes
import { GuardGuard } from './../services/guard.guard';

// Después
import { AuthGuard } from '@core/guards/auth.guard';
// o
import { AuthGuard } from '../../core/guards/auth.guard';
```

**Archivos a actualizar:**
- `src/app/dashboard/dashboard-routing.module.ts`
- Cualquier otro archivo que use el guard

**También actualizar el nombre de la clase:**
```typescript
// En auth.guard.ts
export class AuthGuard implements CanActivate { // Antes: GuardGuard
  // ...
}
```

---

## ⚙️ Paso 5: Configurar Path Mapping (Opcional pero Recomendado)

### 5.1 Actualizar `tsconfig.json`

Agregar paths para facilitar imports:

```json
{
  "compilerOptions": {
    // ... otras opciones
    "baseUrl": "./",
    "paths": {
      "@core/*": ["src/app/core/*"],
      "@features/*": ["src/app/features/*"],
      "@shared/*": ["src/app/shared/*"],
      "@dashboard/*": ["src/app/dashboard/*"]
    }
  }
}
```

### 5.2 Actualizar `tsconfig.app.json` (si existe)

Agregar los mismos paths.

---

## ✅ Checklist de Implementación

### Preparación
- [ ] Crear backup del código actual
- [ ] Crear rama de git: `git checkout -b fase1-limpieza`
- [ ] Verificar que el proyecto compila: `ng build`

### Eliminación
- [ ] Verificar que `HttpService` no se usa: `grep -r "HttpService" src/`
- [ ] Verificar que `ServicesService` no se usa: `grep -r "ServicesService" src/`
- [ ] Eliminar `http.service.ts` y `http.service.spec.ts`
- [ ] Eliminar `services.service.ts` y `services.service.spec.ts`
- [ ] Buscar y eliminar imports no utilizados (usar IDE o herramienta)

### Estructura
- [ ] Crear todas las carpetas nuevas
- [ ] Mover `capa.ts` → `shared/models/capa.model.ts`
- [ ] Mover `guard.guard.ts` → `core/guards/auth.guard.ts`
- [ ] Renombrar clase `GuardGuard` → `AuthGuard`

### Utilidades
- [ ] Crear `shared/utils/geojson.util.ts`
- [ ] Crear `shared/utils/type-normalizer.util.ts`
- [ ] Crear `shared/utils/filter-builder.util.ts`

### Actualización de Referencias
- [ ] Actualizar imports de `Capa` en todos los archivos
- [ ] Actualizar imports de `GuardGuard` → `AuthGuard`
- [ ] Actualizar referencias en `dashboard-routing.module.ts`
- [ ] Verificar que no hay referencias rotas

### Configuración
- [ ] Configurar path mapping en `tsconfig.json` (opcional)
- [ ] Verificar que el proyecto compila: `ng build`
- [ ] Verificar que no hay errores de lint: `ng lint`

### Testing
- [ ] Ejecutar tests: `ng test`
- [ ] Verificar que la aplicación funciona correctamente
- [ ] Probar funcionalidades críticas:
  - [ ] Login
  - [ ] Carga de capas
  - [ ] Visualización del mapa
  - [ ] Filtros de capas

### Documentación
- [ ] Actualizar README con nueva estructura (si es necesario)
- [ ] Documentar cambios en CHANGELOG o commit message

---

## 🔄 Comandos de Ejecución Rápida

```bash
# 1. Crear rama
git checkout -b fase1-limpieza

# 2. Crear estructura de carpetas
mkdir -p src/app/core/{services,guards}
mkdir -p src/app/features/{capas,usuarios,roles,map}/{services,components}
mkdir -p src/app/features/capas/models
mkdir -p src/app/shared/{utils,models,components}

# 3. Mover archivos
mv src/app/dashboard/capa.ts src/app/shared/models/capa.model.ts
mv src/app/services/guard.guard.ts src/app/core/guards/auth.guard.ts
mv src/app/services/guard.guard.spec.ts src/app/core/guards/auth.guard.spec.ts

# 4. Eliminar servicios vacíos (después de verificar)
rm src/app/services/http.service.ts
rm src/app/services/http.service.spec.ts
rm src/app/services/services.service.ts
rm src/app/services/services.service.spec.ts

# 5. Verificar compilación
ng build

# 6. Verificar tests
ng test
```

---

## 📋 Archivos a Crear/Modificar

### Archivos Nuevos
1. `src/app/shared/utils/geojson.util.ts`
2. `src/app/shared/utils/type-normalizer.util.ts`
3. `src/app/shared/utils/filter-builder.util.ts`

### Archivos Movidos
1. `src/app/dashboard/capa.ts` → `src/app/shared/models/capa.model.ts`
2. `src/app/services/guard.guard.ts` → `src/app/core/guards/auth.guard.ts`
3. `src/app/services/guard.guard.spec.ts` → `src/app/core/guards/auth.guard.spec.ts`

### Archivos Eliminados
1. `src/app/services/http.service.ts`
2. `src/app/services/http.service.spec.ts`
3. `src/app/services/services.service.ts`
4. `src/app/services/services.service.spec.ts`

### Archivos a Modificar (Actualizar Imports)
1. `src/app/dashboard/capas/capas.component.ts`
2. `src/app/dashboard/sidebar/sidebar.component.ts`
3. `src/app/dashboard/visualizador/visualizador.component.ts`
4. `src/app/services/map.service.ts`
5. `src/app/dashboard/dashboard-routing.module.ts`
6. Cualquier otro archivo que importe `capa.ts` o `guard.guard.ts`

---

## ⚠️ Notas Importantes

1. **No romper funcionalidad existente**: Mantener compatibilidad durante la migración
2. **Hacer commits pequeños**: Un commit por cada cambio significativo
3. **Probar después de cada cambio**: Verificar que la app sigue funcionando
4. **Mantener servicios antiguos temporalmente**: Los servicios en `services/` se mantendrán hasta la Fase 2
5. **Path mapping es opcional**: Puede implementarse después si facilita el trabajo

---

## 🎯 Resultado Esperado

Al finalizar la Fase 1:

✅ Código no utilizado eliminado  
✅ Estructura de carpetas preparada para refactorizaciones  
✅ Utilidades compartidas creadas y listas para usar  
✅ Imports actualizados y funcionando  
✅ Proyecto compila sin errores  
✅ Tests pasan  
✅ Aplicación funciona correctamente  

**Siguiente paso**: Fase 2 - Refactorización de Servicios

---

## 📞 Siguiente Acción

Una vez completada la Fase 1, proceder con:
- **Fase 2**: Dividir `AuthService` y `MapService` en servicios más pequeños
- Las utilidades creadas aquí serán usadas en las siguientes fases

