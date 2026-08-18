import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { ProgressService, ProgressState } from 'src/app/services/progress.service';

/**
 * Componente mejorado para mostrar progreso de carga de capas grandes
 * Muestra información detallada sobre el progreso de paginación
 * 
 * @author Sistema Geolytic
 * @version 1.0.0
 * @since 2024
 */
@Component({
  selector: 'app-loading',
  templateUrl: './loading.component.html',
  styleUrls: ['./loading.component.css']
})
export class LoadingComponent implements OnInit, OnDestroy {
  
  // Estado actual del progreso
  progressState: ProgressState = {
    isLoading: false,
    currentPage: 0,
    totalPages: 0,
    completedLotes: 0,
    totalRecords: 0,
    loadedRecords: 0,
    percentage: 0,
    layerName: '',
    status: 'idle'
  };

  // Suscripción al servicio de progreso
  private progressSubscription?: Subscription;

  // Flags para controlar la visibilidad
  showProgress = false;
  showError = false;

  constructor(private progressService: ProgressService) { }

  ngOnInit(): void {
    // Suscribirse a los cambios de progreso
    this.progressSubscription = this.progressService.progress$.subscribe(
      (state: ProgressState) => {
        this.progressState = state;
        this.updateVisibility(state);
      }
    );
  }

  ngOnDestroy(): void {
    // Limpiar suscripción para evitar memory leaks
    if (this.progressSubscription) {
      this.progressSubscription.unsubscribe();
    }
  }

  /**
   * Actualiza la visibilidad del componente basado en el estado
   * @param state - Estado actual del progreso
   */
  private updateVisibility(state: ProgressState): void {
    this.showProgress = state.isLoading || state.status === 'completed' || state.status === 'cancelled';
    this.showError = state.status === 'error';
  }

  /**
   * Obtiene el texto de estado para mostrar al usuario
   * @returns String con información del estado actual
   */
  getStatusText(): string {
    switch (this.progressState.status) {
      case 'loading':
        return `Cargando ${this.progressState.layerName}...`;
      case 'completed':
        return `Carga completada: ${this.progressState.layerName}`;
      case 'error':
        return `Error: ${this.progressState.errorMessage}`;
      default:
        return '';
    }
  }

  /**
   * Obtiene información detallada del progreso
   * @returns String con detalles del progreso
   */
  getProgressDetails(): string {
    if (this.progressState.status === 'loading') {
      return `Lote ${this.progressState.completedLotes} de ${this.progressState.totalPages} (${this.progressState.percentage}%)`;
    }
    
    if (this.progressState.status === 'completed') {
      return `${this.progressState.totalRecords} registros cargados`;
    }
    
    return '';
  }

  /**
   * Calcula el ancho de la barra de progreso
   * @returns Porcentaje para el ancho de la barra
   */
  getProgressBarWidth(): string {
    return `${this.progressState.percentage}%`;
  }

  /**
   * Verifica si debe mostrar la barra de progreso
   * @returns true si debe mostrar la barra
   */
  shouldShowProgressBar(): boolean {
    return this.progressState.status === 'loading' && this.progressState.totalPages > 1;
  }

  /**
   * Verifica si debe mostrar información de páginas
   * @returns true si debe mostrar información de páginas
   */
  shouldShowPageInfo(): boolean {
    return this.progressState.status === 'loading' && this.progressState.totalPages > 1;
  }

  /**
   * Maneja el click en el botón de cerrar error
   */
  closeError(): void {
    this.progressService.resetProgress();
  }

  /**
   * Maneja el click en el botón de cerrar mensaje de cancelado
   */
  closeCancelled(): void {
    this.progressService.resetProgress();
  }

  /**
   * Maneja el click en el botón de cancelar carga
   */
  cancelLoad(): void {
    this.progressService.cancelProgress();
  }

  /**
   * Obtiene la clase CSS para el estado actual
   * @returns String con las clases CSS
   */
  getStatusClass(): string {
    switch (this.progressState.status) {
      case 'loading':
        return 'loading';
      case 'completed':
        return 'completed';
      case 'error':
        return 'error';
      case 'cancelled':
        return 'cancelled';
      default:
        return '';
    }
  }
}
