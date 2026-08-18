import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Map as MapLibreMap, IControl } from 'maplibre-gl';
import { LayerService } from '../../map/services/layer.service';

/**
 * Servicio para crear controles de MapLibre en modo snapshot
 * Responsabilidades:
 * - Crear control de salida del snapshot
 * - Crear control de toggle de capas en snapshot
 */
@Injectable({
  providedIn: 'root'
})
export class SnapshotControlsService {
  private readonly SVG_EXIT = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17l-5-5 5-5"/><path d="M4 12h10"/><path d="M14 7h6v10h-6"/></svg>';
  private readonly SVG_LAYERS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/></svg>';

  constructor(
    private router: Router,
    private layerService: LayerService
  ) {}

  /**
   * Crea y agrega el control de salida del snapshot
   */
  addExitControl(map: MapLibreMap, onExit: () => void): void {
    const ctrl: IControl = {
      onAdd: () => {
        const container = document.createElement('div');
        container.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'ml-ctrl-btn';
        button.title = 'Salir del snapshot';
        button.setAttribute('aria-label', 'Salir del snapshot');
        button.style.backgroundImage = 'none';
        button.innerHTML = this.SVG_EXIT;
        
        button.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          onExit();
        });

        container.appendChild(button);
        return container;
      },
      onRemove: () => {}
    };

    map.addControl(ctrl, 'top-right');
  }

  /**
   * Crea y agrega el watermark/branding de VISES en el snapshot
   */
  addBrandingControl(map: MapLibreMap): void {
    const ctrl: IControl = {
      onAdd: () => {
        const container = document.createElement('div');
        container.className = 'snapshot-branding';

        const leftSection = document.createElement('div');
        leftSection.className = 'snapshot-branding-left';
        leftSection.innerHTML = '<strong>Geolityc - Desarrollado por <a href="http://vises.com.ar" target="_blank" rel="noopener noreferrer">VISES</a>.</strong> Todos los Derechos Reservados.';

        const rightSection = document.createElement('div');
        rightSection.className = 'snapshot-branding-right';
        rightSection.innerHTML = '<b>Version</b> 1.2.00';

        container.appendChild(leftSection);
        container.appendChild(rightSection);
        return container;
      },
      onRemove: () => {}
    };

    map.addControl(ctrl, 'bottom-right');
  }

  /**
   * Crea y agrega el control de toggle de capas en snapshot
   */
  addLayersControl(
    map: MapLibreMap,
    layers: Array<{ id: string; label: string; visible: boolean }>
  ): void {
    const ctrl: IControl = {
      onAdd: () => {
        const container = document.createElement('div');
        container.className = 'mapboxgl-ctrl mapboxgl-ctrl-group snapshot-layers-ctrl';

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'ml-ctrl-btn';
        button.title = 'Capas (snapshot)';
        button.setAttribute('aria-label', 'Capas (snapshot)');
        button.style.backgroundImage = 'none';
        button.innerHTML = this.SVG_LAYERS;

        const panel = document.createElement('div');
        panel.className = 'snapshot-layers-panel';
        panel.style.display = 'none';

        const title = document.createElement('div');
        title.className = 'snapshot-layers-title';
        title.textContent = 'Capas';
        // Actualizar contador de capas visibles
        const updateCount = () => {
          const visibleCount = layers.filter(l => {
            const capa = this.layerService.getListaCapas().find((c) => c.nombre === l.id);
            return capa ? capa.visible : l.visible;
          }).length;
          title.setAttribute('data-count', `${visibleCount}/${layers.length}`);
        };
        updateCount();
        panel.appendChild(title);

        const list = document.createElement('div');
        list.className = 'snapshot-layers-list';

        layers.forEach((l) => {
          const row = document.createElement('label');
          row.className = 'snapshot-layers-row';

          const checkbox = document.createElement('input');
          checkbox.type = 'checkbox';
          checkbox.checked = l.visible;
          checkbox.onchange = () => {
            const checked = checkbox.checked;
            this.layerService.alternarCapa(l.id, checked);

            const capa = this.layerService.getListaCapas().find((c) => c.nombre === l.id);
            if (capa) capa.visible = checked;
            
            // Actualizar contador después de cambiar visibilidad
            updateCount();
          };

          const name = document.createElement('span');
          name.className = 'snapshot-layers-name';
          name.textContent = l.label;

          row.appendChild(checkbox);
          row.appendChild(name);
          list.appendChild(row);
        });

        panel.appendChild(list);

        button.onclick = () => {
          const isVisible = panel.style.display === 'flex';
          if (isVisible) {
            panel.style.display = 'none';
            panel.classList.remove('is-visible');
          } else {
            panel.style.display = 'flex';
            panel.classList.add('is-visible');
          }
        };

        container.appendChild(button);
        container.appendChild(panel);
        return container;
      },
      onRemove: () => {}
    };

    map.addControl(ctrl, 'top-right');
  }
}

