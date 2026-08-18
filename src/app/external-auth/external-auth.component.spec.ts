import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ExternalAuthComponent } from './external-auth.component';
import { AuthService } from '../core/services/auth.service';
import { StorageService } from '../core/services/storage.service';
import { LoaderService } from '../services/loader.service';
import Swal from 'sweetalert2';

describe('ExternalAuthComponent', () => {
  let component: ExternalAuthComponent;
  let fixture: ComponentFixture<ExternalAuthComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let storageServiceSpy: jasmine.SpyObj<StorageService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let loaderServiceSpy: jasmine.SpyObj<LoaderService>;
  let swalFireSpy: jasmine.Spy;
  let activatedRouteSpy: jasmine.SpyObj<ActivatedRoute>;

  beforeEach(async () => {
    const authSpy = jasmine.createSpyObj('AuthService', ['externalLogin']);
    const storageSpy = jasmine.createSpyObj('StorageService', ['setToken', 'setId', 'setRol', 'setUsuario']);
    const router = jasmine.createSpyObj('Router', ['navigate']);
    const loaderSpy = jasmine.createSpyObj('LoaderService', ['show', 'hide']);
    const route = jasmine.createSpyObj('ActivatedRoute', [], {
      snapshot: {
        queryParams: {}
      }
    });

    await TestBed.configureTestingModule({
      declarations: [ExternalAuthComponent],
      providers: [
        { provide: AuthService, useValue: authSpy },
        { provide: StorageService, useValue: storageSpy },
        { provide: Router, useValue: router },
        { provide: LoaderService, useValue: loaderSpy },
        { provide: ActivatedRoute, useValue: route }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ExternalAuthComponent);
    component = fixture.componentInstance;
    authServiceSpy = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    storageServiceSpy = TestBed.inject(StorageService) as jasmine.SpyObj<StorageService>;
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    loaderServiceSpy = TestBed.inject(LoaderService) as jasmine.SpyObj<LoaderService>;
    activatedRouteSpy = TestBed.inject(ActivatedRoute) as jasmine.SpyObj<ActivatedRoute>;
    
    swalFireSpy = spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('processExternalLogin', () => {
    it('should handle missing token in URL', fakeAsync(() => {
      // Simular que no hay token en query params
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: {} },
        writable: true
      });
      
      // Simular que tampoco hay hash (usando spy en el método privado indirectamente)
      // Como window.location no es fácil de mockear, simplemente verificamos que
      // cuando no hay query params y no hay hash, se maneja el error
      // En un entorno real, si no hay token en ninguna parte, getTokenFromUrl retorna null
      spyOn(component as any, 'getTokenFromUrl').and.returnValue(null);

      component.ngOnInit();
      tick();

      expect(swalFireSpy).toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
    }));

    it('should get token from query params', fakeAsync(() => {
      const testToken = 'test-jwt-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const mockResponse = {
        status: true,
        token: 'geolytic-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(authServiceSpy.externalLogin).toHaveBeenCalledWith(testToken);
    }));

    it('should get token from hash fragment', fakeAsync(() => {
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: {} },
        writable: true
      });
      
      // Mockear el método getTokenFromUrl para simular que retorna token del hash
      spyOn(component as any, 'getTokenFromUrl').and.returnValue('hash-token');

      const mockResponse = {
        status: true,
        token: 'geolytic-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(authServiceSpy.externalLogin).toHaveBeenCalledWith('hash-token');
    }));

    it('should show loader when processing login', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const mockResponse = {
        status: true,
        token: 'geolytic-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(loaderServiceSpy.show).toHaveBeenCalled();
    }));

    it('should save authentication data when login is successful', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const mockResponse = {
        status: true,
        token: 'geolytic-token-123',
        datos: {
          id_usuario: 5,
          id_rol: 3,
          nombre_persona: 'External User'
        }
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(storageServiceSpy.setToken).toHaveBeenCalledWith('geolytic-token-123');
      expect(storageServiceSpy.setId).toHaveBeenCalledWith(5);
      expect(storageServiceSpy.setRol).toHaveBeenCalledWith(3);
      expect(storageServiceSpy.setUsuario).toHaveBeenCalledWith('External User');
    }));

    it('should navigate to dashboard when login is successful', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const mockResponse = {
        status: true,
        token: 'geolytic-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(routerSpy.navigate).toHaveBeenCalledWith(
        ['/dashboard/visualizador'],
        { replaceUrl: true }
      );
    }));

    it('should hide loader when login is successful', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const mockResponse = {
        status: true,
        token: 'geolytic-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(loaderServiceSpy.hide).toHaveBeenCalled();
    }));

    it('should handle login failure with status false (generic error)', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const mockResponse = {
        status: false,
        mensaje: 'Error de autenticación'
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(loaderServiceSpy.hide).toHaveBeenCalled();
      expect(swalFireSpy).toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
    }));

    it('should redirect to registro when usuario no existe error', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const mockResponse = {
        status: false,
        mensaje: 'Usuario no existe en el sistema'
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(loaderServiceSpy.hide).toHaveBeenCalled();
      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          icon: 'info',
          title: 'Usuario no registrado',
          confirmButtonText: 'Ir al registro'
        })
      );
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/registro'], { replaceUrl: true });
    }));

    it('should redirect to registro when usuario no encontrado error', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const mockResponse = {
        status: false,
        mensaje: 'Usuario no encontrado'
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(routerSpy.navigate).toHaveBeenCalledWith(['/registro'], { replaceUrl: true });
    }));

    it('should redirect to registro when error message contains "usuario no existe"', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const error = {
        error: {
          mensaje: 'El usuario no existe en el sistema'
        }
      };

      authServiceSpy.externalLogin.and.returnValue(throwError(() => error));

      component.ngOnInit();
      tick();

      expect(routerSpy.navigate).toHaveBeenCalledWith(['/registro'], { replaceUrl: true });
    }));

    it('should redirect to login for other errors (not usuario no existe)', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const mockResponse = {
        status: false,
        mensaje: 'Error de conexión'
      };

      authServiceSpy.externalLogin.and.returnValue(of(mockResponse));

      component.ngOnInit();
      tick();

      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
    }));

    it('should handle 401 error (Unauthorized) with specific message', fakeAsync(() => {
      const testToken = 'invalid-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const error = {
        status: 401,
        error: { mensaje: 'Token inválido' }
      };

      authServiceSpy.externalLogin.and.returnValue(throwError(() => error));

      component.ngOnInit();
      tick();

      // Cuando hay un mensaje específico en error.error.mensaje, se usa ese mensaje
      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          icon: 'error',
          title: 'Error de autenticación',
          text: 'Token inválido'
        })
      );
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
    }));

    it('should handle 401 error (Unauthorized) without specific message', fakeAsync(() => {
      const testToken = 'invalid-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const error = {
        status: 401
      };

      authServiceSpy.externalLogin.and.returnValue(throwError(() => error));

      component.ngOnInit();
      tick();

      // Cuando no hay mensaje específico, se usa el mensaje genérico para 401
      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          icon: 'error',
          title: 'Error de autenticación',
          text: 'Token inválido o expirado'
        })
      );
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
    }));

    it('should handle 403 error (Forbidden)', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const error = {
        status: 403
      };

      authServiceSpy.externalLogin.and.returnValue(throwError(() => error));

      component.ngOnInit();
      tick();

      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          text: 'No tiene permisos para acceder'
        })
      );
    }));

    it('should handle 500 error (Server Error)', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const error = {
        status: 500
      };

      authServiceSpy.externalLogin.and.returnValue(throwError(() => error));

      component.ngOnInit();
      tick();

      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          text: 'Error en el servidor. Por favor, intente nuevamente'
        })
      );
    }));

    it('should handle network error', fakeAsync(() => {
      const testToken = 'test-token';
      Object.defineProperty(activatedRouteSpy, 'snapshot', {
        value: { queryParams: { token: testToken } },
        writable: true
      });

      const error = {
        message: 'Network error'
      };

      authServiceSpy.externalLogin.and.returnValue(throwError(() => error));

      component.ngOnInit();
      tick();

      expect(swalFireSpy).toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
    }));
  });
});

