import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

interface NormalizedHttpError {
  code: number;
  message: string;
  errors?: any;
  raw?: any;
}

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error && error.status === 422) {
          const normalized: NormalizedHttpError = {
            code: 422,
            message: this.extractMessage(error),
            errors: (error.error && (error.error.errors || error.error.details)) || undefined,
            raw: error.error
          };
          return throwError(() => normalized);
        }

        return throwError(() => error);
      })
    );
  }

  private extractMessage(error: HttpErrorResponse): string {
    const payload = error.error;
    if (!payload) return 'Solicitud no procesable (422).';

    if (typeof payload === 'string') return payload;

    if (payload.message) {
      if (Array.isArray(payload.message)) return payload.message.join(', ');
      if (typeof payload.message === 'object') return JSON.stringify(payload.message);
      return String(payload.message);
    }

    if (payload.error) return String(payload.error);

    return 'Solicitud no procesable (422).';
  }
}


