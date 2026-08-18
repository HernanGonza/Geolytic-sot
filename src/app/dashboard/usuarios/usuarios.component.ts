// src/app/usuarios/usuarios.component.ts
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UsuariosService } from '../../features/usuarios/services/usuarios.service';
import { CapasService } from '../../features/capas/services/capas.service';
import { RolesService } from '../../features/roles/services/roles.service';
import { StorageService } from '../../core/services/storage.service';
import { LoaderService } from 'src/app/services/loader.service';
import { ConfirmationService } from '../../shared/services/confirmation.service';
import { ErrorHandlerService } from '../../shared/services/error-handler.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-usuarios',
  templateUrl: './usuarios.component.html',
  styleUrls: ['./usuarios.component.css'],
})
export class UsuariosComponent implements OnInit {
  usuarios: any[] = [];
  roles: any[] = [];
  form: FormGroup;
  form_bloqueo: FormGroup;
  showModal: boolean = false;
  showModalCapas: boolean = false;
  accion: string = 'Crear';
  usuarioSeleccionado: any = null;
  filtro: any;
  capas: any;
  capasbloc: any;
  id_usuario_bloc: any;
  selectedCapas: string | null = null;
  uniqueCapas: string[] = [];
  resultado: string = '';
  rol: number | null = null;
  capasUsuarios: any;
  capassinasignar: any;
  // capasbloc:any
  capaSeleccionada: string = '';
  id_usuario_seleccionado: any;

  constructor(
    private usuariosService: UsuariosService,
    private capasService: CapasService,
    private rolesService: RolesService,
    private storageService: StorageService,
    private fb: FormBuilder,
    private loaderService: LoaderService,
    private confirmationService: ConfirmationService,
    private errorHandlerService: ErrorHandlerService
  ) {
    this.form = this.fb.group({
      id_usuario: [null],
      username: ['', Validators.required],
      password: ['', Validators.required],
      email: ['', Validators.required],
      nombre_persona: ['', Validators.required],
      id_rol: [null, Validators.required],
      estado: ['', Validators.required],
      id_dominio: [null, Validators.required],
    });

    this.form_bloqueo = this.fb.group({
      id_usuario: [null],
      selectedCapas: [null],
    });
  }

  ngOnInit(): void {
    // Cargar rol del usuario desde StorageService
    this.rol = this.storageService.getRolAsNumber();
    this.cargarUsuarios();
    this.obtenerRoles();
    this.obtenerCapas(this.selectedCapas);
  }

  obtenerCapas(filtro: any) {
    this.loaderService.show(); // Mostrar loader
    this.capasService.getCapasListado(filtro).subscribe((res: any) => {
      this.capas = res;

      this.loaderService.hide(); // Mostrar loader
      //  return false
      this.uniqueCapas = [
        ...new Set((res as any[]).flatMap((row) => row.nombre)),
      ];
    });
  }

  obtenerRoles() {
    this.rolesService.getRoles().subscribe((data: any[]) => {
      this.roles = data;
    });
  }

  cargarUsuarios() {
    this.usuariosService.getUsuarios().subscribe((data) => {
      // Ordena de menor a mayor por ID de usuario para una visualización consistente
      this.usuarios = (data || []).slice().sort((a: any, b: any) => (a?.id_usuario ?? 0) - (b?.id_usuario ?? 0));
    });
  }

  nuevoUsuario() {
    this.form.reset();
    this.accion = 'Crear';
    this.showModal = true;
  }

  editarUsuario(usuario: any) {
    this.form.patchValue(usuario);
    this.accion = 'Editar';
    this.showModal = true;
  }

  CapasUsuario(usuario: any) {
    this.accion = 'Capas del Usuario';
    this.id_usuario_seleccionado = usuario.id_usuario;

    this.showModalCapas = true;
    this.buscarCapasUsuario(usuario.id_usuario);
    this.buscarCapasQueNoTienenUsuarios(usuario.id_usuario);
  }

  buscarCapasBloc(usuario) {
    this.usuariosService.getCapasBloc(usuario).subscribe((data) => {
      this.capasbloc = data.datos;
    });
  }

  grabarBloque(): void {
    if (!this.selectedCapas) {
      this.resultado = 'No se ha seleccionado ninguna capa.';
    } else if (Array.isArray(this.selectedCapas)) {
      this.resultado = `Seleccionaste: ${this.selectedCapas.join(', ')}`;
    } else {
      this.resultado = `Seleccionaste: ${this.selectedCapas}`; // Es un solo valor
    }

    const parametros = {
      capas: this.selectedCapas,
      id_usuario: this.id_usuario_bloc,
    };
    this.usuariosService.grabaCapasBloc(parametros).subscribe((data) => {
      this.showModalCapas = false;
    });
    // this.grabarBloque(this.selectedCapas);
  }

  accion_form() {
    if (this.accion === 'Crear') {
      this.usuariosService.createUsuario(this.form.value).subscribe((data) => {
        this.cargarUsuarios();
        this.showModal = false;
      });
    } else if (this.accion === 'Editar') {
      this.usuariosService.updateUsuario(
        this.form.value.id_usuario,
        this.form.value
      ).subscribe((data) => {
        this.cargarUsuarios();
        this.showModal = false;
      });
    }
  }

  eliminarUsuario(id: number) {
    this.confirmationService.confirmDelete('usuario').then((confirmed) => {
      if (confirmed) {
        this.loaderService.show();
        this.usuariosService.deleteUsuario(id).subscribe({
          next: (data) => {
            this.loaderService.hide();
            this.errorHandlerService.showSuccess('Usuario eliminado correctamente');
            this.cargarUsuarios();
          },
          error: (error) => {
            this.loaderService.hide();
            this.errorHandlerService.showError(error, 'Error al eliminar el usuario');
          }
        });
      }
    });
  }

  cerrarModalCapas() {
    this.showModalCapas = false;
  }

  agregarCapasUsuario() {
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
      id_usuario: this.id_usuario_seleccionado,
    };
  
    this.usuariosService.saveCapasUsuario(parametros).subscribe(() => {
      Swal.fire({
        title: 'Gracias',
        text: `La capa se relacionó al usuario correctamente!`,
        icon: 'success',
        confirmButtonColor: '#3085d6',
        confirmButtonText: 'Ok',
      }).then(() => {
        this.capaSeleccionada='';
        this.buscarCapasUsuario(this.id_usuario_seleccionado);
        this.buscarCapasQueNoTienenUsuarios(this.id_usuario_seleccionado);
      });
    });
  }
  

  buscarCapasUsuario(usuario) {
    this.usuariosService.getCapasUsuario(usuario).subscribe((data) => {
      this.capasUsuarios = data;
    });
  }

  buscarCapasQueNoTienenUsuarios(usuario) {
    
    this.usuariosService.getCapasUsuarioNulos(usuario).subscribe((data) => {
      this.capassinasignar = data;
    });
  }

  eliminarCapasUsuario(usuario) {
    this.usuariosService.deleteCapasUsuario(usuario.id).subscribe((data) => {
      Swal.fire({
        title: 'Exito',
        text: `La capa relacionada se elimino exitosamente!`,
        icon: 'success',
        showCancelButton: false,
        confirmButtonColor: '#3085d6',
        confirmButtonText: 'Ok',
      }).then((result) => {
        this.capasUsuarios=[]
        this.buscarCapasUsuario(usuario.id_usuario);
      });
    });
  }
}
