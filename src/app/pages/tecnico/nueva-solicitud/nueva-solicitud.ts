import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import {
  Canal,
  Cliente,
  Prioridad,
  Solicitud,
  TipoSolicitud,
  fechaHoraAhora,
  fechaHoy,
} from '../../../data/datos';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-nueva-solicitud',
  styleUrl: './nueva-solicitud.css',
  templateUrl: './nueva-solicitud.html',
})
export class NuevaSolicitud implements OnInit {
  private api = inject(ApiService);

  clientes = signal<Cliente[]>([]);
  solicitudesExistentes = signal<Solicitud[]>([]);
  cargandoClientes = signal<boolean>(true);
  guardando = signal<boolean>(false);
  mensajeError = signal<string>('');

  tipos: TipoSolicitud[] = [
    'Incidencia',
    'Cambio de configuración',
    'Falla del producto',
    'Capacitación',
  ];
  productos = [
    'Firewall',
    'Endpoint Security',
    'Antivirus corporativo',
    'Filtro web',
    'Protección de endpoints',
    'Otro',
  ];

  // Campos del formulario
  clienteId: number | null = null;
  canal: Canal = 'Chat';
  tipo: TipoSolicitud | '' = '';
  producto = 'Firewall';
  prioridad: Prioridad = 'Media'; // HU07 escenario 2: Media por defecto
  descripcion = '';

  enviado = false;
  codigoCreado = '';

  ngOnInit(): void {
    this.cargarDatosIniciales();
  }

  private cargarDatosIniciales(): void {
    this.cargandoClientes.set(true);

    this.api.listarClientes().subscribe({
      next: (listaClientes) => {
        this.clientes.set(Array.isArray(listaClientes) ? listaClientes : []);
        this.cargandoClientes.set(false);
      },
      error: () => {
        this.cargandoClientes.set(false);
      },
    });

    this.api.listarSolicitudes().subscribe({
      next: (listaSolicitudes) => {
        this.solicitudesExistentes.set(Array.isArray(listaSolicitudes) ? listaSolicitudes : []);
      },
    });
  }

  private generarSiguienteCodigo(): string {
    const numeros = this.solicitudesExistentes()
      .map((s) => Number(String(s.codigo ?? '').replace(/^SOL-/i, '')))
      .filter((n) => !Number.isNaN(n));

    const mayor = Math.max(0, ...numeros);
    return 'SOL-' + String(mayor + 1).padStart(4, '0');
  }

  // HU06: registrar la solicitud en DynamoDB
  registrar(): void {
    this.enviado = true;
    this.codigoCreado = '';
    this.mensajeError.set('');

    // Escenario 2: campos obligatorios
    if (!this.clienteId || !this.tipo || !this.descripcion.trim()) return;

    const codigo = this.generarSiguienteCodigo();
    const nuevaSolicitud: Solicitud = {
      codigo,
      clienteId: Number(this.clienteId),
      tipo: this.tipo,
      producto: this.producto,
      canal: this.canal,
      fecha: fechaHoy(),
      estado: 'Pendiente',
      prioridad: this.prioridad,
      tecnicoId: null,
      descripcion: this.descripcion.trim(),
      avances: [
        {
          fecha: fechaHoraAhora(),
          responsable: 'Sistema',
          texto: `Solicitud registrada por ${this.canal.toLowerCase()}. Estado: Pendiente.`,
        },
      ],
    };

    this.guardando.set(true);

    this.api.crearSolicitud(nuevaSolicitud).subscribe({
      next: () => {
        this.guardando.set(false);
        this.codigoCreado = codigo;
        this.solicitudesExistentes.update((lista) => [...lista, nuevaSolicitud]);

        // Limpiar el formulario
        this.clienteId = null;
        this.canal = 'Chat';
        this.tipo = '';
        this.producto = 'Firewall';
        this.prioridad = 'Media';
        this.descripcion = '';
        this.enviado = false;
      },
      error: () => {
        this.guardando.set(false);
        this.mensajeError.set('No se pudo registrar la solicitud en AWS.');
      },
    });
  }
}