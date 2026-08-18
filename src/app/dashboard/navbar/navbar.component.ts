import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { MapCoreService } from '../../core/services/map-core.service';
import { RolesService } from '../../features/roles/services/roles.service';
import { StorageService } from '../../core/services/storage.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit, OnDestroy {
  nombre_usuario: string | null = null;
  id_usuario: string | null = null;
  nombre_rol: string | null = null;
  private rolSubscription: Subscription | null = null;

  constructor(
    private router: Router,
    private mapCoreService: MapCoreService,
    private rolesService: RolesService,
    private storageService: StorageService
  ) {
  }

  ngOnInit(): void {
    // Cargar datos del usuario desde StorageService
    this.nombre_usuario = this.storageService.getUsuario();
    this.id_usuario = this.storageService.getId();
    this.obtenerNombreRol();
  }

  ngOnDestroy(): void {
    // Limpiar la suscripción para evitar memory leaks
    if (this.rolSubscription) {
      this.rolSubscription.unsubscribe();
      this.rolSubscription = null;
    }
  }

  obtenerNombreRol(): void {
    const id_rol = this.storageService.getRolAsNumber();
    if (id_rol !== null) {
      // Desuscribirse de cualquier suscripción anterior antes de crear una nueva
      if (this.rolSubscription) {
        this.rolSubscription.unsubscribe();
      }
      this.rolSubscription = this.rolesService.getRol(id_rol).subscribe({
        next: (rol: any) => {
          this.nombre_rol = rol?.descripcion || null;
        },
        error: () => {
          this.nombre_rol = null;
        }
      });
    }
  }

  loggout(){
    this.storageService.clear();
    this.router.navigate(['/']);
  }

  resize(): void {
    // Verificar si el mapa está listo antes de intentar redimensionarlo
    if (!this.mapCoreService.isMapReady) {
      // Si el mapa no está listo, simplemente retornar sin hacer nada
      // Esto puede pasar cuando se está en páginas que no tienen mapa (como capas)
      return;
    }

    try {
      const mapa = this.mapCoreService.getMap();
      // Usar setTimeout con arrow function para mantener el contexto
      setTimeout(() => {
        if (this.mapCoreService.isMapReady) {
          mapa.resize();
        }
      }, 300);
    } catch (error) {
      // Silenciosamente ignorar el error si el mapa no está disponible
      console.warn('No se pudo redimensionar el mapa:', error);
    }
  }

}
