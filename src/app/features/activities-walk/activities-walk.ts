import { MapInfoComponent, MapConfig, MapPosition } from '../../share/components/map-info/map-info.component';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal, ChangeDetectorRef } from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { Select } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { ProgressBarModule } from 'primeng/progressbar';
import { TableModule } from 'primeng/table';
import { MessageModule } from 'primeng/message';
import { ChartModule } from 'primeng/chart';
import { FormsModule } from '@angular/forms';
import { SelectButton } from 'primeng/selectbutton';
import { ChatbotComponent } from '../../share/components/chatbot/chatbot.component';

interface WeatherData {
  time: string[];
  temp: number[];
  humidity: number[];
  wind: number[];
  precipitation: number[];
}

interface EventThresholds {
  frio: { temp: number; prob: number };
  calor: { temp: number; prob: number };
  viento: { speed: number; prob: number };
  humedo: { humidity: number; prob: number };
  lluvia: { precip: number; prob: number };
}

interface ProbabilityResult {
  label: string;
  percentage: number;
  color: string;
}


@Component({
  selector: 'app-activities-walk',
  standalone: true,
  imports: [MapInfoComponent,CommonModule, CardModule, TagModule, ButtonModule, 
    Select, DatePicker, InputGroupModule, 
    InputGroupAddonModule, ProgressBarModule, TableModule,
    MessageModule, ChartModule, FormsModule, SelectButton, ChatbotComponent],
  templateUrl: './activities-walk.html',
  styleUrls: ['./activities-walk.scss']
})
export class ActivitiesWalk {
  stateOptions: any[] = [{ label: 'Graficas', value: 'graficas' },{ label: 'Tabla', value: 'tabla' }];

  value: string = 'graficas';

  private platformId = inject(PLATFORM_ID);

  // Signals para el clima
  weatherData = signal<WeatherData | null>(null);
  probabilities = signal<ProbabilityResult[]>([]);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  // Charts data
  chartData: any;
  chartOptions: any;
  temperatureChartData: any;
  temperatureChartOptions: any;

  constructor(private cd: ChangeDetectorRef) {}

  // Umbrales de incomodidad por tipo de evento
  private thresholds: Record<string, EventThresholds> = {
    caminata: {
      frio: { temp: 10, prob: 0.8 },
      calor: { temp: 28, prob: 0.8 },
      viento: { speed: 20, prob: 0.7 },
      humedo: { humidity: 80, prob: 0.6 },
      lluvia: { precip: 1, prob: 0.9 }
    },
    picnic: {
      frio: { temp: 15, prob: 0.7 },
      calor: { temp: 30, prob: 0.9 },
      viento: { speed: 15, prob: 0.8 },
      humedo: { humidity: 75, prob: 0.5 },
      lluvia: { precip: 0.5, prob: 1 }
    },
    deporte: {
      frio: { temp: 12, prob: 0.7 },
      calor: { temp: 25, prob: 0.9 },
      viento: { speed: 25, prob: 0.8 },
      humedo: { humidity: 85, prob: 0.6 },
      lluvia: { precip: 2, prob: 0.9 }
    },
    playa: {
      frio: { temp: 20, prob: 0.9 },
      calor: { temp: 35, prob: 0.8 },
      viento: { speed: 30, prob: 0.7 },
      humedo: { humidity: 90, prob: 0.5 },
      lluvia: { precip: 0.2, prob: 1 }
    },
    campamento: {
      frio: { temp: 5, prob: 1 },
      calor: { temp: 32, prob: 0.8 },
      viento: { speed: 25, prob: 0.9 },
      humedo: { humidity: 90, prob: 0.7 },
      lluvia: { precip: 1.5, prob: 1 }
    }
  };


  selectedEventType = 'caminata';
  date: Date | undefined;
  minDate: Date | undefined;
  maxDate: Date | undefined;
  startTime = '10:00';
  endTime = '14:00';

  async ngOnInit() {
    // Configurar fechas mínima y máxima
    this.initializeDateLimits();
    this.initCharts();
  }

  // Inicializar límites de fecha
  private initializeDateLimits() {
    const today = new Date();
    
    // Fecha mínima: hoy
    this.minDate = new Date(today);
    
    // Fecha máxima: 15 días después de hoy
    this.maxDate = new Date(today);
    this.maxDate.setDate(today.getDate() + 15);
  }

  // Inicializar configuración de charts
  private initCharts() {
    if (isPlatformBrowser(this.platformId)) {
      const documentStyle = getComputedStyle(document.documentElement);
      const textColor = documentStyle.getPropertyValue('#cdcfd4') || '#cdcfd4   ';
;
      const textColorSecondary = documentStyle.getPropertyValue('--p-text-muted-color') || '#ffffff';
      const surfaceBorder = documentStyle.getPropertyValue('--p-content-border-color') || '#e5e7eb';

      // Configuración para el chart multi-axis (Temperatura y Humedad)
      this.temperatureChartOptions = {
        stacked: false,
        maintainAspectRatio: false,
        aspectRatio: 0.6,
        plugins: {
          legend: {
            labels: {
              color: textColor
            }
          }
        },
        scales: {
          x: {
            ticks: {
              color: textColorSecondary
            },
            grid: {
              color: surfaceBorder
            }
          },
          y: {
            type: 'linear',
            display: true,
            position: 'left',
            ticks: {
              color: textColorSecondary
            },
            grid: {
              color: surfaceBorder
            },
            title: {
              display: true,
              text: 'Temperatura (°C)',
              color: textColor
            }
          },
          y1: {
            type: 'linear',
            display: true,
            position: 'right',
            ticks: {
              color: textColorSecondary
            },
            grid: {
              drawOnChartArea: false,
              color: surfaceBorder
            },
            title: {
              display: true,
              text: 'Humedad (%)',
              color: textColor
            }
          }
        }
      };

      // Configuración para el chart de líneas (Viento y Precipitación)
      this.chartOptions = {
        maintainAspectRatio: false,
        aspectRatio: 0.6,
        plugins: {
          legend: {
            labels: {
              color: textColor
            }
          }
        },
        scales: {
          x: {
            ticks: {
              color: textColorSecondary
            },
            grid: {
              color: surfaceBorder
            }
          },
          y: {
            ticks: {
              color: textColorSecondary
            },
            grid: {
              color: surfaceBorder
            },
            title: {
              display: true,
              text: 'Viento (km/h) / Precipitación (mm)',
              color: textColor
            }
          }
        }
      };

      this.cd.markForCheck();
    }
  }

  // Crear charts con datos del clima
  private createCharts(data: WeatherData) {
    if (isPlatformBrowser(this.platformId)) {
      const documentStyle = getComputedStyle(document.documentElement);
      
      // Formatear etiquetas de tiempo
      const timeLabels = data.time.map(time => 
        new Date(time).toLocaleTimeString('es-ES', { 
          hour: '2-digit', 
          minute: '2-digit' 
        })
      );

      // Chart 1: Temperatura y Humedad (Multi-axis)
      this.temperatureChartData = {
        labels: timeLabels,
        datasets: [
          {
            label: 'Temperatura (°C)',
            fill: false,
            borderColor: documentStyle.getPropertyValue('--p-red-500') || '#ef4444',
            backgroundColor: documentStyle.getPropertyValue('--p-red-500') || '#ef4444',
            yAxisID: 'y',
            tension: 0.4,
            data: data.temp
          },
          {
            label: 'Humedad (%)',
            fill: false,
            borderColor: documentStyle.getPropertyValue('--p-blue-500') || '#3b82f6',
            backgroundColor: documentStyle.getPropertyValue('--p-blue-500') || '#3b82f6',
            yAxisID: 'y1',
            tension: 0.4,
            data: data.humidity
          }
        ]
      };

      // Chart 2: Viento y Precipitación
      this.chartData = {
        labels: timeLabels,
        datasets: [
          {
            label: 'Viento (km/h)',
            fill: false,
            borderColor: documentStyle.getPropertyValue('--p-green-500') || '#22c55e',
            backgroundColor: documentStyle.getPropertyValue('--p-green-500') || '#22c55e',
            tension: 0.4,
            data: data.wind
          },
          {
            label: 'Precipitación (mm)',
            fill: true,
            backgroundColor: documentStyle.getPropertyValue('--p-cyan-200') || '#a5f3fc',
            borderColor: documentStyle.getPropertyValue('--p-cyan-500') || '#06b6d4',
            tension: 0.4,
            data: data.precipitation
          }
        ]
      };

      this.cd.markForCheck();
    }
  }

  // Obtener pronóstico del clima
  async getWeatherForecast() {
    const position = this.selectedPosition();
    if (!position) {
      this.errorMessage.set('Por favor selecciona una ubicación en el mapa');
      return;
    }

    if (!this.date) {
      this.errorMessage.set('Por favor selecciona una fecha para el evento');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.weatherData.set(null);
    this.probabilities.set([]);

    try {
      const [lng, lat] = position;
      const eventDate = this.date; // Usar la fecha única directamente
      const dateStr = this.formatDate(eventDate);
      
      // Validar fecha
      const today = new Date();
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + 15);
      
      if (eventDate < today || eventDate > maxDate) {
        throw new Error('La fecha debe estar entre hoy y los próximos 15 días');
      }

      const apiURL = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&forecast_days=16&timezone=auto`;
      
      const response = await fetch(apiURL);
      const data = await response.json();

      const eventDateTimeStart = new Date(`${dateStr}T${this.startTime}:00`);
      const eventDateTimeEnd = new Date(`${dateStr}T${this.endTime}:00`);

      const startIndex = data.hourly.time.findIndex((t: string) => {
        const time = new Date(t);
        return time.getTime() === eventDateTimeStart.getTime();
      });

      const endIndex = data.hourly.time.findIndex((t: string) => {
        const time = new Date(t);
        return time.getTime() === eventDateTimeEnd.getTime();
      });

      if (startIndex === -1 || endIndex === -1 || startIndex > endIndex) {
        throw new Error('No se encontró pronóstico para el rango de tiempo seleccionado');
      }

      const weatherData: WeatherData = {
        time: data.hourly.time.slice(startIndex, endIndex + 1),
        temp: data.hourly.temperature_2m.slice(startIndex, endIndex + 1),
        humidity: data.hourly.relative_humidity_2m.slice(startIndex, endIndex + 1),
        wind: data.hourly.wind_speed_10m.slice(startIndex, endIndex + 1),
        precipitation: data.hourly.precipitation.slice(startIndex, endIndex + 1)
      };

      this.weatherData.set(weatherData);
      this.calculateProbabilities(weatherData);
      this.createCharts(weatherData);

    } catch (error) {
      console.error('Error fetching weather data:', error);
      this.errorMessage.set(error instanceof Error ? error.message : 'Error al obtener el pronóstico');
    } finally {
      this.isLoading.set(false);
    }
  }

    // Calcular probabilidades de incomodidad
  private calculateProbabilities(data: WeatherData) {
    const eventThresholds = this.thresholds[this.selectedEventType];
    const totalHours = data.time.length;

    let counts = {
      muy_frio: 0,
      muy_caluroso: 0,
      muy_ventoso: 0,
      muy_humedo: 0,
      lluvia: 0,
      muy_incomodo: 0
    };

    let totalIncomfortableHours = 0;

    data.time.forEach((_, index) => {
      const temp = data.temp[index];
      const wind = data.wind[index];
      const humidity = data.humidity[index];
      const precip = data.precipitation[index];

      let isIncomfortable = false;

      if (temp < eventThresholds.frio.temp) { counts.muy_frio++; isIncomfortable = true; }
      if (temp > eventThresholds.calor.temp) { counts.muy_caluroso++; isIncomfortable = true; }
      if (wind > eventThresholds.viento.speed) { counts.muy_ventoso++; isIncomfortable = true; }
      if (humidity > eventThresholds.humedo.humidity) { counts.muy_humedo++; isIncomfortable = true; }
      if (precip > eventThresholds.lluvia.precip) { counts.lluvia++; isIncomfortable = true; }

      if (isIncomfortable) totalIncomfortableHours++;
    });

    counts.muy_incomodo = totalIncomfortableHours;

    const results: ProbabilityResult[] = [
      { label: 'Muy Frío', percentage: (counts.muy_frio / totalHours) * 100, color: this.getProgressBarColor((counts.muy_frio / totalHours) * 100) },
      { label: 'Muy Caluroso', percentage: (counts.muy_caluroso / totalHours) * 100, color: this.getProgressBarColor((counts.muy_caluroso / totalHours) * 100) },
      { label: 'Muy Ventoso', percentage: (counts.muy_ventoso / totalHours) * 100, color: this.getProgressBarColor((counts.muy_ventoso / totalHours) * 100) },
      { label: 'Muy Húmedo', percentage: (counts.muy_humedo / totalHours) * 100, color: this.getProgressBarColor((counts.muy_humedo / totalHours) * 100) },
      { label: 'Lluvia', percentage: (counts.lluvia / totalHours) * 100, color: this.getProgressBarColor((counts.lluvia / totalHours) * 100) },
      { label: 'Generalmente Incómodo', percentage: (counts.muy_incomodo / totalHours) * 100, color: this.getProgressBarColor((counts.muy_incomodo / totalHours) * 100) }
    ];

    this.probabilities.set(results);
  }

  // Obtener color de la barra de progreso
  private getProgressBarColor(percentage: number): string {
    if (percentage < 30) return '#4ade80'; // Verde
    if (percentage < 70) return '#fbbf24'; // Amarillo
    return '#ef4444'; // Rojo
  }

  // Formatear fecha para API
  private formatDate(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  // Formatear hora para mostrar
  formatTime(timeStr: string): string {
    return new Date(timeStr).toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  mapConfig: MapConfig = {
    initialCenter: [-98.54818, 40.00811],
    initialZoom: 3.2,
    accessToken: 'pk.eyJ1Ijoib2xpdmVydmx6IiwiYSI6ImNtZW5rZng3djE2OTMyam9hMG80bXh6bHgifQ.SRpK6tafQerVOz0qd7PJXw'
  };
  mapPosition: MapPosition = {
    latitude: 0,
    longitude: 0
  };
  onPositionSelected(position: MapPosition) {
    this.mapPosition = position;
  }
  onMapMoved(event: { center: [number, number]; zoom: number }) {
    this.mapConfig.initialCenter = event.center;
    this.mapConfig.initialZoom = event.zoom;
  }

  // Obtener la posición seleccionada del mapa
  selectedPosition(): [number, number] | null {
    if (this.mapPosition.latitude === 0 && this.mapPosition.longitude === 0) {
      return null;
    }
    return [this.mapPosition.longitude, this.mapPosition.latitude];
  }

  

}