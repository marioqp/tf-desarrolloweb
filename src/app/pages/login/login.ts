import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';

type RolUsuario = 'tecnico' | 'admin' | 'cliente';

interface CuentaDemo {
  correo: string;
  clave: string;
  rol: RolUsuario;
  nombre: string;
  tecnicoId?: number;
  clienteId?: number;
}

@Component({
  imports: [FormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private router = inject(Router);
  private api = inject(ApiService);

  correo = '';
  clave = '';

  enviado = false;
  cargando = false;
  errorCredenciales = false;

  cuentasDemo = signal<CuentaDemo[]>([]);

  etiquetaRol: Record<RolUsuario, string> = {
    admin: 'Administrador',
    tecnico: 'Técnico',
    cliente: 'Cliente',
  };

  private inicioPorRol: Record<RolUsuario, string> = {
    tecnico: '/tecnico/pendientes',
    admin: '/admin/panel',
    cliente: '/cliente',
  };

  usarCuenta(cuenta: CuentaDemo): void {
    this.correo = cuenta.correo;
    this.clave = cuenta.clave || '123456';
    this.errorCredenciales = false;
    this.enviado = false;
  }

  ingresar(): void {
    this.enviado = true;
    this.errorCredenciales = false;

    const correoLimpio = this.correo.trim().toLowerCase();
    if (!correoLimpio || !this.clave || this.cargando) return;

    this.cargando = true;

    this.api.login(correoLimpio, this.clave).subscribe({
      next: (res: unknown) => {
        this.cargando = false;
        const usuario = res as Partial<CuentaDemo>;

        if (!usuario || !usuario.rol) {
          this.errorCredenciales = true;
          return;
        }

        const { clave: _omitida, ...datosSesion } = usuario;
        sessionStorage.setItem('usuario', JSON.stringify(datosSesion));
        const destino = this.inicioPorRol[usuario.rol] || '/';
        this.router.navigate([destino]);
      },
      error: () => {
        this.cargando = false;
        this.errorCredenciales = true;
      },
    });
  }
}