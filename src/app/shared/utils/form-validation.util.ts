import { FormGroup } from '@angular/forms';

/**
 * Utilidades para validación de formularios
 * Elimina duplicación de código de validación entre componentes
 */
export class FormValidationUtil {
  /**
   * Marca todos los campos de un formulario como touched para mostrar errores de validación
   * @param form - FormGroup a validar
   */
  static markAllFieldsAsTouched(form: FormGroup): void {
    Object.keys(form.controls).forEach(key => {
      form.get(key)?.markAsTouched();
    });
  }

  /**
   * Valida un formulario y marca todos los campos como touched si es inválido
   * @param form - FormGroup a validar
   * @returns true si el formulario es válido, false en caso contrario
   */
  static validateAndMarkTouched(form: FormGroup): boolean {
    if (form.invalid) {
      this.markAllFieldsAsTouched(form);
      return false;
    }
    return true;
  }
}

