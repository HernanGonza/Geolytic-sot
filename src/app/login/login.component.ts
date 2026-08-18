import { AuthService } from '../core/services/auth.service';
import { StorageService } from '../core/services/storage.service';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { LoaderService } from '../services/loader.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit {
  loading = false;
  form: FormGroup;
  mensajeError:any
  mostrarRegistro: boolean = false;
  
  constructor(
    private fb: FormBuilder,
    private router: Router,
    private AuthService: AuthService,
    private storageService: StorageService,
    private loaderService: LoaderService
  ) {
    this.form = this.fb.group({
      usuario: ['', Validators.required],
      password: ['', Validators.required],
    });
  }

  ngOnInit(): void {}

  limpiarMensajeError() {
    this.mensajeError = '';
  }
  
  login() {
    if (this.form.invalid) {
      this.mensajeError = 'Debe ingresar usuario y contraseña';
      return;
    }
    this.loaderService.show();
    const parametros = {
      usuario: this.form.value.usuario,
      password: this.form.value.password,
    };
    this.AuthService.login(parametros).subscribe((res: any) => {
      if (res.status) {
        this.storageService.setToken(res.token);
        this.storageService.setId(res.datos.id_usuario);
        this.storageService.setRol(res.datos.id_rol);
        this.storageService.setUsuario(res.datos.nombre_persona);
        this.router.navigate(['/dashboard/visualizador']);
        this.loaderService.hide();
      } else {
        Swal.fire(res.mensaje);
        this.loaderService.hide();
      }
    });
  }

  registro() {
    this.router.navigate(['/registro']);
  }

  recupero_cuenta() {
    this.router.navigate(['/recupero']);
  }
}
