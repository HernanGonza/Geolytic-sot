import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { CapasService } from './capas.service';
import { CapasPaginationService } from './capas-pagination.service';
import { ProgressService } from '../../../services/progress.service';
import { environment } from '../../../../environments/environment.prod';
import { throwError, of, Subject } from 'rxjs';

describe('CapasService', () => {
  let service: CapasService;
  let httpMock: HttpTestingController;
  let paginationServiceSpy: jasmine.SpyObj<CapasPaginationService>;
  let progressServiceSpy: jasmine.SpyObj<ProgressService>;

  beforeEach(() => {
    const paginationSpy = jasmine.createSpyObj('CapasPaginationService', [
      'getCapaTotal', 
      'getCapaFiltroTotal', 
      'loadPagesSequentially', 
      'loadPagesSequentiallyFiltro',
      'getCapaPage'
    ]);
    const progressSpy = jasmine.createSpyObj('ProgressService', [
      'updateProgress', 
      'completeProgress', 
      'startProgress', 
      'setError',
      'getCurrentProgress'
    ]);
    
    // Mock cancel$ as an Observable
    progressSpy.cancel$ = new Subject<void>().asObservable();
    
    // Mock getCurrentProgress to return a default state
    progressSpy.getCurrentProgress.and.returnValue({
      isLoading: false,
      currentPage: 0,
      totalPages: 0,
      totalRecords: 0,
      loadedRecords: 0,
      percentage: 0,
      layerName: '',
      status: 'idle'
    });

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        CapasService,
        { provide: CapasPaginationService, useValue: paginationSpy },
        { provide: ProgressService, useValue: progressSpy }
      ]
    });

    service = TestBed.inject(CapasService);
    httpMock = TestBed.inject(HttpTestingController);
    paginationServiceSpy = TestBed.inject(CapasPaginationService) as jasmine.SpyObj<CapasPaginationService>;
    progressServiceSpy = TestBed.inject(ProgressService) as jasmine.SpyObj<ProgressService>;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getCapas', () => {
    it('should make POST request to correct endpoint', () => {
      const datos = { id_usuario: 1 };
      const mockResponse = [{ id: 1, nombre: 'capa1' }];

      service.getCapas(datos).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/capas');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datos);
      req.flush(mockResponse);
    });
  });

  describe('getCapasListado', () => {
    it('should make POST request with filtros array', () => {
      const filtros = ['filtro1', 'filtro2'];
      const mockResponse = [{ id: 1, nombre: 'capa1' }];

      service.getCapasListado(filtros).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/capas_listado');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ filtros });
      req.flush(mockResponse);
    });
  });

  describe('getAtributoByCapa', () => {
    it('should try multiple variants of capa name', () => {
      const capa = 'MiCapa';
      const mockResponse = { atributos: [] };

      service.getAtributoByCapa(capa).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      // Debería intentar con el nombre original primero
      const req = httpMock.expectOne(environment.api + '/atributocapa/MiCapa');
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('should try lowercase variant if original fails with 404', () => {
      const capa = 'MiCapa';
      const mockResponse = { atributos: [] };

      service.getAtributoByCapa(capa).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      // Primera llamada falla con 404
      const req1 = httpMock.expectOne(environment.api + '/atributocapa/MiCapa');
      req1.flush({}, { status: 404, statusText: 'Not Found' });

      // Segunda llamada con lowercase
      const req2 = httpMock.expectOne(environment.api + '/atributocapa/micapa');
      req2.flush(mockResponse);
    });

    it('should try uppercase variant if lowercase fails', () => {
      const capa = 'MiCapa';
      const mockResponse = { atributos: [] };

      service.getAtributoByCapa(capa).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      // Primera llamada falla
      const req1 = httpMock.expectOne(environment.api + '/atributocapa/MiCapa');
      req1.flush({}, { status: 404, statusText: 'Not Found' });

      // Segunda llamada falla
      const req2 = httpMock.expectOne(environment.api + '/atributocapa/micapa');
      req2.flush({}, { status: 404, statusText: 'Not Found' });

      // Tercera llamada con uppercase
      const req3 = httpMock.expectOne(environment.api + '/atributocapa/MICAPA');
      req3.flush(mockResponse);
    });

    it('should throw error if all variants fail', (done) => {
      const capa = 'MiCapa';

      service.getAtributoByCapa(capa).subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.status).toBe(404);
          done();
        }
      });

      // El servicio genera variantes únicas: ['MiCapa', 'micapa', 'MICAPA']
      // (las variantes codificadas son iguales a las originales, así que se eliminan duplicados)
      // Necesitamos manejar las requests secuencialmente
      const req1 = httpMock.expectOne(environment.api + '/atributocapa/MiCapa');
      req1.flush({}, { status: 404, statusText: 'Not Found' });
      
      const req2 = httpMock.expectOne(environment.api + '/atributocapa/micapa');
      req2.flush({}, { status: 404, statusText: 'Not Found' });
      
      const req3 = httpMock.expectOne(environment.api + '/atributocapa/MICAPA');
      req3.flush({}, { status: 404, statusText: 'Not Found' });
    });
  });

  describe('getCapa', () => {
    it('should make POST request with datos array', () => {
      const datos = ['capa1', 'atributo1', 'atributo2'];
      const mockResponse = { data: [{ row_to_json: { type: 'FeatureCollection', features: [] } }] };

      service.getCapa(datos).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/capa');
      expect(req.request.method).toBe('POST');
      // El método getCapa envía los datos directamente, no en bodyArray
      expect(req.request.body).toEqual(datos);
      req.flush(mockResponse);
    });
  });

  describe('getCapaPaginada', () => {
    it('should use getCapa when layer is small (<= pageSize)', () => {
      const datos = ['capa1', 'atributo1'];
      const pageSize = 50000;
      const mockResponse = [{ row_to_json: { type: 'FeatureCollection', features: [] } }];

      // Mock getCapaTotal para retornar un total pequeño (menor que pageSize)
      paginationServiceSpy.getCapaTotal.and.returnValue(of(100));

      service.getCapaPaginada(datos, pageSize).subscribe(response => {
        expect(response).toBeDefined();
        expect(paginationServiceSpy.getCapaTotal).toHaveBeenCalledWith(datos);
        expect(progressServiceSpy.startProgress).toHaveBeenCalled();
      });

      // Cuando la capa es pequeña, usa getCapa que hace una llamada HTTP
      const req = httpMock.expectOne(environment.api + '/capa');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datos);
      req.flush({ data: mockResponse });
    });

    it('should use paginationService when layer is large (> pageSize)', () => {
      const datos = ['capa1', 'atributo1'];
      const pageSize = 50000;
      const mockResponse = [{ row_to_json: { type: 'FeatureCollection', features: [] } }];

      // Mock getCapaTotal para retornar un total grande (mayor que pageSize)
      paginationServiceSpy.getCapaTotal.and.returnValue(of(100000));
      // Mock getCapaPage para retornar datos de página (se llamará 2 veces porque totalPages = 2)
      paginationServiceSpy.getCapaPage.and.returnValue(of(mockResponse));

      service.getCapaPaginada(datos, pageSize).subscribe(response => {
        expect(response).toBeDefined();
        expect(paginationServiceSpy.getCapaTotal).toHaveBeenCalledWith(datos);
        expect(progressServiceSpy.startProgress).toHaveBeenCalled();
      });

      // Cuando la capa es grande, usa paginationService que hace las llamadas HTTP internamente
      // No necesitamos mockear HTTP aquí porque el servicio de paginación lo maneja
    });
  });

  describe('getCapaFiltro', () => {
    it('should make POST request with capa object', () => {
      const capa = { nombre: 'capa1', atributos: ['attr1'], filtros: [] };
      const mockFeatureCollection = { type: 'FeatureCollection', features: [] };
      const mockResponse = [{ row_to_json: mockFeatureCollection }];
      // El servicio normaliza la respuesta usando GeoJsonUtil.normalizeToFeatureCollection
      // Cuando recibe un array como [{ row_to_json: FeatureCollection }], 
      // normalizeToFeatureCollection lo trata como un array de Features
      // Por lo tanto, el resultado será { type: 'FeatureCollection', features: [{ row_to_json: ... }] }
      const expectedResponse = { 
        type: 'FeatureCollection', 
        features: mockResponse 
      };

      service.getCapaFiltro(capa).subscribe(response => {
        expect(response).toEqual(expectedResponse);
      });

      const req = httpMock.expectOne(environment.api + '/capaFiltro');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(capa);
      req.flush({ data: mockResponse });
    });
  });

  describe('getCapaFiltroPaginada', () => {
    it('should use paginationService to get total and load filtered pages', () => {
      const capa = { nombre: 'capa1', atributos: ['attr1'], filtros: [] };
      const pageSize = 50000;
      const mockResponse = { type: 'FeatureCollection', features: [] };

      paginationServiceSpy.getCapaFiltroTotal.and.returnValue(of(50));
      paginationServiceSpy.loadPagesSequentially.and.returnValue(of(mockResponse));

      service.getCapaFiltroPaginada(capa, pageSize).subscribe(response => {
        expect(response).toBeDefined();
        expect(paginationServiceSpy.getCapaFiltroTotal).toHaveBeenCalled();
      });

      // Mock HTTP request para getCapaFiltroTotal
      const req = httpMock.expectOne(environment.api + '/capaFiltro');
      req.flush({ pagination: { totalRecords: 50 }, data: [{ row_to_json: mockResponse }] });
    });
  });

  describe('altaCapas and bajaCapas', () => {
    it('should make POST request for altaCapas', () => {
      const datos = { id: 1, nombre: 'capa1' };
      const mockResponse = { success: true };

      service.altaCapas(datos).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/reactivar_geometry_estado');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datos);
      req.flush(mockResponse);
    });

    it('should make POST request for bajaCapas', () => {
      const datos = { id: 1, nombre: 'capa1', estado: 'Baja' };
      const mockResponse = { success: true };

      service.bajaCapas(datos).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(environment.api + '/geometry_estado');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datos);
      req.flush(mockResponse);
    });
  });
});

