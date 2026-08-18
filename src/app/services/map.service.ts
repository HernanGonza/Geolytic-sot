import { Injectable } from '@angular/core';
import { CapasService } from '../features/capas/services/capas.service';
import { Capa } from '../shared/models/capa.model';
import { MapCoreService } from '../core/services/map-core.service';
import { LayerService } from '../features/map/services/layer.service';
import { StyleService } from '../features/map/services/style.service';
import { PopupService } from '../features/map/services/popup.service';
import { MapUtilsService } from '../shared/services/map-utils.service';
import { Map, StyleSpecification } from 'maplibre-gl';
import Swal from 'sweetalert2';

/**
 * @deprecated Este servicio está siendo refactorizado.
 * Los métodos han sido movidos a servicios especializados:
 * - MapCoreService: Gestión básica del mapa
 * - LayerService: Gestión de capas del mapa
 * - StyleService: Gestión de estilos
 * - PopupService: Gestión de popups
 * - MapUtilsService: Utilidades compartidas
 * 
 * Este servicio mantiene compatibilidad temporal delegando a los nuevos servicios.
 * Se recomienda migrar gradualmente a los nuevos servicios.
 */
@Injectable({
  providedIn: 'root'
})
export class MapService {
  constructor(
    private capasService: CapasService,
    // Nuevos servicios - delegación
    private mapCoreService: MapCoreService,
    private layerService: LayerService,
    private styleService: StyleService,
    private popupService: PopupService,
    private mapUtils: MapUtilsService
  ) {}

  // ========== DELEGACIÓN A MapCoreService ==========
  get isMapReady(): boolean {
    return this.mapCoreService.isMapReady;
  }

  setMap(map: Map): void {
    this.mapCoreService.setMap(map);
  }

  getMap(): Map {
    return this.mapCoreService.getMap();
  }

  async setStyle(style: StyleSpecification | string): Promise<void> {
    return this.mapCoreService.setStyle(style);
  }

  setStyle2(style: string, scheme: string): void {
    this.mapCoreService.setStyle2(style, scheme);
  }

  getLeyendas(): any {
    return this.mapCoreService.getLeyendas();
  }

  setLeyendas(leyendas: any): void {
    this.mapCoreService.setLeyendas(leyendas);
  }

  // ========== DELEGACIÓN A LayerService ==========
  agregaListaCapa(detalleCapa: Capa): void {
    this.layerService.agregaListaCapa(detalleCapa);
  }

  getListaCapas(): Capa[] {
    return this.layerService.getListaCapas();
  }

  agregaCapaWMS(nombrecapa: string, URL: string, layer: string): Promise<boolean> {
    return this.layerService.agregaCapaWMS(nombrecapa, URL, layer);
  }

  agregaCapaPunto(nombrecapa: string, datos: any, atributos: string[], estilo?: any): void {
    this.layerService.agregaCapaPunto(nombrecapa, datos, atributos, estilo);
  }

  agregaCapaLinea(nombrecapa: string, datos: any, atributos: string[], estilo?: any): void {
    this.layerService.agregaCapaLinea(nombrecapa, datos, atributos, estilo);
  }

  agregaCapaPolig(nombrecapa: string, datos: any, atributos: string[], estilo?: any): void {
    this.layerService.agregaCapaPolig(nombrecapa, datos, atributos, estilo);
  }

  quitarCapa(idcapa: string): void {
    this.layerService.quitarCapa(idcapa);
  }

  alternarCapa(idcapa: string, visible: boolean): void {
    this.layerService.alternarCapa(idcapa, visible);
  }

  agregaCapaAutomatico(capa: any, pageSize: number = 50000): void {
    this.layerService.agregaCapaAutomatico(capa, pageSize);
  }

  agregaCapaAutomaticoFiltro(capa: any, nombre_capa: string, pageSize: number = 50000): void {
    this.layerService.agregaCapaAutomaticoFiltro(capa, nombre_capa, pageSize);
  }

  agregaCapaCORTE(to_json: any, doruce: any): void {
    this.layerService.agregaCapaCORTE(to_json, doruce);
  }

  agregaCapaDemo(): void {
    this.layerService.agregaCapaDemo();
  }

  // ========== DELEGACIÓN A StyleService ==========
  cambiarTransparencia(idcapa: string, valor: string): void {
    this.styleService.cambiarTransparencia(idcapa, valor);
  }

  cambiarColor(idcapa: string, valor: string, tipo: any): void {
    this.styleService.cambiarColor(idcapa, valor, tipo);
  }

  /**
   * @deprecated Usar StyleService.cambiarColor() directamente
   */
  seleccionaColor(idcapa: string, valor: string, tipo: any): void {
    // Delegar a cambiarColor que es el método preferido
    this.styleService.cambiarColor(idcapa, valor, tipo);
  }

  cambiarGrosorLinea(idcapa: string, grosor: number): void {
    this.styleService.cambiarGrosorLinea(idcapa, grosor);
  }

  cambiarTipoLinea(idcapa: string, tipo: 'solid' | 'dashed' | 'dotted'): void {
    this.styleService.cambiarTipoLinea(idcapa, tipo);
  }

  cambiarGrosorBorde(idcapa: string, grosor: number): void {
    this.styleService.cambiarGrosorBorde(idcapa, grosor);
  }

  cambiarColorBorde(idcapa: string, color: string): void {
    this.styleService.cambiarColorBorde(idcapa, color);
  }

  cambiarRadioCirculo(idcapa: string, radio: number): void {
    this.styleService.cambiarRadioCirculo(idcapa, radio);
  }

  cambiarGrosorBordeCirculo(idcapa: string, grosor: number): void {
    this.styleService.cambiarGrosorBordeCirculo(idcapa, grosor);
  }

  aplicarPlantillaEstilo(idcapa: string, nombrePlantilla: string): void {
    this.styleService.aplicarPlantillaEstilo(idcapa, nombrePlantilla);
  }

  aplicarColorPorAtributo(idcapa: string, atributo: string, mapeoColores: { [value: string]: string }): void {
    this.styleService.aplicarColorPorAtributo(idcapa, atributo, mapeoColores);
  }

  removerColorPorAtributo(idcapa: string, colorSolido: string): void {
    this.styleService.removerColorPorAtributo(idcapa, colorSolido);
  }

  obtenerEstiloActual(idcapa: string, tipoCapa: string): any {
    return this.styleService.obtenerEstiloActual(idcapa, tipoCapa);
  }

  getPlantillaEstilo(nombre: string): any {
    return this.styleService.getPlantillaEstilo(nombre);
  }

  // ========== DELEGACIÓN A PopupService ==========
  agregarPopUp(nombrecapa: string, atributos: string[]): void {
    this.popupService.agregarPopUp(nombrecapa, atributos);
  }

  // ========== DELEGACIÓN A MapUtilsService ==========
  generarColor(): string {
    return this.mapUtils.generarColor();
  }

  // ========== MÉTODOS DEPRECADOS (mantener por compatibilidad) ==========
  /**
   * @deprecated Usar LayerService.agregaCapaAutomatico() directamente
   */
  agregaCapaAutomaticoLegacy(capa: any): void {
    // Mantener método legacy por compatibilidad
    const datos_capa = [capa.nombre, ...capa.atributos.filter((attr: string) => attr !== 'geom')];
    this.capasService.getCapa(datos_capa).subscribe({
      next: (res: any) => {
        const datos = res[0]?.row_to_json;
        const nombrecapa = datos_capa[0];
        const pk = datos_capa[1];
        
        if (capa.type === 'MULTIPOLYGON') {
          this.agregaCapaPolig(capa.nombre, datos, datos_capa.slice(2));
        } else if (capa.type === 'POINT') {
          this.agregaCapaPunto(capa.nombre, datos, datos_capa.slice(2));
        } else if (capa.type === 'MULTILINESTRING') {
          this.agregaCapaLinea(capa.nombre, datos, datos_capa.slice(2));
        }
        
        const leyendas = this.mapCoreService.getLeyendas();
        if (leyendas) {
          leyendas.red = capa.nombre;
        }
      },
      error: (err) => {
        const isNormalized422 = err && err.code === 422;
        const message = isNormalized422 ? (err.message || 'Solicitud no procesable (422).') : 'Ocurrió un error al cargar la capa';
        Swal.fire({ icon: 'error', title: 'Error', text: message });
      }
    });
  }

  /**
   * @deprecated Usar LayerService.agregaCapaAutomaticoFiltro() directamente
   */
  agregaCapaAutomaticoFiltroLegacy(capa: any, nombre_capa: string): void {
    // Mantener método legacy por compatibilidad
    const datos_capa = [nombre_capa, ...capa.atributos];
    this.capasService.getCapaFiltro(capa).subscribe({
      next: (res: any) => {
        const datos = res[0]?.row_to_json;
        const nombrecapa = datos_capa[0];
        const pk = datos_capa[1];
        
        if (capa.type === 'MULTIPOLYGON') {
          this.agregaCapaPolig(nombre_capa, datos, datos_capa.slice(2));
        } else if (capa.type === 'POINT') {
          this.agregaCapaPunto(nombre_capa, datos, datos_capa.slice(2));
        } else if (capa.type === 'MULTILINESTRING') {
          this.agregaCapaLinea(nombre_capa, datos, datos_capa.slice(2));
        }
        
        const leyendas = this.mapCoreService.getLeyendas();
        if (leyendas) {
          leyendas.red = nombre_capa;
        }
      }
    });
  }

  // ========== MÉTODOS PRIVADOS ELIMINADOS ==========
  // Los siguientes métodos han sido movidos a servicios especializados:
  // - getDashArray() -> MapUtilsService.getDashArray()
  // - setPaintPropertyDebounced() -> StyleService (privado)
  // - buildColorExpression() -> MapUtilsService.buildColorExpression()
  // - normalizeGeoJSON() -> GeoJsonUtil.normalizeToFeatureCollection()
  // - plantillasEstilo -> StyleService (privado)
  // - paintDebounceTimers -> StyleService (privado)
  // - listacapas2 -> LayerService (privado)
  // - map -> MapCoreService (privado)
  // - leyendas -> MapCoreService (privado)
} 
