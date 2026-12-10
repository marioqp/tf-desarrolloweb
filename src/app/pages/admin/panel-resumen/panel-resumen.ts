import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../services/api.service';
import {
  Cliente,
  Estado,
  Solicitud,
  Tecnico,
  claseEstado,
  nombreCliente as nombreClienteLocal,
  nombreTecnico as nombreTecnicoLocal,
} from '../../../data/datos';

@Component({
  imports: [FormsModule],
  selector: 'app-panel-resumen',
  styleUrl: './panel-resumen.css',
  templateUrl: './panel-resumen.html',
})
export class PanelResumen implements OnInit {
  private api = inject(ApiService);

  tecnicos = signal<Tecnico[]>([]);
  solicitudes = signal<Solicitud[]>([]);
  clientes = signal<Cliente[]>([]);

  cargando = signal(false);
  reasignandoCodigo = signal<string | null>(null);

  estados: Estado[] = ['Pendiente', 'En atención', 'En espera', 'Cerrada'];

  seleccion: Record<string, number | null> = {};
  mensaje = '';

  claseEstado = claseEstado;

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);

    this.api.listarSolicitudes().subscribe({
      next: (data) => this.solicitudes.set(Array.isArray(data) ? data : []),
      error: () => this.solicitudes.set([]),
      complete: () => this.cargando.set(false),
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

  contarPorEstado(estado: Estado): number {
    return this.solicitudes().filter((s) => s.estado === estado).length;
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

  solicitudesActivas(): Solicitud[] {
    return this.solicitudes().filter(
      (s) => s.estado === 'En atención' || s.estado === 'En espera'
    );
  }

  cargaPorTecnico() {
    const activas = this.solicitudesActivas();
    return this.tecnicos().map((t) => {
      const suyas = activas.filter((s) => s.tecnicoId === t.id);
      return {
        nombre: `${t.nombre} ${t.apellidos}`.trim(),
        activos: suyas.length,
        enEspera: suyas.filter((s) => s.estado === 'En espera').length,
      };
    });
  }

  reasignar(solicitud: Solicitud): void {
    const nuevoId = Number(this.seleccion[solicitud.codigo]);
    if (!nuevoId || this.reasignandoCodigo() === solicitud.codigo) return;

    this.reasignandoCodigo.set(solicitud.codigo);

    this.api.actualizarSolicitud(solicitud.codigo, { tecnicoId: nuevoId }).subscribe({
      next: () => {
        this.solicitudes.update((lista) =>
          lista.map((s) =>
            s.codigo === solicitud.codigo ? { ...s, tecnicoId: nuevoId } : s
          )
        );
        this.mensaje = `${solicitud.codigo} fue reasignada a ${this.nombreTecnico(nuevoId)}.`;
        this.seleccion[solicitud.codigo] = null;
        this.reasignandoCodigo.set(null);
      },
      error: () => {
        this.mensaje = `No se pudo reasignar ${solicitud.codigo}.`;
        this.reasignandoCodigo.set(null);
      },
    });
  }
}