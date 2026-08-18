import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { ErrorHandlerService } from '../../shared/services/error-handler.service';
import { FormValidationUtil } from '../../shared/utils/form-validation.util';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-recupero',
  templateUrl: './recupero.component.html',
  styleUrls: ['./recupero.component.css']
})
export class RecuperoComponent implements OnInit {
  form: FormGroup;
  errorMessage: string = '';
  isLoading: boolean = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private errorHandler: ErrorHandlerService
  ) { 
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  ngOnInit(): void {
  }

  // Limpiar mensaje de error al enfocar el input
  limpiarError(): void {
    this.errorMessage = '';
  }

  // Función para volver al login
  volverLogin(): void {
    this.router.navigate(['/login']);
  }

  // Función para enviar email de recuperación
  enviarEmail(): void {
    if (!FormValidationUtil.validateAndMarkTouched(this.form)) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const email = this.form.value.email;
    const data = {
      email: email,
      url: window.location.origin // URL del frontend obtenida dinámicamente (Para generar el link de recuperación en el backend)
    };
    const url = environment.api + '/send-email';

    this.http.post(url, data).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        Swal.fire({
          icon: 'success',
          title: '¡Email enviado!',
          text: 'Se ha enviado un enlace de recuperación a tu correo electrónico. Por favor, revisa tu bandeja de entrada.',
          confirmButtonColor: '#FFB717',
          confirmButtonText: 'Entendido'
        }).then(() => {
          this.router.navigate(['/login']);
        });
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error:', error);
        this.errorMessage = 'Error al enviar el email. Por favor, intenta nuevamente.';
        this.errorHandler.showError(
          'No se pudo enviar el email. Por favor, verifica tu conexión e intenta nuevamente.',
          'Error'
        );
      }
    });
  }
}
