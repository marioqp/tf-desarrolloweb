import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { Solicitud, Cliente } from '../../../data/datos';

@Component({
  selector: 'app-solicitudes-pendientes',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './solicitudes-pendientes.html',
  styleUrl: './solicitudes-pendientes.css'
})
export class SolicitudesPendientes implements OnInit {
  private api = inject(ApiService);

  solicitudes = signal<Solicitud[]>([]);
  clientes = signal<Cliente[]>([]);
  mensaje = signal<string>('');
  cargando = signal<boolean>(true);

  private pesoPrioridad: Record<string, number> = {
    'Alta': 1,
    'Media': 2,
    'Baja': 3
  };

  pendientes = computed(() => {
    return this.solicitudes()
      .filter((s) => s.estado === 'Pendiente' && !s.tecnicoId)
      .sort((a, b) => {
        const pa = this.pesoPrioridad[a.prioridad] ?? 99;
        const pb = this.pesoPrioridad[b.prioridad] ?? 99;
        if (pa !== pb) return pa - pb;
        return String(a.fecha).localeCompare(String(b.fecha));
      });
  });

  cantidadAltas = computed(() =>
    this.pendientes().filter((s) => s.prioridad === 'Alta').length
  );

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);

    this.api.listarClientes().subscribe({
      next: (listaClientes) => {
        this.clientes.set(Array.isArray(listaClientes) ? listaClientes : []);
      }
    });

    this.api.listarSolicitudes().subscribe({
      next: (listaSolicitudes) => {
        this.solicitudes.set(Array.isArray(listaSolicitudes) ? listaSolicitudes : []);
        this.cargando.set(false);
      },
      error: () => {
        this.mensaje.set('Error al cargar las solicitudes desde la API.');
        this.cargando.set(false);
      }
    });
  }

  nombreCliente(clienteId: number | string): string {
    const encontrado = this.clientes().find((c) => String(c.id) === String(clienteId));
    return encontrado ? encontrado.razonSocial : `Cliente #${clienteId}`;
  }

  clasePrioridad(prioridad: string): string {
    switch (prioridad) {
      case 'Alta':
        return 'chip-alta';
      case 'Media':
        return 'chip-media';
      case 'Baja':
        return 'chip-baja';
      default:
        return '';
    }
  }

  tomar(codigo: string): void {
    const sesionRaw = sessionStorage.getItem('sesion') || sessionStorage.getItem('usuario');
    let tecnicoId: number | null = null;

    if (sesionRaw) {
      try {
        const sesion = JSON.parse(sesionRaw);
        const rawId = sesion.tecnicoId ?? sesion.id ?? null;
        if (rawId !== null && rawId !== '') {
          const parsed = Number(rawId);
          tecnicoId = Number.isNaN(parsed) ? null : parsed;
        }
      } catch {
        tecnicoId = null;
      }
    }

    const cambios: Partial<Solicitud> = {
      estado: 'En atención',
      ...(tecnicoId !== null ? { tecnicoId } : {})
    };

    this.api.actualizarSolicitud(codigo, cambios).subscribe({
      next: (actualizada) => {
        this.solicitudes.update((lista) =>
          lista.map((s) => (s.codigo === codigo ? { ...s, ...actualizada, ...cambios } : s))
        );
        this.mensaje.set(`Tomaste la solicitud ${codigo}. Ahora está "En atención".`);
      },
      error: () => {
        this.mensaje.set(`No se pudo tomar la solicitud ${codigo}.`);
      }
    });
  }
}