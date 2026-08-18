import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { StorageService } from '../services/storage.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private router: Router,
    private storageService: StorageService
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    return this.checkAuthentication();
  }

  /**
   * Verifica la autenticación en cada navegación
   * ✅ CORREGIDO: Ahora lee el token en cada verificación, no solo al inicializar
   */
  private checkAuthentication(): boolean {
    const token = this.storageService.getToken();
    if (!token) {
      this.router.navigate(['/login']);
      return false;
    }

    return true;
  }

}

