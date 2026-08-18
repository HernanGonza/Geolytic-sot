import { TestBed } from '@angular/core/testing';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StorageService);
    
    // Limpiar localStorage antes de cada test
    localStorage.clear();
  });

  afterEach(() => {
    // Limpiar localStorage después de cada test
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('Token Management', () => {
    it('should set and get token correctly', () => {
      const token = 'test-token-123';
      service.setToken(token);
      expect(service.getToken()).toBe(token);
    });

    it('should return null when token does not exist', () => {
      expect(service.getToken()).toBeNull();
    });

    it('should remove token correctly', () => {
      service.setToken('test-token');
      service.removeToken();
      expect(service.getToken()).toBeNull();
    });

    it('should handle token when localStorage is not available', () => {
      // Simular localStorage no disponible
      spyOn(StorageService.prototype as any, 'isStorageAvailable').and.returnValue(false);
      const newService = new StorageService();
      
      newService.setToken('test-token');
      expect(newService.getToken()).toBeNull();
    });
  });

  describe('ID Management', () => {
    it('should set and get ID as string correctly', () => {
      const id = '123';
      service.setId(id);
      expect(service.getId()).toBe(id);
    });

    it('should set and get ID as number correctly', () => {
      const id = 456;
      service.setId(id);
      expect(service.getId()).toBe('456');
    });

    it('should return null when ID does not exist', () => {
      expect(service.getId()).toBeNull();
    });

    it('should get ID as number correctly', () => {
      service.setId(789);
      expect(service.getIdAsNumber()).toBe(789);
    });

    it('should return null when ID is not a valid number', () => {
      localStorage.setItem('id', 'invalid');
      expect(service.getIdAsNumber()).toBeNull();
    });

    it('should return null when ID does not exist for getIdAsNumber', () => {
      expect(service.getIdAsNumber()).toBeNull();
    });

    it('should remove ID correctly', () => {
      service.setId('123');
      service.removeId();
      expect(service.getId()).toBeNull();
    });
  });

  describe('Rol Management', () => {
    it('should set and get rol as string correctly', () => {
      const rol = '1';
      service.setRol(rol);
      expect(service.getRol()).toBe(rol);
    });

    it('should set and get rol as number correctly', () => {
      const rol = 2;
      service.setRol(rol);
      expect(service.getRol()).toBe('2');
    });

    it('should return null when rol does not exist', () => {
      expect(service.getRol()).toBeNull();
    });

    it('should get rol as number correctly', () => {
      service.setRol(3);
      expect(service.getRolAsNumber()).toBe(3);
    });

    it('should return null when rol is not a valid number', () => {
      localStorage.setItem('rol', 'invalid');
      expect(service.getRolAsNumber()).toBeNull();
    });

    it('should return null when rol does not exist for getRolAsNumber', () => {
      expect(service.getRolAsNumber()).toBeNull();
    });

    it('should remove rol correctly', () => {
      service.setRol('1');
      service.removeRol();
      expect(service.getRol()).toBeNull();
    });
  });

  describe('Usuario Management', () => {
    it('should set and get usuario correctly', () => {
      const usuario = 'Juan Pérez';
      service.setUsuario(usuario);
      expect(service.getUsuario()).toBe(usuario);
    });

    it('should return null when usuario does not exist', () => {
      expect(service.getUsuario()).toBeNull();
    });

    it('should remove usuario correctly', () => {
      service.setUsuario('Test User');
      service.removeUsuario();
      expect(service.getUsuario()).toBeNull();
    });
  });

  describe('Authentication Methods', () => {
    it('should clear all auth data correctly', () => {
      service.setToken('token');
      service.setId('123');
      service.setRol('1');
      service.setUsuario('User');
      
      service.clearAuth();
      
      expect(service.getToken()).toBeNull();
      expect(service.getId()).toBeNull();
      expect(service.getRol()).toBeNull();
      expect(service.getUsuario()).toBeNull();
    });

    it('should return true when user is authenticated', () => {
      service.setToken('valid-token');
      expect(service.isAuthenticated()).toBe(true);
    });

    it('should return false when user is not authenticated', () => {
      expect(service.isAuthenticated()).toBe(false);
    });

    it('should return false when token is empty string', () => {
      service.setToken('');
      expect(service.isAuthenticated()).toBe(false);
    });
  });

  describe('Filtros Por Capa Management', () => {
    it('should set and get filtros por capa correctly', () => {
      const filtros = {
        'capa1': [{ atributo: 'nombre', operador: '=', valor: 'test' }],
        'capa2': [{ atributo: 'tipo', operador: '>', valor: '10' }]
      };
      
      service.setFiltrosPorCapa(filtros);
      const result = service.getFiltrosPorCapa();
      
      expect(result).toEqual(filtros);
      expect(result['capa1']).toBeDefined();
      expect(result['capa2']).toBeDefined();
    });

    it('should return empty object when filtros do not exist', () => {
      const result = service.getFiltrosPorCapa();
      expect(result).toEqual({});
    });

    it('should update filtros por capa correctly', () => {
      const filtros1 = { 'capa1': [{ atributo: 'nombre', operador: '=', valor: 'test' }] };
      service.setFiltrosPorCapa(filtros1);
      
      const filtros2 = { ...filtros1, 'capa2': [{ atributo: 'tipo', operador: '>', valor: '10' }] };
      service.setFiltrosPorCapa(filtros2);
      
      const result = service.getFiltrosPorCapa();
      expect(result['capa1']).toBeDefined();
      expect(result['capa2']).toBeDefined();
    });

    it('should remove filtros por capa correctly', () => {
      const filtros = { 'capa1': [{ atributo: 'nombre', operador: '=', valor: 'test' }] };
      service.setFiltrosPorCapa(filtros);
      service.removeFiltrosPorCapa();
      
      expect(service.getFiltrosPorCapa()).toEqual({});
    });

    it('should handle invalid JSON in filtros por capa', () => {
      // Simular datos corruptos en localStorage
      localStorage.setItem('filtrosPorCapa', 'invalid-json{');
      
      // Debería retornar objeto vacío sin lanzar error
      expect(() => service.getFiltrosPorCapa()).not.toThrow();
      expect(service.getFiltrosPorCapa()).toEqual({});
    });
  });

  describe('Generic Methods', () => {
    it('should set and get generic item as string', () => {
      service.setItem('test-key', 'test-value');
      expect(service.getItem('test-key')).toBe('test-value');
    });

    it('should set and get generic item as object', () => {
      const obj = { name: 'test', value: 123 };
      service.setItem('test-key', obj);
      const result = service.getItemAsObject('test-key');
      
      expect(result).toEqual(obj);
    });

    it('should return null when generic item does not exist', () => {
      expect(service.getItem('non-existent')).toBeNull();
      expect(service.getItemAsObject('non-existent')).toBeNull();
    });

    it('should remove generic item correctly', () => {
      service.setItem('test-key', 'test-value');
      service.removeItem('test-key');
      expect(service.getItem('test-key')).toBeNull();
    });

    it('should clear all localStorage', () => {
      service.setToken('token');
      service.setId('123');
      service.setItem('custom-key', 'custom-value');
      
      service.clear();
      
      expect(service.getToken()).toBeNull();
      expect(service.getId()).toBeNull();
      expect(service.getItem('custom-key')).toBeNull();
    });

    it('should handle invalid JSON in getItemAsObject', () => {
      localStorage.setItem('test-key', 'invalid-json{');
      
      expect(() => service.getItemAsObject('test-key')).not.toThrow();
      expect(service.getItemAsObject('test-key')).toBeNull();
    });

    it('should handle null value in getItemAsObject', () => {
      localStorage.setItem('test-key', 'null');
      
      const result = service.getItemAsObject('test-key');
      expect(result).toBeNull();
    });
  });

  describe('Error Handling', () => {
    it('should handle localStorage errors gracefully', () => {
      // Hacer que isStorageAvailable retorne true primero
      spyOn(StorageService.prototype as any, 'isStorageAvailable').and.returnValue(true);
      
      // Simular error al escribir en localStorage solo para la clave del token
      const originalSetItem = localStorage.setItem;
      spyOn(localStorage, 'setItem').and.callFake((key: string, value: string) => {
        if (key === 'token') {
          throw new Error('QuotaExceededError');
        }
        return originalSetItem.call(localStorage, key, value);
      });
      
      spyOn(console, 'error');
      
      service.setToken('test-token');
      
      expect(console.error).toHaveBeenCalled();
    });

    it('should handle localStorage errors when reading', () => {
      // Hacer que isStorageAvailable retorne true primero
      spyOn(StorageService.prototype as any, 'isStorageAvailable').and.returnValue(true);
      
      // Simular error al leer de localStorage solo para la clave del token
      const originalGetItem = localStorage.getItem;
      spyOn(localStorage, 'getItem').and.callFake((key: string) => {
        if (key === 'token') {
          throw new Error('SecurityError');
        }
        return originalGetItem.call(localStorage, key);
      });
      
      spyOn(console, 'error');
      
      const result = service.getToken();
      
      expect(console.error).toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('should handle localStorage errors when removing', () => {
      // Hacer que isStorageAvailable retorne true primero
      spyOn(StorageService.prototype as any, 'isStorageAvailable').and.returnValue(true);
      
      // Simular error al remover de localStorage solo para la clave del token
      const originalRemoveItem = localStorage.removeItem;
      spyOn(localStorage, 'removeItem').and.callFake((key: string) => {
        if (key === 'token') {
          throw new Error('SecurityError');
        }
        return originalRemoveItem.call(localStorage, key);
      });
      
      spyOn(console, 'error');
      
      service.removeToken();
      
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty string values', () => {
      service.setToken('');
      expect(service.getToken()).toBe('');
      expect(service.isAuthenticated()).toBe(false);
    });

    it('should handle very long token strings', () => {
      const longToken = 'a'.repeat(10000);
      service.setToken(longToken);
      expect(service.getToken()).toBe(longToken);
    });

    it('should handle special characters in values', () => {
      const specialValue = 'test@#$%^&*()_+-=[]{}|;:,.<>?';
      service.setUsuario(specialValue);
      expect(service.getUsuario()).toBe(specialValue);
    });

    it('should handle unicode characters', () => {
      const unicodeValue = '测试用户 🚀 ñoño';
      service.setUsuario(unicodeValue);
      expect(service.getUsuario()).toBe(unicodeValue);
    });
  });
});

