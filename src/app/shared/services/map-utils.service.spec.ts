import { TestBed } from '@angular/core/testing';
import { MapUtilsService } from './map-utils.service';

describe('MapUtilsService', () => {
  let service: MapUtilsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MapUtilsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('generarColor', () => {
    it('should generate a valid hex color', () => {
      const color = service.generarColor();
      
      expect(color).toMatch(/^#[0-9A-F]{6}$/);
      expect(color.length).toBe(7);
    });

    it('should generate different colors on multiple calls', () => {
      const colors = new Set();
      for (let i = 0; i < 100; i++) {
        colors.add(service.generarColor());
      }
      
      // Debería generar al menos algunos colores diferentes
      expect(colors.size).toBeGreaterThan(1);
    });
  });

  describe('getDashArray', () => {
    it('should return undefined for solid line style', () => {
      const result = service.getDashArray('solid');
      expect(result).toBeUndefined();
    });

    it('should return undefined for undefined line style', () => {
      const result = service.getDashArray(undefined);
      expect(result).toBeUndefined();
    });

    it('should return [5, 3] for dashed line style', () => {
      const result = service.getDashArray('dashed');
      expect(result).toEqual([5, 3]);
    });

    it('should return [1, 2] for dotted line style', () => {
      const result = service.getDashArray('dotted');
      expect(result).toEqual([1, 2]);
    });
  });

  describe('buildColorExpression', () => {
    it('should build a valid color expression', () => {
      const atributo = 'tipo';
      const mapeoColores = {
        'A': '#FF0000',
        'B': '#00FF00',
        'C': '#0000FF'
      };

      const expression = service.buildColorExpression(atributo, mapeoColores);

      expect(expression).toBeDefined();
      expect(Array.isArray(expression)).toBe(true);
      expect(expression[0]).toBe('match');
      expect(expression[1]).toEqual(['get', atributo]);
    });

    it('should include all color mappings in expression', () => {
      const atributo = 'estado';
      const mapeoColores = {
        'activo': '#00FF00',
        'inactivo': '#FF0000'
      };

      const expression = service.buildColorExpression(atributo, mapeoColores);

      expect(expression).toContain('activo');
      expect(expression).toContain('#00FF00');
      expect(expression).toContain('inactivo');
      expect(expression).toContain('#FF0000');
    });

    it('should include default color (#808080) at the end', () => {
      const atributo = 'tipo';
      const mapeoColores = { 'A': '#FF0000' };

      const expression = service.buildColorExpression(atributo, mapeoColores);

      expect(expression[expression.length - 1]).toBe('#808080');
    });

    it('should handle empty color mapping', () => {
      const atributo = 'tipo';
      const mapeoColores = {};

      const expression = service.buildColorExpression(atributo, mapeoColores);

      expect(expression).toBeDefined();
      expect(expression[0]).toBe('match');
      expect(expression[expression.length - 1]).toBe('#808080');
    });

    it('should have correct structure: [match, [get, attr], value1, color1, value2, color2, ..., default]', () => {
      const atributo = 'categoria';
      const mapeoColores = {
        'cat1': '#FF0000',
        'cat2': '#00FF00'
      };

      const expression = service.buildColorExpression(atributo, mapeoColores);

      expect(expression.length).toBe(7); // match + [get, attr] + 2 pairs + default
      expect(expression[0]).toBe('match');
      expect(expression[1]).toEqual(['get', atributo]);
      expect(expression[2]).toBe('cat1');
      expect(expression[3]).toBe('#FF0000');
      expect(expression[4]).toBe('cat2');
      expect(expression[5]).toBe('#00FF00');
      expect(expression[6]).toBe('#808080');
    });
  });
});

