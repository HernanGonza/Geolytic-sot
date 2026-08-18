import { TestBed } from '@angular/core/testing';
import { MapCoreService } from './map-core.service';
import { Map, StyleSpecification } from 'maplibre-gl';

describe('MapCoreService', () => {
  let service: MapCoreService;
  let mockMap: jasmine.SpyObj<Map>;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MapCoreService);

    // Crear un mock del mapa MapLibre
    mockMap = jasmine.createSpyObj('Map', [
      'getStyle',
      'setStyle',
      'getLayer',
      'getSource'
    ]);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('isMapReady', () => {
    it('should return false when map is not set', () => {
      expect(service.isMapReady).toBe(false);
    });

    it('should return true when map is set', () => {
      service.setMap(mockMap as any);
      expect(service.isMapReady).toBe(true);
    });
  });

  describe('setMap', () => {
    it('should set the map instance', () => {
      service.setMap(mockMap as any);
      expect(service.isMapReady).toBe(true);
    });
  });

  describe('getMap', () => {
    it('should throw error when map is not ready', () => {
      expect(() => service.getMap()).toThrowError('El Mapa no está listo para obtenerlo');
    });

    it('should return map instance when map is ready', () => {
      service.setMap(mockMap as any);
      const map = service.getMap();
      expect(map).toBe(mockMap);
    });
  });

  describe('setLeyendas and getLeyendas', () => {
    it('should set and get leyendas', () => {
      const leyendas = { red: 'capa1', blue: 'capa2' };
      service.setLeyendas(leyendas);
      expect(service.getLeyendas()).toEqual(leyendas);
    });

    it('should return undefined when leyendas are not set', () => {
      expect(service.getLeyendas()).toBeUndefined();
    });
  });

  describe('setStyle', () => {
    beforeEach(() => {
      service.setMap(mockMap as any);
    });

    it('should throw error when map is not ready', async () => {
      const newService = new MapCoreService();
      const style: StyleSpecification = {
        version: 8,
        sources: {},
        layers: []
      };

      await expectAsync(newService.setStyle(style)).toBeRejectedWithError('El Mapa no está listo');
    });

    it('should set style when style is StyleSpecification object', async () => {
      const style: StyleSpecification = {
        version: 8,
        sources: {
          'test-source': {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] }
          }
        },
        layers: []
      };

      await service.setStyle(style);

      expect(mockMap.setStyle).toHaveBeenCalledWith(style, { diff: false, validate: true });
    });

    it('should load and set style when style is URL string', async () => {
      const styleUrl = 'https://demotiles.maplibre.org/style.json';
      const mockStyle: StyleSpecification = {
        version: 8,
        sources: {},
        layers: []
      };

      // Mock fetch
      spyOn(window, 'fetch').and.returnValue(
        Promise.resolve({
          json: () => Promise.resolve(mockStyle)
        } as Response)
      );

      // Mock getStyle para preservar capas
      mockMap.getStyle.and.returnValue({
        layers: [],
        sources: {}
      } as any);

      await service.setStyle(styleUrl);

      expect(window.fetch).toHaveBeenCalledWith(styleUrl);
      expect(mockMap.setStyle).toHaveBeenCalled();
    });

    it('should preserve existing layers when loading from URL', async () => {
      const styleUrl = 'https://demotiles.maplibre.org/style.json';
      const mockStyle: StyleSpecification = {
        version: 8,
        sources: {
          'base-source': { type: 'vector', tiles: [] }
        },
        layers: []
      };

      const existingStyle = {
        layers: [
          { id: 'custom-layer', source: 'custom-source', type: 'line' }
        ],
        sources: {
          'custom-source': { type: 'geojson', data: {} }
        }
      };

      spyOn(window, 'fetch').and.returnValue(
        Promise.resolve({
          json: () => Promise.resolve(mockStyle)
        } as Response)
      );

      mockMap.getStyle.and.returnValue(existingStyle as any);

      await service.setStyle(styleUrl);

      expect(mockMap.setStyle).toHaveBeenCalled();
      const callArgs = mockMap.setStyle.calls.mostRecent().args[0] as StyleSpecification;
      expect(callArgs.sources['custom-source']).toBeDefined();
    });

    it('should handle fetch error when loading from URL', async () => {
      const styleUrl = 'https://invalid-url.com/style.json';

      spyOn(window, 'fetch').and.returnValue(
        Promise.reject(new Error('Network error'))
      );

      await expectAsync(service.setStyle(styleUrl)).toBeRejected();
    });
  });

  describe('setStyle2', () => {
    beforeEach(() => {
      service.setMap(mockMap as any);
    });

    it('should throw error when map is not ready', () => {
      const newService = new MapCoreService();
      expect(() => newService.setStyle2('tiles-url', 'xyz')).toThrowError('El Mapa no está listo');
    });

    it('should update raster source when style is Terceros', () => {
      const tiles = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
      const scheme = 'xyz';

      const tercerosStyle: StyleSpecification = {
        version: 8,
        name: 'Terceros',
        sources: {
          raster: {
            type: 'raster',
            tiles: ['old-tiles'],
            scheme: 'tms'
          }
        },
        layers: []
      };

      mockMap.getStyle.and.returnValue(tercerosStyle as any);

      service.setStyle2(tiles, scheme);

      expect(mockMap.setStyle).toHaveBeenCalled();
      const callArgs = mockMap.setStyle.calls.mostRecent().args[0] as StyleSpecification;
      const rasterSource = callArgs.sources['raster'] as any;
      expect(rasterSource.tiles).toEqual([tiles]);
      expect(rasterSource.scheme).toBe(scheme);
    });

    it('should not modify style when style is not Terceros', () => {
      const tiles = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
      const scheme = 'xyz';

      const otherStyle: StyleSpecification = {
        version: 8,
        name: 'Other',
        sources: {},
        layers: []
      };

      mockMap.getStyle.and.returnValue(otherStyle as any);

      service.setStyle2(tiles, scheme);

      // Cuando el estilo no es 'Terceros', el código actual solo tiene un TODO
      // y no modifica el estilo, solo lo establece tal cual está
      expect(mockMap.setStyle).toHaveBeenCalled();
      const callArgs = mockMap.setStyle.calls.mostRecent().args[0] as StyleSpecification;
      // El estilo se mantiene igual (no se crea uno nuevo)
      expect(callArgs.name).toBe('Other');
    });
  });
});

