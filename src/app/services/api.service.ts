import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Solicitud, Cliente, Tecnico } from '../data/datos';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private readonly baseUrl = 'https://agg45atf73.execute-api.us-east-1.amazonaws.com';

  listarSolicitudes(): Observable<Solicitud[]> {
    return this.http.get<Solicitud[]>(`${this.baseUrl}/solicitudes`);
  }

  crearSolicitud(solicitud: Solicitud): Observable<Solicitud> {
    return this.http.post<Solicitud>(`${this.baseUrl}/solicitudes`, solicitud);
  }

  crearCliente(cliente: Cliente): Observable<Cliente> {
  return this.http.post<Cliente>(`${this.baseUrl}/clientes`, cliente);
  }

  crearTecnico(tecnico: Tecnico): Observable<Tecnico> {
    return this.http.post<Tecnico>(`${this.baseUrl}/tecnicos`, tecnico);
  }

  actualizarSolicitud(codigo: string, cambios: Partial<Solicitud>): Observable<Solicitud> {
    return this.http.put<Solicitud>(`${this.baseUrl}/solicitudes/${encodeURIComponent(codigo)}`, cambios);
  }

  listarClientes(): Observable<Cliente[]> {
    return this.http.get<Cliente[]>(`${this.baseUrl}/clientes`);
  }

  listarTecnicos(): Observable<Tecnico[]> {
    return this.http.get<Tecnico[]>(`${this.baseUrl}/tecnicos`);
  }

  listarUsuarios(): Observable<unknown[]> {
  return this.http.get<unknown[]>(`${this.baseUrl}/usuarios`);
}

  login(correo: string, clave: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/login`, { correo, clave });
  }
}