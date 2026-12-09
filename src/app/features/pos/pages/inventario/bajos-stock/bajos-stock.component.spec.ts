import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BajosStockComponent } from './bajos-stock.component';

describe('BajosStockComponent', () => {
  let component: BajosStockComponent;
  let fixture: ComponentFixture<BajosStockComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BajosStockComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BajosStockComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
