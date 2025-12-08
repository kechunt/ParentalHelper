import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { PanelHijoComponent } from './panel-hijo.component';

const routes: Routes = [
  { path: '', component: PanelHijoComponent }
];

@NgModule({
  declarations: [
    PanelHijoComponent
  ],
  imports: [
    CommonModule,
    HttpClientModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes)
  ]
})
export class PanelHijoModule { }

