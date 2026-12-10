import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../services/api.service';
import { Tecnico } from '../../../data/datos';

@Component({
  imports: [FormsModule],
  selector: 'app-registrar-tecnico',
  styleUrl: './registrar-tecnico.css',
  templateUrl: './registrar-tecnico.html',
})
export class RegistrarTecnico implements OnInit {
  private api = inject(ApiService);

  tecnicos = signal<Tecnico[]>([]);
  cargando = signal<boolean>(true);
  guardando = signal<boolean>(false);

  nombre = '';
  apellidos = '';
  correo = '';
  clave = '';

  enviado = false;
  errorCorreo = '';
  errorApi = '';
  exito = '';

  ngOnInit(): void {
    this.cargarTecnicos();
  }

  cargarTecnicos(): void {
    this.cargando.set(true);
    this.errorApi = '';

    this.api.listarTecnicos().subscribe({
      next: (lista) => {
        this.tecnicos.set(Array.isArray(lista) ? lista : []);
        this.cargando.set(false);
      },
      error: () => {
        this.errorApi = 'No se pudieron cargar los técnicos desde la API.';
        this.cargando.set(false);
      },
    });
  }

  guardar(): void {
    this.enviado = true;
    this.errorCorreo = '';
    this.errorApi = '';
    this.exito = '';

    if (!this.nombre.trim() || !this.apellidos.trim() || !this.correo.trim() || !this.clave) {
      return;
    }

    const correoNormalizado = this.correo.trim().toLowerCase();
    if (this.tecnicos().some((t) => String(t.correo ?? '').toLowerCase() === correoNormalizado)) {
      this.errorCorreo = 'El correo ya está registrado.';
      return;
    }

    const siguienteId = Math.max(0, ...this.tecnicos().map((t) => Number(t.id) || 0)) + 1;
    const nuevoTecnico: Tecnico = {
      id: siguienteId,
      nombre: this.nombre.trim(),
      apellidos: this.apellidos.trim(),
      correo: this.correo.trim(),
      clave: this.clave,
    };

    this.guardando.set(true);

    this.api.crearTecnico(nuevoTecnico).subscribe({
      next: () => {
        this.guardando.set(false);
        this.tecnicos.update((lista) => [...lista, nuevoTecnico]);
        this.exito = `${nuevoTecnico.nombre} ${nuevoTecnico.apellidos} fue registrado.`;
        this.nombre = '';
        this.apellidos = '';
        this.correo = '';
        this.clave = '';
        this.enviado = false;
      },
      error: () => {
        this.guardando.set(false);
        this.errorApi = 'No se pudo registrar el técnico en AWS.';
      },
    });
  }
}