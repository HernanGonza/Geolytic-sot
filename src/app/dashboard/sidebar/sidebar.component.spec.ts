import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SidebarComponent } from './sidebar.component';
import { MapslibreComponent } from '../mapslibre/mapslibre.component';
import { WmsService } from '../../shared/services/wms.service';
import { StorageService } from '../../core/services/storage.service';
import { FormBuilder } from '@angular/forms';

describe('SidebarComponent', () => {
  let component: SidebarComponent;
  let fixture: ComponentFixture<SidebarComponent>;
  let routerSpy: jasmine.SpyObj<Router>;
  let mapslibreSpy: jasmine.SpyObj<MapslibreComponent>;
  let wmsServiceSpy: jasmine.SpyObj<WmsService>;
  let storageServiceSpy: jasmine.SpyObj<StorageService>;
  let fb: FormBuilder;

  beforeEach(async () => {
    const router = jasmine.createSpyObj('Router', ['navigate']);
    const mapslibre = jasmine.createSpyObj('MapslibreComponent', ['changeStyle']);
    const wmsSpy = jasmine.createSpyObj('WmsService', ['createWmsForm']);
    const storageSpy = jasmine.createSpyObj('StorageService', ['getUsuario', 'getRol']);

    await TestBed.configureTestingModule({
      declarations: [SidebarComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: Router, useValue: router },
        { provide: MapslibreComponent, useValue: mapslibre },
        { provide: WmsService, useValue: wmsSpy },
        { provide: StorageService, useValue: storageSpy },
        FormBuilder
      ]
    }).compileComponents();

    // Get FormBuilder before creating component
    fb = TestBed.inject(FormBuilder);
    
    // Mock createWmsForm BEFORE creating component (since it's called in constructor)
    const mockForm = fb.group({
      nombreWMS: [''],
      URLWMS: [''],
      capaWMS: ['']
    });
    wmsSpy.createWmsForm.and.returnValue(mockForm);

    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    mapslibreSpy = TestBed.inject(MapslibreComponent) as jasmine.SpyObj<MapslibreComponent>;
    wmsServiceSpy = TestBed.inject(WmsService) as jasmine.SpyObj<WmsService>;
    storageServiceSpy = TestBed.inject(StorageService) as jasmine.SpyObj<StorageService>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
    it('should load user data from StorageService', () => {
      storageServiceSpy.getUsuario.and.returnValue('Test User');
      storageServiceSpy.getRol.and.returnValue('1');

      component.ngOnInit();

      expect(storageServiceSpy.getUsuario).toHaveBeenCalled();
      expect(storageServiceSpy.getRol).toHaveBeenCalled();
      expect(component.nombre_usuario).toBe('Test User');
      expect(component.rol).toBe('1');
    });

    it('should call initializeMenuItems on init', () => {
      storageServiceSpy.getRol.and.returnValue('1');
      spyOn(component, 'initializeMenuItems');

      component.ngOnInit();

      expect(component.initializeMenuItems).toHaveBeenCalled();
    });
  });

  describe('initializeMenuItems', () => {
    it('should initialize menu items with correct structure', () => {
      component.rol = '1';
      component.initializeMenuItems();

      expect(component.menuItems.length).toBeGreaterThan(0);
      expect(component.menuItems[0].name).toBe('Visualizador');
      expect(component.menuItems[0].route).toBe('dashboard/visualizador');
      expect(component.menuItems[0].icon).toBe('fas fa-map');
    });

    it('should show Usuarios menu item for role 1', () => {
      component.rol = '1';
      component.initializeMenuItems();

      const usuariosItem = component.menuItems.find(item => item.name === 'Usuarios');
      expect(usuariosItem).toBeDefined();
      expect(usuariosItem?.show).toBe(true);
    });

    it('should show Usuarios menu item for role 2', () => {
      component.rol = '2';
      component.initializeMenuItems();

      const usuariosItem = component.menuItems.find(item => item.name === 'Usuarios');
      expect(usuariosItem).toBeDefined();
      expect(usuariosItem?.show).toBe(true);
    });

    it('should not show Usuarios menu item for role 3', () => {
      component.rol = '3';
      component.initializeMenuItems();

      const usuariosItem = component.menuItems.find(item => item.name === 'Usuarios');
      expect(usuariosItem).toBeDefined();
      expect(usuariosItem?.show).toBe(false);
    });

    it('should show Roles menu item for role 1', () => {
      component.rol = '1';
      component.initializeMenuItems();

      const rolesItem = component.menuItems.find(item => item.name === 'Roles');
      expect(rolesItem).toBeDefined();
      expect(rolesItem?.show).toBe(true);
    });

    it('should show Capas menu item for role 1', () => {
      component.rol = '1';
      component.initializeMenuItems();

      const capasItem = component.menuItems.find(item => item.name === 'Capas');
      expect(capasItem).toBeDefined();
      expect(capasItem?.show).toBe(true);
    });

    it('should show Capas menu item for role 9', () => {
      component.rol = '9';
      component.initializeMenuItems();

      const capasItem = component.menuItems.find(item => item.name === 'Capas');
      expect(capasItem).toBeDefined();
      expect(capasItem?.show).toBe(true);
    });

    it('should not show Capas menu item for role 3', () => {
      component.rol = '3';
      component.initializeMenuItems();

      const capasItem = component.menuItems.find(item => item.name === 'Capas');
      expect(capasItem).toBeDefined();
      expect(capasItem?.show).toBe(false);
    });
  });

  describe('mostrarParametrosWMS', () => {
    it('should toggle visible from false to true', () => {
      component.visible = false;
      component.mostrarParametrosWMS();
      expect(component.visible).toBe(true);
    });

    it('should toggle visible from true to false', () => {
      component.visible = true;
      component.mostrarParametrosWMS();
      expect(component.visible).toBe(false);
    });
  });

  describe('changeStyle', () => {
    it('should call MapsLibre.changeStyle with capa name', () => {
      const capaName = 'test-capa';
      component.changeStyle(capaName);
      expect(mapslibreSpy.changeStyle).toHaveBeenCalledWith(capaName);
    });
  });

  describe('quitarCapa', () => {
    it('should remove capa from listacapa', () => {
      component.listacapa = [
        { id: 1, nombre: 'capa1', color: '#123', visible: true, descripcion: 'test', transparencia: 1, tipo: 'circle' },
        { id: 2, nombre: 'capa2', color: '#456', visible: true, descripcion: 'test', transparencia: 1, tipo: 'circle' }
      ];

      const capaToRemove = component.listacapa[0];
      component.quitarCapa(capaToRemove);

      expect(component.listacapa.length).toBe(1);
      expect(component.listacapa[0].id).toBe(2);
    });

    it('should not remove capa if not found', () => {
      component.listacapa = [
        { id: 1, nombre: 'capa1', color: '#123', visible: true, descripcion: 'test', transparencia: 1, tipo: 'circle' }
      ];

      const capaToRemove = { id: 999, nombre: 'notfound', color: '#123', visible: true, descripcion: 'test', transparencia: 1, tipo: 'circle' };
      component.quitarCapa(capaToRemove);

      expect(component.listacapa.length).toBe(1);
    });
  });

  describe('form_WMS', () => {
    it('should create WMS form using WmsService', () => {
      expect(component.form_WMS).toBeDefined();
      expect(wmsServiceSpy.createWmsForm).toHaveBeenCalled();
    });
  });
});

