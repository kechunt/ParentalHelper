import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { AdminService, UsuarioAdmin } from '../../services/admin.service';
import { NotificationService } from '../../services/notification.service';
import { DialogService } from '../../services/dialog.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-panel-admin',
  templateUrl: './panel-admin.component.html',
  styleUrls: ['./panel-admin.component.scss']
})
export class PanelAdminComponent implements OnInit {
  usuarios: UsuarioAdmin[] = [];
  isLoading = false;
  usuarioEditando: UsuarioAdmin | null = null;
  mostrarFormularioEdicion = false;
  usuarioForm: FormGroup;

  constructor(
    private authService: AuthService,
    private adminService: AdminService,
    private notificationService: NotificationService,
    private dialogService: DialogService,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.usuarioForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2)]],
      apellidos: [''],
      email: ['', [Validators.required, Validators.email]],
      tipo_usuario: ['', Validators.required],
      fecha_nacimiento: [''],
      activo: [true]
    });
  }

  ngOnInit(): void {
    this.cargarUsuarios();
  }

  cargarUsuarios(): void {
    this.isLoading = true;
    this.adminService.obtenerTodosUsuarios().subscribe({
      next: (response) => {
        if (response.success) {
          this.usuarios = response.data.usuarios;
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error al cargar usuarios:', error);
        this.notificationService.showHttpError(error);
        this.isLoading = false;
      }
    });
  }

  abrirEditarUsuario(usuario: UsuarioAdmin): void {
    this.usuarioEditando = usuario;
    this.usuarioForm.patchValue({
      nombre: usuario.nombre,
      apellidos: usuario.apellidos || '',
      email: usuario.email,
      tipo_usuario: usuario.tipo_usuario,
      fecha_nacimiento: usuario.fecha_nacimiento ? usuario.fecha_nacimiento.split('T')[0] : '',
      activo: usuario.activo
    });
    this.mostrarFormularioEdicion = true;
  }

  cerrarFormularioEdicion(): void {
    this.mostrarFormularioEdicion = false;
    this.usuarioEditando = null;
    this.usuarioForm.reset();
  }

  guardarUsuario(): void {
    if (this.usuarioForm.invalid || !this.usuarioEditando) {
      return;
    }

    const datos = this.usuarioForm.value;
    this.adminService.actualizarUsuario(this.usuarioEditando.id, datos).subscribe({
      next: (response) => {
        if (response.success) {
          this.notificationService.showSuccess('Usuario actualizado exitosamente');
          this.cargarUsuarios();
          this.cerrarFormularioEdicion();
        }
      },
      error: (error) => {
        console.error('Error al actualizar usuario:', error);
        this.notificationService.showHttpError(error);
      }
    });
  }

  async eliminarUsuario(usuario: UsuarioAdmin): Promise<void> {
    const confirmado = await this.dialogService.confirm(
      `¿Estás seguro de que deseas eliminar al usuario "${usuario.nombre} ${usuario.apellidos || ''}"? Esta acción no se puede deshacer.`,
      'Eliminar Usuario'
    );

    if (!confirmado) {
      return;
    }

    this.adminService.eliminarUsuario(usuario.id).subscribe({
      next: (response) => {
        if (response.success) {
          this.notificationService.showSuccess('Usuario eliminado exitosamente');
          this.cargarUsuarios();
        }
      },
      error: (error) => {
        console.error('Error al eliminar usuario:', error);
        this.notificationService.showHttpError(error);
      }
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  obtenerTipoUsuarioLabel(tipo: string): string {
    return tipo === 'padre' ? 'Padre' : 'Hijo';
  }

  obtenerTipoUsuarioIcono(tipo: string): string {
    return tipo === 'padre' ? '👨‍👩‍👧' : '👶';
  }
}
