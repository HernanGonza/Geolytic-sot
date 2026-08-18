import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PublicMapCreateRequest, PublicMapCreateResponse, PublicMapGetResponse } from '../../../shared/models/public-map-snapshot.model';

/**
 * API para "mapa público" (snapshot) materializado por backend:
 * - POST protegido: el backend consulta BD y cachea data
 * - GET público: devuelve data cacheada
 */
@Injectable({
  providedIn: 'root'
})
export class SnapshotApiService {
  private readonly BASE_URL = `${environment.api}`;

  constructor(private http: HttpClient) {}

  /**
   * Crea un mapa público en el backend (protegido) y devuelve token + publicUrl.
   */
  createPublicMapSnapshot(payload: PublicMapCreateRequest): Observable<PublicMapCreateResponse> {
    return this.http.post<PublicMapCreateResponse>(`${this.BASE_URL}/guardar-mapa-publico`, payload);
  }

  /**
   * Obtiene un mapa público por token (público).
   */
  getPublicMapSnapshot(token: string): Observable<PublicMapGetResponse> {
    return this.http.get<PublicMapGetResponse>(`${this.BASE_URL}/obtener-mapa-publico/${encodeURIComponent(token)}`);
  }
}


