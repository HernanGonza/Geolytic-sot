import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { StorageService } from './storage.service';
import { environment } from '../../../environments/environment.prod';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let storageServiceSpy: jasmine.SpyObj<StorageService>;

  beforeEach(() => {
    const storageSpy = jasmine.createSpyObj('StorageService', [
      'setToken',
      'getToken',
      'removeToken',
      'setId',
      'setRol',
      'setUsuario',
      'clearAuth',
      'isAuthenticated'
    ]);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        AuthService,
        { provide: StorageService, useValue: storageSpy }
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    storageServiceSpy = TestBed.inject(StorageService) as jasmine.SpyObj<StorageService>;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('login', () => {
    it('should make POST request to login endpoint', () => {
      const loginData = { usuario: 'test', password: 'password123' };
      const mockResponse = {
        status: true,
        token: 'test-token-123',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };

      service.login(loginData).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${environment.api}/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(loginData);
      req.flush(mockResponse);
    });

    it('should handle login error', () => {
      const loginData = { usuario: 'test', password: 'wrong' };
      const mockError = { status: 401, statusText: 'Unauthorized' };

      service.login(loginData).subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.status).toBe(401);
        }
      });

      const req = httpMock.expectOne(`${environment.api}/login`);
      req.flush(null, mockError);
    });

    it('should handle network error', () => {
      const loginData = { usuario: 'test', password: 'password' };

      service.login(loginData).subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error).toBeTruthy();
        }
      });

      const req = httpMock.expectOne(`${environment.api}/login`);
      req.error(new ErrorEvent('Network error'));
    });
  });

  describe('CambioPass', () => {
    it('should make POST request to cambiopass endpoint', () => {
      const cambioPassData = {
        usuario: 'test',
        password_actual: 'old',
        password_nuevo: 'new123'
      };
      const mockResponse = { status: true, mensaje: 'Contraseña cambiada' };

      service.CambioPass(cambioPassData).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${environment.api}/cambiopass`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(cambioPassData);
      req.flush(mockResponse);
    });

    it('should handle cambio pass error', () => {
      const cambioPassData = {
        usuario: 'test',
        password_actual: 'wrong',
        password_nuevo: 'new123'
      };
      const mockError = { status: 400, statusText: 'Bad Request' };

      service.CambioPass(cambioPassData).subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.status).toBe(400);
        }
      });

      const req = httpMock.expectOne(`${environment.api}/cambiopass`);
      req.flush(null, mockError);
    });
  });

  describe('logout', () => {
    it('should clear all auth data using StorageService', () => {
      service.logout();
      expect(storageServiceSpy.clearAuth).toHaveBeenCalled();
    });
  });

  describe('isAuthenticated', () => {
    it('should delegate to StorageService', () => {
      storageServiceSpy.isAuthenticated.and.returnValue(true);
      expect(service.isAuthenticated()).toBe(true);
      expect(storageServiceSpy.isAuthenticated).toHaveBeenCalled();
    });

    it('should return false when StorageService returns false', () => {
      storageServiceSpy.isAuthenticated.and.returnValue(false);
      expect(service.isAuthenticated()).toBe(false);
    });
  });

  describe('getToken', () => {
    it('should delegate to StorageService', () => {
      storageServiceSpy.getToken.and.returnValue('test-token');
      expect(service.getToken()).toBe('test-token');
      expect(storageServiceSpy.getToken).toHaveBeenCalled();
    });

    it('should return null when StorageService returns null', () => {
      storageServiceSpy.getToken.and.returnValue(null);
      expect(service.getToken()).toBeNull();
    });
  });

  describe('externalLogin', () => {
    it('should make POST request to /auth/login with Authorization header', () => {
      const externalToken = 'external-jwt-token';
      const mockResponse = {
        status: true,
        token: 'geolytic-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };

      service.externalLogin(externalToken).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${environment.api}/auth/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({});
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${externalToken}`);
      req.flush(mockResponse);
    });

    it('should handle external login error', () => {
      const externalToken = 'invalid-token';
      const mockError = { status: 401, statusText: 'Unauthorized' };

      service.externalLogin(externalToken).subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.status).toBe(401);
        }
      });

      const req = httpMock.expectOne(`${environment.api}/auth/login`);
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${externalToken}`);
      req.flush(null, mockError);
    });

    it('should handle network error in external login', () => {
      const externalToken = 'test-token';

      service.externalLogin(externalToken).subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error).toBeTruthy();
        }
      });

      const req = httpMock.expectOne(`${environment.api}/auth/login`);
      req.error(new ErrorEvent('Network error'));
    });
  });
});

