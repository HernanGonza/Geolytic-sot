import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { RolesService } from './roles.service';
import { environment } from '../../../../environments/environment.prod';

describe('RolesService', () => {
  let service: RolesService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [RolesService]
    });

    service = TestBed.inject(RolesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getRoles', () => {
    it('should make GET request to correct endpoint', () => {
      const mockResponse = [
        { id_rol: 1, descripcion: 'Admin' },
        { id_rol: 2, descripcion: 'Usuario' }
      ];

      service.getRoles().subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/roles');
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });

  describe('getRol', () => {
    it('should make GET request with role ID', () => {
      const roleId = 1;
      const mockResponse = { id_rol: 1, descripcion: 'Admin' };

      service.getRol(roleId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/roles/' + roleId);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });

  describe('createRol', () => {
    it('should make POST request with role data', () => {
      const rol = { descripcion: 'Nuevo Rol' };
      const mockResponse = { id_rol: 3, ...rol };

      service.createRol(rol).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/roles/');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(rol);
      req.flush(mockResponse);
    });
  });

  describe('updateRol', () => {
    it('should make PUT request with role data', () => {
      const rol = {
        id_rol: 1,
        descripcion: 'Rol Actualizado'
      };
      const mockResponse = { success: true };

      service.updateRol(rol).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + `/roles/${rol.id_rol}`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(rol);
      req.flush(mockResponse);
    });
  });

  describe('deleteRol', () => {
    it('should make DELETE request with role ID', () => {
      const roleId = 1;
      const mockResponse = { success: true };

      service.deleteRol(roleId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/roles/' + roleId);
      expect(req.request.method).toBe('DELETE');
      req.flush(mockResponse);
    });
  });

  describe('getCapasRol', () => {
    it('should make GET request for role layers', () => {
      const roleId = 1;
      const mockResponse = { status: true, data: [{ id: 1, nombre: 'capa1' }] };

      service.getCapasRol(roleId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/capasroles/' + roleId);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });

  describe('getCapasRolNulos', () => {
    it('should make GET request for unassigned layers', () => {
      const roleId = 1;
      const mockResponse = [{ id: 2, nombre: 'capa2' }];

      service.getCapasRolNulos(roleId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/capasrolesnulos/' + roleId);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });

  describe('deleteCapasRol', () => {
    it('should make DELETE request to unassign layers from role', () => {
      const roleId = 1;
      const mockResponse = { success: true };

      service.deleteCapasRol(roleId).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/deletecapasroles/' + roleId);
      expect(req.request.method).toBe('DELETE');
      req.flush(mockResponse);
    });
  });

  describe('saveCapasRol', () => {
    it('should make POST request to assign layers to role', () => {
      const datos = {
        id_rol: 1,
        nombre_capa: 'capa1'
      };
      const mockResponse = { success: true };

      service.saveCapasRol(datos).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/savecapasrol/');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datos);
      req.flush(mockResponse);
    });
  });
});

