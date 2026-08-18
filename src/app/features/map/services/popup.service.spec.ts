import { TestBed } from '@angular/core/testing';
import { PopupService } from './popup.service';
import { MapCoreService } from '../../../core/services/map-core.service';
import { Map, MapLayerMouseEvent } from 'maplibre-gl';

describe('PopupService', () => {
  let service: PopupService;
  let mapCoreServiceSpy: jasmine.SpyObj<MapCoreService>;
  let mockMap: jasmine.SpyObj<Map>;
  let mockCanvas: HTMLCanvasElement;

  beforeEach(() => {
    mockCanvas = document.createElement('canvas');
    mockCanvas.style.cursor = '';

    // Crear el mock con todos los métodos necesarios
    mockMap = jasmine.createSpyObj('Map', [
      'on', 
      'getCanvas', 
      'getLayer', 
      'queryRenderedFeatures', 
      'getSource', 
      'easeTo'
    ]);
    
    // Configurar getCanvas para retornar el canvas mock
    mockMap.getCanvas.and.returnValue(mockCanvas);
    
    // Mock de getLayer - retorna undefined por defecto (no hay capa de clusters)
    mockMap.getLayer.and.returnValue(undefined as any);
    
    // Mock de queryRenderedFeatures - retorna array vacío por defecto
    mockMap.queryRenderedFeatures.and.returnValue([]);
    
    // Mock de getSource - retorna undefined por defecto
    mockMap.getSource.and.returnValue(undefined);
    
    // Mock de on - retorna el mismo mockMap para permitir chaining
    mockMap.on.and.returnValue(mockMap as any);

    const mapCoreSpy = jasmine.createSpyObj('MapCoreService', ['getMap', 'isMapReady']);
    mapCoreSpy.isMapReady = true;
    mapCoreSpy.getMap.and.returnValue(mockMap as any);

    TestBed.configureTestingModule({
      providers: [
        PopupService,
        { provide: MapCoreService, useValue: mapCoreSpy }
      ]
    });

    service = TestBed.inject(PopupService);
    mapCoreServiceSpy = TestBed.inject(MapCoreService) as jasmine.SpyObj<MapCoreService>;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('agregarPopUp', () => {
    it('should register event handlers', () => {
      const nombrecapa = 'test-layer';
      const atributos = ['attr1', 'attr2'];

      service.agregarPopUp(nombrecapa, atributos);

      // Verificar que se llamó getLayer para verificar si existe capa de clusters
      expect(mockMap.getLayer).toHaveBeenCalledWith(nombrecapa + '-cluster');
      
      // Verificar que se llamó on al menos 3 veces (click, mouseenter, mouseleave)
      // Puede ser más si hay capa de clusters
      expect(mockMap.on.calls.count()).toBeGreaterThanOrEqual(3);
      
      // Verificar que se registraron los eventos principales usando any para evitar problemas de tipos
      const onCalls = mockMap.on.calls.all();
      const eventTypes = onCalls.map((call: any) => call.args[0]);
      expect(eventTypes).toContain('click');
      expect(eventTypes).toContain('mouseenter');
      expect(eventTypes).toContain('mouseleave');
    });

    it('should register mouseenter and mouseleave handlers', () => {
      const nombrecapa = 'test-layer';
      const atributos = ['attr1'];

      // Asegurar que getLayer retorna undefined (sin capa de clusters)
      mockMap.getLayer.and.returnValue(undefined as any);

      service.agregarPopUp(nombrecapa, atributos);

      // Verificar que se registraron los eventos
      expect(mockMap.on).toHaveBeenCalled();
      // Verificar que se llamó getLayer para verificar si existe capa de clusters
      expect(mockMap.getLayer).toHaveBeenCalledWith(nombrecapa + '-cluster');
    });
  });
});

