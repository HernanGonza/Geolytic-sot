import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { DomainService } from './domain.service';
import { environment } from '../../../environments/environment.prod';

describe('DomainService', () => {
  let service: DomainService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(DomainService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getNodos', () => {
    it('should make GET request to nodos endpoint', () => {
      const mockResponse = [
        { id: 1, nombre: 'Nodo 1' },
        { id: 2, nombre: 'Nodo 2' }
      ];

      service.getNodos().subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${environment.api}/nodos`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('should handle error when getNodos fails', () => {
      service.getNodos().subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error).toBeTruthy();
        }
      });

      const req = httpMock.expectOne(`${environment.api}/nodos`);
      req.flush(null, { status: 500, statusText: 'Internal Server Error' });
    });
  });

  describe('getSource', () => {
    it('should make GET request to source endpoint with dato parameter', () => {
      const dato = 'test-source';
      const mockResponse = { id: 1, nombre: 'Source Test' };

      service.getSource(dato).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${environment.api}/source/${dato}`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('should handle error when getSource fails', () => {
      const dato = 'invalid-source';

      service.getSource(dato).subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error).toBeTruthy();
        }
      });

      const req = httpMock.expectOne(`${environment.api}/source/${dato}`);
      req.flush(null, { status: 404, statusText: 'Not Found' });
    });

    it('should handle numeric dato parameter', () => {
      const dato = 123;
      const mockResponse = { id: 123 };

      service.getSource(dato).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${environment.api}/source/${dato}`);
      req.flush(mockResponse);
    });
  });

  describe('getQuejas', () => {
    it('should make GET request to quejas endpoint', () => {
      const mockResponse = [
        { id: 1, descripcion: 'Queja 1' },
        { id: 2, descripcion: 'Queja 2' }
      ];

      service.getQuejas().subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${environment.api}/quejas`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('should handle error when getQuejas fails', () => {
      service.getQuejas().subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error).toBeTruthy();
        }
      });

      const req = httpMock.expectOne(`${environment.api}/quejas`);
      req.flush(null, { status: 500, statusText: 'Internal Server Error' });
    });
  });
});

