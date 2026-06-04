import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Airport {
  id?: number;
  iataCode: string;
  name: string;
  city: string;
  country: string;
}

export interface FlightMatrixRequest {
  originCode: string;
  destinationCode: string;
  baseDepartureDate: string;
  baseReturnDate: string;
  daysRange: number;
}

export interface MatrixCell {
  departureDate: string;
  returnDate: string;
  price: number;
  currency: string;
  outboundAirline: string;
  inboundAirline: string;
}

export interface AbsoluteBest {
  departureDate: string;
  returnDate: string;
  price: number;
  outboundAirline: string;
  inboundAirline: string;
}

export interface FlightMatrixResponse {
  columnsDepartureDates: string[];
  rowsReturnDates: string[];
  gridData: MatrixCell[];
  absoluteBest: AbsoluteBest;
}

@Injectable({
  providedIn: 'root'
})
export class FlightService {
  private apiUrl = 'http://localhost:8080/api/v1';

  constructor(private http: HttpClient) {}

  getAirports(query: string): Observable<Airport[]> {
    return this.http.get<Airport[]>(`${this.apiUrl}/airports?query=${query}`);
  }

  getFlightMatrix(request: FlightMatrixRequest): Observable<FlightMatrixResponse> {
    return this.http.post<FlightMatrixResponse>(`${this.apiUrl}/flights/matrix`, request);
  }
}
