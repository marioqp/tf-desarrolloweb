import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { Cliente, Solicitud, usuarioActual } from '../../../data/datos';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-solicitudes',
  styleUrl: './solicitudes.css',
  templateUrl: './solicitudes.html',
})
export class Solicitudes implements OnInit {
  private api = inject(ApiService);

  tecnicoActual = usuarioActual()?.tecnicoId ?? null;

  busqueda = '';
  estado = '';
  tipo = '';
  prioridad = '';
  soloMias = false;

  solicitudes = signal<Solicitud[]>([]);
  clientes = signal<Cliente[]>([]);
  cargando = signal<boolean>(true);
  errorMsg = signal<string>('');

  private tecnicosMap: Record<number, string> = {
    1: 'Luis Ramos',
    2: 'Ana Torres',
    3: 'Jorge Salas',
    4: 'Diana Flores',
  };

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);
    this.errorMsg.set('');

    this.api.listarClientes().subscribe({
      next: (listaClientes) => {
        this.clientes.set(Array.isArray(listaClientes) ? listaClientes : []);
      },
    });

    this.api.listarSolicitudes().subscribe({
      next: (listaSolicitudes) => {
        this.solicitudes.set(Array.isArray(listaSolicitudes) ? listaSolicitudes : []);
        this.cargando.set(false);
      },
      error: () => {
        this.errorMsg.set('No se pudieron cargar las solicitudes desde la API.');
        this.cargando.set(false);
      },
    });
  }

  nombreCliente = (clienteId: number | string): string => {
    const encontrado = this.clientes().find((c) => String(c.id) === String(clienteId));
    return encontrado ? encontrado.razonSocial : `Cliente #${clienteId}`;
  };

  nombreTecnico = (tecnicoId?: number | null): string => {
    if (tecnicoId === null || tecnicoId === undefined) return 'Sin asignar';
    return this.tecnicosMap[Number(tecnicoId)] ?? `Técnico #${tecnicoId}`;
  };

  claseEstado = (estado: string): string => {
    switch (estado) {
      case 'Pendiente':
        return 'badge-pendiente';
      case 'En atención':
        return 'badge-atencion';
      case 'En espera':
        return 'badge-espera';
      case 'Cerrada':
        return 'badge-cerrada';
      default:
        return '';
    }
  };

  clasePrioridad = (prioridad: string): string => {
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
  };

  // HU09: buscar y filtrar
  filtrar(): Solicitud[] {
    const lista = this.solicitudes();
    const resultado: Solicitud[] = [];

    for (const s of lista) {
      let mostrar = true;

      if (this.busqueda !== '' && !String(s.codigo).toLowerCase().includes(this.busqueda.toLowerCase())) {
        mostrar = false;
      }
      if (this.estado !== '' && s.estado !== this.estado) {
        mostrar = false;
      }
      if (this.tipo !== '' && s.tipo !== this.tipo) {
        mostrar = false;
      }
      if (this.prioridad !== '' && s.prioridad !== this.prioridad) {
        mostrar = false;
      }
      // HU13: solo las solicitudes del técnico que inició sesión
      if (this.soloMias && s.tecnicoId !== this.tecnicoActual) {
        mostrar = false;
      }

      if (mostrar) {
        resultado.push(s);
      }
    }
    return resultado;
  }

  cantidadMias(): number {
    let cantidad = 0;
    for (const s of this.solicitudes()) {
      if (
        s.tecnicoId === this.tecnicoActual &&
        (s.estado === 'En atención' || s.estado === 'En espera')
      ) {
        cantidad++;
      }
    }
    return cantidad;
  }

  limpiar(): void {
    this.busqueda = '';
    this.estado = '';
    this.tipo = '';
    this.prioridad = '';
  }
}