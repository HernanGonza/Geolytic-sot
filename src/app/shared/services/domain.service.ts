import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.prod';

/**
 * Servicio para métodos específicos del dominio de la aplicación
 * Contiene métodos que no pertenecen a servicios especializados específicos
 * pero que son necesarios para el funcionamiento de la aplicación
 * 
 * Métodos incluidos:
 * - getNodos(): Obtiene nodos de la red
 * - getSource(): Obtiene datos de una fuente específica (cortes)
 * - getQuejas(): Obtiene quejas (si se necesita en el futuro)
 */
@Injectable({
  providedIn: 'root'
})
export class DomainService {
  constructor(private httpClient: HttpClient) {}

  /**
   * Obtiene los nodos de la red
   * @returns Observable con datos de nodos
   */
  getNodos(): Observable<any> {
    return this.httpClient.get(environment.api + '/nodos');
  }

  /**
   * Obtiene datos de una fuente específica (usado para cortes)
   * @param dato - Identificador de la fuente
   * @returns Observable con datos de la fuente
   */
  getSource(dato: any): Observable<any> {
    return this.httpClient.get(environment.api + '/source/' + dato);
  }

  /**
   * Obtiene quejas (método disponible para uso futuro)
   * @returns Observable con datos de quejas
   */
  getQuejas(): Observable<any> {
    return this.httpClient.get(environment.api + '/quejas');
  }
}

