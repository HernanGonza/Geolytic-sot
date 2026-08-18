import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { CapasPaginationService } from './capas-pagination.service';
import { ProgressService } from '../../../services/progress.service';
import { environment } from '../../../../environments/environment.prod';
import { of, throwError } from 'rxjs';

describe('CapasPaginationService', () => {
  let service: CapasPaginationService;
  let httpMock: HttpTestingController;
  let progressServiceSpy: jasmine.SpyObj<ProgressService>;

  beforeEach(() => {
    const progressSpy = jasmine.createSpyObj('ProgressService', [
      'updateProgress',
      'completeProgress',
      'startProgress',
      'setError'
    ]);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        CapasPaginationService,
        { provide: ProgressService, useValue: progressSpy }
      ]
    });

    service = TestBed.inject(CapasPaginationService);
    httpMock = TestBed.inject(HttpTestingController);
    progressServiceSpy = TestBed.inject(ProgressService) as jasmine.SpyObj<ProgressService>;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getCapaTotal', () => {
    it('should return total records from pagination info', (done) => {
      const datos = ['capa1', 'id', 'nombre'];
      const mockResponse = {
        pagination: {
          totalRecords: 100000,
          totalPages: 2,
          currentPage: 1
        },
        data: [{ row_to_json: { features: [] } }]
      };

      service.getCapaTotal(datos).subscribe(result => {
        expect(result).toBe(100000);
        done();
      });

      const req = httpMock.expectOne(environment.api + '/capa');
      expect(req.request.method).toBe('POST');
      expect(req.request.body.includePaginationInfo).toBe(true);
      req.flush(mockResponse);
    });

    it('should use feature count as fallback when no pagination info', (done) => {
      const datos = ['capa1', 'id', 'nombre'];
      const mockResponse = {
        data: [{
          row_to_json: {
            features: Array(50).fill({})
          }
        }]
      };

      service.getCapaTotal(datos).subscribe(result => {
        expect(result).toBe(50);
        done();
      });

      const req = httpMock.expectOne(environment.api + '/capa');
      req.flush(mockResponse);
    });

    it('should detect large layer when feature count is 50000', (done) => {
      const datos = ['capa1', 'id', 'nombre'];
      const mockResponse = {
        data: [{
          row_to_json: {
            features: Array(50000).fill({})
          }
        }]
      };

      service.getCapaTotal(datos).subscribe(result => {
        expect(result).toBe(500000);
        done();
      });

      const req = httpMock.expectOne(environment.api + '/capa');
      req.flush(mockResponse);
    });

    it('should use fallback method on error', (done) => {
      const datos = ['capa1', 'id', 'nombre'];
      const fallbackResponse = {
        row_to_json: {
          features: Array(100).fill({})
        }
      };

      service.getCapaTotal(datos).subscribe(result => {
        expect(result).toBe(100);
        done();
      });

      // First request fails
      const req1 = httpMock.expectOne(environment.api + '/capa');
      req1.flush(null, { status: 500, statusText: 'Server Error' });

      // Fallback request succeeds
      const req2 = httpMock.expectOne(environment.api + '/capa');
      req2.flush([fallbackResponse]);
    });
  });

  describe('getCapaPage', () => {
    it('should return page data with pagination info', (done) => {
      const datos = ['capa1', 'id', 'nombre'];
      const limit = 50000;
      const offset = 0;
      const mockResponse = {
        pagination: {
          totalRecords: 100000,
          totalPages: 2,
          currentPage: 1
        },
        data: [{
          row_to_json: {
            type: 'FeatureCollection',
            features: Array(50000).fill({})
          }
        }]
      };

      service.getCapaPage(datos, limit, offset).subscribe(result => {
        expect(result).toBeDefined();
        expect(result[0].row_to_json).toBeDefined();
        done();
      });

      const req = httpMock.expectOne(environment.api + '/capa');
      expect(req.request.method).toBe('POST');
      expect(req.request.body.limit).toBe(limit);
      expect(req.request.body.offset).toBe(offset);
      req.flush(mockResponse);
    });

    it('should use fallback for first page on error', (done) => {
      const datos = ['capa1', 'id', 'nombre'];
      const limit = 50000;
      const offset = 0;
      const fallbackResponse = [{
        row_to_json: {
          type: 'FeatureCollection',
          features: []
        }
      }];

      service.getCapaPage(datos, limit, offset).subscribe(result => {
        expect(result).toBeDefined();
        done();
      });

      // First request fails
      const req1 = httpMock.expectOne(environment.api + '/capa');
      req1.flush(null, { status: 500, statusText: 'Server Error' });

      // Fallback request
      const req2 = httpMock.expectOne(environment.api + '/capa');
      req2.flush(fallbackResponse);
    });

    it('should throw error for non-first page on error', (done) => {
      const datos = ['capa1', 'id', 'nombre'];
      const limit = 50000;
      const offset = 50000;

      service.getCapaPage(datos, limit, offset).subscribe({
        next: () => fail('should have thrown error'),
        error: (error) => {
          expect(error).toBeDefined();
          done();
        }
      });

      const req = httpMock.expectOne(environment.api + '/capa');
      req.flush(null, { status: 500, statusText: 'Server Error' });
    });
  });

  describe('loadPagesSequentially', () => {
    it('should load pages sequentially and combine results', (done) => {
      const datos = ['capa1', 'id', 'nombre'];
      const totalPages = 2;
      const pageSize = 50000;
      const layerName = 'capa1';

      const mockPage1 = {
        pagination: { totalRecords: 100000, totalPages: 2, currentPage: 1 },
        data: [{
          row_to_json: {
            type: 'FeatureCollection',
            features: Array(50000).fill({ type: 'Feature', properties: {}, geometry: {} })
          }
        }]
      };

      const mockPage2 = {
        pagination: { totalRecords: 100000, totalPages: 2, currentPage: 2 },
        data: [{
          row_to_json: {
            type: 'FeatureCollection',
            features: Array(50000).fill({ type: 'Feature', properties: {}, geometry: {} })
          }
        }]
      };

      service.loadPagesSequentially(datos, totalPages, pageSize, layerName).subscribe({
        next: (result) => {
          expect(result).toBeDefined();
          expect(result[0].row_to_json.features.length).toBe(100000);
          expect(progressServiceSpy.completeProgress).toHaveBeenCalled();
          done();
        },
        error: (error) => {
          fail(`Should not error: ${error}`);
        }
      });

      // First page request
      const req1 = httpMock.expectOne(environment.api + '/capa');
      req1.flush(mockPage1);

      // Wait a bit for the next page to be requested
      setTimeout(() => {
        const req2 = httpMock.expectOne(environment.api + '/capa');
        req2.flush(mockPage2);
      }, 150);
    });

    it('should handle empty pages gracefully', (done) => {
      const datos = ['capa1', 'id', 'nombre'];
      const totalPages = 1;
      const pageSize = 50000;
      const layerName = 'capa1';

      const mockPage = {
        pagination: { totalRecords: 0, totalPages: 1, currentPage: 1 },
        data: [{
          row_to_json: {
            type: 'FeatureCollection',
            features: []
          }
        }]
      };

      service.loadPagesSequentially(datos, totalPages, pageSize, layerName).subscribe({
        next: (result) => {
          expect(result).toBeDefined();
          expect(result[0].row_to_json.features.length).toBe(0);
          done();
        }
      });

      const req = httpMock.expectOne(environment.api + '/capa');
      req.flush(mockPage);
    });
  });

  describe('getCapaFiltroTotal', () => {
    it('should return total from response', (done) => {
      const capa = {
        nombre: 'capa1',
        atributos: ['id', 'nombre'],
        filtros: []
      };
      const mockResponse = {
        total: 50000
      };

      service.getCapaFiltroTotal(capa).subscribe(result => {
        expect(result).toBe(50000);
        done();
      });

      const req = httpMock.expectOne(environment.api + '/capaFiltro');
      expect(req.request.method).toBe('POST');
      expect(req.request.body.countOnly).toBe(true);
      req.flush(mockResponse);
    });

    it('should return fallback value on error', (done) => {
      const capa = {
        nombre: 'capa1',
        atributos: ['id', 'nombre'],
        filtros: []
      };

      service.getCapaFiltroTotal(capa).subscribe(result => {
        expect(result).toBe(1);
        done();
      });

      const req = httpMock.expectOne(environment.api + '/capaFiltro');
      req.flush(null, { status: 500, statusText: 'Server Error' });
    });
  });

  describe('getCapaFiltroPage', () => {
    it('should return normalized feature collection', (done) => {
      const capa = {
        nombre: 'capa1',
        atributos: ['id', 'nombre'],
        filtros: []
      };
      const limit = 50000;
      const offset = 0;
      const mockResponse = {
        data: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { id: 1, nombre: 'test' },
              geometry: { type: 'Point', coordinates: [0, 0] }
            }
          ]
        }
      };

      service.getCapaFiltroPage(capa, limit, offset).subscribe(result => {
        expect(result).toBeDefined();
        expect(result.type).toBe('FeatureCollection');
        expect(result.features).toBeDefined();
        done();
      });

      const req = httpMock.expectOne(environment.api + '/capaFiltro');
      expect(req.request.method).toBe('POST');
      expect(req.request.body.limit).toBe(limit);
      expect(req.request.body.offset).toBe(offset);
      req.flush(mockResponse);
    });
  });
});


