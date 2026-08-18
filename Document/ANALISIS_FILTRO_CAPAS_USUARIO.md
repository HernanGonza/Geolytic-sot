# Análisis: Filtro de Capas por Usuario/Rol

## 📋 Situación Actual

### Problema
El endpoint `/capas_listado` actualmente muestra **todas las capas** del sistema, independientemente de las asignaciones de usuario/rol.

### Estado Actual del Sistema

#### ✅ Infraestructura Existente
1. **Autenticación**: 
   - Token almacenado en `localStorage.getItem('token')`
   - ID de usuario: `localStorage.getItem('id')`
   - ID de rol: `localStorage.getItem('rol')`

2. **Sistema de Asignaciones**:
   - ✅ `getCapasUsuario(id_usuario)` - Obtiene capas asignadas a un usuario
   - ✅ `getCapasRol(id_rol)` - Obtiene capas asignadas a un rol
   - ✅ `saveCapasUsuario(datos)` - Asigna capas a usuarios
   - ✅ `saveCapasRol(datos)` - Asigna capas a roles

3. **Endpoint Actual**:
   ```typescript
   getCapasListado(datos: any[]): Observable<any> {
     return this.httpClient.post(
       environment.api + '/capas_listado', 
       { filtros: datos }
     );
   }
   ```

#### ⚠️ Limitaciones Actuales
- El endpoint no recibe información del usuario actual
- No hay interceptor HTTP que agregue el token automáticamente
- El backend no filtra por usuario/rol automáticamente

---

## 🎯 Opciones de Implementación

### Opción 1: Backend Filtra por Token (Recomendada) ⭐
**Ventajas:**
- ✅ Más segura (el usuario no puede manipular el ID)
- ✅ El backend valida el token y extrae el usuario
- ✅ Centraliza la lógica de seguridad

**Desventajas:**
- ⚠️ Requiere cambios en el backend
- ⚠️ Requiere implementar extracción de usuario del token JWT

**Implementación Frontend:**
```typescript
// No requiere cambios, el token ya se envía en headers si está configurado
getCapasListado(datos: any[]): Observable<any> {
  return this.httpClient.post(
    environment.api + '/capas_listado', 
    { filtros: datos }
  );
}
```

**Cambios Backend Necesarios:**
- Extraer `id_usuario` del token JWT
- Filtrar capas por:
  - Capas asignadas directamente al usuario (`capasusuarios`)
  - Capas asignadas al rol del usuario (`capasroles`)
  - Unión de ambas (OR)

---

### Opción 2: Frontend Envía ID Usuario/Rol
**Ventajas:**
- ✅ Más simple de implementar en frontend
- ✅ No requiere cambios complejos en backend (solo aceptar parámetros)

**Desventajas:**
- ⚠️ Menos segura si no se valida en backend
- ⚠️ Usuario podría intentar modificar el ID (aunque backend debe validar)

**Implementación Frontend:**
```typescript
getCapasListado(datos: any[], idUsuario?: number, idRol?: number): Observable<any> {
  const payload: any = { filtros: datos };
  
  if (idUsuario) {
    payload.id_usuario = idUsuario;
  }
  if (idRol) {
    payload.id_rol = idRol;
  }
  
  return this.httpClient.post(
    environment.api + '/capas_listado', 
    payload
  );
}
```

**Cambios Backend Necesarios:**
- Aceptar `id_usuario` y `id_rol` en el request
- Validar que el `id_usuario` coincida con el usuario autenticado
- Filtrar capas según asignaciones

---

### Opción 3: Filtrar en Frontend (No Recomendada) ❌
**Ventajas:**
- ✅ No requiere cambios en backend
- ✅ Implementación rápida

**Desventajas:**
- ❌ **INSEGURO**: El usuario puede ver todas las capas en la red
- ❌ Ineficiente (trae todas las capas)
- ❌ No escala bien con muchas capas

**Implementación:**
```typescript
getCapas(): void {
  const idUsuario = Number(localStorage.getItem('id'));
  
  // Obtener todas las capas
  this.capasService.getCapasListado([]).subscribe((todasLasCapas: any) => {
    // Obtener capas asignadas al usuario
    this.usuariosService.getCapasUsuario(idUsuario).subscribe((capasUsuario: any) => {
      const nombresCapasUsuario = capasUsuario.map((c: any) => c.nombre);
      
      // Filtrar en frontend
      this.datosCompletos = todasLasCapas.filter((capa: any) => 
        nombresCapasUsuario.includes(capa.nombre)
      );
      this.datos = [...this.datosCompletos];
    });
  });
}
```

---

## 💡 Recomendación: Opción 1 (Backend Filtra por Token)

### Razones:
1. **Seguridad**: El usuario no puede manipular qué capas ver
2. **Eficiencia**: Solo se traen las capas necesarias
3. **Escalabilidad**: Funciona bien con muchas capas
4. **Mantenibilidad**: Lógica centralizada en backend

### Implementación Propuesta

#### Frontend (Cambios Mínimos)
```typescript
// src/app/features/capas/services/capas.service.ts

getCapasListado(datos: any[]): Observable<any> {
  // El token se envía automáticamente si hay un interceptor configurado
  // Si no, necesitamos agregar el header manualmente
  const token = localStorage.getItem('token');
  const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
  
  return this.httpClient.post(
    environment.api + '/capas_listado', 
    { filtros: datos },
    { headers }
  );
}
```

#### Backend (Cambios Necesarios)
```sql
-- Lógica SQL sugerida (ejemplo)
SELECT DISTINCT c.*
FROM capas c
WHERE c.estado = 'activo'
  AND (
    -- Capas asignadas directamente al usuario
    EXISTS (
      SELECT 1 FROM capasusuarios cu 
      WHERE cu.id_usuario = :id_usuario 
      AND cu.nombre_capa = c.nombre
    )
    OR
    -- Capas asignadas al rol del usuario
    EXISTS (
      SELECT 1 FROM capasroles cr 
      WHERE cr.id_rol = :id_rol 
      AND cr.nombre_capa = c.nombre
    )
  )
ORDER BY c.nombre;
```

---

## 🔄 Alternativa Híbrida (Si Backend No Puede Cambiar)

Si el backend no puede modificarse inmediatamente, podemos implementar una solución temporal:

### Solución Temporal Frontend
```typescript
// src/app/dashboard/abmcapas/abmcapas.component.ts

ngOnInit(): void {
  this.getCapasFiltradas();
}

getCapasFiltradas(): void {
  const idUsuario = Number(localStorage.getItem('id'));
  const idRol = Number(localStorage.getItem('rol'));
  
  // Obtener capas del usuario y del rol
  forkJoin({
    capasUsuario: this.usuariosService.getCapasUsuario(idUsuario),
    capasRol: this.rolesService.getCapasRol(idRol),
    todasLasCapas: this.capasService.getCapasListado([])
  }).subscribe(({ capasUsuario, capasRol, todasLasCapas }) => {
    // Crear conjunto de nombres de capas permitidas
    const nombresPermitidos = new Set([
      ...capasUsuario.map((c: any) => c.nombre),
      ...capasRol.map((c: any) => c.nombre)
    ]);
    
    // Filtrar capas
    this.datosCompletos = todasLasCapas.filter((capa: any) => 
      nombresPermitidos.has(capa.nombre)
    );
    this.datos = [...this.datosCompletos];
  });
}
```

**⚠️ Nota**: Esta solución es temporal y menos segura. Se recomienda migrar a la Opción 1 lo antes posible.

---

## 📊 Viabilidad

| Aspecto | Opción 1 | Opción 2 | Opción 3 |
|---------|----------|----------|----------|
| **Seguridad** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ |
| **Eficiencia** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐ |
| **Complejidad Frontend** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Complejidad Backend** | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Escalabilidad** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐ |
| **Recomendación** | ✅ **SÍ** | ✅ Sí (temporal) | ❌ No |

---

## 🎯 Conclusión

**La implementación es VIABLE** y se recomienda la **Opción 1** (Backend filtra por token) por seguridad y eficiencia.

Si el backend no puede modificarse inmediatamente, se puede implementar la **solución híbrida temporal** mientras se planifica el cambio en backend.

