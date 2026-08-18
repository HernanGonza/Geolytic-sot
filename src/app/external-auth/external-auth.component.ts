import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { StorageService } from '../core/services/storage.service';
import { LoaderService } from '../services/loader.service';
import Swal from 'sweetalert2';

/**
 * Componente para manejar el login externo
 * Recibe un JWT del sistema externo y lo intercambia por un token de Geolytic
 * Usa el LoaderComponent global para mostrar el estado de carga
 */
@Component({
  selector: 'app-external-auth',
  template: `<!-- El loader global se muestra automáticamente mediante LoaderService -->`
})
export class ExternalAuthComponent implements OnInit {
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private storageService: StorageService,
    private loaderService: LoaderService
  ) {}

  ngOnInit(): void {
    this.processExternalLogin();
  }

  /**
   * Procesa el login externo
   * 1. Obtiene el token de la URL (query param o hash)
   * 2. Llama al backend para intercambiarlo
   * 3. Guarda el token de Geolytic
   * 4. Redirige al dashboard
   */
  private processExternalLogin(): void {
    // Intentar obtener el token de diferentes formas
    const token = this.getTokenFromUrl();

    if (!token) {
      this.handleError('No se recibió token de autenticación');
      return;
    }

    // Mostrar loader global (el mismo que usa el resto de la aplicación)
    this.loaderService.show();

    // Llamar al backend para intercambiar el token
    this.authService.externalLogin(token).subscribe({
      next: (res: any) => {
        this.loaderService.hide();

        if (res.status) {
          // Guardar datos de autenticación usando StorageService
          this.storageService.setToken(res.token);
          this.storageService.setId(res.datos.id_usuario);
          this.storageService.setRol(res.datos.id_rol);
          this.storageService.setUsuario(res.datos.nombre_persona);

          // Limpiar URL y redirigir al dashboard
          this.router.navigate(['/dashboard/visualizador'], {
            replaceUrl: true // Reemplaza la URL con token por la del dashboard
          });
        } else {
          // El backend retornó status: false
          const mensaje = res.mensaje || 'Error al autenticar';
          
          // Verificar si es error de usuario no existe
          if (this.isUsuarioNoExisteError(mensaje)) {
            this.handleUsuarioNoExiste(mensaje);
          } else {
            this.handleError(mensaje);
          }
        }
      },
      error: (error: any) => {
        this.loaderService.hide();
        
        // Manejar diferentes tipos de errores
        let errorMessage = 'Error al autenticar con el sistema externo';
        
        if (error?.message) {
          errorMessage = error.message;
        } else if (error?.error?.mensaje) {
          errorMessage = error.error.mensaje;
        } else if (error?.status === 401) {
          errorMessage = 'Token inválido o expirado';
        } else if (error?.status === 403) {
          errorMessage = 'No tiene permisos para acceder';
        } else if (error?.status === 500) {
          errorMessage = 'Error en el servidor. Por favor, intente nuevamente';
        }

        // Verificar si es error de usuario no existe
        if (this.isUsuarioNoExisteError(errorMessage)) {
          this.handleUsuarioNoExiste(errorMessage);
        } else {
          this.handleError(errorMessage);
        }
      }
    });
  }

  /**
   * Obtiene el token de la URL
   * Busca en query params primero, luego en hash fragment
   */
  private getTokenFromUrl(): string | null {
    // Intentar obtener de query params: ?token=...
    const queryToken = this.route.snapshot.queryParams['token'];
    if (queryToken) {
      return queryToken;
    }

    // Intentar obtener de hash fragment: #token=...
    const hash = window.location.hash;
    if (hash) {
      const hashParams = new URLSearchParams(hash.substring(1));
      const hashToken = hashParams.get('token');
      if (hashToken) {
        return hashToken;
      }
    }

    return null;
  }

  /**
   * Verifica si el error es de usuario no existe
   * Busca diferentes variantes del mensaje de error
   */
  private isUsuarioNoExisteError(message: string): boolean {
    if (!message) return false;
    
    const mensajeLower = message.toLowerCase();
    const patronesUsuarioNoExiste = [
      'usuario no existe',
      'usuario no encontrado',
      'user not found',
      'usuario no registrado',
      'no existe en el sistema',
      'no se encontró el usuario',
      'el usuario no está registrado'
    ];
    
    return patronesUsuarioNoExiste.some(patron => mensajeLower.includes(patron));
  }

  /**
   * Maneja el caso específico de usuario no existe
   * Redirige al registro en lugar del login
   */
  private handleUsuarioNoExiste(message: string): void {
    Swal.fire({
      icon: 'info',
      title: 'Usuario no registrado',
      text: message || 'Su usuario no está registrado en el sistema. Por favor, complete el registro.',
      confirmButtonText: 'Ir al registro',
      allowOutsideClick: false
    }).then(() => {
      // Redirigir al registro después de cerrar el alert
      this.router.navigate(['/registro'], { replaceUrl: true });
    });
  }

  /**
   * Maneja errores mostrando un mensaje y redirigiendo al login
   */
  private handleError(message: string): void {
    Swal.fire({
      icon: 'error',
      title: 'Error de autenticación',
      text: message,
      confirmButtonText: 'Ir al login',
      allowOutsideClick: false
    }).then(() => {
      // Redirigir al login después de cerrar el alert
      this.router.navigate(['/login'], { replaceUrl: true });
    });
  }
}

