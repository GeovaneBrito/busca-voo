import { Component, OnInit, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FlightService, Airport, FlightMatrixResponse, MatrixCell, AbsoluteBest } from './services/flight.service';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <!-- Top Header Style Decolar -->
    <header class="decolar-header flex-between">
      <div class="header-left flex-center">
        <svg viewBox="0 0 100 28" class="decolar-logo">
          <path d="M12 2 C6.48 2 2 6.48 2 12 s4.48 10 10 10 10-4.48 10-10 S17.52 2 12 2 zm0 18 c-4.41 0-8-3.59-8-8 s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8 z" fill="#ffffff"/>
          <path d="M11 6h2v6h-2zm0 8h2v2h-2z" fill="#ffffff"/>
          <text x="28" y="20" fill="#ffffff" font-size="16" font-weight="800">decolar</text>
        </svg>
        <span class="header-nav-item active">✈️ Passagens</span>
        <span class="header-nav-item">🏨 Hospedagens</span>
        <span class="header-nav-item">📦 Pacotes</span>
        <span class="header-nav-item">🎢 Passeios</span>
      </div>

      <div class="header-right flex-center">
        <span class="header-info">Televendas 0800 883 6342</span>
        <span class="header-info">🎒 Minhas viagens</span>
        <button class="theme-toggle-btn" (click)="toggleTheme()">
          {{ isDarkMode ? '☀️ Claro' : '🌙 Escuro' }}
        </button>
      </div>
    </header>

    <div class="app-layout">
      <!-- Sidebar Painel de Busca -->
      <aside class="sidebar-search">
        <h2 class="sidebar-title">Passagens aéreas</h2>

        <div class="trip-type-select">
          <select class="custom-select-dark">
            <option>Ida e volta</option>
            <option>Somente ida</option>
            <option>Multidestinos</option>
          </select>
        </div>

        <div class="search-form">
          <!-- Origem -->
          <div class="form-group">
            <label>Origem</label>
            <div class="custom-combobox">
              <div class="combobox-select flex-between" (click)="toggleOriginCombobox($event)">
                <span>{{ getAirportLabel(originIata) }}</span>
                <span class="combobox-arrow">▼</span>
              </div>
              <div class="combobox-dropdown" *ngIf="showOriginCombobox" (click)="$event.stopPropagation()">
                <input 
                  type="text" 
                  class="combobox-search-input" 
                  placeholder="Pesquisar aeroporto..." 
                  [(ngModel)]="originSearchQuery"
                />
                <div class="combobox-options">
                  <div 
                    *ngFor="let airport of filterAirports(originSearchQuery)" 
                    class="combobox-option-item"
                    (click)="selectOrigin(airport.iataCode)"
                  >
                    <strong>{{ airport.iataCode }}</strong> - {{ airport.city }} ({{ airport.name }})
                  </div>
                  <div *ngIf="filterAirports(originSearchQuery).length === 0" class="no-options-found">
                    Nenhum aeroporto encontrado
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Destino -->
          <div class="form-group">
            <label>Destino</label>
            <div class="custom-combobox">
              <div class="combobox-select flex-between" (click)="toggleDestinationCombobox($event)">
                <span>{{ getAirportLabel(destinationIata) }}</span>
                <span class="combobox-arrow">▼</span>
              </div>
              <div class="combobox-dropdown" *ngIf="showDestinationCombobox" (click)="$event.stopPropagation()">
                <input 
                  type="text" 
                  class="combobox-search-input" 
                  placeholder="Pesquisar aeroporto..." 
                  [(ngModel)]="destinationSearchQuery"
                />
                <div class="combobox-options">
                  <div 
                    *ngFor="let airport of filterAirports(destinationSearchQuery)" 
                    class="combobox-option-item"
                    (click)="selectDestination(airport.iataCode)"
                  >
                    <strong>{{ airport.iataCode }}</strong> - {{ airport.city }} ({{ airport.name }})
                  </div>
                  <div *ngIf="filterAirports(destinationSearchQuery).length === 0" class="no-options-found">
                    Nenhum aeroporto encontrado
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Datas -->
          <div class="form-group-row">
            <div class="form-group">
              <label>Ida</label>
              <input type="date" class="search-input-field date-field" [(ngModel)]="baseDepartureDate" />
            </div>
            <div class="form-group">
              <label>Volta</label>
              <input type="date" class="search-input-field date-field" [(ngModel)]="baseReturnDate" />
            </div>
          </div>

          <!-- Passageiros -->
          <div class="form-group">
            <label>Passageiros e classe</label>
            <select class="search-input-field select-field">
              <option>1 pessoa, Econômica</option>
              <option selected>2 pessoas, Econômica</option>
              <option>3 pessoas, Econômica</option>
            </select>
          </div>

          <button class="search-submit-btn" (click)="searchFlights()">
            🔍 Buscar
          </button>
        </div>
      </aside>

      <!-- Painel de Resultados (Grid 7x7) -->
      <main class="results-panel">
        <!-- Sub-Header Tabs -->
        <div class="results-tabs flex-between">
          <div class="tabs-left">
            <span class="result-tab-btn active">Preços +/- 3 dias</span>
            <span class="result-tab-btn">Preços por companhia</span>
            <span class="result-tab-btn">Tendência de preços</span>
          </div>
          <div class="alert-price-badge">
            🔔 Criar alerta de preço
          </div>
        </div>

        <div class="results-card-container">
          <div class="results-card-header flex-between">
            <h3 class="results-card-title">Matriz de Preços Cruzados (Datas Flexíveis)</h3>
            <span class="dates-range-info text-muted">Janela de 7 dias baseada nas suas datas preferidas</span>
          </div>

          <!-- Skeleton Loaders -->
          <div class="skeleton-wrapper" *ngIf="loading">
            <div class="skeleton-header"></div>
            <div class="skeleton-grid">
              <div *ngFor="let item of [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]" class="skeleton-cell"></div>
            </div>
          </div>

          <!-- Flight Grid Matrix -->
          <div class="matrix-grid-container" *ngIf="!loading && matrixData">
            <div class="grid-table">
              
              <!-- Célula Canto Superior Esquerdo -->
              <div class="grid-header-cell corner-cell flex-center">
                <span class="header-outbound-label">Saída ➔</span>
                <span class="header-inbound-label">Retorno ⬎</span>
              </div>

              <!-- Cabeçalho Colunas (Ida) -->
              <div 
                *ngFor="let colDate of matrixData.columnsDepartureDates" 
                class="grid-header-cell col-header flex-center"
              >
                <div class="date-header-wrapper">
                  <span class="day-name">{{ formatDayOfWeek(colDate) }}</span>
                  <span class="day-number">{{ formatDayAndMonth(colDate) }}</span>
                </div>
              </div>

              <!-- Linhas da Matriz -->
              <ng-container *ngFor="let rowDate of matrixData.rowsReturnDates">
                
                <!-- Cabeçalho Linha (Volta) -->
                <div class="grid-header-cell row-header flex-center">
                  <div class="date-header-wrapper">
                    <span class="day-name">{{ formatDayOfWeek(rowDate) }}</span>
                    <span class="day-number">{{ formatDayAndMonth(rowDate) }}</span>
                  </div>
                </div>

                <!-- Células com preços -->
                <div 
                  *ngFor="let colDate of matrixData.columnsDepartureDates" 
                  class="grid-price-cell flex-center"
                  [ngClass]="{
                    'cheapest-cell': isCheapest(colDate, rowDate),
                    'selected-cell': isSelected(colDate, rowDate),
                    'disabled-cell': isBefore(rowDate, colDate)
                  }"
                  (click)="selectCell(colDate, rowDate)"
                >
                  <ng-container *ngIf="getCell(colDate, rowDate) as cell; else emptyCell">
                    <div class="cell-content">
                      <span class="cell-price">R$ {{ cell.price | number:'1.0-0':'pt-BR' }}</span>
                      <span class="cell-airlines">{{ cell.outboundAirline }} / {{ cell.inboundAirline }}</span>
                      <span class="absolute-best-tag" *ngIf="isCheapest(colDate, rowDate)">MELHOR</span>
                    </div>
                  </ng-container>
                  <ng-template #emptyCell>
                    <span class="no-flight">🔍</span>
                  </ng-template>
                </div>

              </ng-container>

            </div>
          </div>

          <!-- Bottom Info Bar -->
          <div class="matrix-bottom-info flex-between" *ngIf="!loading && matrixData">
            <div class="info-left flex-center" *ngIf="matrixData.absoluteBest">
              <span class="best-deal-icon">💰</span>
              <div>
                <span class="info-label font-bold text-gold">Menor preço absoluto encontrado:</span>
                <span class="info-desc">
                  Ida em {{ formatDayAndMonth(matrixData.absoluteBest.departureDate) }} e Volta em {{ formatDayAndMonth(matrixData.absoluteBest.returnDate) }} por 
                  <strong>R$ {{ matrixData.absoluteBest.price | number:'1.2-2':'pt-BR' }}</strong>
                </span>
              </div>
            </div>
            <div class="info-right">
              <button class="checkout-btn" (click)="goToCheckout()">
                Ir para o Checkout ➔
              </button>
            </div>
          </div>

        </div>
      </main>
    </div>
  `,
  styles: [`
    /* Layout Geral */
    .app-layout {
      display: flex;
      height: calc(100vh - 56px);
      width: 100vw;
      background-color: var(--bg-main);
    }

    .flex-center {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .flex-between {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    /* Decolar Header */
    .decolar-header {
      background-color: var(--bg-header);
      height: 56px;
      padding: 0 24px;
      border-bottom: 1px solid var(--border-color);
      flex-shrink: 0;
    }

    .decolar-logo {
      height: 28px;
      margin-right: 30px;
    }

    .header-nav-item {
      font-size: 14px;
      color: var(--text-secondary);
      font-weight: 600;
      padding: 8px 16px;
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .header-nav-item.active {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 20px;
    }

    .header-info {
      font-size: 13px;
      color: var(--text-secondary);
      margin-right: 20px;
    }

    .theme-toggle-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid var(--border-color);
      color: #ffffff;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 12px;
      cursor: pointer;
      transition: background var(--transition-fast);
    }

    .theme-toggle-btn:hover {
      background: rgba(255, 255, 255, 0.15);
    }

    /* Sidebar de Busca */
    .sidebar-search {
      width: 280px;
      background-color: var(--bg-sidebar);
      padding: 24px 20px;
      border-right: 1px solid var(--border-color);
      display: flex;
      flex-direction: column;
      gap: 20px;
      flex-shrink: 0;
      overflow-y: auto;
    }

    .sidebar-title {
      font-size: 20px;
      font-weight: 700;
      color: #ffffff;
    }

    .custom-select-dark {
      width: 100%;
      background-color: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--border-color);
      color: #ffffff;
      border-radius: var(--radius-sm);
      padding: 10px;
      font-size: 14px;
      outline: none;
    }

    .search-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-group label {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .search-input-field {
      width: 100%;
      background-color: #ffffff;
      border: 1px solid #dcdce6;
      border-radius: var(--radius-sm);
      color: #12163b;
      padding: 12px;
      font-size: 14px;
      font-weight: 500;
      outline: none;
    }

    .search-input-field::placeholder {
      color: #9da0c2;
    }

    .form-group-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .search-submit-btn {
      background-color: var(--primary-red);
      color: #ffffff;
      font-weight: 700;
      font-size: 15px;
      padding: 14px;
      border: none;
      border-radius: var(--radius-sm);
      cursor: pointer;
      transition: background-color var(--transition-fast), transform var(--transition-fast);
      margin-top: 10px;
    }

    .search-submit-btn:hover {
      background-color: var(--primary-red-hover);
      transform: translateY(-1px);
    }

    /* Autocomplete Dropdown */
    .relative {
      position: relative;
    }

    .autocomplete-dropdown {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background-color: #ffffff;
      border: 1px solid #dcdce6;
      border-radius: var(--radius-sm);
      z-index: 10;
      max-height: 200px;
      overflow-y: auto;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }

    .suggestion-item {
      padding: 10px 12px;
      font-size: 13px;
      color: #12163b;
      cursor: pointer;
      border-bottom: 1px solid #f0f0f5;
    }

    .suggestion-item:last-child {
      border-bottom: none;
    }

    .suggestion-item:hover {
      background-color: #f4f5fa;
    }

    /* Resultados Matrix */
    .results-panel {
      flex-grow: 1;
      padding: 24px;
      overflow-y: auto;
    }

    .results-tabs {
      border-bottom: 2px solid var(--border-color);
      padding-bottom: 10px;
      margin-bottom: 24px;
    }

    .result-tab-btn {
      font-size: 15px;
      font-weight: 600;
      color: var(--text-secondary);
      padding: 8px 16px;
      cursor: pointer;
      position: relative;
    }

    .result-tab-btn.active {
      color: var(--text-primary);
    }

    .result-tab-btn.active::after {
      content: '';
      position: absolute;
      bottom: -12px;
      left: 0;
      right: 0;
      height: 3px;
      background-color: #7c4dff;
    }

    .alert-price-badge {
      border: 1.5px solid #7c4dff;
      color: #7c4dff;
      border-radius: 20px;
      padding: 6px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background var(--transition-fast);
    }

    .alert-price-badge:hover {
      background: rgba(124, 77, 255, 0.05);
    }

    /* Card da Tabela */
    .results-card-container {
      background-color: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: 24px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.1);
    }

    .results-card-title {
      font-size: 18px;
      font-weight: 700;
    }

    .results-card-header {
      margin-bottom: 20px;
    }

    /* Grid da Matriz */
    .matrix-grid-container {
      width: 100%;
      overflow-x: auto;
      margin-bottom: 20px;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
    }

    .grid-table {
      display: grid;
      grid-template-columns: 140px repeat(7, 1fr);
      min-width: 800px;
    }

    .grid-header-cell {
      background-color: rgba(255, 255, 255, 0.02);
      border-bottom: 1.5px solid var(--border-color);
      border-right: 1px solid var(--border-color);
      padding: 12px 6px;
      text-align: center;
    }

    .corner-cell {
      position: relative;
      background-color: rgba(255,255,255,0.03);
    }

    .header-outbound-label {
      position: absolute;
      top: 4px;
      right: 8px;
      font-size: 10px;
      font-weight: 600;
      color: var(--text-muted);
    }

    .header-inbound-label {
      position: absolute;
      bottom: 4px;
      left: 8px;
      font-size: 10px;
      font-weight: 600;
      color: var(--text-muted);
    }

    .date-header-wrapper {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .day-name {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    .day-number {
      font-size: 12px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .col-header {
      border-bottom: 1.5px solid var(--border-color);
    }

    .row-header {
      border-right: 1.5px solid var(--border-color);
      background-color: rgba(255, 255, 255, 0.01);
    }

    /* Células de Preço */
    .grid-price-cell {
      background-color: transparent;
      border-bottom: 1px solid var(--border-color);
      border-right: 1px solid var(--border-color);
      padding: 14px 6px;
      cursor: pointer;
      transition: background-color var(--transition-fast);
      text-align: center;
      min-height: 72px;
    }

    .grid-price-cell:hover {
      background-color: rgba(255, 255, 255, 0.02);
    }

    .cell-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }

    .cell-price {
      font-size: 14px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .cell-airlines {
      font-size: 9px;
      color: var(--text-muted);
      font-weight: 500;
    }

    /* Melhores Preços / Destaques */
    .cheapest-cell {
      background-color: var(--color-green-dim);
    }

    .cheapest-cell .cell-price {
      color: var(--color-green);
    }

    .absolute-best-tag {
      background-color: var(--color-green);
      color: #000000;
      font-size: 8px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 4px;
      letter-spacing: 0.5px;
    }

    /* Seleção */
    .selected-cell {
      border: 2px solid #7c4dff !important;
      background-color: rgba(124, 77, 255, 0.05);
    }

    .selected-cell .cell-price {
      color: #9d7cff;
    }

    /* Indisponível */
    .disabled-cell {
      background-color: rgba(0, 0, 0, 0.15);
      cursor: not-allowed;
      pointer-events: none;
      opacity: 0.3;
    }

    .no-flight {
      font-size: 12px;
      color: var(--text-muted);
    }

    /* Skeleton Loading */
    .skeleton-wrapper {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 10px 0;
    }

    .skeleton-header {
      height: 40px;
      background: linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.03) 75%);
      background-size: 200% 100%;
      animation: loading-pulse 1.5s infinite;
      border-radius: var(--radius-sm);
    }

    .skeleton-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 12px;
    }

    .skeleton-cell {
      height: 80px;
      background: linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.03) 75%);
      background-size: 200% 100%;
      animation: loading-pulse 1.5s infinite;
      border-radius: var(--radius-sm);
    }

    @keyframes loading-pulse {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }

    /* Bottom Info */
    .matrix-bottom-info {
      border-top: 1px solid var(--border-color);
      padding-top: 20px;
      margin-top: 10px;
    }

    .best-deal-icon {
      font-size: 24px;
      margin-right: 12px;
    }

    .info-label {
      font-size: 14px;
      display: block;
    }

    .info-desc {
      font-size: 13px;
      color: var(--text-secondary);
    }

    .font-bold {
      font-weight: 700;
    }

    .text-gold {
      color: var(--primary-gold);
    }

    .checkout-btn {
      background: linear-gradient(135deg, #7c4dff 0%, #512da8 100%);
      color: #ffffff;
      font-weight: 700;
      font-size: 14px;
      padding: 12px 24px;
      border: none;
      border-radius: 20px;
      cursor: pointer;
      transition: transform var(--transition-fast), box-shadow var(--transition-fast);
    }

    .checkout-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(124, 77, 255, 0.3);
    }

    /* Custom Combobox with Search */
    .custom-combobox {
      position: relative;
      width: 100%;
      cursor: pointer;
    }

    .combobox-select {
      width: 100%;
      background-color: #ffffff;
      border: 1px solid #dcdce6;
      border-radius: var(--radius-sm);
      color: #12163b;
      padding: 12px;
      font-size: 14px;
      font-weight: 500;
      user-select: none;
    }

    .combobox-arrow {
      font-size: 10px;
      color: #8e93be;
    }

    .combobox-dropdown {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background-color: #ffffff;
      border: 1px solid #dcdce6;
      border-radius: var(--radius-sm);
      z-index: 100;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
      margin-top: 4px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .combobox-search-input {
      width: 100%;
      padding: 8px 10px;
      font-size: 13px;
      border: 1px solid #dcdce6;
      border-radius: 4px;
      outline: none;
      color: #12163b;
    }

    .combobox-options {
      max-height: 180px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
    }

    .combobox-option-item {
      padding: 8px 10px;
      font-size: 13px;
      color: #12163b;
      border-radius: 4px;
      transition: background-color var(--transition-fast);
      text-align: left;
    }

    .combobox-option-item:hover {
      background-color: #f4f5fa;
    }

    .no-options-found {
      padding: 8px 10px;
      font-size: 13px;
      color: var(--text-muted);
      text-align: center;
    }

    .date-field {
      position: relative;
      cursor: pointer;
    }

    .date-field::-webkit-calendar-picker-indicator {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      height: 100%;
      background: transparent;
      color: transparent;
      cursor: pointer;
    }
  `]
})
export class App implements OnInit {
  isDarkMode = true;
  loading = false;

  // 19 Aeroportos Principais do Brasil
  airports: Airport[] = [
    { iataCode: 'GRU', name: 'Aeroporto Internacional de Guarulhos', city: 'São Paulo', country: 'Brasil' },
    { iataCode: 'CGH', name: 'Aeroporto de Congonhas', city: 'São Paulo', country: 'Brasil' },
    { iataCode: 'GIG', name: 'Aeroporto Internacional do Galeão', city: 'Rio de Janeiro', country: 'Brasil' },
    { iataCode: 'SDU', name: 'Aeroporto Santos Dumont', city: 'Rio de Janeiro', country: 'Brasil' },
    { iataCode: 'BSB', name: 'Aeroporto Internacional de Brasília', city: 'Brasília', country: 'Brasil' },
    { iataCode: 'CNF', name: 'Aeroporto Internacional de Confins', city: 'Belo Horizonte', country: 'Brasil' },
    { iataCode: 'VCP', name: 'Aeroporto Internacional de Viracopos', city: 'Campinas', country: 'Brasil' },
    { iataCode: 'SSA', name: 'Aeroporto Internacional de Salvador', city: 'Salvador', country: 'Brasil' },
    { iataCode: 'POA', name: 'Aeroporto Internacional Salgado Filho', city: 'Porto Alegre', country: 'Brasil' },
    { iataCode: 'REC', name: 'Aeroporto Internacional dos Guararapes', city: 'Recife', country: 'Brasil' },
    { iataCode: 'FOR', name: 'Aeroporto Internacional Pinto Martins', city: 'Fortaleza', country: 'Brasil' },
    { iataCode: 'CGB', name: 'Aeroporto Internacional Marechal Rondon', city: 'Cuiabá', country: 'Brasil' },
    { iataCode: 'CWB', name: 'Aeroporto Internacional Afonso Pena', city: 'Curitiba', country: 'Brasil' },
    { iataCode: 'FLN', name: 'Aeroporto Internacional Hercílio Luz', city: 'Florianópolis', country: 'Brasil' },
    { iataCode: 'BEL', name: 'Aeroporto Internacional de Belém', city: 'Belém', country: 'Brasil' },
    { iataCode: 'MAO', name: 'Aeroporto Internacional Eduardo Gomes', city: 'Manaus', country: 'Brasil' },
    { iataCode: 'GYN', name: 'Aeroporto de Goiânia', city: 'Goiânia', country: 'Brasil' },
    { iataCode: 'NAT', name: 'Aeroporto Internacional de Natal', city: 'Natal', country: 'Brasil' },
    { iataCode: 'MCZ', name: 'Aeroporto Internacional de Maceió', city: 'Maceió', country: 'Brasil' }
  ];

  // Aliases para manter compatibilidade com o template
  originAirports = this.airports;
  destinationAirports = this.airports;

  // Estado dos ComboBoxes customizados
  originIata = 'CGH';
  originSearchQuery = '';
  showOriginCombobox = false;

  destinationIata = 'SDU';
  destinationSearchQuery = '';
  showDestinationCombobox = false;

  baseDepartureDate = '2026-06-16';
  baseReturnDate = '2026-06-23';

  // Matriz recebida
  matrixData?: FlightMatrixResponse;

  // Célula Selecionada
  selectedDepDate?: string;
  selectedRetDate?: string;

  constructor(
    private flightService: FlightService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.searchFlights();
  }

  toggleTheme() {
    this.isDarkMode = !this.isDarkMode;
    if (this.isDarkMode) {
      document.body.classList.remove('light-theme');
    } else {
      document.body.classList.add('light-theme');
    }
  }

  // Lógica dos Custom Comboboxes
  toggleOriginCombobox(event: MouseEvent) {
    event.stopPropagation();
    this.showOriginCombobox = !this.showOriginCombobox;
    this.showDestinationCombobox = false;
    this.originSearchQuery = '';
    this.cdr.detectChanges();
  }

  toggleDestinationCombobox(event: MouseEvent) {
    event.stopPropagation();
    this.showDestinationCombobox = !this.showDestinationCombobox;
    this.showOriginCombobox = false;
    this.destinationSearchQuery = '';
    this.cdr.detectChanges();
  }

  selectOrigin(iataCode: string) {
    this.originIata = iataCode;
    this.showOriginCombobox = false;
    this.originSearchQuery = '';
    this.cdr.detectChanges();
  }

  selectDestination(iataCode: string) {
    this.destinationIata = iataCode;
    this.showDestinationCombobox = false;
    this.destinationSearchQuery = '';
    this.cdr.detectChanges();
  }

  getAirportLabel(iataCode: string): string {
    const apt = this.airports.find(a => a.iataCode === iataCode);
    return apt ? `${apt.city} (${apt.iataCode})` : iataCode;
  }

  filterAirports(query: string): Airport[] {
    if (!query || query.trim() === '') {
      return this.airports;
    }
    const cleanQuery = query.toLowerCase().trim();
    return this.airports.filter(a => 
      a.iataCode.toLowerCase().includes(cleanQuery) ||
      a.city.toLowerCase().includes(cleanQuery) ||
      a.name.toLowerCase().includes(cleanQuery)
    );
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    this.showOriginCombobox = false;
    this.showDestinationCombobox = false;
    this.cdr.detectChanges();
  }

  // Executar Busca
  searchFlights() {
    this.loading = true;
    this.cdr.detectChanges();

    const payload = {
      originCode: this.originIata,
      destinationCode: this.destinationIata,
      baseDepartureDate: this.baseDepartureDate,
      baseReturnDate: this.baseReturnDate,
      daysRange: 3
    };

    this.flightService.getFlightMatrix(payload).subscribe({
      next: (res) => {
        this.matrixData = res;
        this.loading = false;
        
        // Selecionar célula central (datas base) por padrão
        this.selectedDepDate = this.baseDepartureDate;
        this.selectedRetDate = this.baseReturnDate;

        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error(err);
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Métodos auxiliares de Grid
  getCell(depDate: string, retDate: string): MatrixCell | undefined {
    if (!this.matrixData) return undefined;
    return this.matrixData.gridData.find((c: MatrixCell) => c.departureDate === depDate && c.returnDate === retDate);
  }

  isCheapest(depDate: string, retDate: string): boolean {
    if (!this.matrixData || !this.matrixData.absoluteBest) return false;
    const best = this.matrixData.absoluteBest;
    return best.departureDate === depDate && best.returnDate === retDate;
  }

  isSelected(depDate: string, retDate: string): boolean {
    return this.selectedDepDate === depDate && this.selectedRetDate === retDate;
  }

  isBefore(dateStr1: string, dateStr2: string): boolean {
    return new Date(dateStr1) < new Date(dateStr2);
  }

  selectCell(depDate: string, retDate: string) {
    if (this.isBefore(retDate, depDate)) return;
    this.selectedDepDate = depDate;
    this.selectedRetDate = retDate;
    this.cdr.detectChanges();
  }

  formatDayOfWeek(dateStr: string): string {
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const date = new Date(dateStr + 'T00:00:00');
    return days[date.getDay()];
  }

  formatDayAndMonth(dateStr: string): string {
    const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const date = new Date(dateStr + 'T00:00:00');
    return `${date.getDate()} ${months[date.getMonth()]}.`;
  }

  goToCheckout() {
    if (this.selectedDepDate && this.selectedRetDate) {
      alert(`Redirecionando para compra:\nIda: ${this.selectedDepDate}\nVolta: ${this.selectedRetDate}`);
    }
  }
}
