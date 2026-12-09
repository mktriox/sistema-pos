import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfiguracionPosComponent } from './configuracion-pos.component';

describe('ConfiguracionPosComponent', () => {
  let component: ConfiguracionPosComponent;
  let fixture: ComponentFixture<ConfiguracionPosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfiguracionPosComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConfiguracionPosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
