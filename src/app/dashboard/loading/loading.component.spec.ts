import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoadingComponent } from './loading.component';
import { ProgressService, ProgressState } from 'src/app/services/progress.service';
import { Subject } from 'rxjs';

describe('LoadingComponent', () => {
  let component: LoadingComponent;
  let fixture: ComponentFixture<LoadingComponent>;
  let progressServiceSpy: jasmine.SpyObj<ProgressService>;
  let progressSubject: Subject<ProgressState>;

  beforeEach(async () => {
    progressSubject = new Subject<ProgressState>();
    const progressSpy = jasmine.createSpyObj('ProgressService', ['resetProgress', 'cancelProgress'], {
      progress$: progressSubject.asObservable()
    });

    await TestBed.configureTestingModule({
      declarations: [LoadingComponent],
      providers: [
        { provide: ProgressService, useValue: progressSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoadingComponent);
    component = fixture.componentInstance;
    progressServiceSpy = TestBed.inject(ProgressService) as jasmine.SpyObj<ProgressService>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
    it('should subscribe to progress service', () => {
      const initialState: ProgressState = {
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

      component.ngOnInit();
      progressSubject.next(initialState);

      expect(component.progressState).toEqual(initialState);
    });

    it('should update progress state when progress changes', () => {
      component.ngOnInit();

      const newState: ProgressState = {
        isLoading: true,
        currentPage: 1,
        totalPages: 5,
        completedLotes: 1,
        totalRecords: 100000,
        loadedRecords: 20000,
        percentage: 20,
        layerName: 'test-layer',
        status: 'loading'
      };

      progressSubject.next(newState);

      expect(component.progressState).toEqual(newState);
    });
  });

  describe('updateVisibility', () => {
    it('should show progress when loading', () => {
      const state: ProgressState = {
        isLoading: true,
        currentPage: 0,
        totalPages: 5,
        completedLotes: 0,
        totalRecords: 100000,
        loadedRecords: 0,
        percentage: 0,
        layerName: 'test',
        status: 'loading'
      };

      component.ngOnInit();
      progressSubject.next(state);

      expect(component.showProgress).toBe(true);
      expect(component.showError).toBe(false);
    });

    it('should show progress when completed', () => {
      const state: ProgressState = {
        isLoading: false,
        currentPage: 5,
        totalPages: 5,
        completedLotes: 5,
        totalRecords: 100000,
        loadedRecords: 100000,
        percentage: 100,
        layerName: 'test',
        status: 'completed'
      };

      component.ngOnInit();
      progressSubject.next(state);

      expect(component.showProgress).toBe(true);
      expect(component.showError).toBe(false);
    });

    it('should show progress when cancelled', () => {
      const state: ProgressState = {
        isLoading: false,
        currentPage: 2,
        totalPages: 5,
        completedLotes: 2,
        totalRecords: 100000,
        loadedRecords: 40000,
        percentage: 40,
        layerName: 'test',
        status: 'cancelled'
      };

      component.ngOnInit();
      progressSubject.next(state);

      expect(component.showProgress).toBe(true);
      expect(component.showError).toBe(false);
    });

    it('should show error when status is error', () => {
      const state: ProgressState = {
        isLoading: false,
        currentPage: 0,
        totalPages: 5,
        completedLotes: 0,
        totalRecords: 100000,
        loadedRecords: 0,
        percentage: 0,
        layerName: 'test',
        status: 'error',
        errorMessage: 'Test error'
      };

      component.ngOnInit();
      progressSubject.next(state);

      expect(component.showProgress).toBe(false);
      expect(component.showError).toBe(true);
    });

    it('should hide progress when idle', () => {
      const state: ProgressState = {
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

      component.ngOnInit();
      progressSubject.next(state);

      expect(component.showProgress).toBe(false);
      expect(component.showError).toBe(false);
    });
  });

  describe('getStatusText', () => {
    it('should return loading text when status is loading', () => {
      component.progressState = {
        ...component.progressState,
        status: 'loading',
        layerName: 'test-layer'
      };

      expect(component.getStatusText()).toBe('Cargando test-layer...');
    });

    it('should return completed text when status is completed', () => {
      component.progressState = {
        ...component.progressState,
        status: 'completed',
        layerName: 'test-layer'
      };

      expect(component.getStatusText()).toBe('Carga completada: test-layer');
    });

    it('should return error text when status is error', () => {
      component.progressState = {
        ...component.progressState,
        status: 'error',
        errorMessage: 'Test error message'
      };

      expect(component.getStatusText()).toBe('Error: Test error message');
    });

    it('should return empty string for other statuses', () => {
      component.progressState = {
        ...component.progressState,
        status: 'idle'
      };

      expect(component.getStatusText()).toBe('');
    });
  });

  describe('getProgressDetails', () => {
    it('should return progress details when loading', () => {
      component.progressState = {
        ...component.progressState,
        status: 'loading',
        completedLotes: 2,
        totalPages: 5,
        percentage: 40
      };

      expect(component.getProgressDetails()).toBe('Lote 2 de 5 (40%)');
    });

    it('should return total records when completed', () => {
      component.progressState = {
        ...component.progressState,
        status: 'completed',
        totalRecords: 100000
      };

      expect(component.getProgressDetails()).toBe('100000 registros cargados');
    });

    it('should return empty string for other statuses', () => {
      component.progressState = {
        ...component.progressState,
        status: 'idle'
      };

      expect(component.getProgressDetails()).toBe('');
    });
  });

  describe('getProgressBarWidth', () => {
    it('should return percentage as string with %', () => {
      component.progressState = {
        ...component.progressState,
        percentage: 45
      };

      expect(component.getProgressBarWidth()).toBe('45%');
    });

    it('should return 0% when percentage is 0', () => {
      component.progressState = {
        ...component.progressState,
        percentage: 0
      };

      expect(component.getProgressBarWidth()).toBe('0%');
    });

    it('should return 100% when percentage is 100', () => {
      component.progressState = {
        ...component.progressState,
        percentage: 100
      };

      expect(component.getProgressBarWidth()).toBe('100%');
    });
  });

  describe('shouldShowProgressBar', () => {
    it('should return true when loading and totalPages > 1', () => {
      component.progressState = {
        ...component.progressState,
        status: 'loading',
        totalPages: 5
      };

      expect(component.shouldShowProgressBar()).toBe(true);
    });

    it('should return false when not loading', () => {
      component.progressState = {
        ...component.progressState,
        status: 'completed',
        totalPages: 5
      };

      expect(component.shouldShowProgressBar()).toBe(false);
    });

    it('should return false when totalPages <= 1', () => {
      component.progressState = {
        ...component.progressState,
        status: 'loading',
        totalPages: 1
      };

      expect(component.shouldShowProgressBar()).toBe(false);
    });
  });

  describe('shouldShowPageInfo', () => {
    it('should return true when loading and totalPages > 1', () => {
      component.progressState = {
        ...component.progressState,
        status: 'loading',
        totalPages: 5
      };

      expect(component.shouldShowPageInfo()).toBe(true);
    });

    it('should return false when not loading', () => {
      component.progressState = {
        ...component.progressState,
        status: 'completed',
        totalPages: 5
      };

      expect(component.shouldShowPageInfo()).toBe(false);
    });
  });

  describe('closeError', () => {
    it('should call resetProgress on progress service', () => {
      component.closeError();
      expect(progressServiceSpy.resetProgress).toHaveBeenCalled();
    });
  });

  describe('closeCancelled', () => {
    it('should call resetProgress on progress service', () => {
      component.closeCancelled();
      expect(progressServiceSpy.resetProgress).toHaveBeenCalled();
    });
  });

  describe('cancelLoad', () => {
    it('should call cancelProgress on progress service', () => {
      component.cancelLoad();
      expect(progressServiceSpy.cancelProgress).toHaveBeenCalled();
    });
  });

  describe('getStatusClass', () => {
    it('should return "loading" for loading status', () => {
      component.progressState = { ...component.progressState, status: 'loading' };
      expect(component.getStatusClass()).toBe('loading');
    });

    it('should return "completed" for completed status', () => {
      component.progressState = { ...component.progressState, status: 'completed' };
      expect(component.getStatusClass()).toBe('completed');
    });

    it('should return "error" for error status', () => {
      component.progressState = { ...component.progressState, status: 'error' };
      expect(component.getStatusClass()).toBe('error');
    });

    it('should return "cancelled" for cancelled status', () => {
      component.progressState = { ...component.progressState, status: 'cancelled' };
      expect(component.getStatusClass()).toBe('cancelled');
    });

    it('should return empty string for idle status', () => {
      component.progressState = { ...component.progressState, status: 'idle' };
      expect(component.getStatusClass()).toBe('');
    });
  });

  describe('ngOnDestroy', () => {
    it('should unsubscribe from progress subscription', () => {
      component.ngOnInit();
      const subscription = component['progressSubscription'];
      
      component.ngOnDestroy();

      expect(subscription?.closed).toBe(true);
    });

    it('should handle destroy when no subscription exists', () => {
      component['progressSubscription'] = undefined;

      expect(() => component.ngOnDestroy()).not.toThrow();
    });
  });
});

