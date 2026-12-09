import { TestBed } from '@angular/core/testing';

import { ConfiguracionPosService } from './configuracion-pos.service';

describe('ConfiguracionPosService', () => {
  let service: ConfiguracionPosService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConfiguracionPosService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
