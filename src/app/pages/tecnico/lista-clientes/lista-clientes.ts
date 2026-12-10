import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { Cliente, Solicitud } from '../../../data/datos';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-lista-clientes',
  styleUrl: './lista-clientes.css',
  templateUrl: './lista-clientes.html',
})
export class ListaClientes implements OnInit {
  private api = inject(ApiService);

  clientes = signal<Cliente[]>([]);
  solicitudes = signal<Solicitud[]>([]);
  cargando = signal<boolean>(true);
  guardando = signal<boolean>(false);

  busqueda = '';
  mostrarFormulario = false;
  error = '';
  nuevo = { razonSocial: '', ruc: '', contacto: '', correo: '', telefono: '' };

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);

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
    });
  }

  // HU05: buscar por razón social o RUC
  get clientesFiltrados(): Cliente[] {
    const q = this.busqueda.trim().toLowerCase();
    return this.clientes().filter(
      (c) =>
        String(c.razonSocial ?? '').toLowerCase().includes(q) ||
        String(c.ruc ?? '').includes(q)
    );
  }

  cantidadSolicitudes(clienteId: number): number {
    return this.solicitudes().filter((s) => Number(s.clienteId) === Number(clienteId)).length;
  }

  // HU03: registrar cliente en DynamoDB
  agregarCliente(): void {
    if (
      !this.nuevo.razonSocial.trim() ||
      !/^\d{11}$/.test(this.nuevo.ruc) ||
      !this.nuevo.contacto.trim() ||
      !this.nuevo.correo.includes('@')
    ) {
      this.error = 'Completa los campos y verifica que el RUC tenga 11 dígitos.';
      return;
    }
    if (this.clientes().some((c) => c.ruc === this.nuevo.ruc)) {
      this.error = 'Ya existe un cliente con ese RUC.';
      return;
    }

    const siguienteId = Math.max(0, ...this.clientes().map((c) => Number(c.id) || 0)) + 1;
    const clienteCreado: Cliente = {
      id: siguienteId,
      razonSocial: this.nuevo.razonSocial.trim(),
      ruc: this.nuevo.ruc.trim(),
      contacto: this.nuevo.contacto.trim(),
      correo: this.nuevo.correo.trim(),
      telefono: this.nuevo.telefono.trim(),
    };

    this.guardando.set(true);
    this.error = '';

    this.api.crearCliente(clienteCreado).subscribe({
      next: () => {
        this.guardando.set(false);
        this.clientes.update((lista) => [...lista, clienteCreado]);
        this.nuevo = { razonSocial: '', ruc: '', contacto: '', correo: '', telefono: '' };
        this.mostrarFormulario = false;
      },
      error: () => {
        this.guardando.set(false);
        this.error = 'No se pudo guardar el cliente en AWS.';
      },
    });
  }
}