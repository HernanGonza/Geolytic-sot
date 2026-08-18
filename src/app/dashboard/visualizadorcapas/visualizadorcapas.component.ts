import { Component, OnInit, Output, EventEmitter } from '@angular/core';
//import { MapslibreComponent } from '../mapslibre/mapslibre.component';
import { CapasComponent } from '../capas/capas.component';
import { Capa } from '../../shared/models/capa.model';
import { AtributosCapaResponse } from '../../shared/models/atributos-capa-response.model';
import { LayerService } from '../../features/map/services/layer.service';
import { CapasService } from '../../features/capas/services/capas.service';
import { StorageService } from '../../core/services/storage.service';
import { LoaderService } from 'src/app/services/loader.service';
import { GeometryTypeConverter } from '../../shared/utils/geometry-type-converter.util';

@Component({
  selector: 'app-visualizadorcapas',
  templateUrl: './visualizadorcapas.component.html',
  styleUrls: ['./visualizadorcapas.component.css'],
})
export class VisualizadorcapasComponent implements OnInit {
  @Output() atributosEmitidos = new EventEmitter<AtributosCapaResponse>();
  @Output() generateSnapshot = new EventEmitter<void>();
  isdisabled = false;
  listacapas: Capa[] = [];
  searchTerm: string = '';

  constructor(
    private layerService: LayerService,
    private capasService: CapasService,
    private storageService: StorageService,
    private loaderService: LoaderService
  ) {}
  atributosRecibidos: AtributosCapaResponse | undefined;

  recibirAtributos(datos: AtributosCapaResponse) {
    this.atributosRecibidos = datos;
    this.atributosEmitidos.emit(datos);
  }
  ngOnInit(): void {
    this.listacapas = this.layerService.getListaCapas();
    // Actualizar la lista cuando cambien las capas
    // Nota: esto es reactivo porque filteredCapas y hasCapasCargadas son getters que consultan directamente al servicio
  }

  get filteredCapas(): Capa[] {
    const list = this.layerService.getListaCapas() || [];
    const q = (this.searchTerm || '').toLowerCase().trim();
    return list
      .slice()
      .sort((a: any, b: any) => (a?.nombre || '').localeCompare(b?.nombre || ''))
      .filter((c: any) => !q || ((c?.nombre || '').toLowerCase().includes(q)));
  }

  get hasCapasCargadas(): boolean {
    const list = this.layerService.getListaCapas() || [];
    return list.length > 0;
  }

  private buildKey(id: any, nombre: any): string {
    // Deduplicar estrictamente por nombre para evitar duplicados si cambia el id
    return String(nombre ?? '').toLowerCase();
  }

  agregaCapa() {
    this.loaderService.show(); // Mostrar loader
    this.isdisabled = true;
    const id_usuario = this.storageService.getIdAsNumber();

    if (id_usuario === null) {
      this.loaderService.hide();
      return;
    }

    const datos = {
      id_usuario: id_usuario,
    };
    this.capasService.getCapas(datos).subscribe((res: any) => {
      // Construir un set de existentes usando clave compuesta (id+nombre)
      const existentes = this.layerService.getListaCapas() || [];
      const claves = new Set((existentes as any[]).map((c: any) => this.buildKey(c?.id, c?.nombre)));

      res.forEach((dato, index) => {
        const tipoGeometria = GeometryTypeConverter.normalizeToUi(dato.type);
        const clave = this.buildKey(dato.id, dato.nombre);
        if (dato.estado != 'Baja' && !claves.has(clave)) {
          // 1) Actualizar SIEMPRE la lista para que el usuario vea las capas
          this.layerService.agregaListaCapa({
            id: dato.id,
            nombre: dato.nombre,
            color: '#123456',
            visible: true,
            descripcion: dato.nombre,
            transparencia: 0.75,
            tipo: tipoGeometria,
            isFiltered: false,
            plantillaEstilo: 'default', // Aplicar plantilla por defecto
            estiloPersonalizado: {} // Inicializar estilo personalizado vacío
          });
          claves.add(clave);

          // 2) Intentar agregar al mapa; si falla (mapa no listo), no romper el bucle
          try {
            this.layerService.agregaCapaAutomatico(dato);
          } catch (e) {
            // Silencioso: el listado ya quedó actualizado; el usuario podrá reintentar
          }
        }
      });
      // Refrescar referencia local por si cambió internamente la lista
      this.listacapas = this.layerService.getListaCapas();
      this.loaderService.hide(); // Ocultar loader
      this.isdisabled = false; // Re-habilitar botón para poder recargar nuevamente
    }, (err: any) => {
      // Manejo de error para no bloquear la UI
      this.loaderService.hide();
      this.isdisabled = false;
    });
    return;
  }

  quitarCapa2(capa: Capa) {
    const index = this.listacapas.indexOf(capa, 0);
    if (index > -1) {
      this.listacapas.splice(index, 1);
    }
  }

  onGenerateSnapshot(): void {
    if (!this.hasCapasCargadas) {
      return;
    }
    this.generateSnapshot.emit();
  }
}
