import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DomainService } from '../../shared/services/domain.service';
import { MapCoreService } from '../../core/services/map-core.service';
import { LayerService } from '../../features/map/services/layer.service';
import { WmsService } from '../../shared/services/wms.service';
import { StorageService } from '../../core/services/storage.service';
import { MapInitializationService } from '../../shared/services/map-initialization.service';
import { ErrorHandlerService } from '../../shared/services/error-handler.service';
import { PopupService } from '../../features/map/services/popup.service';
import { FormValidationUtil } from '../../shared/utils/form-validation.util';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Modal } from 'bootstrap';
import Swal from 'sweetalert2';
import * as turf from '@turf/turf';
import { trigger, transition, style, animate } from '@angular/animations';
import { ActivatedRoute, Router } from '@angular/router';

import {
  StyleSpecification,
  Map as MapLibreMap
} from 'maplibre-gl';

import { Capa } from '../../shared/models/capa.model';
import { AtributosCapaResponse } from '../../shared/models/atributos-capa-response.model';
import { ConsoleService } from '@ng-select/ng-select/lib/console.service';
import { FilterBuilder, Filtro, Atributo, TipoAtributo } from '../../shared/utils/filter-builder.util';
import { AnyLayerSnapshot, SnapshotUtil } from '../../shared/utils/snapshot.util';
import { SnapshotService } from '../../features/snapshot/services/snapshot.service';
import { SnapshotControlsService } from '../../features/snapshot/services/snapshot-controls.service';
import { GeometryTypeConverter } from '../../shared/utils/geometry-type-converter.util';
import { SnapshotApiService } from '../../features/snapshot/services/snapshot-api.service';
import { PublicMapGetResponse } from '../../shared/models/public-map-snapshot.model';
import { firstValueFrom } from 'rxjs';

declare var bootstrap: any;

@Component({
  selector: 'app-visualizador',
  templateUrl: './visualizador.component.html',
  styleUrls: ['./visualizador.component.css'],
  animations: [
    trigger('filterAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0, transform: 'translateX(-20px)' }))
      ])
    ])
  ]
})
export class VisualizadorComponent implements OnInit, AfterViewInit {
  @ViewChild('distanciaTotal') distanciaTotalRef!: ElementRef;

  nodos: any
  contadorFiltrado: number = 1;
  leyendas: any;
  layerId = 'OSM';
  style: string | StyleSpecification = 'https://demotiles.maplibre.org/style.json';
  targets: any;
  form_WMS: FormGroup;
  rol: string | null = null;
  snapshotMode: boolean = false;
  snapshot?: AnyLayerSnapshot;
  publicMapSnapshot?: PublicMapGetResponse;

  @ViewChild('DetalleModal') detalleModal!: ElementRef;
  geojsonData = {
    "type": "FeatureCollection",
    "features": [
      {
        "type": "Feature",
        "properties": {
          "id": 11,
          "tipo": "DISTRIBUCION",
          "diametro": 32,
          "material": "MANGUERA PEAD",
          "fecha": "2024-04-23",
          "profundida": 1,
          "longitud": 287.85,
          "comentario": null,
          "d interno": 32,
          "texto": null,
          "elevacion": null,
          "d int": null,
          "layer": "C_BOMBA IMAS SAN ALBERTO"
        },
        "geometry": {
          "type": "LineString",
          "coordinates": [[-55.002081309, -26.837112237], [-55.001861106, -26.834521849]]
        }
      }
    ]
  };
  featuresArray: any[] = [];
  constructor(
    private domainService: DomainService,
    private mapCoreService: MapCoreService,
    private layerService: LayerService,
    private wmsService: WmsService,
    private storageService: StorageService,
    private mapInitService: MapInitializationService,
    private errorHandler: ErrorHandlerService,
    private popupService: PopupService,
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private snapshotService: SnapshotService,
    private snapshotControlsService: SnapshotControlsService,
    private snapshotApi: SnapshotApiService,
  ) {
    (window as any).handleSourceClick = this.handleSourceClick.bind(this);
    this.form_WMS = this.wmsService.createWmsForm(this.fb);
  }
  atributosFinales: Atributo[] = [];
  capaUtilizada: AtributosCapaResponse | undefined;

  filtros: Filtro[] = [];
  aplicandoFiltros: boolean = false;
  resultadosEstimados: number | null = null;

  private beforeUnloadHandler?: () => void;

  mostrarAtributos(datos: AtributosCapaResponse) {
  this.atributosFinales = Array.isArray(datos?.atributos)
    ? datos.atributos.filter((attr) => attr && attr.nombre)
    : [];
  this.capaUtilizada = datos;
  // Filtros temporales: no se persisten. Al abrir el modal arrancamos limpio.
  this.filtros = [];
}

agregarFiltro() {
  this.filtros.push({
    atributo: null,
    operador: '=',
    valor: null,
    valor2: null,
  });
}

eliminarFiltro(index: number) {
  this.filtros.splice(index, 1);
}

duplicarFiltro(index: number) {
  const filtroOriginal = this.filtros[index];
  const filtroCopia = {
    atributo: filtroOriginal.atributo,
    operador: filtroOriginal.operador,
    valor: filtroOriginal.valor,
    valor2: filtroOriginal.valor2
  };
  this.filtros.splice(index + 1, 0, filtroCopia);
  this.errorHandler.showSuccessToast('Filtro duplicado', 'Filtro duplicado');
}

limpiarTodosFiltros() {
  Swal.fire({
    title: '¿Limpiar todos los filtros?',
    text: 'Se eliminarán todos los filtros configurados',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Sí, limpiar',
    cancelButtonText: 'Cancelar'
  }).then((result) => {
    if (result.isConfirmed) {
      this.filtros = [];
      this.errorHandler.showSuccessToast('Filtros limpiados', 'Filtros limpiados');
    }
  });
}

onAtributoChange(index: number) {
  this.filtros[index].valor = null;
  this.filtros[index].valor2 = null;
}

getTipoUI(rawTipo?: string): TipoAtributo {
  return FilterBuilder.getTipoUI(rawTipo);
}

getIconoTipoUI(rawTipo?: string): string {
  return FilterBuilder.getIconoTipoUI(rawTipo);
}

getNombreTipoUI(rawTipo?: string): string {
  return FilterBuilder.getNombreTipoUI(rawTipo);
}

// Filtros no se persisten (por memoria). Estos métodos quedan como no-op por compatibilidad.
guardarFiltrosDeCapaActual() {}

cargarFiltrosDeCapaActual() {
  this.filtros = [];
}

obtenerFiltrosPorCapa(): any {
  return {};
}

get filtrosIncompletos(): boolean {
  if (!Array.isArray(this.filtros) || this.filtros.length === 0) return true;
  return this.filtros.some((f: any) => {
    if (!f || !f.atributo || !f.atributo.nombre) return true;
    const tipo = f.atributo.tipo;
    if (tipo === 'date') {
      return !(f.valor && f.valor2);
    }
    const v = f.valor;
    if (v === null || v === undefined) return true;
    if (typeof v === 'string' && v.trim() === '') return true;
    return false;
  });
}

enviarFiltros() {
  this.aplicandoFiltros = true;

  if (!this.capaUtilizada) {
    console.error('No hay capa utilizada disponible');
    this.aplicandoFiltros = false;
    return;
  }

  const tipoGeometriaRaw = this.capaUtilizada.type || this.capaUtilizada['type'];
  const tipoGeometria = GeometryTypeConverter.normalizeToUi(tipoGeometriaRaw);

  const nombreCapa = this.capaUtilizada.nombre || this.capaUtilizada.capa;
  if (!nombreCapa) {
    console.error('No se pudo determinar el nombre de la capa');
    this.aplicandoFiltros = false;
    return;
  }

  let nombreCapaFiltrada = FilterBuilder.buildFilterName(
    nombreCapa,
    this.filtros
  );

  try {
    const lista = this.layerService.getListaCapas?.() || [];
    if (lista.some((c: any) => c?.nombre === nombreCapaFiltrada)) {
      nombreCapaFiltrada = FilterBuilder.buildFilterName(
        nombreCapa,
        this.filtros,
        this.contadorFiltrado
      );
    }
  } catch {}

  const atributosPopup = Array.isArray(this.atributosFinales)
    ? this.atributosFinales.map((a) => a?.nombre).filter((n): n is string => !!n && n !== 'geom')
    : [];

  const result = this.layerService.createFilteredLayerFromCache({
    sourceLayerName: nombreCapa,
    filteredLayerName: nombreCapaFiltrada,
    filtros: this.filtros,
    geometryType: String(tipoGeometriaRaw || 'MULTILINESTRING'),
    atributos: atributosPopup
  });

  if (!result.ok) {
    this.aplicandoFiltros = false;
    this.errorHandler.showErrorToast(result.reason || 'No se pudieron aplicar los filtros.', 'Filtros');
    return;
  }

  if ((result.filteredCount || 0) === 0) {
    this.aplicandoFiltros = false;
    Swal.fire({
      icon: 'info',
      title: 'Sin resultados',
      text: `No se encontraron registros que coincidan con los filtros aplicados para la capa "${nombreCapa}".`
    });
    return;
  }

  // Registrar en lista de capas (UI) - filtradas son temporales
  this.layerService.agregaListaCapa({
    id: 999,
    nombre: nombreCapaFiltrada,
    color: '#123456',
    visible: true,
    descripcion: nombreCapaFiltrada,
    transparencia: 0.75,
    tipo: tipoGeometria,
    isFiltered: true
  });
  this.contadorFiltrado++;

  this.aplicandoFiltros = false;
  
  const modalElement = document.getElementById('modalFiltros');
  if (modalElement) {
    const modal = Modal.getInstance(modalElement);
    if (modal) {
      modal.hide();
    }
  }
  
  this.errorHandler.showSuccessToast(
    `Se creó la capa "${nombreCapaFiltrada}" con ${this.filtros.length} filtro(s)`,
    'Filtros aplicados'
  );
}


  handleSourceClick(value:any) {
    const modalElement = document.getElementById('DetalleModal');
    this.getSource(value);
  }

  ngAfterViewInit() {
  }

  async ngOnInit(){
    this.rol = this.storageService.getRol();

    // Filtros y capas NO se persisten entre recargas: limpiar cualquier resto anterior.
    try {
      this.storageService.removeFiltrosPorCapa();
    } catch {}

    // Limpiar capas/cache al recargar o cerrar pestaña.
    this.beforeUnloadHandler = () => {
      try { this.layerService.clearAllLayersAndCache(); } catch {}
      try { this.storageService.removeFiltrosPorCapa(); } catch {}
    };
    window.addEventListener('beforeunload', this.beforeUnloadHandler);

    // Si viene un token público en la URL, habilitar modo solo-lectura (1 solo GET público al backend).
    const publicToken = this.route.snapshot.queryParams['publicToken'];
    if (publicToken) {
      try {
        const res = await firstValueFrom(this.snapshotApi.getPublicMapSnapshot(String(publicToken)));
        this.publicMapSnapshot = res;
        this.snapshotMode = true;
      } catch (e: any) {
        this.snapshotMode = false;
        this.publicMapSnapshot = undefined;
        this.errorHandler.showErrorToast('No se pudo cargar el snapshot público desde el servidor.', 'Snapshot');
      }
    }

    // Legacy: snapshot inline en la URL (v1/v2). Mantener por compatibilidad.
    const encodedSnapshot = this.route.snapshot.queryParams['snapshot'];
    if (encodedSnapshot) {
      try {
        const decoded = SnapshotUtil.decode(String(encodedSnapshot));
        this.snapshot = decoded;
        this.snapshotMode = true;

        // Ajustar basemap antes de inicializar el mapa
        const baseMapId = (decoded as any).baseMapId;
        if (baseMapId) this.layerId = baseMapId;
      } catch (e: any) {
        this.snapshotMode = false;
        this.snapshot = undefined;
        this.errorHandler.showErrorToast('El enlace de snapshot es inválido o está corrupto.', 'Snapshot inválido');
      }
    }

    await this.getVisualizador();
  }

  ngOnDestroy(): void {
    // Limpieza total por memoria: al salir del visualizador se pierde todo.
    try { this.layerService.clearAllLayersAndCache(); } catch {}
    try { this.storageService.removeFiltrosPorCapa(); } catch {}
    if (this.beforeUnloadHandler) {
      window.removeEventListener('beforeunload', this.beforeUnloadHandler);
    }
  }

  exitSnapshot(): void {
    // Salir del modo snapshot redirigiendo a la página principal (login)
    window.location.href = '/';
  }

  changeStyle(layerId: string) {
    this.layerId = layerId;
    this.mapInitService.changeStyle(layerId).then(() => {
      const tilesConfig = this.mapInitService.getTilesConfig(layerId);
      if (tilesConfig || layerId === 'streets') {
        this.style = layerId === 'streets' 
          ? 'https://demotiles.maplibre.org/style.json'
          : this.mapInitService.getInitialStyle(layerId);
      }
    });
  }

  async agregarCapa(nombrecapa: string, URL: string, layer: string) {
    await this.wmsService.addWmsLayerToMap(
      nombrecapa,
      URL,
      layer,
      this.targets,
      this.form_WMS,
      false
    );
  }

  async pasaCapaWMS() {
    if (!FormValidationUtil.validateAndMarkTouched(this.form_WMS)) {
      return;
    }

    try {
      await this.agregarCapa(
        this.form_WMS.value.nombreWMS,
        this.form_WMS.value.URLWMS,
        this.form_WMS.value.capaWMS
      );

      const modalElement = document.getElementById('WMSModal');
      if (modalElement) {
        const modal = Modal.getInstance(modalElement);
        if (modal) {
          modal.hide();
        } else {
          const bsModal = new Modal(modalElement);
          bsModal.hide();
        }
      }

      this.form_WMS.reset();
    } catch (error) {
      console.error('Error al procesar capa WMS:', error);
    }
  }

  async getSource(source) {
    this.domainService.getSource(source).subscribe((res: any) => {
      this.layerService.agregaCapaCORTE(res[0].row_to_json, source);
      this.layerService.agregaListaCapa({
        id: source,
        nombre: 'Corte'+source,
        color: '#123456',
        visible: true,
        descripcion: 'Corte'+source,
        transparencia: 0.75,
        tipo: 'line'
      } );
    })
  }

async getVisualizador() {
    this.domainService.getNodos().subscribe((res: any) => {
      this.targets = {};

      const initialStyle = this.mapInitService.getInitialStyle(this.layerId);
      this.style = initialStyle;

      const map = this.mapInitService.initializeMap({
        containerId: 'div-map',
        initialStyle: initialStyle,
        center: [-53.67774734, -26.60424243],
        zoom: 7.5,
        layerId: this.layerId,
        showMeasures: true,
        showExport: true,
        showCustomControls: !this.snapshotMode,
        legendTargets: this.targets,
        onMapLoad: (map: MapLibreMap) => {
          if (this.layerId !== 'OSM' && this.layerId !== 'streets') {
            this.changeStyle(this.layerId);
          }
          if (!this.snapshotMode) {
            this.mapInitService.setupLayersToggleButton(map);
          }

          // Si estamos en modo snapshot público, cargar todas las capas desde data del backend (sin llamadas extra).
          if (this.snapshotMode && this.publicMapSnapshot) {
            try {
              const uiLayers = this.snapshotService.loadPublicMapSnapshot(this.publicMapSnapshot, map);
              this.snapshotControlsService.addExitControl(map, () => this.exitSnapshot());
              this.snapshotControlsService.addLayersControl(map, uiLayers);
              this.snapshotControlsService.addBrandingControl(map);
            } catch (e) {
              this.errorHandler.showErrorToast('No se pudo cargar el snapshot.', 'Error');
            }
            return;
          }

          // Legacy snapshot inline
          if (this.snapshotMode && this.snapshot) {
            try {
              this.snapshotControlsService.addExitControl(map, () => this.exitSnapshot());
              this.snapshotService.applySnapshotView(this.snapshot, map);
              const uiLayers = this.snapshotService.loadSnapshotLayers(this.snapshot, map);
              this.snapshotControlsService.addLayersControl(map, uiLayers);
              this.snapshotControlsService.addBrandingControl(map);
            } catch (e) {
              this.errorHandler.showErrorToast('No se pudo cargar el snapshot.', 'Error');
            }
          }
        }
      });
    });
  }

  generateSnapshotLink(): void {
    this.snapshotService.generateSnapshotLink(this.layerId);
  }
}


