import { TestBed } from '@angular/core/testing';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { WmsService } from './wms.service';
import { LayerService } from '../../features/map/services/layer.service';
import { ErrorHandlerService } from './error-handler.service';

describe('WmsService', () => {
  let service: WmsService;
  let fb: FormBuilder;
  let layerServiceSpy: jasmine.SpyObj<LayerService>;
  let errorHandlerSpy: jasmine.SpyObj<ErrorHandlerService>;

  beforeEach(() => {
    const layerSpy = jasmine.createSpyObj('LayerService', [
      'agregaCapaWMS',
      'agregaListaCapa'
    ]);
    const errorSpy = jasmine.createSpyObj('ErrorHandlerService', [
      'showSuccessToast',
      'showErrorToast'
    ]);

    // Mock agregaCapaWMS to return a resolved promise
    layerSpy.agregaCapaWMS.and.returnValue(Promise.resolve());

    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, HttpClientTestingModule],
      providers: [
        WmsService,
        { provide: LayerService, useValue: layerSpy },
        { provide: ErrorHandlerService, useValue: errorSpy }
      ]
    });
    service = TestBed.inject(WmsService);
    fb = TestBed.inject(FormBuilder);
    layerServiceSpy = TestBed.inject(LayerService) as jasmine.SpyObj<LayerService>;
    errorHandlerSpy = TestBed.inject(ErrorHandlerService) as jasmine.SpyObj<ErrorHandlerService>;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('createWmsForm', () => {
    it('should create form with default empty values', () => {
      const form = service.createWmsForm(fb);
      
      expect(form).toBeDefined();
      expect(form.get('nombreWMS')?.value).toBe('');
      expect(form.get('URLWMS')?.value).toBe('');
      expect(form.get('capaWMS')?.value).toBe('');
    });

    it('should create form with provided default values', () => {
      const defaultValues = {
        nombreWMS: 'Test WMS',
        URLWMS: 'https://example.com/wms',
        capaWMS: 'test-layer'
      };
      
      const form = service.createWmsForm(fb, defaultValues);
      
      expect(form.get('nombreWMS')?.value).toBe('Test WMS');
      expect(form.get('URLWMS')?.value).toBe('https://example.com/wms');
      expect(form.get('capaWMS')?.value).toBe('test-layer');
    });

    it('should create form with partial default values', () => {
      const defaultValues = {
        nombreWMS: 'Test WMS'
      };
      
      const form = service.createWmsForm(fb, defaultValues);
      
      expect(form.get('nombreWMS')?.value).toBe('Test WMS');
      expect(form.get('URLWMS')?.value).toBe('');
      expect(form.get('capaWMS')?.value).toBe('');
    });

    it('should have required validators on all fields', () => {
      const form = service.createWmsForm(fb);
      
      expect(form.get('nombreWMS')?.hasError('required')).toBe(true);
      expect(form.get('URLWMS')?.hasError('required')).toBe(true);
      expect(form.get('capaWMS')?.hasError('required')).toBe(true);
    });

    it('should validate URL pattern', () => {
      const form = service.createWmsForm(fb);
      
      form.get('URLWMS')?.setValue('invalid-url');
      expect(form.get('URLWMS')?.hasError('pattern')).toBe(true);
      
      form.get('URLWMS')?.setValue('https://example.com/wms');
      expect(form.get('URLWMS')?.hasError('pattern')).toBe(false);
      
      form.get('URLWMS')?.setValue('http://example.com/wms');
      expect(form.get('URLWMS')?.hasError('pattern')).toBe(false);
    });

    it('should be valid when all fields are filled correctly', () => {
      const form = service.createWmsForm(fb, {
        nombreWMS: 'Test WMS',
        URLWMS: 'https://example.com/wms',
        capaWMS: 'test-layer'
      });
      
      expect(form.valid).toBe(true);
    });
  });

  describe('isValidWmsUrl', () => {
    it('should return true for valid http URL', () => {
      expect(service.isValidWmsUrl('http://example.com/wms')).toBe(true);
    });

    it('should return true for valid https URL', () => {
      expect(service.isValidWmsUrl('https://example.com/wms')).toBe(true);
    });

    it('should return false for invalid URL', () => {
      expect(service.isValidWmsUrl('invalid-url')).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(service.isValidWmsUrl('')).toBe(false);
    });

    it('should return false for null or undefined', () => {
      expect(service.isValidWmsUrl(null as any)).toBe(false);
      expect(service.isValidWmsUrl(undefined as any)).toBe(false);
    });

    it('should return false for non-http protocol', () => {
      expect(service.isValidWmsUrl('ftp://example.com/wms')).toBe(false);
    });
  });

  describe('buildWmsUrl', () => {
    it('should build WMS URL with required parameters', () => {
      const baseUrl = 'https://example.com/wms';
      const layerName = 'test-layer';
      
      const url = service.buildWmsUrl(baseUrl, layerName);
      
      expect(url).toContain('service=WMS');
      expect(url).toContain('version=1.1.0');
      expect(url).toContain('request=GetMap');
      expect(url).toContain('layers=test-layer');
    });

    it('should include additional parameters', () => {
      const baseUrl = 'https://example.com/wms';
      const layerName = 'test-layer';
      const params = {
        width: '800',
        height: '600',
        format: 'image/png'
      };
      
      const url = service.buildWmsUrl(baseUrl, layerName, params);
      
      expect(url).toContain('width=800');
      expect(url).toContain('height=600');
      expect(url).toContain('format=image%2Fpng');
    });

    it('should preserve existing query parameters in base URL', () => {
      const baseUrl = 'https://example.com/wms?existing=param';
      const layerName = 'test-layer';
      
      const url = service.buildWmsUrl(baseUrl, layerName);
      
      expect(url).toContain('existing=param');
      expect(url).toContain('layers=test-layer');
    });

    it('should override existing parameters with new ones', () => {
      const baseUrl = 'https://example.com/wms?version=1.3.0';
      const layerName = 'test-layer';
      
      const url = service.buildWmsUrl(baseUrl, layerName);
      
      // La nueva versión debería sobrescribir la anterior
      expect(url).toContain('version=1.1.0');
    });
  });
});

