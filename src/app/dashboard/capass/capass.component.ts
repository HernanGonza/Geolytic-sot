import { Component, OnInit } from '@angular/core';
//import { MapslibreComponent } from '../mapslibre/mapslibre.component';
import { CapasComponent } from '../capas/capas.component';
import { Capa } from '../../shared/models/capa.model';
import { LayerService } from '../../features/map/services/layer.service';

@Component({
  selector: 'app-capass',
  templateUrl: './capass.component.html',
  styleUrls: ['./capass.component.css']
})
export class CapassComponent implements OnInit{

  listacapas: Capa[] = [];

  constructor(private layerService: LayerService) { }

  ngOnInit(): void {
    this.listacapas = this.layerService.getListaCapas();
  }


    agregaCapa2(){
       this.layerService.agregaCapaDemo();
      //this.listacapas2.push(
        this.layerService.agregaListaCapa({
        id: 0,
        nombre: 'Rutas Nacionales',
        color: '#123456',
        visible: true,
        descripcion: 'rutas_nacionales',
        transparencia: 0.75,
        tipo: 'line'
      }
      );
       
      //this.listacapas2.push(
        this.layerService.agregaListaCapa({
        id: 3,
        nombre: 'localidades_rec_demo',
        color: '#123456',
        visible: true,
        descripcion: 'localidades_rec_demo',
        transparencia: 1,
        tipo: 'circle'
      });
      
      
    }

   quitarCapa2(capa: Capa){
      
      const index = this.listacapas.indexOf(capa, 0);
      if (index > -1) {
        this.listacapas.splice(index, 1);
      }
    }

}
