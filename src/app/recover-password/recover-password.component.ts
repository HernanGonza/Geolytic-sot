import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { ReactiveFormsModule } from '@angular/forms';
import { environment } from '../../environments/environment';

@Component({
    selector: 'app-recover-password',
    templateUrl: './recover-password.component.html',
    styleUrls: ['./recover-password.component.css']
})
export class RecoverPasswordComponent implements OnInit {
    
    form: FormGroup;
    token: string = '';
    route: ActivatedRoute;
    router: Router;

    constructor(private http: HttpClient, private fb: FormBuilder, route: ActivatedRoute, router: Router) {
        

        this.form = this.fb.group({
            password: ['', [Validators.required, Validators.minLength(8), this.passwordValidator]],
            confirmPassword: ['', [Validators.required, Validators.minLength(8), this.passwordValidator]]
        }, { validator: this.passwordMatchValidator });

        this.route = route;
        this.router = router;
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

    // Validador para verificar que las contraseñas coincidan
    passwordMatchValidator(form: FormGroup): ValidationErrors | null {
        const password = form.get('password')?.value;
        const confirmPassword = form.get('confirmPassword')?.value;
        return password === confirmPassword ? null : { 'mismatch': true };
    }

    ngOnInit(): void {
        this.token = this.route.snapshot.queryParams['token'];

        // Modo previsualización (solo desarrollo):
        // Permite abrir /recover-password?preview=1 para ver la pantalla
        // sin necesidad de token válido. No afecta producción.
        const preview = this.route.snapshot.queryParams['preview'];
        const isPreviewAllowed = !environment.production && (preview === '1' || preview === 'true');
        if (isPreviewAllowed) {
            return; // saltar validación y permitir ver el formulario
        }

        this.checkTokenValidity();
    }

    checkTokenValidity() {
        const token = this.token;
        this.http.post(`${environment.api}/validate-token`, {token: token}).subscribe(
            response => {
            
                
            },
            error => {
                console.error('Token is invalid', error);
                Swal.fire('El enlace es inválido o ha expirado');
                this.router.navigate(['/login']);
            }
        );
    }

    sendNewPassword(): void {
        if (this.form.invalid) {
            if (this.form.get('password')?.hasError('required') || this.form.get('confirmPassword')?.hasError('required')) {
                Swal.fire('Debe completar todos los campos');
            } else if (this.form.get('password')?.hasError('minlength') || this.form.get('confirmPassword')?.hasError('minlength')) {
                Swal.fire('La contraseña debe tener al menos 8 caracteres');
            } else if (this.form.get('password')?.hasError('hasUpperCase') || this.form.get('confirmPassword')?.hasError('hasUpperCase')) {
                Swal.fire('La contraseña debe contener al menos una mayúscula');
            } else {
                Swal.fire('Por favor, complete el formulario correctamente');
            }
            return;
        }

        const newPassword = this.form.get('password')?.value;
        const confirmPassword = this.form.get('confirmPassword')?.value;

        if (newPassword !== confirmPassword) {
            Swal.fire('Las contraseñas no coinciden');
            return;
        }
        fetch(`${environment.api}/usuarios/reset-password`, {
            method: 'POST',
            headers: {
            'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token: this.token,
                password: newPassword
            })
        })
        .then(response => response.json())
        .then(data => {
          
            Swal.fire('La contraseña ha sido cambiada con éxito');
            this.router.navigate(['/login']);
        })
        .catch(error => {
            console.error('Error resetting password', error);
            Swal.fire('Ha ocurrido un error al cambiar la contraseña');
        });
    }
}