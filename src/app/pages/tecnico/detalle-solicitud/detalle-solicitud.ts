import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import {
  Cliente,
  Solicitud,
  Tecnico,
  claseEstado,
  clasePrioridad,
  fechaComoNumero,
  fechaHoraAhora,
  fechaHoy,
  nombreCliente as nombreClienteLocal,
  nombreTecnico as nombreTecnicoLocal,
} from '../../../data/datos';

interface SesionUsuario {
  nombre?: string;
  rol?: string;
  tecnicoId?: number | null;
  clienteId?: number | null;
}

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-detalle-solicitud',
  styleUrl: './detalle-solicitud.css',
  templateUrl: './detalle-solicitud.html',
})
export class DetalleSolicitud implements OnInit {
  private ruta = inject(ActivatedRoute);
  private api = inject(ApiService);

  private usuario = this.leerUsuarioSesion();

  // El código viene en la URL: /tecnico/solicitudes/SOL-0146
  codigo = this.ruta.snapshot.paramMap.get('codigo') ?? '';

  solicitudes = signal<Solicitud[]>([]);
  tecnicos = signal<Tecnico[]>([]);
  clientes = signal<Cliente[]>([]);
  cargando = signal<boolean>(true);
  guardando = signal<boolean>(false);

  solicitud = computed<Solicitud | undefined>(() =>
    this.solicitudes().find((s) => s.codigo === this.codigo)
  );

  esResponsable = computed<boolean>(() => {
    const s = this.solicitud();
    return !!s && s.tecnicoId != null && s.tecnicoId === this.usuario?.tecnicoId;
  });

  claseEstado = claseEstado;
  clasePrioridad = clasePrioridad;

  // Formularios
  nuevoEstado: 'En atención' | 'En espera' = 'En atención';
  motivo = '';
  nuevoAvance = '';
  solucion = '';

  // Mensajes
  mensaje = '';
  errorEstado = '';
  errorAvance = '';
  errorSolucion = '';

  ngOnInit(): void {
    this.cargarDatos();
  }

  private leerUsuarioSesion(): SesionUsuario | null {
    const raw = sessionStorage.getItem('usuario');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as SesionUsuario;
    } catch {
      return null;
    }
  }

  cargarDatos(): void {
    this.cargando.set(true);

    this.api.listarSolicitudes().subscribe({
      next: (data) => {
        const lista = Array.isArray(data) ? data : [];
        this.solicitudes.set(lista);
        const encontrada = lista.find((s) => s.codigo === this.codigo);
        if (encontrada && (encontrada.estado === 'En atención' || encontrada.estado === 'En espera')) {
          this.nuevoEstado = encontrada.estado;
        }
        this.cargando.set(false);
      },
      error: () => {
        this.solicitudes.set([]);
        this.cargando.set(false);
      },
    });

    this.api.listarTecnicos().subscribe({
      next: (data) => this.tecnicos.set(Array.isArray(data) ? data : []),
      error: () => this.tecnicos.set([]),
    });

    this.api.listarClientes().subscribe({
      next: (data) => this.clientes.set(Array.isArray(data) ? data : []),
      error: () => this.clientes.set([]),
    });
  }

  nombreTecnico(id: number | null): string {
    if (id == null) return 'Sin asignar';
    const t = this.tecnicos().find((item) => item.id === id);
    if (t) return `${t.nombre} ${t.apellidos}`.trim();
    return nombreTecnicoLocal(id);
  }

  nombreCliente(id: number): string {
    const c = this.clientes().find((item) => item.id === id);
    if (c) return c.razonSocial;
    return nombreClienteLocal(id);
  }

  private persistirCambios(
    codigo: string,
    cambios: Partial<Solicitud>,
    mensajeExito: string,
    onExito?: () => void
  ): void {
    this.guardando.set(true);
    this.api.actualizarSolicitud(codigo, cambios).subscribe({
      next: (actualizada) => {
        this.solicitudes.update((lista) =>
          lista.map((item) =>
            item.codigo === codigo
              ? { ...item, ...cambios, ...(actualizada && typeof actualizada === 'object' ? actualizada : {}) }
              : item
          )
        );
        this.mensaje = mensajeExito;
        this.guardando.set(false);
        onExito?.();
      },
      error: () => {
        this.mensaje = `No se pudieron guardar los cambios de ${codigo}.`;
        this.guardando.set(false);
      },
    });
  }

  tomar(): void {
    const s = this.solicitud();
    if (!s || s.estado !== 'Pendiente' || this.guardando()) return;

    const tecnicoId = this.usuario?.tecnicoId ?? null;
    const avances = this.construirHistorial(s, 'Solicitud tomada. Estado: En atención.');
    const cambios: Partial<Solicitud> = {
      estado: 'En atención',
      tecnicoId,
      avances,
    };

    this.persistirCambios(s.codigo, cambios, 'Tomaste la solicitud.', () => {
      this.nuevoEstado = 'En atención';
    });
  }

  actualizarEstado(): void {
    const s = this.solicitud();
    this.errorEstado = '';
    this.mensaje = '';
    if (!s || !this.esResponsable() || s.estado === 'Cerrada' || this.guardando()) return;

    if (this.nuevoEstado === 'En espera' && !this.motivo.trim()) {
      this.errorEstado = 'Indica el motivo por el que pasa a En espera.';
      return;
    }

    const texto =
      this.nuevoEstado === 'En espera'
        ? `Estado cambiado a En espera. Motivo: ${this.motivo.trim()}`
        : 'Estado cambiado a En atención.';

    const avances = this.construirHistorial(s, texto);
    const cambios: Partial<Solicitud> = {
      estado: this.nuevoEstado,
      avances,
    };

    this.persistirCambios(s.codigo, cambios, 'Estado actualizado.', () => {
      this.motivo = '';
    });
  }

  agregarAvance(): void {
    const s = this.solicitud();
    this.errorAvance = '';
    this.mensaje = '';
    if (!s || this.guardando()) return;

    if (!this.nuevoAvance.trim()) {
      this.errorAvance = 'Escribe el avance antes de agregarlo.';
      return;
    }

    const avances = this.construirHistorial(s, this.nuevoAvance.trim());
    this.persistirCambios(s.codigo, { avances }, 'Avance registrado.', () => {
      this.nuevoAvance = '';
    });
  }

  cerrar(): void {
    const s = this.solicitud();
    this.errorSolucion = '';
    this.mensaje = '';
    if (!s || !this.esResponsable() || s.estado === 'Cerrada' || this.guardando()) return;

    if (!this.solucion.trim()) {
      this.errorSolucion = 'La solución es obligatoria para cerrar la solicitud.';
      return;
    }

    const fechaCierre = fechaHoy();
    const avances = this.construirHistorial(s, 'Solicitud cerrada.');
    const cambios: Partial<Solicitud> = {
      estado: 'Cerrada',
      solucion: this.solucion.trim(),
      fechaCierre,
      avances,
    };

    this.persistirCambios(
      s.codigo,
      cambios,
      `Solicitud cerrada. Tiempo de atención: ${this.tiempoAtencion(fechaCierre)}.`,
      () => {
        this.solucion = '';
      }
    );
  }

  tiempoAtencion(fechaCierreOverride?: string): string {
    const s = this.solicitud();
    if (!s) return '';
    const fin = fechaComoNumero(fechaCierreOverride ?? s.fechaCierre ?? fechaHoy());
    const dias = Math.round((fin - fechaComoNumero(s.fecha)) / (1000 * 60 * 60 * 24));
    return dias === 0 ? 'menos de 1 día' : dias === 1 ? '1 día' : `${dias} días`;
  }

  private construirHistorial(
    s: Solicitud,
    texto: string
  ): NonNullable<Solicitud['avances']> {
    const avance = {
      fecha: fechaHoraAhora(),
      responsable: this.usuario?.nombre ?? 'Sistema',
      texto,
    };
    return [avance, ...(s.avances ?? [])];
  }
}