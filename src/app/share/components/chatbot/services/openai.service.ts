import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: Date;
}

export interface OpenAIResponse {
  choices: {
    message: {
      role: string;
      content: string;
    };
  }[];
}
@Injectable({
  providedIn: 'root'
})
export class OpenAIService {
  // AQUÍ ESTÁ LA CORRECCIÓN: Cambiamos el modelo a 'gemini-pro'
// SOLUCIÓN DEFINITIVA: Usa el modelo más reciente que aparece en tu documentación.
private apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

  private apiKey = 'AIzaSyD_OuVDFdm0gzZwjqDuyJM3RCNkSalzYXo'; // Recuerda mantener tu API Key segura

  constructor(private http: HttpClient) {}

  /**
   * Envía un mensaje al modelo de Google Gemini y devuelve la respuesta.
   * @param messages Un array de objetos con el historial de la conversación.
   * @returns Un Observable con la respuesta de la API en formato OpenAI.
   */
  sendMessage(messages: any[]): Observable<OpenAIResponse> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    let params = new HttpParams().set('key', this.apiKey);

    const body = {
      contents: messages.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }))
    };
    
    // Realiza la petición POST con los headers y parámetros correctos
    return this.http.post<any>(this.apiUrl, body, { headers, params })
      .pipe(
        map((geminiResponse: any) => {
          // Transformar la respuesta de Gemini al formato esperado por el chatbot
          const text = geminiResponse.candidates?.[0]?.content?.parts?.[0]?.text || 'Lo siento, no pude procesar tu mensaje.';
          
          return {
            choices: [{
              message: {
                role: 'assistant',
                content: text
              }
            }]
          };
        })
      );
  }

  /**
   * Crea un prompt de contexto para el modelo basado en datos del clima.
   * ... (el resto de tu función no necesita cambios)
   */
  createWeatherContext(weatherData: any, date: Date, startTime: string, endTime: string, activity: string, probabilities: any[]): string {
    // ... tu código existente aquí ...
    // Esta función está bien y no necesita modificaciones.
    const dateStr = date.toLocaleDateString('es-ES', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });

    const avgTemp = weatherData.temp.reduce((a: number, b: number) => a + b, 0) / weatherData.temp.length;
    const maxTemp = Math.max(...weatherData.temp);
    const minTemp = Math.min(...weatherData.temp);
    const avgHumidity = weatherData.humidity.reduce((a: number, b: number) => a + b, 0) / weatherData.humidity.length;
    const avgWind = weatherData.wind.reduce((a: number, b: number) => a + b, 0) / weatherData.wind.length;
    const totalPrecip = weatherData.precipitation.reduce((a: number, b: number) => a + b, 0);

    const highProbabilities = probabilities.filter(p => p.percentage > 30);

    return `
Contexto del clima para ${activity}:
- Fecha: ${dateStr}
- Horario: ${startTime} - ${endTime}
- Temperatura promedio: ${avgTemp.toFixed(1)}°C
- Rango de temperatura: ${minTemp.toFixed(1)}°C - ${maxTemp.toFixed(1)}°C
- Humedad promedio: ${avgHumidity.toFixed(1)}%
- Velocidad del viento promedio: ${avgWind.toFixed(1)} km/h
- Precipitación total esperada: ${totalPrecip.toFixed(1)} mm

Probabilidades de incomodidad altas (>30%):
${highProbabilities.map(p => `- ${p.label}: ${p.percentage.toFixed(0)}%`).join('\n')}

Eres un asistente meteorológico especializado en actividades al aire libre. 
Proporciona consejos útiles, prácticos y amigables basados en estos datos del clima.
Responde en español de manera conversacional y útil.
`;
  }
}