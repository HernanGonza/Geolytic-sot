import { Component, Input, OnInit, Output, EventEmitter, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';
import { Capa } from '../../shared/models/capa.model';
import { PlantillaEstilo, EstiloActual, NuevaPlantilla, TipoLinea } from '../../shared/models/plantilla-estilo.model';
import { AtributosCapaResponse } from '../../shared/models/atributos-capa-response.model';
import { ColoresPredefinidos } from '../../shared/models/colores-predefinidos.model';
import { Atributo } from '../../shared/utils/filter-builder.util';
import { Modal } from 'bootstrap';
import Swal from 'sweetalert2';
import { StyleService } from '../../features/map/services/style.service';
import { LayerService } from '../../features/map/services/layer.service';
import { CapasService } from '../../features/capas/services/capas.service';
import { GeometryTypeConverter } from '../../shared/utils/geometry-type-converter.util';

@Component({
  selector: 'app-capas',
  templateUrl: './capas.component.html',
  styleUrls: ['./capas.component.css']
})
export class CapasComponent implements OnInit, OnChanges, OnDestroy {
  @Input() capa!: Capa;
  @Output() atributosCapaSeleccionada = new EventEmitter<AtributosCapaResponse>();
  @Output() capaRemovida = new EventEmitter<Capa>();

  constructor(
    private styleService: StyleService,
    private layerService: LayerService,
    private capasService: CapasService
  ) {
    // No llamar cargarPlantillas() aquí porque @Input() capa aún no está disponible
  }

  ngOnInit(): void {
    // No llamar cargarPlantillas() aquí porque @Input() capa puede no estar disponible aún
    // Se manejará en ngOnChanges() cuando el input esté listo
    // Intentar obtener el color actual del mapa primero
    if (this.capa) {
      const colorDelMapa = this.styleService.obtenerColorActual(this.capa.nombre, this.capa.tipo);
      if (colorDelMapa) {
        this.color = colorDelMapa;
        // Sincronizar con el objeto capa
        this.capa.color = colorDelMapa;
      } else if (this.capa.color) {
        // Si no se puede obtener del mapa, usar el color de la capa
        this.color = this.capa.color;
      }
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['capa'] && this.capa) {
      this.cargarPlantillas();
      // Intentar obtener el color actual del mapa primero
      const colorDelMapa = this.styleService.obtenerColorActual(this.capa.nombre, this.capa.tipo);
      if (colorDelMapa) {
        this.color = colorDelMapa;
        // Sincronizar con el objeto capa
        this.capa.color = colorDelMapa;
      } else if (this.capa.color) {
        // Si no se puede obtener del mapa, usar el color de la capa
        this.color = this.capa.color;
      }
    }
  }

  cargarPlantillas(): void {
    // Cargar plantillas según el tipo de capa
    if (this.capa) {
      const todas = this.styleService.obtenerTodasLasPlantillas(this.capa.tipo);
      this.plantillas = todas.filter(p => !p.isCustom);
      this.plantillasPersonalizadas = todas.filter(p => p.isCustom);
    } else {
      const todas = this.styleService.obtenerTodasLasPlantillas();
      this.plantillas = todas.filter(p => !p.isCustom);
      this.plantillasPersonalizadas = todas.filter(p => p.isCustom);
    }
  }

  atributosDisponibles: Atributo[] | undefined;
  filtrosActivosCount: number = 0;

  color: string = '#2889e9';
  showColorPanel: boolean = false;
  arrayColors: ColoresPredefinidos = {
    color1: '#2883e9',
    color2: '#e920e9',
    color3: 'rgb(255,245,0)',
    color4: 'rgb(236,64,64)',
    color5: 'rgba(45,208,45,1)'
  };
  selectedColor: string = 'color1';

  // Getter para obtener el color actual de la capa dinámicamente
  // Usa this.color que se actualiza cuando se abre la configuración o cuando el usuario cambia el color
  get colorCapa(): string {
    // Usar this.color que se mantiene sincronizado con el mapa
    // Se actualiza en abrirConfiguracionAvanzada() y cambiarColor()
    return this.color || this.capa?.color || '#007bff';
  }

  // Nuevas propiedades para configuración avanzada
  estiloActual: EstiloActual = {};
  plantillas: PlantillaEstilo[] = [];
  plantillasPersonalizadas: PlantillaEstilo[] = [];
  tiposLinea = [
    { value: 'solid' as TipoLinea, icon: '━━━', label: 'Sólida' },
    { value: 'dashed' as TipoLinea, icon: '╌╌╌', label: 'Discontinua' },
    { value: 'dotted' as TipoLinea, icon: '···', label: 'Punteada' }
  ];
  colorBorde: string = '#000000';
  
  // Para crear plantilla personalizada
  mostrarCrearPlantilla: boolean = false;
  nuevaPlantilla: NuevaPlantilla = {
    nombre: '',
    displayName: '',
    descripcion: '',
    fillOpacity: 0.6,
    borderWidth: 1,
    borderColor: '#000000',
    fillAntialias: true,
    circleRadius: 5,
    circleStrokeWidth: 0,
    circleStroke: '#000000',
    circleOpacity: 1.0,
    lineWidth: 5,
    lineStyle: 'solid',
    lineOpacity: 1.0
  };

  alternarCapa(alternar: HTMLInputElement, nombre: string, event: Event){
    event.stopPropagation();

    this.layerService.alternarCapa(nombre, alternar.checked);
  }

  transparencia(event: Event | HTMLInputElement){
    const barra = event instanceof HTMLInputElement ? event : event.target as HTMLInputElement;
    this.styleService.cambiarTransparencia(barra.id, barra.value);
  }

  /**
   * Método auxiliar para obtener el valor de un input desde un evento
   * Usado en templates donde Angular no permite type assertions directas
   */
  obtenerValorInput(event: Event): string {
    const target = event.target as HTMLInputElement;
    return target?.value || '';
  }

  cambiarColor(nuevoColor: string){
    this.color = nuevoColor;
    
    // Actualizar el color en el objeto capa para que los previews se actualicen
    if (this.capa) {
      this.capa.color = nuevoColor;
    }
    
    // Aplicar el color al mapa
    this.styleService.cambiarColor(this.capa.nombre, nuevoColor, this.capa.tipo);
    
    // Actualizar también en LayerService si está disponible
    if (this.layerService) {
      const capaEnLista = this.layerService.getListaCapas().find(c => c.nombre === this.capa.nombre);
      if (capaEnLista) {
        capaEnLista.color = nuevoColor;
      }
    }
  }

  toggleColorPanel(event: Event) {
    event.stopPropagation();
    this.showColorPanel = !this.showColorPanel;
  }


  quitarCapa(capa: string, event: Event){
    event.stopPropagation();
    this.layerService.quitarCapa(capa);
    // Emitir evento para que los componentes padre puedan reaccionar
    this.capaRemovida.emit(this.capa);
  }

  stopPropagation(event: Event){
    event.stopPropagation();
  }

  filtroEnCapa(capa: string){
    
      this.getAtributosCapas(capa)
  }

  getAtributosCapas(capa: string) {
    // No se pueden filtrar capas raster/WMS sin dataset en memoria
    if (this.capa?.tipo === 'raster') {
      Swal.fire({
        icon: 'info',
        title: 'Filtros no disponibles',
        text: 'Las capas WMS/raster no se pueden filtrar sin datos vectoriales en memoria.'
      });
      return;
    }

    // Preferir atributos desde cache (permite filtrar capas filtradas y evita backend)
    const cachedAtributos = this.layerService.getCachedAtributos(capa);
    if (cachedAtributos && cachedAtributos.length > 0) {
      this.atributosDisponibles = cachedAtributos;
      const datosConNombre: AtributosCapaResponse = {
        atributos: cachedAtributos,
        nombre: capa,
        capa: capa,
        type: GeometryTypeConverter.uiToBackend(this.capa?.tipo || 'line')
      };
      this.atributosCapaSeleccionada.emit(datosConNombre);
      const modalElement = document.getElementById('modalFiltros');
      if (modalElement) {
        const modal = new Modal(modalElement);
        modal.show();
      }
      return;
    }

    this.capasService.getAtributoByCapa(capa).subscribe({
      next: (res: AtributosCapaResponse) => {
        this.atributosDisponibles = res.atributos;
        // Agregar el nombre de la capa al objeto de respuesta
        const datosConNombre: AtributosCapaResponse = {
          ...res,
          nombre: capa,
          capa: capa
        };
        this.atributosCapaSeleccionada.emit(datosConNombre);
        const modalElement = document.getElementById('modalFiltros');
        if (modalElement) {
          const modal = new Modal(modalElement);
          modal.show();
        }
      },
      error: (err: { status?: number; message?: string }) => {
        console.warn('[CapasComponent.getAtributosCapas] Error obteniendo atributos:', { capa, err });
        // Fallback: si la capa ya tiene datos en memoria, inferir atributos desde el cache
        const fallback = this.layerService.getCachedAtributos(capa);
        if (fallback && fallback.length > 0) {
          this.atributosDisponibles = fallback;
          const datosConNombre: AtributosCapaResponse = {
            atributos: fallback,
            nombre: capa,
            capa: capa,
            type: GeometryTypeConverter.uiToBackend(this.capa?.tipo || 'line')
          };
          this.atributosCapaSeleccionada.emit(datosConNombre);
          const modalElement = document.getElementById('modalFiltros');
          if (modalElement) {
            const modal = new Modal(modalElement);
            modal.show();
          }
          return;
        }

        let text = 'No se pudieron obtener los atributos de esta capa.';
        if (err?.status === 404) {
          text = 'No se encontraron metadatos de atributos para esta capa y no hay datos cacheados para inferirlos.';
        }
        Swal.fire({
          icon: 'warning',
          title: 'Atributos no disponibles',
          text,
        });
      }
    });
  }

  agregarFiltro() {
    const container = document.getElementById('filtros-container');
    if (!container || !this.atributosDisponibles) {
      
      return;
    }
  
    const div = document.createElement('div');
    div.classList.add('row', 'mb-2', 'align-items-center');
  
    div.innerHTML = `
      <div class="col-md-5">
        <select class="form-select atributo-select">
          <option value="">Seleccionar atributo</option>
          ${this.atributosDisponibles.map(attr => `<option value="${attr.nombre}">${attr.nombre} (${attr.tipo})</option>`).join('')}
        </select>
      </div>
      <div class="col-md-5">
        <input type="text" class="form-control valor-input" placeholder="Valor a buscar">
      </div>
      <div class="col-md-2">
        <button class="btn btn-danger" onclick="this.parentElement.parentElement.remove()">🗑️</button>
      </div>
    `;
  
    container.appendChild(div);
  }
  
  // === NUEVOS MÉTODOS PARA ESTILOS AVANZADOS ===

  abrirConfiguracionAvanzada() {
    // Cargar plantillas disponibles
    this.cargarPlantillas();
    
    // Inicializar estilo personalizado si no existe
    if (!this.capa.estiloPersonalizado) {
      this.capa.estiloPersonalizado = {};
    }
    
    // Obtener el color actual del mapa (más preciso que capa.color)
    const colorDelMapa = this.styleService.obtenerColorActual(this.capa.nombre, this.capa.tipo);
    if (colorDelMapa) {
      this.color = colorDelMapa;
      // Actualizar también en el objeto capa para sincronización
      if (this.capa) {
        this.capa.color = colorDelMapa;
      }
      // Actualizar en LayerService si está disponible
      if (this.layerService) {
        const capaEnLista = this.layerService.getListaCapas().find(c => c.nombre === this.capa.nombre);
        if (capaEnLista) {
          capaEnLista.color = colorDelMapa;
        }
      }
    } else if (this.capa.color) {
      // Si no se puede obtener del mapa, usar el color de la capa
      this.color = this.capa.color;
    }
    
    // Leer valores actuales del mapa y combinar con valores guardados
    const valoresActuales = this.styleService.obtenerEstiloActual(this.capa.nombre, this.capa.tipo);
    
    this.estiloActual = { ...valoresActuales, ...this.capa.estiloPersonalizado };
    
    const modalId = 'modalEstilosAvanzados_' + this.capa.nombre.replace(/\s+/g, '_');
    const modalElement = document.getElementById(modalId);
    if (modalElement) {
      // Eliminar modales huérfanos con el mismo id (si quedaron del ciclo anterior)
      const duplicates = Array.from(document.querySelectorAll(`#${modalId}`))
        .filter((el) => el !== modalElement);
      duplicates.forEach((el) => {
        const inst = Modal.getInstance(el as HTMLElement);
        if (inst) inst.dispose();
        (el as HTMLElement).remove();
      });
      // Limpiar cualquier instancia previa del modal
      const existingInstance = Modal.getInstance(modalElement);
      if (existingInstance) {
        existingInstance.dispose();
      }
      
      // Limpiar cualquier backdrop huérfano antes de abrir
      const backdrops = document.querySelectorAll('.modal-backdrop');
      backdrops.forEach(backdrop => backdrop.remove());
      
      // Remover clase modal-open del body si existe
      document.body.classList.remove('modal-open');
      document.body.style.removeProperty('overflow');
      document.body.style.removeProperty('padding-right');
      
      // Mover el modal al body para evitar problemas de z-index con contenedores padres
      if (modalElement.parentElement !== document.body) {
        document.body.appendChild(modalElement);
      }
      
      // Pequeño timeout para asegurar que el DOM se actualice
      setTimeout(() => {
        // Crear y mostrar el modal con configuración específica
        const modal = new Modal(modalElement, {
          backdrop: true,
          keyboard: true,
          focus: true
        });
        
        // Agregar listener para limpiar cuando se cierre
        modalElement.addEventListener('hidden.bs.modal', () => {
          // Limpiar backdrops huérfanos
          const allBackdrops = document.querySelectorAll('.modal-backdrop');
          allBackdrops.forEach(backdrop => backdrop.remove());
          
          // Asegurar que body vuelva a su estado normal
          document.body.classList.remove('modal-open');
          document.body.style.removeProperty('overflow');
          document.body.style.removeProperty('padding-right');
          
          // Dispose del modal
          modal.dispose();
        }, { once: true });
        
        modal.show();
      }, 10);
    }
  }

  ngOnDestroy(): void {
    // Limpiar cualquier modal huérfano movido al body con el mismo id
    const id = this.modalId;
    const orphan = document.getElementById(id);
    if (orphan && orphan.parentElement === document.body) {
      const inst = Modal.getInstance(orphan);
      if (inst) inst.dispose();
      orphan.remove();
    }
    // Limpiar backdrops huérfanos
    const allBackdrops = document.querySelectorAll('.modal-backdrop');
    allBackdrops.forEach((b) => b.remove());
  }

  aplicarPlantilla(nombrePlantilla: string) {
    this.styleService.aplicarPlantillaEstilo(this.capa.nombre, nombrePlantilla);
    
    // Actualizar la capa local con el nombre de la plantilla
    this.capa.plantillaEstilo = nombrePlantilla;
    
    // Actualizar estilo actual para reflejar los cambios
    const valoresActuales = this.styleService.obtenerEstiloActual(this.capa.nombre, this.capa.tipo);
    this.estiloActual = { ...valoresActuales, ...this.capa.estiloPersonalizado };
    
    // Cerrar modal si está abierto
    const modalId = 'modalEstilosAvanzados_' + this.capa.nombre.replace(/\s+/g, '_');
    const modalElement = document.getElementById(modalId);
    if (modalElement) {
      const modal = Modal.getInstance(modalElement);
      if (modal) {
        modal.hide();
      }
    }
  }

  abrirCrearPlantilla(): void {
    // Inicializar con valores actuales de la capa
    const valoresActuales = this.styleService.obtenerEstiloActual(this.capa.nombre, this.capa.tipo);
    
    if (this.capa.tipo === 'circle') {
      this.nuevaPlantilla = {
        nombre: '',
        displayName: '',
        descripcion: '',
        circleRadius: valoresActuales.circleRadius || 5,
        circleStrokeWidth: valoresActuales.circleStrokeWidth || 0,
        circleStroke: valoresActuales.circleStroke || '#000000',
        circleOpacity: valoresActuales.circleOpacity !== undefined ? valoresActuales.circleOpacity : 1.0,
        // Valores por defecto para otros tipos
        fillOpacity: 0.6,
        borderWidth: 1,
        borderColor: '#000000',
        fillAntialias: true,
        lineWidth: 5,
        lineStyle: 'solid',
        lineOpacity: 1.0
      };
    } else if (this.capa.tipo === 'line') {
      this.nuevaPlantilla = {
        nombre: '',
        displayName: '',
        descripcion: '',
        lineWidth: valoresActuales.lineWidth || 5,
        lineStyle: valoresActuales.lineStyle || 'solid',
        lineOpacity: valoresActuales.lineOpacity !== undefined ? valoresActuales.lineOpacity : 1.0,
        // Valores por defecto para otros tipos
        fillOpacity: 0.6,
        borderWidth: 1,
        borderColor: '#000000',
        fillAntialias: true,
        circleRadius: 5,
        circleStrokeWidth: 0,
        circleStroke: '#000000',
        circleOpacity: 1.0
      };
    } else {
      this.nuevaPlantilla = {
        nombre: '',
        displayName: '',
        descripcion: '',
        fillOpacity: valoresActuales.fillOpacity || this.capa.transparencia || 0.6,
        borderWidth: valoresActuales.borderWidth || 1,
        borderColor: valoresActuales.borderColor || '#000000',
        fillAntialias: true,
        // Valores por defecto para círculos y líneas
        circleRadius: 5,
        circleStrokeWidth: 0,
        circleStroke: '#000000',
        circleOpacity: 1.0,
        lineWidth: 5,
        lineStyle: 'solid',
        lineOpacity: 1.0
      };
    }
    this.mostrarCrearPlantilla = true;
  }

  guardarPlantillaPersonalizada(): void {
    if (!this.nuevaPlantilla.nombre || !this.nuevaPlantilla.displayName) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos requeridos',
        text: 'Debe ingresar un nombre y nombre de visualización para la plantilla.'
      });
      return;
    }

    // Agregar prefijo según el tipo de capa para que se filtre correctamente
    let nombreFinal = this.nuevaPlantilla.nombre;
    if (this.capa.tipo === 'circle' && !nombreFinal.startsWith('circle_')) {
      nombreFinal = 'circle_' + nombreFinal;
    } else if (this.capa.tipo === 'line' && !nombreFinal.startsWith('line_')) {
      nombreFinal = 'line_' + nombreFinal;
    }
    // Para fill, no agregamos prefijo ya que las plantillas específicas de fill no tienen prefijo

    // Verificar que el nombre no exista
    const todas = this.styleService.obtenerTodasLasPlantillas();
    if (todas.find(p => p.name === nombreFinal)) {
      Swal.fire({
        icon: 'error',
        title: 'Plantilla existente',
        text: 'Ya existe una plantilla con ese nombre. Por favor elija otro nombre.'
      });
      return;
    }

    try {
      const plantilla: Omit<PlantillaEstilo, 'isCustom'> = {
        name: nombreFinal,
        displayName: this.nuevaPlantilla.displayName,
        description: this.nuevaPlantilla.descripcion,
        lineWidth: this.nuevaPlantilla.lineWidth,
        lineStyle: this.nuevaPlantilla.lineStyle,
        lineOpacity: this.nuevaPlantilla.lineOpacity,
        fillOpacity: this.nuevaPlantilla.fillOpacity,
        borderWidth: this.nuevaPlantilla.borderWidth,
        borderColor: this.nuevaPlantilla.borderColor,
        fillAntialias: this.nuevaPlantilla.fillAntialias,
        circleRadius: this.nuevaPlantilla.circleRadius,
        circleStrokeWidth: this.nuevaPlantilla.circleStrokeWidth,
        circleStroke: this.nuevaPlantilla.circleStroke,
        circleOpacity: this.nuevaPlantilla.circleOpacity
      };

      this.styleService.guardarPlantillaPersonalizada(nombreFinal, plantilla);
      
      Swal.fire({
        icon: 'success',
        title: 'Plantilla guardada',
        text: `La plantilla "${this.nuevaPlantilla.displayName}" ha sido guardada correctamente.`
      });

      this.cargarPlantillas();
      this.mostrarCrearPlantilla = false;
      this.nuevaPlantilla = {
        nombre: '',
        displayName: '',
        descripcion: '',
        fillOpacity: 0.6,
        borderWidth: 1,
        borderColor: '#000000',
        fillAntialias: true,
        circleRadius: 5,
        circleStrokeWidth: 0,
        circleStroke: '#000000',
        circleOpacity: 1.0,
        lineWidth: 5,
        lineStyle: 'solid',
        lineOpacity: 1.0
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'No se pudo guardar la plantilla.';
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: errorMessage
      });
    }
  }

  eliminarPlantillaPersonalizada(nombre: string, event: Event): void {
    event.stopPropagation();
    
    Swal.fire({
      title: '¿Eliminar plantilla?',
      text: `¿Está seguro de que desea eliminar la plantilla "${nombre}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.styleService.eliminarPlantillaPersonalizada(nombre);
        this.cargarPlantillas();
        Swal.fire('Eliminada', 'La plantilla ha sido eliminada.', 'success');
      }
    });
  }

  cancelarCrearPlantilla(): void {
    this.mostrarCrearPlantilla = false;
    this.nuevaPlantilla = {
      nombre: '',
      displayName: '',
      descripcion: '',
      fillOpacity: 0.6,
      borderWidth: 1,
      borderColor: '#000000',
      fillAntialias: true,
      circleRadius: 5,
      circleStrokeWidth: 0,
      circleStroke: '#000000',
      circleOpacity: 1.0,
      lineWidth: 5,
      lineStyle: 'solid',
      lineOpacity: 1.0
    };
  }

  /**
   * Capitaliza la primera letra de un texto
   */
  capitalizeFirst(text: string): string {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // Getter para el ID único del modal
  get modalId(): string {
    return 'modalEstilosAvanzados_' + this.capa.nombre.replace(/\s+/g, '_');
  }

  cambiarGrosor(event: Event) {
    const target = event.target as HTMLInputElement;
    const valor = parseFloat(target.value);
    
    if (this.capa.tipo === 'line') {
      this.styleService.cambiarGrosorLinea(this.capa.nombre, valor);
    } else if (this.capa.tipo === 'circle') {
      this.styleService.cambiarRadioCirculo(this.capa.nombre, valor);
    }
    
    // Actualizar estilo actual
    if (!this.estiloActual) this.estiloActual = {};
    if (this.capa.tipo === 'line') {
      this.estiloActual.lineWidth = valor;
    } else if (this.capa.tipo === 'circle') {
      this.estiloActual.circleRadius = valor;
    }
  }

  cambiarTipoLinea(tipo: TipoLinea) {
    this.styleService.cambiarTipoLinea(this.capa.nombre, tipo);
    
    // Actualizar estilo actual
    if (!this.estiloActual) this.estiloActual = {};
    this.estiloActual.lineStyle = tipo;
  }

  cambiarColorBorde(color: string) {
    this.styleService.cambiarColorBorde(this.capa.nombre, color);
    this.colorBorde = color;
    
    // Actualizar estilo actual
    if (!this.estiloActual) this.estiloActual = {};
    if (this.capa.tipo === 'fill') {
      this.estiloActual.borderColor = color;
    } else if (this.capa.tipo === 'circle') {
      this.estiloActual.circleStroke = color;
    }
  }

  cambiarGrosorBorde(event: Event) {
    const target = event.target as HTMLInputElement;
    const valor = parseFloat(target.value);
    
    if (this.capa.tipo === 'fill') {
      this.styleService.cambiarGrosorBorde(this.capa.nombre, valor);
    } else if (this.capa.tipo === 'circle') {
      this.styleService.cambiarGrosorBordeCirculo(this.capa.nombre, valor);
    }
    
    // Actualizar estilo actual
    if (!this.estiloActual) this.estiloActual = {};
    if (this.capa.tipo === 'fill') {
      this.estiloActual.borderWidth = valor;
    } else if (this.capa.tipo === 'circle') {
      this.estiloActual.circleStrokeWidth = valor;
    }
  }
  
}
