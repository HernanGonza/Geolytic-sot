import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { HTTP_INTERCEPTORS, HttpClient } from '@angular/common/http';
import { ErrorInterceptor } from './error.interceptor';
import { HttpErrorResponse } from '@angular/common/http';

describe('ErrorInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: HTTP_INTERCEPTORS,
          useClass: ErrorInterceptor,
          multi: true
        }
      ]
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    const interceptor = new ErrorInterceptor();
    expect(interceptor).toBeTruthy();
  });

  describe('422 Error Normalization', () => {
    it('should normalize 422 error with string message', () => {
      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.code).toBe(422);
          expect(error.message).toBe('Error message');
          expect(error.errors).toBeUndefined();
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush('Error message', { status: 422, statusText: 'Unprocessable Entity' });
    });

    it('should normalize 422 error with object message (string)', () => {
      const errorResponse = {
        message: 'Validation failed'
      };

      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.code).toBe(422);
          expect(error.message).toBe('Validation failed');
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(errorResponse, { status: 422, statusText: 'Unprocessable Entity' });
    });

    it('should normalize 422 error with object message (array)', () => {
      const errorResponse = {
        message: ['Error 1', 'Error 2', 'Error 3']
      };

      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.code).toBe(422);
          expect(error.message).toBe('Error 1, Error 2, Error 3');
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(errorResponse, { status: 422, statusText: 'Unprocessable Entity' });
    });

    it('should normalize 422 error with object message (object)', () => {
      const errorResponse = {
        message: { field: 'value', error: 'message' }
      };

      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.code).toBe(422);
          expect(error.message).toContain('field');
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(errorResponse, { status: 422, statusText: 'Unprocessable Entity' });
    });

    it('should normalize 422 error with errors array', () => {
      const errorResponse = {
        errors: [
          { field: 'email', message: 'Invalid email' },
          { field: 'password', message: 'Too short' }
        ]
      };

      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.code).toBe(422);
          expect(error.errors).toEqual(errorResponse.errors);
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(errorResponse, { status: 422, statusText: 'Unprocessable Entity' });
    });

    it('should normalize 422 error with details array', () => {
      const errorResponse = {
        details: [
          { field: 'name', message: 'Required' }
        ]
      };

      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.code).toBe(422);
          expect(error.errors).toEqual(errorResponse.details);
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(errorResponse, { status: 422, statusText: 'Unprocessable Entity' });
    });

    it('should normalize 422 error with error property', () => {
      const errorResponse = {
        error: 'Custom error message'
      };

      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.code).toBe(422);
          expect(error.message).toBe('Custom error message');
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(errorResponse, { status: 422, statusText: 'Unprocessable Entity' });
    });

    it('should normalize 422 error without payload', () => {
      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.code).toBe(422);
          expect(error.message).toBe('Solicitud no procesable (422).');
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(null, { status: 422, statusText: 'Unprocessable Entity' });
    });

    it('should include raw error in normalized error', () => {
      const errorResponse = {
        message: 'Test error',
        customField: 'custom value'
      };

      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error.code).toBe(422);
          expect(error.raw).toEqual(errorResponse);
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(errorResponse, { status: 422, statusText: 'Unprocessable Entity' });
    });
  });

  describe('Other Errors', () => {
    it('should pass through non-422 errors unchanged', () => {
      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(404);
          expect((error as any).code).toBeUndefined();
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(null, { status: 404, statusText: 'Not Found' });
    });

    it('should pass through 500 errors unchanged', () => {
      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(500);
          expect((error as any).code).toBeUndefined();
        }
      });

      const req = httpMock.expectOne('/test');
      req.flush(null, { status: 500, statusText: 'Internal Server Error' });
    });

    it('should pass through network errors unchanged', () => {
      httpClient.get('/test').subscribe({
        next: () => fail('should have failed'),
        error: (error) => {
          expect(error).toBeTruthy();
          expect((error as any).code).toBeUndefined();
        }
      });

      const req = httpMock.expectOne('/test');
      req.error(new ErrorEvent('Network error'));
    });
  });
});

