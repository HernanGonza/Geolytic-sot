import { TestBed } from '@angular/core/testing';
import { ErrorHandlerService } from './error-handler.service';
import Swal from 'sweetalert2';

describe('ErrorHandlerService', () => {
  let service: ErrorHandlerService;
  let swalFireSpy: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ErrorHandlerService);
    
    // Mock SweetAlert2
    swalFireSpy = spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('extractErrorMessage', () => {
    it('should extract error from error.error.error', () => {
      const error = {
        error: {
          error: 'Error message from backend'
        }
      };
      
      const message = service.extractErrorMessage(error);
      expect(message).toBe('Error message from backend');
    });

    it('should extract error from error.error.message', () => {
      const error = {
        error: {
          message: 'Error message'
        }
      };
      
      const message = service.extractErrorMessage(error);
      expect(message).toBe('Error message');
    });

    it('should extract error from error.message', () => {
      const error = {
        message: 'Network error'
      };
      
      const message = service.extractErrorMessage(error);
      expect(message).toBe('Network error');
    });

    it('should return default message when no error message found', () => {
      const error = {};
      const message = service.extractErrorMessage(error);
      expect(message).toBe('Ocurrió un error');
    });

    it('should use custom default message', () => {
      const error = {};
      const message = service.extractErrorMessage(error, 'Custom error');
      expect(message).toBe('Custom error');
    });

    it('should prioritize error.error.error over error.error.message', () => {
      const error = {
        error: {
          error: 'Priority error',
          message: 'Secondary error'
        }
      };
      
      const message = service.extractErrorMessage(error);
      expect(message).toBe('Priority error');
    });
  });

  describe('showError', () => {
    it('should show error dialog with extracted message', () => {
      const error = {
        error: {
          error: 'Test error message'
        }
      };
      
      service.showError(error);
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: 'Error',
        text: 'Test error message',
        icon: 'error',
        confirmButtonText: 'Ok'
      });
    });

    it('should use default message when error extraction fails', () => {
      const error = {};
      service.showError(error);
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: 'Error',
        text: 'Ocurrió un error',
        icon: 'error',
        confirmButtonText: 'Ok'
      });
    });

    it('should use custom title', () => {
      const error = { error: { error: 'Test' } };
      service.showError(error, 'Ocurrió un error', 'Custom Title');
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: 'Custom Title',
        text: 'Test',
        icon: 'error',
        confirmButtonText: 'Ok'
      });
    });
  });

  describe('showSuccess', () => {
    it('should show success dialog', () => {
      service.showSuccess('Operation completed');
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: 'Éxito',
        text: 'Operation completed',
        icon: 'success',
        confirmButtonText: 'Ok'
      });
    });

    it('should use custom title', () => {
      service.showSuccess('Operation completed', 'Success');
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: 'Success',
        text: 'Operation completed',
        icon: 'success',
        confirmButtonText: 'Ok'
      });
    });
  });

  describe('handleError', () => {
    it('should show error dialog and execute callback on confirm', async () => {
      const error = { error: { error: 'Test error' } };
      const callback = jasmine.createSpy('callback');
      
      await service.handleError(error, 'Default', callback);
      
      expect(swalFireSpy).toHaveBeenCalled();
      expect(callback).toHaveBeenCalled();
    });

    it('should show error dialog without callback', async () => {
      const error = { error: { error: 'Test error' } };
      
      await service.handleError(error);
      
      expect(swalFireSpy).toHaveBeenCalled();
    });

    it('should extract error message correctly', async () => {
      const error = {
        error: {
          message: 'Error message'
        }
      };
      
      await service.handleError(error);
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: 'Error',
        text: 'Error message',
        icon: 'error',
        confirmButtonText: 'Ok'
      });
    });
  });
});

