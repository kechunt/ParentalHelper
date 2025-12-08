import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CodigoInvitacionService } from '../../services/codigo-invitacion.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  registerForm: FormGroup;
  isLoginMode = true;
  isLoading = false;
  errorMessage = '';
  codigoInvitacion: string | null = null;
  padreInfo: any = null;
  validandoCodigo = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private codigoInvitacionService: CodigoInvitacionService,
    private notificationService: NotificationService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });

    this.loginForm.valueChanges.subscribe(() => {
      if (this.loginForm.valid) {
        this.errorMessage = '';
      }
    });

    this.registerForm = this.fb.group({
      username: ['', [Validators.minLength(3), Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      nombre: ['', [Validators.required]],
      apellidos: [''],
      tipo_usuario: ['padre', [Validators.required]],
      fecha_nacimiento: [''],
      codigo_invitacion: ['']
    });

    this.registerForm.valueChanges.subscribe(() => {
      if (this.registerForm.valid) {
        this.errorMessage = '';
      }
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['invite']) {
        this.codigoInvitacion = params['invite'];
        this.registerForm.patchValue({
          codigo_invitacion: params['invite'],
          tipo_usuario: 'hijo'
        });
        const tipoUsuarioControl = this.registerForm.get('tipo_usuario');
        if (tipoUsuarioControl && !tipoUsuarioControl.disabled) {
          tipoUsuarioControl.disable({ emitEvent: false });
        }
        this.isLoginMode = false;
        this.validarCodigoInvitacion(params['invite']);
      }
      if (params['expired']) {
        this.notificationService.showWarning('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
      }
    });

    this.registerForm.get('codigo_invitacion')?.valueChanges.subscribe(codigo => {
      const tipoUsuario = this.registerForm.get('tipo_usuario')?.value;

      if (tipoUsuario === 'hijo') {
        if (codigo && codigo.trim().length >= 6) {
          this.validarCodigoInvitacion(codigo);
        } else {
          this.padreInfo = null;
        }
      } else {
        if (codigo && codigo.trim().length > 0) {
          this.registerForm.patchValue({ codigo_invitacion: '' }, { emitEvent: false });
          this.padreInfo = null;
          this.codigoInvitacion = null;
        }
      }
    });

    // Validación: Cuando cambia el tipo de usuario
    this.registerForm.get('tipo_usuario')?.valueChanges.subscribe(tipoUsuario => {
      const codigoControl = this.registerForm.get('codigo_invitacion');

      if (tipoUsuario === 'padre') {
        if (codigoControl?.value) {
          this.registerForm.patchValue({ codigo_invitacion: '' }, { emitEvent: false });
          this.padreInfo = null;
          this.codigoInvitacion = null;
        }
        // Asegurar que el select esté habilitado
        const tipoUsuarioControl = this.registerForm.get('tipo_usuario');
        if (tipoUsuarioControl && tipoUsuarioControl.disabled) {
          tipoUsuarioControl.enable({ emitEvent: false });
        }
      } else if (tipoUsuario === 'hijo') {
        // Si hay código de invitación cuando se cambia a hijo, validarlo
        const codigo = codigoControl?.value;
        if (codigo && codigo.trim().length >= 6) {
          this.validarCodigoInvitacion(codigo);
        }
      }
    });

    // Validación en tiempo real de email
    this.loginForm.get('email')?.valueChanges.subscribe(() => {
      const emailControl = this.loginForm.get('email');
      if (emailControl?.dirty || emailControl?.touched) {
        this.errorMessage = '';
      }
    });

    // Validación en tiempo real de contraseña
    this.loginForm.get('password')?.valueChanges.subscribe(() => {
      const passwordControl = this.loginForm.get('password');
      if (passwordControl?.dirty || passwordControl?.touched) {
        this.errorMessage = '';
      }
    });

    // Validación en tiempo real de campos del registro
    this.registerForm.get('email')?.valueChanges.subscribe(() => {
      const emailControl = this.registerForm.get('email');
      if (emailControl?.dirty || emailControl?.touched) {
        this.errorMessage = '';
      }
    });

    this.registerForm.get('password')?.valueChanges.subscribe(() => {
      const passwordControl = this.registerForm.get('password');
      if (passwordControl?.dirty || passwordControl?.touched) {
        this.errorMessage = '';
      }
    });
  }

  validarCodigoInvitacion(codigo: string): void {
    if (!codigo || codigo.length < 6) return;

    // Normalizar código: eliminar espacios y convertir a mayúsculas
    const codigoNormalizado = codigo.trim().toUpperCase();

    this.validandoCodigo = true;
    this.codigoInvitacionService.validarCodigo(codigoNormalizado).subscribe({
      next: (response) => {
        if (response.success) {
          this.padreInfo = response.data.padre;
          this.codigoInvitacion = codigo;
          this.registerForm.patchValue({ tipo_usuario: 'hijo' });
        }
        this.validandoCodigo = false;
      },
      error: (error) => {
        this.padreInfo = null;
        this.validandoCodigo = false;
      }
    });
  }

  toggleMode(): void {
    this.isLoginMode = !this.isLoginMode;
    this.errorMessage = '';
  }

  onLogin(): void {
    if (this.loginForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const loginData = {
      email: this.loginForm.value.email,
      password: this.loginForm.value.password
    };

    this.authService.login(loginData).subscribe({
      next: (response) => {
        if (response.success) {
          this.isLoading = false;
          this.notificationService.showSuccess('¡Bienvenido de nuevo!');
          const user = response.data.usuario;
          setTimeout(() => {
            if (user.username === 'admin' || user.email === 'admin@controlparental.com') {
              this.router.navigate(['/panel-admin']);
            } else if (user.tipo_usuario === 'padre') {
              this.router.navigate(['/panel-padre']);
            } else if (user.tipo_usuario === 'hijo') {
              this.router.navigate(['/panel-hijo']);
            } else {
              this.router.navigate(['/login']);
            }
          }, 100);
        }
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Error al iniciar sesión';
        this.notificationService.showHttpError(error);
        this.isLoading = false;
      }
    });
  }

  onRegister(): void {
    if (this.registerForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    // Normalizar código de invitación si existe
    const formData = { ...this.registerForm.value };

    // Validación: Los padres no deben tener código de invitación
    if (formData.tipo_usuario === 'padre' && formData.codigo_invitacion) {
      this.errorMessage = 'Los padres no requieren código de invitación. Por favor, elimina el código.';
      this.isLoading = false;
      return;
    }

    if (formData.codigo_invitacion && formData.codigo_invitacion.trim().length > 0) {
      formData.codigo_invitacion = formData.codigo_invitacion.trim().toUpperCase();
    } else {
      // Eliminar el campo si está vacío
      delete formData.codigo_invitacion;
    }

    // Validación: Los hijos requieren código de invitación
    if (formData.tipo_usuario === 'hijo' && !formData.codigo_invitacion && !formData.padre_tutor_id) {
      this.errorMessage = 'Los hijos deben tener un código de invitación o un padre tutor asignado.';
      this.isLoading = false;
      return;
    }

    this.authService.register(formData).subscribe({
      next: (response) => {
        if (response.success) {
          this.isLoading = false;
          this.notificationService.showSuccess('¡Cuenta creada exitosamente!');
          const user = response.data.usuario;
          setTimeout(() => {
            if (user.username === 'admin' || user.email === 'admin@controlparental.com') {
              this.router.navigate(['/panel-admin']);
            } else if (user.tipo_usuario === 'padre') {
              this.router.navigate(['/panel-padre']);
            } else if (user.tipo_usuario === 'hijo') {
              this.router.navigate(['/panel-hijo']);
            } else {
              this.router.navigate(['/login']);
            }
          }, 100);
        }
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Error al registrar usuario';
        this.notificationService.showHttpError(error);
        this.isLoading = false;
      }
    });
  }
}


