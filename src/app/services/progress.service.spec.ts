import { TestBed } from '@angular/core/testing';
import { ProgressService, ProgressState } from './progress.service';

describe('ProgressService', () => {
  let service: ProgressService;
  let jasmineClock: jasmine.Clock;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = new ProgressService();
    jasmineClock = jasmine.clock();
    jasmineClock.install();
  });

  afterEach(() => {
    jasmineClock.uninstall();
    // Limpiar cualquier timeout pendiente
    service.resetProgress();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('startProgress', () => {
    it('should initialize progress state correctly', () => {
      service.startProgress('test-layer', 100000, 50000);
      
      const state = service.getCurrentProgress();
      expect(state.isLoading).toBe(true);
      expect(state.layerName).toBe('test-layer');
      expect(state.totalRecords).toBe(100000);
      expect(state.totalPages).toBe(2);
      expect(state.completedLotes).toBe(0);
      expect(state.loadedRecords).toBe(0);
      expect(state.percentage).toBe(0);
      expect(state.status).toBe('loading');
    });

    it('should cancel pending timeout from previous progress', () => {
      service.startProgress('layer1', 50000, 50000);
      service.completeProgress();
      
      // Avanzar tiempo pero no tanto como para que se resetee
      jasmineClock.tick(2000);
      
      // Iniciar nueva carga debería cancelar el timeout anterior
      service.startProgress('layer2', 100000, 50000);
      const state = service.getCurrentProgress();
      expect(state.layerName).toBe('layer2');
    });

    it('should calculate total pages correctly', () => {
      service.startProgress('test', 125000, 50000);
      const state = service.getCurrentProgress();
      expect(state.totalPages).toBe(3); // Math.ceil(125000/50000) = 3
    });
  });

  describe('updateProgress', () => {
    beforeEach(() => {
      service.startProgress('test-layer', 100000, 50000);
    });

    it('should update progress correctly', () => {
      service.updateProgress(1, 50000);
      
      const state = service.getCurrentProgress();
      expect(state.completedLotes).toBe(1);
      expect(state.loadedRecords).toBe(50000);
      expect(state.percentage).toBe(50);
    });

    it('should calculate percentage correctly', () => {
      service.updateProgress(1, 25000);
      let state = service.getCurrentProgress();
      expect(state.percentage).toBe(25);
      
      service.updateProgress(2, 25000);
      state = service.getCurrentProgress();
      expect(state.percentage).toBe(50);
    });

    it('should not exceed 100% percentage', () => {
      service.updateProgress(1, 60000); // Más de lo esperado
      const state = service.getCurrentProgress();
      expect(state.percentage).toBeLessThanOrEqual(100);
    });

    it('should accumulate loaded records', () => {
      service.updateProgress(1, 30000);
      service.updateProgress(2, 40000);
      
      const state = service.getCurrentProgress();
      expect(state.loadedRecords).toBe(70000);
    });
  });

  describe('completeProgress', () => {
    beforeEach(() => {
      service.startProgress('test-layer', 100000, 50000);
      service.updateProgress(1, 50000);
      service.updateProgress(2, 50000);
    });

    it('should mark progress as completed', () => {
      service.completeProgress();
      
      const state = service.getCurrentProgress();
      expect(state.isLoading).toBe(false);
      expect(state.status).toBe('completed');
      expect(state.percentage).toBe(100);
    });

    it('should schedule auto-reset after 5 seconds', () => {
      service.completeProgress();
      
      jasmineClock.tick(4999);
      let state = service.getCurrentProgress();
      expect(state.status).toBe('completed');
      
      jasmineClock.tick(2); // Total 5001ms
      state = service.getCurrentProgress();
      expect(state.status).toBe('idle');
    });

    it('should cancel auto-reset if new progress starts', () => {
      service.completeProgress();
      jasmineClock.tick(2000);
      
      // Iniciar nueva carga debería cancelar el reset
      service.startProgress('new-layer', 50000, 50000);
      jasmineClock.tick(4000); // Total 6000ms desde completeProgress
      
      const state = service.getCurrentProgress();
      expect(state.layerName).toBe('new-layer');
      expect(state.status).toBe('loading');
    });
  });

  describe('setError', () => {
    beforeEach(() => {
      service.startProgress('test-layer', 100000, 50000);
    });

    it('should set error state', () => {
      service.setError('Test error message');
      
      const state = service.getCurrentProgress();
      expect(state.isLoading).toBe(false);
      expect(state.status).toBe('error');
      expect(state.errorMessage).toBe('Test error message');
    });

    it('should cancel pending timeout when error occurs', () => {
      service.completeProgress();
      jasmineClock.tick(2000);
      
      service.setError('Error occurred');
      jasmineClock.tick(4000); // Total 6000ms
      
      const state = service.getCurrentProgress();
      expect(state.status).toBe('error');
      // No debería resetearse automáticamente
    });
  });

  describe('cancelProgress', () => {
    beforeEach(() => {
      service.startProgress('test-layer', 100000, 50000);
    });

    it('should mark progress as cancelled', () => {
      service.cancelProgress();
      
      const state = service.getCurrentProgress();
      expect(state.isLoading).toBe(false);
      expect(state.status).toBe('cancelled');
    });

    it('should schedule auto-reset after 3 seconds', () => {
      service.cancelProgress();
      
      jasmineClock.tick(2999);
      let state = service.getCurrentProgress();
      expect(state.status).toBe('cancelled');
      
      jasmineClock.tick(2); // Total 3001ms
      state = service.getCurrentProgress();
      expect(state.status).toBe('idle');
    });

    it('should emit cancel signal', (done) => {
      let emitted = false;
      service.cancel$.subscribe(() => {
        emitted = true;
        expect(emitted).toBe(true);
        done();
      });
      
      service.startProgress('test', 50000, 50000);
      service.cancelProgress();
    });
  });

  describe('resetProgress', () => {
    beforeEach(() => {
      service.startProgress('test-layer', 100000, 50000);
      service.updateProgress(1, 50000);
    });

    it('should reset progress to initial state', () => {
      service.resetProgress();
      
      const state = service.getCurrentProgress();
      expect(state.isLoading).toBe(false);
      expect(state.status).toBe('idle');
      expect(state.layerName).toBe('');
      expect(state.totalRecords).toBe(0);
      expect(state.loadedRecords).toBe(0);
      expect(state.percentage).toBe(0);
    });

    it('should cancel pending timeout', () => {
      service.completeProgress();
      jasmineClock.tick(2000);
      
      service.resetProgress();
      jasmineClock.tick(4000); // Total 6000ms
      
      const state = service.getCurrentProgress();
      expect(state.status).toBe('idle');
    });
  });

  describe('getCurrentProgress', () => {
    it('should return current progress state', () => {
      service.startProgress('test', 50000, 50000);
      const state = service.getCurrentProgress();
      
      expect(state).toBeDefined();
      expect(state.layerName).toBe('test');
    });

    it('should return initial state when no progress started', () => {
      const state = service.getCurrentProgress();
      
      expect(state.status).toBe('idle');
      expect(state.isLoading).toBe(false);
    });
  });

  describe('progress$ Observable', () => {
    it('should emit progress updates', (done) => {
      service.progress$.subscribe(state => {
        if (state.layerName === 'test-layer') {
          expect(state.isLoading).toBe(true);
          done();
        }
      });
      
      service.startProgress('test-layer', 50000, 50000);
    });

    it('should emit updates on progress changes', (done) => {
      let callCount = 0;
      service.progress$.subscribe((state) => {
        callCount++;
        // BehaviorSubject emite valor inicial (1), luego startProgress (2), luego updateProgress (3)
        if (callCount === 3) {
          // Verificar que el estado se actualizó correctamente después de updateProgress
          expect(state.loadedRecords).toBe(25000);
          expect(state.completedLotes).toBe(1);
          expect(state.percentage).toBe(50);
          done();
        }
      });
      
      service.startProgress('test', 50000, 50000);
      service.updateProgress(1, 25000);
    });
  });

  describe('cancel$ Observable', () => {
    it('should emit when progress is cancelled', (done) => {
      let emitted = false;
      service.cancel$.subscribe(() => {
        emitted = true;
        expect(emitted).toBe(true);
        done();
      });
      
      service.startProgress('test', 50000, 50000);
      service.cancelProgress();
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero total records', () => {
      service.startProgress('empty-layer', 0, 50000);
      const state = service.getCurrentProgress();
      expect(state.totalPages).toBe(0);
      expect(state.totalRecords).toBe(0);
    });

    it('should handle very large total records', () => {
      service.startProgress('large-layer', 10000000, 50000);
      const state = service.getCurrentProgress();
      expect(state.totalPages).toBe(200);
    });

    it('should handle progress updates exceeding total records', () => {
      service.startProgress('test', 50000, 50000);
      service.updateProgress(1, 60000); // Más de lo esperado
      
      const state = service.getCurrentProgress();
      expect(state.loadedRecords).toBe(60000);
      expect(state.percentage).toBeLessThanOrEqual(100);
    });
  });
});

