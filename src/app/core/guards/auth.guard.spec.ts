import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthGuard } from './auth.guard';
import { StorageService } from '../services/storage.service';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let routerSpy: jasmine.SpyObj<Router>;
  let storageServiceSpy: jasmine.SpyObj<StorageService>;

  beforeEach(() => {
    const router = jasmine.createSpyObj('Router', ['navigate']);
    const storage = jasmine.createSpyObj('StorageService', ['getToken']);

    TestBed.configureTestingModule({
      providers: [
        AuthGuard,
        { provide: Router, useValue: router },
        { provide: StorageService, useValue: storage }
      ]
    });

    guard = TestBed.inject(AuthGuard);
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    storageServiceSpy = TestBed.inject(StorageService) as jasmine.SpyObj<StorageService>;
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  describe('canActivate', () => {
    it('should return true when token exists', () => {
      storageServiceSpy.getToken.and.returnValue('valid-token');
      
      const result = guard.canActivate({} as any, {} as any);
      
      expect(result).toBe(true);
      expect(storageServiceSpy.getToken).toHaveBeenCalled();
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('should return false and redirect to login when token does not exist', () => {
      storageServiceSpy.getToken.and.returnValue(null);
      
      const result = guard.canActivate({} as any, {} as any);
      
      expect(result).toBe(false);
      expect(storageServiceSpy.getToken).toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('should return false when token is empty string', () => {
      storageServiceSpy.getToken.and.returnValue('');
      
      const result = guard.canActivate({} as any, {} as any);
      
      expect(result).toBe(false);
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('should check token on every navigation (not cached)', () => {
      // Primera navegación - con token
      storageServiceSpy.getToken.and.returnValue('token-1');
      guard.canActivate({} as any, {} as any);
      expect(storageServiceSpy.getToken).toHaveBeenCalledTimes(1);
      
      // Segunda navegación - sin token (simula logout en otra pestaña)
      storageServiceSpy.getToken.and.returnValue(null);
      guard.canActivate({} as any, {} as any);
      expect(storageServiceSpy.getToken).toHaveBeenCalledTimes(2);
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('should read token fresh on each navigation', () => {
      // Simular que el token cambia entre navegaciones
      storageServiceSpy.getToken.and.returnValues('token-1', 'token-2');
      
      const result1 = guard.canActivate({} as any, {} as any);
      const result2 = guard.canActivate({} as any, {} as any);
      
      expect(result1).toBe(true);
      expect(result2).toBe(true);
      expect(storageServiceSpy.getToken).toHaveBeenCalledTimes(2);
    });
  });
});

