import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { MapService } from './map.service';
import { ProgressService } from './progress.service';
import { CapasService } from '../features/capas/services/capas.service';
import { CapasPaginationService } from '../features/capas/services/capas-pagination.service';
import { UsuariosService } from '../features/usuarios/services/usuarios.service';
import { RolesService } from '../features/roles/services/roles.service';
import { MapCoreService } from '../core/services/map-core.service';
import { LayerService } from '../features/map/services/layer.service';
import { StyleService } from '../features/map/services/style.service';
import { PopupService } from '../features/map/services/popup.service';
import { MapUtilsService } from '../shared/services/map-utils.service';

describe('MapService', () => {
  let service: MapService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        MapService,
        ProgressService,
        CapasService,
        CapasPaginationService,
        UsuariosService,
        RolesService,
        MapCoreService,
        LayerService,
        StyleService,
        PopupService,
        MapUtilsService
      ]
    });
    service = TestBed.inject(MapService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
