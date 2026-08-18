import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { CapassComponent } from './capass.component';
import { LayerService } from '../../features/map/services/layer.service';
import { CapasService } from '../../features/capas/services/capas.service';
import { CapasPaginationService } from '../../features/capas/services/capas-pagination.service';
import { ProgressService } from '../../services/progress.service';
import { MapCoreService } from '../../core/services/map-core.service';
import { PopupService } from '../../features/map/services/popup.service';
import { MapUtilsService } from '../../shared/services/map-utils.service';

describe('CapassComponent', () => {
  let component: CapassComponent;
  let fixture: ComponentFixture<CapassComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CapassComponent ],
      imports: [HttpClientTestingModule],
      providers: [
        LayerService,
        CapasService,
        CapasPaginationService,
        ProgressService,
        MapCoreService,
        PopupService,
        MapUtilsService
      ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CapassComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
