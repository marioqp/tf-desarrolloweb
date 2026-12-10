import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import {
  Cliente,
  Solicitud,
  claseEstado,
  fechaComoNumero,
  nombreTecnico,
} from '../../../data/datos';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-historial-cliente',
  styleUrl: './historial-cliente.css',
  templateUrl: './historial-cliente.html',
})
export class HistorialCliente implements OnInit {
  private ruta = inject(ActivatedRoute);
  private api = inject(ApiService);

  clientes = signal<Cliente[]>([]);
  solicitudes = signal<Solicitud[]>([]);
  cargando = signal<boolean>(true);
  error = '';

  // El cliente llega en la URL: /tecnico/clientes/historial?cliente=1
  clienteId = signal<number>(Number(this.ruta.snapshot.queryParamMap.get('cliente')) || 0);
  tipoFiltro = '';
  productoFiltro = '';

  nombreTecnico = nombreTecnico;
  claseEstado = claseEstado;

  ngOnInit(): void {
    this.ruta.queryParamMap.subscribe((params) => {
      this.clienteId.set(Number(params.get('cliente')) || 0);
    });

    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);
    this.error = '';

    this.api.listarClientes().subscribe({
      next: (lista) => {
        this.clientes.set(Array.isArray(lista) ? lista : []);
        this.cargando.set(false);
      },
      error: () => {
        this.error = 'No se pudieron cargar los clientes desde la API.';
        this.cargando.set(false);
      },
    });

    this.api.listarSolicitudes().subscribe({
      next: (lista) => {
        this.solicitudes.set(Array.isArray(lista) ? lista : []);
      },
      error: () => {
        this.error = 'No se pudieron cargar las solicitudes desde la API.';
      },
    });
  }

  get clienteSeleccionado(): Cliente | undefined {
    const id = this.clienteId();
    return this.clientes().find((c) => Number(c.id) === id);
  }

  // HU18: solicitudes del cliente, de la más reciente a la más antigua
  get historial(): Solicitud[] {
    const id = this.clienteId();
    const tipo = this.tipoFiltro.trim().toLowerCase();
    const producto = this.productoFiltro.trim().toLowerCase();

    return this.solicitudes()
      .filter(
        (s) =>
          Number(s.clienteId) === id &&
          String(s.tipo ?? '').toLowerCase().includes(tipo) &&
          String(s.producto ?? '').toLowerCase().includes(producto)
      )
      .sort((a, b) => fechaComoNumero(b.fecha) - fechaComoNumero(a.fecha));
  }

  get clienteSeleccionadoId(): number {
  return this.clienteId();
}

set clienteSeleccionadoId(valor: number) {
  this.clienteId.set(Number(valor) || 0);
}
}