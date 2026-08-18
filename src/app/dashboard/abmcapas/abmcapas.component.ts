import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CapasService } from '../../features/capas/services/capas.service';
import { LoaderService } from 'src/app/services/loader.service';
import { ErrorHandlerService } from '../../shared/services/error-handler.service';

@Component({
  selector: 'app-abmcapas',
  templateUrl: './abmcapas.component.html',
  styleUrls: ['./abmcapas.component.css']
})
export class AbmcapasComponent implements OnInit {

  form: FormGroup;
  accion:any
  Capa:any
  nombre_capa:any;
  capa:any;
  tipo:any;
  datos:any;
  datosCompletos:any[] = []; // Almacena todas las capas sin filtrar
  id:any;
  correo:any
  searchTerm: string = ''; // Término de búsqueda por nombre
  estadoFiltro: string = 'todas'; // Filtro de estado: 'todas', 'activo', 'inactivo'
  editable: boolean = true;  
  
  constructor(
    private capasService: CapasService,
    private fb: FormBuilder,
    private loaderService: LoaderService,
    private errorHandlerService: ErrorHandlerService
  ) {
    this.form = this.fb.group({
      id: [''],
      nombre_capa: ['', Validators.required],
      nombre_persona: ['', Validators.required],
      correo: [''],
      estado: [''],
    });
   }

  ngOnInit(): void {
    this.getCapas();
  }

  // Normaliza el estado de la capa para comparación consistente
  normalizarEstado(estado: any): string {
    if (!estado) return 'inactivo';
    const estadoLower = String(estado).toLowerCase().trim();
    // Normalizar diferentes variantes del estado
    if (estadoLower === 'activo' || estadoLower === 'active') {
      return 'activo';
    }
    if (estadoLower === 'inactivo' || estadoLower === 'baja' || estadoLower === 'inactive') {
      return 'inactivo';
    }
    // Por defecto, si no coincide, retornar el valor original en minúsculas
    return estadoLower;
  }

  // Filtra las capas por nombre y estado en tiempo real
  filtrarCapas(): void {
    let capasFiltradas = [...this.datosCompletos];

    // Filtrar por estado
    if (this.estadoFiltro !== 'todas') {
      capasFiltradas = capasFiltradas.filter((capa: any) => {
        const estadoNormalizado = this.normalizarEstado(capa.estado);
        return estadoNormalizado === this.estadoFiltro;
      });
    }

    // Filtrar por nombre si hay término de búsqueda
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const termino = this.searchTerm.toLowerCase().trim();
      capasFiltradas = capasFiltradas.filter((capa: any) => 
        capa.nombre && capa.nombre.toLowerCase().includes(termino)
      );
    }

    this.datos = capasFiltradas;
  }

  // Cambia el filtro de estado y vuelve a filtrar
  cambiarFiltroEstado(estado: string): void {
    this.estadoFiltro = estado;
    this.filtrarCapas();
  }

  // Obtiene todas las capas sin filtros
  getCapas(): void {
    this.loaderService.show();
    this.capasService.getCapasListado([]).subscribe({
      next: (res: any) => {
        // Normalizar estados de todas las capas al cargar
        this.datosCompletos = (res || []).map((capa: any) => ({
          ...capa,
          estado: this.normalizarEstado(capa.estado)
        }));
        this.filtrarCapas(); // Aplicar filtros actuales después de cargar
        this.loaderService.hide();
      },
      error: (error) => {
        this.loaderService.hide();
        this.errorHandlerService.showError(error, 'Error al cargar las capas');
      }
    });
  }

  bajaItem(item: any): void {
    const payload = {
      id: item.id,
      nombre: item.nombre,
      estado: 'Baja'
    };
    this.loaderService.show();
    this.capasService.bajaCapas(payload).subscribe({
      next: () => {
        this.loaderService.hide();
        // Normalizar el estado a 'inactivo'
        item.estado = 'inactivo';
        // Actualizar también en datosCompletos usando ID y nombre para identificación única
        const capaCompleta = this.datosCompletos.find(c => 
          c.id === item.id && c.nombre === item.nombre
        );
        if (capaCompleta) {
          capaCompleta.estado = 'inactivo';
        }
        this.filtrarCapas(); // Re-filtrar para actualizar la vista
      },
      error: (error) => {
        this.loaderService.hide();
        this.errorHandlerService.showError(error, 'Error al dar de baja la capa');
      }
    });
  }
  
  altaItem(item: any): void {
    const payload = {
      id: item.id,
      nombre: item.nombre,
    };
    this.loaderService.show();
    this.capasService.altaCapas(payload).subscribe({
      next: () => {
        this.loaderService.hide();
        item.estado = 'activo';
        // Actualizar también en datosCompletos usando ID y nombre para identificación única
        const capaCompleta = this.datosCompletos.find(c => 
          c.id === item.id && c.nombre === item.nombre
        );
        if (capaCompleta) {
          capaCompleta.estado = 'activo';
        }
        this.filtrarCapas(); // Re-filtrar para actualizar la vista
      },
      error: (error) => {
        this.loaderService.hide();
        this.errorHandlerService.showError(error, 'Error al dar de alta la capa');
      }
    });
  }
 
  

}
