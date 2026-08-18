import { AfterViewInit, Component, OnInit } from '@angular/core';
import { DomainService } from '../../shared/services/domain.service';
import { MapCoreService } from '../../core/services/map-core.service';
import { LayerService } from '../../features/map/services/layer.service';
import { WmsService } from '../../shared/services/wms.service';
import { MapInitializationService } from '../../shared/services/map-initialization.service';
import { ErrorHandlerService } from '../../shared/services/error-handler.service';
import { PopupService } from '../../features/map/services/popup.service';
import { FormValidationUtil } from '../../shared/utils/form-validation.util';
import {
  StyleSpecification,
  Map as MapLibreMap
} from 'maplibre-gl';
import { MaplibreLegendControl } from "@watergis/maplibre-gl-legend";
import { FormBuilder, FormGroup } from '@angular/forms';
import { Modal } from 'bootstrap';

import { Capa } from '../../shared/models/capa.model';

@Component({
  selector: 'app-mapslibre',
  templateUrl: './mapslibre.component.html',
  styleUrls: ['./mapslibre.component.css']
})
export class MapslibreComponent implements OnInit, AfterViewInit {
  nodos: any
  layerId = 'OSM';
  style: string | StyleSpecification = 'https://demotiles.maplibre.org/style.json';
  targets: any;
  form_WMS: FormGroup;

  constructor(
    private domainService: DomainService,
    private mapCoreService: MapCoreService,
    private layerService: LayerService,
    private wmsService: WmsService,
    private mapInitService: MapInitializationService,
    private errorHandler: ErrorHandlerService,
    private popupService: PopupService,
    private fb: FormBuilder
  ) {
    this.form_WMS = this.wmsService.createWmsForm(this.fb);
  }



  ngAfterViewInit() {
    this.changeStyle(this.layerId);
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

  ngOnInit(): void {
    this.getNodos();
  }

  async agregaCapaWMS(nombrecapa: string, URL: string, layer: string) {
    await this.wmsService.addWmsLayerToMap(
      nombrecapa,
      URL,
      layer,
      this.targets,
      this.form_WMS,
      true
    );
  }

  async pasaCapaWMS() {
    if (!FormValidationUtil.validateAndMarkTouched(this.form_WMS)) {
      return;
    }

    try {
      await this.agregaCapaWMS(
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



  getNodos() {
    this.domainService.getNodos().subscribe((res: any) => {
      this.nodos = res[0].row_to_json;

      this.targets = {
        'Nodos': 'Nodos'
      };

      const initialStyle = this.mapInitService.getInitialStyle(this.layerId);
      this.style = initialStyle;

      const map = this.mapInitService.initializeMap({
        containerId: 'div-map',
        initialStyle: initialStyle,
        center: [-53.67774734, -26.60424243],
        zoom: 6.5,
        layerId: this.layerId,
        showMeasures: true,
        showExport: true,
        showCustomControls: false,
        showLegend: true,
        legendTargets: this.targets,
        onMapLoad: (map: MapLibreMap) => {
          map.addControl(new MaplibreLegendControl(this.targets, {
            showDefault: false,
            showCheckbox: true,
            onlyRendered: false,
            reverseOrder: true,
            title: 'Referencias',
          }), 'top-left');
          
          const legendLabel = document.getElementsByClassName('maplibregl-legend-onlyRendered-label')[0];
          if (legendLabel) {
            legendLabel.textContent = 'Solo lo visible';
          }

          map.addSource('srclocalidades', {
            type: 'geojson',
            data: res[0].row_to_json
          });

          map.addLayer({
            'id': 'localidades',
            'type': 'circle',
            'source': 'srclocalidades',
            'paint': {
              'circle-radius': 6,
              'circle-color': '#B42222',
              'circle-opacity': 1
            },
          });

          this.popupService.setupLocalidadesPopup(map);
          this.mapInitService.setupLayersToggleButton(map);
        }
      });
    });
  }
}


