// src/app/registro-usuarios/registro-usuarios.component.ts
import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { UsuariosService } from '../features/usuarios/services/usuarios.service';
import { Route, Router } from '@angular/router';
import { LoaderService } from '../services/loader.service';
import { ErrorHandlerService } from '../shared/services/error-handler.service';
import { FormValidationUtil } from '../shared/utils/form-validation.util';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-registro-usuarios',
  templateUrl: './registro-usuarios.component.html',
  styleUrls: ['./registro-usuarios.component.css']
})
export class RegistroUsuariosComponent implements OnInit {
  form: FormGroup;
  showModal: boolean = false;
  accion: string = 'Registrar';
  noUppercase:any
  constructor(
    private usuariosService: UsuariosService,
    private fb: FormBuilder,
    private router: Router,
    private loaderService: LoaderService,
    private errorHandler: ErrorHandlerService
  ) {
    this.form = this.fb.group({
      username: ['', [Validators.required, this.noSpaces]],
      password: ['', [Validators.required, Validators.minLength(8), this.passwordValidator]],
      confirmPassword: ['', [Validators.required, Validators.minLength(8), this.passwordValidator]],
      nombre_persona: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      estado: ['activo', Validators.required],
    }, { validator: this.passwordMatchValidator });
  }

  noSpaces(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
    return /\s/.test(value) ? { hasSpaces: true } : null;
  }

  volver() {
    this.router.navigate(['/login']);
  }

  ngOnInit(): void { }

  passwordMatchValidator(form: FormGroup) {
    return form.controls['password'].value === form.controls['confirmPassword'].value 
      ? null : { 'mismatch': true };
  }

  // Validador personalizado para verificar que la contraseña tenga al menos una mayúscula
  passwordValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.value;
    if (!password) {
      return null; // Si está vacío, el Validators.required se encargará
    }
    const hasUpperCase = /[A-Z]/.test(password);
    if (!hasUpperCase) {
      return { hasUpperCase: true };
    }
    return null;
  }

  onSubmit() {
    if (!FormValidationUtil.validateAndMarkTouched(this.form)) {
      if (this.form.get('password')?.hasError('required') || this.form.get('confirmPassword')?.hasError('required')) {
        this.errorHandler.showError('Debe completar todos los campos');
      } else if (this.form.get('password')?.hasError('minlength') || this.form.get('confirmPassword')?.hasError('minlength')) {
        this.errorHandler.showError('La contraseña debe tener al menos 8 caracteres');
      } else if (this.form.get('password')?.hasError('hasUpperCase') || this.form.get('confirmPassword')?.hasError('hasUpperCase')) {
        this.errorHandler.showError('La contraseña debe contener al menos una mayúscula');
      } else if (this.form.errors?.['mismatch']) {
        this.errorHandler.showError('Las contraseñas no coinciden');
      } else {
        this.errorHandler.showError('Por favor, complete el formulario correctamente');
      }
      return;
    }

    this.loaderService.show();
    const { confirmPassword, ...userData } = this.form.value;
    this.usuariosService.registerUsuario(userData).subscribe((data) => {
      this.loaderService.hide();
      this.errorHandler.showSuccess('Usuario registrado con éxito');
      this.router.navigate(['/registro']);
      this.form.reset();
    }, (error) => {
      this.loaderService.hide();
      this.errorHandler.handleError(error, error.error?.error || 'Error al registrar usuario');
    });
  }
}

