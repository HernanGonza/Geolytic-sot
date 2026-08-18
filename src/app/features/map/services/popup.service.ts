import { Injectable } from '@angular/core';
import { LngLatLike, Map as MapLibreMap } from 'maplibre-gl';
import maplibregl from 'maplibre-gl';
import { MapCoreService } from '../../../core/services/map-core.service';

/**
 * Servicio para gestión de popups en el mapa
 * Extraído de MapService para seguir principio de responsabilidad única
 */
@Injectable({
  providedIn: 'root'
})
export class PopupService {
  constructor(private mapCoreService: MapCoreService) {}

  /**
   * Agrega un popup a una capa del mapa
   * Maneja eventos click, mouseenter y mouseleave
   * Incluye soporte para clusters de puntos
   * 
   * @param nombrecapa - Nombre/ID de la capa
   * @param atributos - Array de nombres de atributos a mostrar en el popup
   */
  agregarPopUp(nombrecapa: string, atributos: string[]): void {
    const map = this.mapCoreService.getMap();
    
    // Evento click para mostrar popup en la capa principal
    map.on('click', nombrecapa, (e) => {
      let coordinates: LngLatLike = [0, 0];
      let description: string = '';
      
      if (e.features != null && e.features.length > 0) {
        const feature = e.features[0];
        
        // Manejar diferentes tipos de geometría
        if (feature.geometry.type === 'Point') {
          coordinates[0] = feature.geometry.coordinates[0];
          coordinates[1] = feature.geometry.coordinates[1];
          
          if (feature.properties != null) {
            description += `<strong>${nombrecapa}</strong><br/>`;
            atributos.forEach(atributo => {
              if (feature.properties![atributo]) {
                const cadena: string = feature.properties![atributo].toString();
                
                // Si el atributo contiene una imagen
                if (cadena.includes('jpg') || cadena.includes('png') || cadena.includes('jpeg')) {
                  description += `${atributo}<br/><img width="300" alt="No se encuentra la imagen" src="${feature.properties![atributo]}"><br/>`;
                } else {
                  description += `${atributo}: ${feature.properties![atributo]}<br/>`;
                }
              }
            });
          }
        } else if (feature.geometry.type === 'LineString' || feature.geometry.type === 'Polygon') {
          // Para líneas y polígonos, usar la posición del click
          coordinates[0] = e.lngLat.lng;
          coordinates[1] = e.lngLat.lat;
          
          if (feature.properties != null) {
            description += `<strong>${nombrecapa}</strong><br/>`;
            atributos.forEach(atributo => {
              if (feature.properties![atributo]) {
                description += `${atributo.toUpperCase()}: ${feature.properties![atributo]}<br/>`;
                
                // Botón especial para atributo 'source'
                if (atributo === 'source') {
                  description += `<br/><button class="btn btn-secundary negro" onclick="handleSourceClick(${feature.properties![atributo]})">Ver Cortes</button><br/>`;
                }
              }
            });
          }
        }
      }

      // Ajustar coordenadas si el mapa está muy alejado (evitar problemas de antimeridiano)
      if (coordinates != null) {
        while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
          coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
        }
      }

      // Crear y mostrar popup
      new maplibregl.Popup()
        .setLngLat(coordinates)
        .setHTML(description)
        .addTo(e.target);
    });

    // Cambiar cursor a "pointer" cuando el mouse está sobre la capa
    map.on('mouseenter', nombrecapa, () => {
      map.getCanvas().style.cursor = 'pointer';
    });

    // Restaurar cursor cuando sale de la capa
    map.on('mouseleave', nombrecapa, () => {
      map.getCanvas().style.cursor = '';
    });

    // Manejar clicks en clusters (solo si existe la capa de clusters)
    const clusterLayerId = nombrecapa + '-cluster';
    if (map.getLayer(clusterLayerId)) {
      map.on('click', clusterLayerId, (e: any) => {
        const features = map.queryRenderedFeatures(e.point, {
          layers: [clusterLayerId]
        });
        
        if (features.length > 0) {
          const clusterId = features[0].properties?.['cluster_id'];
          const pointCount = features[0].properties?.['point_count'];
          
          if (clusterId !== undefined && pointCount) {
            // Obtener el source GeoJSON
            const source = map.getSource('src' + nombrecapa) as any;
            if (source && source.getClusterExpansionZoom) {
              // Calcular el zoom necesario para expandir el cluster
              source.getClusterExpansionZoom(clusterId, (err: any, zoom: number) => {
                if (err) return;
                
                // Hacer zoom al cluster expandido
                map.easeTo({
                  center: (e.features[0].geometry as any).coordinates,
                  zoom: zoom
                });
              });
            }
          }
        }
      });

      // Cambiar cursor en clusters
      map.on('mouseenter', clusterLayerId, () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      
      map.on('mouseleave', clusterLayerId, () => {
        map.getCanvas().style.cursor = '';
      });
    }
  }

  /**
   * Configura popup específico para la capa 'localidades'
   * Muestra elevation, demand y result_pre en el popup
   * @param map - Instancia del mapa MapLibre
   */
  setupLocalidadesPopup(map: MapLibreMap): void {
    map.on('click', 'localidades', (e: any) => {
      let coordinates: LngLatLike = [0, 0];
      let description: string = '';
      
      if (e.features != null && e.features[0].geometry.type === 'Point') {
        coordinates[0] = e.features[0].geometry.coordinates[0];
        coordinates[1] = e.features[0].geometry.coordinates[1];
        
        if (e.features[0].properties != null) {
          const props = e.features[0].properties;
          description = 'Elevación ' + (props['elevation'] || 'N/A') + '<br/>' +
                       'Demanda ' + (props['demand'] || 'N/A') + '<br/>' +
                       'Presión ' + (props['result_pre'] || 'N/A');
        }
      }
      
      if (coordinates != null) {
        while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
          coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
        }
      }

      new maplibregl.Popup()
        .setLngLat(coordinates)
        .setHTML(description)
        .addTo(map);
    });

    map.on('mouseenter', 'localidades', () => {
      map.getCanvas().style.cursor = 'pointer';
    });

    map.on('mouseleave', 'localidades', () => {
      map.getCanvas().style.cursor = '';
    });
  }
}

