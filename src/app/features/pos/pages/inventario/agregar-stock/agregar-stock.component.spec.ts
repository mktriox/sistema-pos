import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AgregarStockComponent } from './agregar-stock.component';

describe('AgregarStockComponent', () => {
  let component: AgregarStockComponent;
  let fixture: ComponentFixture<AgregarStockComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgregarStockComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AgregarStockComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
