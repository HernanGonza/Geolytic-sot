import { TestBed } from '@angular/core/testing';
import { ConfirmationService } from './confirmation.service';
import Swal from 'sweetalert2';

describe('ConfirmationService', () => {
  let service: ConfirmationService;
  let swalFireSpy: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConfirmationService);
    
    // Mock SweetAlert2
    swalFireSpy = spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: false } as any));
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('confirmDelete', () => {
    it('should show delete confirmation dialog', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      const result = await service.confirmDelete('usuario');
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: '¿Estás seguro?',
        text: 'Esta acción eliminará el usuario permanentemente',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
      });
      expect(result).toBe(true);
    });

    it('should show delete confirmation with item display name', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      await service.confirmDelete('usuario', 'Juan Pérez');
      
      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          text: 'Esta acción eliminará "Juan Pérez" permanentemente'
        })
      );
    });

    it('should return false when user cancels', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: false } as any));
      
      const result = await service.confirmDelete('usuario');
      expect(result).toBe(false);
    });
  });

  describe('confirm', () => {
    it('should show generic confirmation dialog with default values', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      await service.confirm('Test Title', 'Test Message');
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: 'Test Title',
        text: 'Test Message',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí',
        cancelButtonText: 'Cancelar'
      });
    });

    it('should show confirmation with custom icon', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      await service.confirm('Title', 'Message', 'question');
      
      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          icon: 'question'
        })
      );
    });

    it('should show confirmation with custom button texts', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      await service.confirm('Title', 'Message', 'info', 'Confirmar', 'No');
      
      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          confirmButtonText: 'Confirmar',
          cancelButtonText: 'No'
        })
      );
    });

    it('should return true when user confirms', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      const result = await service.confirm('Title', 'Message');
      expect(result).toBe(true);
    });

    it('should return false when user cancels', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: false } as any));
      
      const result = await service.confirm('Title', 'Message');
      expect(result).toBe(false);
    });
  });

  describe('confirmActivate', () => {
    it('should show activate confirmation dialog', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      await service.confirmActivate('usuario');
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: '¿Estás seguro?',
        text: '¿Deseas dar de alta el usuario?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#28a745',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, dar de alta',
        cancelButtonText: 'Cancelar'
      });
    });

    it('should show activate confirmation with item display name', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      await service.confirmActivate('usuario', 'Juan Pérez');
      
      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          text: '¿Deseas dar de alta "Juan Pérez"?'
        })
      );
    });

    it('should return true when user confirms', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      const result = await service.confirmActivate('usuario');
      expect(result).toBe(true);
    });
  });

  describe('confirmDeactivate', () => {
    it('should show deactivate confirmation dialog', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      await service.confirmDeactivate('usuario');
      
      expect(swalFireSpy).toHaveBeenCalledWith({
        title: '¿Estás seguro?',
        text: '¿Deseas dar de baja el usuario?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, dar de baja',
        cancelButtonText: 'Cancelar'
      });
    });

    it('should show deactivate confirmation with item display name', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      await service.confirmDeactivate('usuario', 'Juan Pérez');
      
      expect(swalFireSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          text: '¿Deseas dar de baja "Juan Pérez"?'
        })
      );
    });

    it('should return true when user confirms', async () => {
      swalFireSpy.and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      
      const result = await service.confirmDeactivate('usuario');
      expect(result).toBe(true);
    });
  });
});

