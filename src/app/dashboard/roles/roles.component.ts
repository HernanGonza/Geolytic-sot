import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RolesService } from '../../features/roles/services/roles.service';
import { ConfirmationService } from '../../shared/services/confirmation.service';
import { ErrorHandlerService } from '../../shared/services/error-handler.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-roles',
  templateUrl: './roles.component.html',
  styleUrls: ['./roles.component.css']
})
export class RolesComponent implements OnInit {
  roles: any[] = [];
  form: FormGroup;
  accion: string = 'Crear';
  showModal: boolean = false;
  showModalCapas: boolean = false;
  capasRoles:any
  capassinasignar:any
  capasbloc:any
  capaSeleccionada: string = '';
  id_rol_seleccionado: any;
  
  constructor(
    private fb: FormBuilder,
    private rolesService: RolesService,
    private confirmationService: ConfirmationService,
    private errorHandlerService: ErrorHandlerService
  ) {
    this.form = this.fb.group({
      id_rol: [''],
      descripcion: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.obtenerRoles();
  }

  obtenerRoles() {
    this.rolesService.getRoles().subscribe((data: any[]) => {
      // Ordena de menor a mayor por ID de rol para visualización consistente
      this.roles = (data || []).slice().sort((a: any, b: any) => (a?.id_rol ?? 0) - (b?.id_rol ?? 0));
    });
  }

  buscarCapasRol(rol){
    this.rolesService.getCapasRol(rol).subscribe(
      (data) => {
        if(data && data.status && Array.isArray(data.data)){
          this.capasRoles = data.data;
        }else{
          console.log('No trae datos o formato incorrecto:', data);
          this.capasRoles = [];
        }
      },
      (error) => {
        console.error('Error al buscar capas del rol:', error);
        this.capasRoles = [];
      }
    );
  }


  buscarCapasQueNoTienenRoles(rol){
    this.rolesService.getCapasRolNulos(rol).subscribe(
      (data) => {
        if(Array.isArray(data)){
          this.capassinasignar = data;
        }else{
          console.log('Formato incorrecto en capas sin asignar:', data);
          this.capassinasignar = [];
        }
      },
      (error) => {
        console.error('Error al buscar capas sin asignar:', error);
        this.capassinasignar = [];
      }
    );
  }

  eliminarCapasRol(rol){
    this.rolesService.deleteCapasRol(rol.id).subscribe(
      (data) => {
        // Actualizar ambas listas con el id_rol correcto
        this.buscarCapasRol(this.id_rol_seleccionado);
        this.buscarCapasQueNoTienenRoles(this.id_rol_seleccionado);
        
        Swal.fire({
          title: 'Éxito',
          text: `La capa relacionada se eliminó exitosamente!`,
          icon: 'success',
          showCancelButton: false,
          confirmButtonColor: '#3085d6',
          confirmButtonText: 'Ok'
        });
      },
      (error) => {
        console.error('Error al eliminar la capa del rol:', error);
        Swal.fire({
          title: 'Error',
          text: 'Hubo un problema al eliminar la capa. Por favor, intenta nuevamente.',
          icon: 'error',
          confirmButtonText: 'Ok'
        });
      }
    );
  }
  nuevoRol() {
    this.accion = 'Crear';
    this.form.reset();
    this.showModal = true;
    // $('#rolModal').modal('show'); // Asegúrate de tener jQuery o usa otra forma de abrir el modal
  }
  editarRol(rol: any) {
    this.accion = 'Editar';
    this.form.patchValue(rol);
    this.showModal = true;
    // $('#rolModal').modal('show'); // Asegúrate de tener jQuery o usa otra forma de abrir el modal
  }


  capasRol(rol: any) {
    this.accion = 'Capas del Rol';
    this.id_rol_seleccionado=rol.id_rol;
    this.showModalCapas = true;
    this.capasRoles = [];
    this.capassinasignar = [];
    this.buscarCapasRol(rol.id_rol)
    this.buscarCapasQueNoTienenRoles(rol.id_rol)

    // $('#rolModal').modal('show'); // Asegúrate de tener jQuery o usa otra forma de abrir el modal
  }

  eliminarRol(id: number) {
    this.confirmationService.confirmDelete('rol').then((confirmed) => {
      if (confirmed) {
        this.rolesService.deleteRol(id).subscribe({
          next: () => {
            this.errorHandlerService.showSuccess('Rol eliminado correctamente');
            this.obtenerRoles();
          },
          error: (error) => {
            this.errorHandlerService.showError(error, 'Error al eliminar el rol');
          }
        });
      }
    });
  }
  cerrarModal() {
    this.showModal = false;
  }

  cerrarModalCapas() {
    this.showModalCapas = false;
  }
  accion_form() {
    if (this.form.valid) {
      if (this.accion === 'Crear') {
        this.rolesService.createRol(this.form.value).subscribe({
          next: () => {
            this.errorHandlerService.showSuccess('El rol se creó exitosamente!');
            this.form.reset();
            this.accion = 'Crear';
            this.cerrarModal();
            this.obtenerRoles();
          },
          error: (error) => {
            this.errorHandlerService.showError(error, 'Error al crear el rol');
          }
        });
      } else {
        this.rolesService.updateRol(this.form.value).subscribe({
          next: () => {
            this.errorHandlerService.showSuccess('El rol se actualizó exitosamente!');
            this.form.reset();
            this.accion = 'Crear';
            this.cerrarModal();
            this.obtenerRoles();
          },
          error: (error) => {
            this.errorHandlerService.showError(error, 'Error al actualizar el rol');
          }
        });
      }
    }
  }

  agregarCapasRol() {
    if (!this.capaSeleccionada || this.capaSeleccionada === '') {
      Swal.fire({
        title: '⚠ Atención',
        text: 'Debes seleccionar una capa antes de continuar.',
        icon: 'warning',
        confirmButtonText: 'Ok'
      });
      return; // Detiene la ejecución aquí
    }
    const parametros = {
      nombre_capa: this.capaSeleccionada,
      id_rol: this.id_rol_seleccionado
    };
    this.rolesService.saveCapasRol(parametros).subscribe({
      next: () => {
        Swal.fire({
          title: 'Éxito',
          text: 'La capa se relacionó al rol correctamente!',
          icon: 'success',
          showCancelButton: false,
          confirmButtonColor: '#3085d6',
          confirmButtonText: 'Ok'
        }).then(() => {
          this.capaSeleccionada = '';
          this.buscarCapasRol(this.id_rol_seleccionado);
          this.buscarCapasQueNoTienenRoles(this.id_rol_seleccionado);
        });
      },
      error: (error) => {
        this.errorHandlerService.showError(error, 'Error al relacionar la capa al rol');
      }
    });
  }
  
}
