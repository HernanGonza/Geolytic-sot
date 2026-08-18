import { TestBed } from '@angular/core/testing';
import { StyleService } from './style.service';
import { MapCoreService } from '../../../core/services/map-core.service';
import { MapUtilsService } from '../../../shared/services/map-utils.service';
import { LayerService } from './layer.service';
import { Map } from 'maplibre-gl';

describe('StyleService', () => {
  let service: StyleService;
  let mapCoreServiceSpy: jasmine.SpyObj<MapCoreService>;
  let mapUtilsServiceSpy: jasmine.SpyObj<MapUtilsService>;
  let layerServiceSpy: jasmine.SpyObj<LayerService>;
  let mockMap: jasmine.SpyObj<Map>;

  beforeEach(() => {
    mockMap = jasmine.createSpyObj('Map', [
      'getLayer',
      'setPaintProperty',
      'getPaintProperty',
      'addLayer'
    ]);

    const mapCoreSpy = jasmine.createSpyObj('MapCoreService', ['getMap', 'isMapReady']);
    mapCoreSpy.isMapReady = true;
    mapCoreSpy.getMap.and.returnValue(mockMap as any);

    const mapUtilsSpy = jasmine.createSpyObj('MapUtilsService', ['getDashArray', 'buildColorExpression']);
    mapUtilsSpy.getDashArray.and.returnValue([5, 3]);
    mapUtilsSpy.buildColorExpression.and.returnValue(['match', ['get', 'attr'], 'val1', '#FF0000', '#808080']);

    const layerSpy = jasmine.createSpyObj('LayerService', ['getListaCapas']);
    layerSpy.getListaCapas.and.returnValue([]);

    TestBed.configureTestingModule({
      providers: [
        StyleService,
        { provide: MapCoreService, useValue: mapCoreSpy },
        { provide: MapUtilsService, useValue: mapUtilsSpy },
        { provide: LayerService, useValue: layerSpy }
      ]
    });

    service = TestBed.inject(StyleService);
    mapCoreServiceSpy = TestBed.inject(MapCoreService) as jasmine.SpyObj<MapCoreService>;
    mapUtilsServiceSpy = TestBed.inject(MapUtilsService) as jasmine.SpyObj<MapUtilsService>;
    layerServiceSpy = TestBed.inject(LayerService) as jasmine.SpyObj<LayerService>;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getPlantillaEstilo', () => {
    it('should return default template when name is invalid', () => {
      const template = service.getPlantillaEstilo('invalid');
      expect(template).toBeDefined();
      expect(template.lineWidth).toBe(3);
    });

    it('should return correct template for valid names', () => {
      const bold = service.getPlantillaEstilo('bold');
      expect(bold.lineWidth).toBe(6);
      expect(bold.fillOpacity).toBe(0.8);

      const subtle = service.getPlantillaEstilo('subtle');
      expect(subtle.lineWidth).toBe(2);
      expect(subtle.fillOpacity).toBe(0.3);

      const vibrant = service.getPlantillaEstilo('vibrant');
      expect(vibrant.lineWidth).toBe(5);
      expect(vibrant.fillOpacity).toBe(0.9);
    });
  });

  describe('cambiarTransparencia', () => {
    it('should change opacity for existing layer', (done) => {
      const mockLayer = { type: 'fill' };
      mockMap.getLayer.and.returnValue(mockLayer as any);

      service.cambiarTransparencia('capa1', '0.5');

      setTimeout(() => {
        expect(mockMap.setPaintProperty).toHaveBeenCalled();
        done();
      }, 100);
    });

    it('should handle missing layer gracefully', () => {
      mockMap.getLayer.and.returnValue(undefined as any);
      spyOn(console, 'warn');

      service.cambiarTransparencia('nonexistent', '0.5');

      expect(console.warn).toHaveBeenCalled();
      expect(mockMap.setPaintProperty).not.toHaveBeenCalled();
    });

    it('should sync outline opacity for fill layers', (done) => {
      const mockLayer = { type: 'fill' };
      const mockOutlineLayer = { type: 'line' };
      mockMap.getLayer.and.callFake((id: string) => {
        if (id === 'capa1') return mockLayer as any;
        if (id === 'capa1-outline') return mockOutlineLayer as any;
        return null;
      });

      service.cambiarTransparencia('capa1', '0.7');

      setTimeout(() => {
        expect(mockMap.setPaintProperty).toHaveBeenCalled();
        done();
      }, 100);
    });
  });

  describe('cambiarColor', () => {
    it('should change color for existing layer', (done) => {
      const mockLayer = { type: 'line' };
      mockMap.getLayer.and.returnValue(mockLayer as any);

      service.cambiarColor('capa1', '#FF0000', 'line');

      setTimeout(() => {
        expect(mockMap.setPaintProperty).toHaveBeenCalled();
        done();
      }, 100);
    });

    it('should handle error gracefully', () => {
      mockMap.getLayer.and.throwError('Map error');
      spyOn(console, 'error');

      service.cambiarColor('capa1', '#FF0000', 'line');

      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('cambiarTipoLinea', () => {
    it('should set dasharray for dashed line', () => {
      const mockLayer = { type: 'line' };
      mockMap.getLayer.and.returnValue(mockLayer as any);
      mapUtilsServiceSpy.getDashArray.and.returnValue([5, 3]);

      service.cambiarTipoLinea('capa1', 'dashed');

      expect(mapUtilsServiceSpy.getDashArray).toHaveBeenCalledWith('dashed');
      expect(mockMap.setPaintProperty).toHaveBeenCalledWith('capa1', 'line-dasharray', [5, 3]);
    });

    it('should remove dasharray for solid line', () => {
      const mockLayer = { type: 'line' };
      mockMap.getLayer.and.returnValue(mockLayer as any);

      service.cambiarTipoLinea('capa1', 'solid');

      expect(mockMap.setPaintProperty).toHaveBeenCalledWith('capa1', 'line-dasharray', undefined);
    });

    it('should not change non-line layers', () => {
      const mockLayer = { type: 'fill' };
      mockMap.getLayer.and.returnValue(mockLayer as any);

      service.cambiarTipoLinea('capa1', 'dashed');

      expect(mockMap.setPaintProperty).not.toHaveBeenCalled();
    });
  });

  describe('aplicarPlantillaEstilo', () => {
    it('should apply template to line layer', () => {
      const mockLayer = { type: 'line' };
      mockMap.getLayer.and.returnValue(mockLayer as any);
      mapUtilsServiceSpy.getDashArray.and.returnValue(undefined);

      service.aplicarPlantillaEstilo('capa1', 'bold');

      expect(mockMap.setPaintProperty).toHaveBeenCalledWith('capa1', 'line-width', 6);
    });

    it('should apply template to fill layer', () => {
      const mockLayer = { type: 'fill' };
      mockMap.getLayer.and.returnValue(mockLayer as any);

      service.aplicarPlantillaEstilo('capa1', 'bold');

      expect(mockMap.setPaintProperty).toHaveBeenCalledWith('capa1', 'fill-opacity', 0.8);
    });

    it('should apply template to circle layer', () => {
      const mockLayer = { type: 'circle' };
      mockMap.getLayer.and.returnValue(mockLayer as any);

      service.aplicarPlantillaEstilo('capa1', 'bold');

      expect(mockMap.setPaintProperty).toHaveBeenCalledWith('capa1', 'circle-radius', 8);
      expect(mockMap.setPaintProperty).toHaveBeenCalledWith('capa1', 'circle-stroke-width', 2);
    });
  });

  describe('aplicarColorPorAtributo', () => {
    it('should apply color expression to line layer', () => {
      const mockLayer = { type: 'line' };
      mockMap.getLayer.and.returnValue(mockLayer as any);
      const mapeoColores = { 'valor1': '#FF0000' };

      service.aplicarColorPorAtributo('capa1', 'atributo1', mapeoColores);

      expect(mapUtilsServiceSpy.buildColorExpression).toHaveBeenCalledWith('atributo1', mapeoColores);
      expect(mockMap.setPaintProperty).toHaveBeenCalled();
    });

    it('should create outline for fill layer when applying color by attribute', () => {
      const mockLayer = { type: 'fill', source: 'source1' };
      // Mock getLayer to return the layer for 'capa1' but null for 'capa1-outline'
      mockMap.getLayer.and.callFake((id: string) => {
        if (id === 'capa1') return mockLayer as any;
        if (id === 'capa1-outline') return null;
        return null;
      });
      mockMap.getPaintProperty.and.returnValue(1);
      const mapeoColores = { 'valor1': '#FF0000' };

      service.aplicarColorPorAtributo('capa1', 'atributo1', mapeoColores);

      expect(mockMap.addLayer).toHaveBeenCalled();
      const addLayerCall = mockMap.addLayer.calls.mostRecent();
      expect(addLayerCall.args[0].id).toBe('capa1-outline');
      expect(addLayerCall.args[0].type).toBe('line');
    });
  });

  describe('obtenerEstiloActual', () => {
    it('should return current style for line layer', () => {
      const mockLayer = { type: 'line' };
      mockMap.getLayer.and.returnValue(mockLayer as any);
      mockMap.getPaintProperty.and.returnValue(5);

      const estilo = service.obtenerEstiloActual('capa1', 'line');

      expect(estilo.lineWidth).toBe(5);
    });

    it('should return current style for fill layer', () => {
      const mockLayer = { type: 'fill' };
      const mockOutlineLayer = { type: 'line' };
      mockMap.getLayer.and.callFake((id: string) => {
        if (id === 'capa1') return mockLayer as any;
        if (id === 'capa1-outline') return mockOutlineLayer as any;
        return null;
      });
      mockMap.getPaintProperty.and.returnValue('#000000');

      const estilo = service.obtenerEstiloActual('capa1', 'fill');

      expect(estilo.borderColor).toBe('#000000');
    });

    it('should return empty object for non-existent layer', () => {
      mockMap.getLayer.and.returnValue(undefined as any);

      const estilo = service.obtenerEstiloActual('nonexistent', 'line');

      expect(estilo).toEqual({});
    });
  });
});

