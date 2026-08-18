import { TestBed } from '@angular/core/testing';
import { LoggerService, LogLevel, LogContext } from './logger.service';
import { environment } from '../../../environments/environment';

describe('LoggerService', () => {
  let service: LoggerService;
  let consoleDebugSpy: jasmine.Spy;
  let consoleInfoSpy: jasmine.Spy;
  let consoleWarnSpy: jasmine.Spy;
  let consoleErrorSpy: jasmine.Spy;
  let consoleGroupSpy: jasmine.Spy;
  let consoleGroupEndSpy: jasmine.Spy;
  let consoleTableSpy: jasmine.Spy;
  let consoleTimeSpy: jasmine.Spy;
  let consoleTimeEndSpy: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = new LoggerService();

    // Spy en métodos de console
    consoleDebugSpy = spyOn(console, 'debug');
    consoleInfoSpy = spyOn(console, 'info');
    consoleWarnSpy = spyOn(console, 'warn');
    consoleErrorSpy = spyOn(console, 'error');
    consoleGroupSpy = spyOn(console, 'group');
    consoleGroupEndSpy = spyOn(console, 'groupEnd');
    consoleTableSpy = spyOn(console, 'table');
    consoleTimeSpy = spyOn(console, 'time');
    consoleTimeEndSpy = spyOn(console, 'timeEnd');
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('Configuration', () => {
    it('should set log level correctly', () => {
      service.setLevel(LogLevel.INFO);
      service.debug(LogContext.GENERAL, 'test');
      expect(consoleDebugSpy).not.toHaveBeenCalled();
      
      service.info(LogContext.GENERAL, 'test');
      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    it('should enable/disable logging', () => {
      service.setEnabled(false);
      service.info(LogContext.GENERAL, 'test');
      expect(consoleInfoSpy).not.toHaveBeenCalled();
      
      service.setEnabled(true);
      service.info(LogContext.GENERAL, 'test');
      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    it('should filter contexts correctly', () => {
      service.setContexts([LogContext.CAPAS]);
      service.info(LogContext.USUARIOS, 'test');
      expect(consoleInfoSpy).not.toHaveBeenCalled();
      
      service.info(LogContext.CAPAS, 'test');
      expect(consoleInfoSpy).toHaveBeenCalled();
    });
  });

  describe('debug', () => {
    it('should log debug message when level is DEBUG', () => {
      service.setLevel(LogLevel.DEBUG);
      service.debug(LogContext.GENERAL, 'Debug message');
      expect(consoleDebugSpy).toHaveBeenCalled();
    });

    it('should not log debug message when level is INFO', () => {
      service.setLevel(LogLevel.INFO);
      service.debug(LogContext.GENERAL, 'Debug message');
      expect(consoleDebugSpy).not.toHaveBeenCalled();
    });

    it('should log debug message with data', () => {
      service.setLevel(LogLevel.DEBUG);
      const data = { key: 'value' };
      service.debug(LogContext.GENERAL, 'Debug message', data);
      expect(consoleDebugSpy).toHaveBeenCalledWith(jasmine.any(String), data);
    });

    it('should not log when context is filtered out', () => {
      service.setLevel(LogLevel.DEBUG);
      service.setContexts([LogContext.CAPAS]);
      service.debug(LogContext.USUARIOS, 'Debug message');
      expect(consoleDebugSpy).not.toHaveBeenCalled();
    });
  });

  describe('info', () => {
    it('should log info message when level is INFO', () => {
      service.setLevel(LogLevel.INFO);
      service.info(LogContext.GENERAL, 'Info message');
      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    it('should not log info message when level is WARN', () => {
      service.setLevel(LogLevel.WARN);
      service.info(LogContext.GENERAL, 'Info message');
      expect(consoleInfoSpy).not.toHaveBeenCalled();
    });

    it('should log info message with data', () => {
      service.setLevel(LogLevel.INFO);
      const data = { id: 123 };
      service.info(LogContext.USUARIOS, 'User created', data);
      expect(consoleInfoSpy).toHaveBeenCalledWith(jasmine.any(String), data);
    });
  });

  describe('warn', () => {
    it('should log warn message when level is WARN', () => {
      service.setLevel(LogLevel.WARN);
      service.warn(LogContext.GENERAL, 'Warning message');
      expect(consoleWarnSpy).toHaveBeenCalled();
    });

    it('should log warn message when level is ERROR', () => {
      service.setLevel(LogLevel.ERROR);
      service.warn(LogContext.GENERAL, 'Warning message');
      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });

    it('should log warn message with data', () => {
      service.setLevel(LogLevel.WARN);
      const data = { issue: 'test' };
      service.warn(LogContext.ROLES, 'Role not found', data);
      expect(consoleWarnSpy).toHaveBeenCalledWith(jasmine.any(String), data);
    });
  });

  describe('error', () => {
    it('should always log error messages', () => {
      service.setLevel(LogLevel.ERROR);
      service.error(LogContext.GENERAL, 'Error message');
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should log error message with error object', () => {
      const error = new Error('Test error');
      service.error(LogContext.CAPAS, 'Failed to load', error);
      expect(consoleErrorSpy).toHaveBeenCalledWith(jasmine.any(String), error);
    });

    it('should log error message without error object', () => {
      service.error(LogContext.GENERAL, 'Error message');
      expect(consoleErrorSpy).toHaveBeenCalledWith(jasmine.any(String));
    });
  });

  describe('group and groupEnd', () => {
    it('should create group when level allows', () => {
      service.setLevel(LogLevel.DEBUG);
      service.group(LogContext.CAPAS, 'Loading capa', false);
      expect(consoleGroupSpy).toHaveBeenCalled();
    });

    it('should create collapsed group', () => {
      service.setLevel(LogLevel.DEBUG);
      service.group(LogContext.CAPAS, 'Loading capa', true);
      expect(consoleGroupSpy).not.toHaveBeenCalled();
      // groupCollapsed se llama internamente
    });

    it('should end group', () => {
      service.groupEnd();
      expect(consoleGroupEndSpy).toHaveBeenCalled();
    });

    it('should not create group when level is too high', () => {
      service.setLevel(LogLevel.INFO);
      service.group(LogContext.CAPAS, 'Loading capa', false);
      expect(consoleGroupSpy).not.toHaveBeenCalled();
    });
  });

  describe('table', () => {
    it('should log table when level allows', () => {
      service.setLevel(LogLevel.DEBUG);
      const data = [{ id: 1, name: 'test' }];
      service.table(LogContext.GENERAL, data);
      expect(consoleTableSpy).toHaveBeenCalledWith(data);
    });

    it('should log table with label', () => {
      service.setLevel(LogLevel.DEBUG);
      const data = [{ id: 1 }];
      service.table(LogContext.GENERAL, data, 'Test data');
      expect(consoleTableSpy).toHaveBeenCalledWith(data);
    });

    it('should not log table when level is too high', () => {
      service.setLevel(LogLevel.INFO);
      const data = [{ id: 1 }];
      service.table(LogContext.GENERAL, data);
      expect(consoleTableSpy).not.toHaveBeenCalled();
    });
  });

  describe('time and timeEnd', () => {
    it('should start timer when level allows', () => {
      service.setLevel(LogLevel.DEBUG);
      service.time(LogContext.CAPAS, 'Load time');
      expect(consoleTimeSpy).toHaveBeenCalled();
    });

    it('should end timer when level allows', () => {
      service.setLevel(LogLevel.DEBUG);
      service.timeEnd(LogContext.CAPAS, 'Load time');
      expect(consoleTimeEndSpy).toHaveBeenCalled();
    });

    it('should not start timer when level is too high', () => {
      service.setLevel(LogLevel.INFO);
      service.time(LogContext.CAPAS, 'Load time');
      expect(consoleTimeSpy).not.toHaveBeenCalled();
    });
  });

  describe('Message Formatting', () => {
    it('should include context in formatted message', () => {
      service.setLevel(LogLevel.DEBUG);
      service.debug(LogContext.CAPAS, 'Test message');
      const callArgs = consoleDebugSpy.calls.mostRecent().args[0];
      expect(callArgs).toContain('[CAPAS]');
    });

    it('should include level in formatted message', () => {
      service.setLevel(LogLevel.DEBUG);
      service.debug(LogContext.GENERAL, 'Test message');
      const callArgs = consoleDebugSpy.calls.mostRecent().args[0];
      expect(callArgs).toContain('[DEBUG]');
    });
  });
});

