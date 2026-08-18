import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../core/services/auth.service';
import { StorageService } from '../core/services/storage.service';
import { LoaderService } from '../services/loader.service';
import Swal from 'sweetalert2';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let storageServiceSpy: jasmine.SpyObj<StorageService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let loaderServiceSpy: jasmine.SpyObj<LoaderService>;
  let swalFireSpy: jasmine.Spy;

  beforeEach(async () => {
    const authSpy = jasmine.createSpyObj('AuthService', ['login']);
    const storageSpy = jasmine.createSpyObj('StorageService', ['setToken', 'setId', 'setRol', 'setUsuario']);
    const router = jasmine.createSpyObj('Router', ['navigate']);
    const loaderSpy = jasmine.createSpyObj('LoaderService', ['show', 'hide']);

    await TestBed.configureTestingModule({
      declarations: [LoginComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: AuthService, useValue: authSpy },
        { provide: StorageService, useValue: storageSpy },
        { provide: Router, useValue: router },
        { provide: LoaderService, useValue: loaderSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    authServiceSpy = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    storageServiceSpy = TestBed.inject(StorageService) as jasmine.SpyObj<StorageService>;
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    loaderServiceSpy = TestBed.inject(LoaderService) as jasmine.SpyObj<LoaderService>;
    
    swalFireSpy = spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Form Validation', () => {
    it('should create form with required validators', () => {
      expect(component.form).toBeDefined();
      expect(component.form.get('usuario')?.hasError('required')).toBe(true);
      expect(component.form.get('password')?.hasError('required')).toBe(true);
    });

    it('should be invalid when form is empty', () => {
      expect(component.form.valid).toBe(false);
    });

    it('should be valid when form is filled', () => {
      component.form.patchValue({
        usuario: 'testuser',
        password: 'password123'
      });
      expect(component.form.valid).toBe(true);
    });
  });

  describe('login', () => {
    it('should not call login when form is invalid', () => {
      component.login();
      
      expect(authServiceSpy.login).not.toHaveBeenCalled();
      expect(component.mensajeError).toBe('Debe ingresar usuario y contraseña');
    });

    it('should show loader when login starts', fakeAsync(() => {
      component.form.patchValue({
        usuario: 'testuser',
        password: 'password123'
      });
      
      const mockResponse = {
        status: true,
        token: 'test-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };
      
      authServiceSpy.login.and.returnValue(of(mockResponse));
      
      component.login();
      tick();
      
      expect(loaderServiceSpy.show).toHaveBeenCalled();
    }));

    it('should call AuthService.login with correct parameters', fakeAsync(() => {
      component.form.patchValue({
        usuario: 'testuser',
        password: 'password123'
      });
      
      const mockResponse = {
        status: true,
        token: 'test-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };
      
      authServiceSpy.login.and.returnValue(of(mockResponse));
      
      component.login();
      tick();
      
      expect(authServiceSpy.login).toHaveBeenCalledWith({
        usuario: 'testuser',
        password: 'password123'
      });
    }));

    it('should save authentication data when login is successful', fakeAsync(() => {
      component.form.patchValue({
        usuario: 'testuser',
        password: 'password123'
      });
      
      const mockResponse = {
        status: true,
        token: 'test-token-123',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };
      
      authServiceSpy.login.and.returnValue(of(mockResponse));
      
      component.login();
      tick(); // Esperar a que el observable se complete
      
      expect(storageServiceSpy.setToken).toHaveBeenCalledWith('test-token-123');
      expect(storageServiceSpy.setId).toHaveBeenCalledWith(1);
      expect(storageServiceSpy.setRol).toHaveBeenCalledWith(2);
      expect(storageServiceSpy.setUsuario).toHaveBeenCalledWith('Test User');
    }));

    it('should navigate to dashboard/visualizador when login is successful', fakeAsync(() => {
      component.form.patchValue({
        usuario: 'testuser',
        password: 'password123'
      });
      
      const mockResponse = {
        status: true,
        token: 'test-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };
      
      authServiceSpy.login.and.returnValue(of(mockResponse));
      
      component.login();
      tick();
      
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/dashboard/visualizador']);
    }));

    it('should hide loader when login is successful', fakeAsync(() => {
      component.form.patchValue({
        usuario: 'testuser',
        password: 'password123'
      });
      
      const mockResponse = {
        status: true,
        token: 'test-token',
        datos: {
          id_usuario: 1,
          id_rol: 2,
          nombre_persona: 'Test User'
        }
      };
      
      authServiceSpy.login.and.returnValue(of(mockResponse));
      
      component.login();
      tick(); // Esperar a que el observable se complete
      
      expect(loaderServiceSpy.hide).toHaveBeenCalled();
    }));

    it('should show error message when login fails', fakeAsync(() => {
      component.form.patchValue({
        usuario: 'testuser',
        password: 'wrongpassword'
      });
      
      const mockResponse = {
        status: false,
        mensaje: 'Credenciales inválidas'
      };
      
      authServiceSpy.login.and.returnValue(of(mockResponse));
      
      component.login();
      tick(); // Esperar a que el observable se complete
      
      expect(swalFireSpy).toHaveBeenCalledWith('Credenciales inválidas');
      expect(loaderServiceSpy.hide).toHaveBeenCalled();
    }));

  });

  describe('limpiarMensajeError', () => {
    it('should clear error message', () => {
      component.mensajeError = 'Error message';
      component.limpiarMensajeError();
      expect(component.mensajeError).toBe('');
    });
  });

  describe('registro', () => {
    it('should navigate to registro route', () => {
      component.registro();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/registro']);
    });
  });

  describe('recupero_cuenta', () => {
    it('should navigate to recupero route', () => {
      component.recupero_cuenta();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/recupero']);
    });
  });

  describe('ngOnInit', () => {
    it('should initialize component', () => {
      component.ngOnInit();
      expect(component).toBeTruthy();
    });
  });
});

