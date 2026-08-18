import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { UsuariosService } from './usuarios.service';
import { environment } from '../../../../environments/environment.prod';

describe('UsuariosService', () => {
  let service: UsuariosService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [UsuariosService]
    });

    service = TestBed.inject(UsuariosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getUsuarios', () => {
    it('should make GET request to correct endpoint', () => {
      const mockResponse = [
        { id_usuario: 1, username: 'user1', email: 'user1@test.com' },
        { id_usuario: 2, username: 'user2', email: 'user2@test.com' }
      ];

      service.getUsuarios().subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/usuarios');
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });

  describe('getUsuario', () => {
    it('should make GET request with user ID', () => {
      const userId = 1;
      const mockResponse = { id_usuario: 1, username: 'user1', email: 'user1@test.com' };

      service.getUsuario(userId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/usuarios/' + userId);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });

  describe('createUsuario', () => {
    it('should make POST request with user data', () => {
      const usuario = {
        username: 'newuser',
        password: 'password123',
        email: 'newuser@test.com',
        nombre_persona: 'New User',
        id_rol: 1
      };
      const mockResponse = { id_usuario: 3, ...usuario };

      service.createUsuario(usuario).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/usuarios/');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(usuario);
      req.flush(mockResponse);
    });
  });

  describe('updateUsuario', () => {
    it('should make PUT request with user ID and data', () => {
      const id = 1;
      const usuario = {
        id_usuario: 1,
        username: 'updateduser',
        email: 'updated@test.com',
        nombre_persona: 'Updated User'
      };
      const mockResponse = { success: true };

      service.updateUsuario(id, usuario).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + `/usuarios/${usuario.id_usuario}`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(usuario);
      req.flush(mockResponse);
    });
  });

  describe('deleteUsuario', () => {
    it('should make DELETE request with user ID', () => {
      const userId = 1;
      const mockResponse = { success: true };

      service.deleteUsuario(userId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/usuarios/' + userId);
      expect(req.request.method).toBe('DELETE');
      req.flush(mockResponse);
    });
  });

  describe('getCapasUsuario', () => {
    it('should make GET request for user layers', () => {
      const userId = 1;
      const mockResponse = [{ id: 1, nombre: 'capa1' }];

      service.getCapasUsuario(userId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/capasusuarios/' + userId);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });

  describe('getCapasUsuarioNulos', () => {
    it('should make GET request for unassigned layers', () => {
      const userId = 1;
      const mockResponse = [{ id: 2, nombre: 'capa2' }];

      service.getCapasUsuarioNulos(userId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/capasusuariosnulos/' + userId);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });

  describe('saveCapasUsuario', () => {
    it('should make POST request to assign layers to user', () => {
      const datos = {
        id_usuario: 1,
        nombre_capa: 'capa1'
      };
      const mockResponse = { success: true };

      service.saveCapasUsuario(datos).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/savecapasusuario/');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datos);
      req.flush(mockResponse);
    });
  });

  describe('deleteCapasUsuario', () => {
    it('should make DELETE request to unassign layer from user', () => {
      const userId = 1;
      const mockResponse = { success: true };

      service.deleteCapasUsuario(userId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/deletecapasusuarios/' + userId);
      expect(req.request.method).toBe('DELETE');
      req.flush(mockResponse);
    });
  });

  describe('getCapasBloc and grabaCapasBloc', () => {
    it('should make GET request for blocked layers', () => {
      const userId = 1;
      const mockResponse = { datos: [{ id: 1, nombre: 'capa1' }] };

      service.getCapasBloc(userId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/usuarios/capasbloc/' + userId);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('should make POST request to save blocked layers', () => {
      const datos = {
        id_usuario: 1,
        capas: ['capa1', 'capa2']
      };
      const mockResponse = { success: true };

      service.grabaCapasBloc(datos).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/usuarios/grabaCapasBloc');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datos);
      req.flush(mockResponse);
    });
  });
});

