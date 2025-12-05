import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { RouterModule, Routes } from '@angular/router';
import { PanelPadreComponent } from './panel-padre.component';

const routes: Routes = [
  { path: '', component: PanelPadreComponent }
];

@NgModule({
  declarations: [
    PanelPadreComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule, // Para ngModel en búsqueda
    HttpClientModule,
    RouterModule.forChild(routes)
  ]
})
export class PanelPadreModule { }

