import { Component, Input, ViewChild, ElementRef, AfterViewChecked, signal, effect, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OpenAIService, ChatMessage } from './services/openai.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chatbot.component.html',
  styleUrls: ['./chatbot.component.scss']
})
export class ChatbotComponent implements AfterViewChecked, OnDestroy {
  @Input() weatherData: any = null;
  @Input() date: Date | null = null;
  @Input() startTime: string = '';
  @Input() endTime: string = '';
  @Input() activity: string = 'caminata';
  @Input() probabilities: any[] = [];

  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  @ViewChild('messageInput') messageInput!: ElementRef;

  private destroy$ = new Subject<void>();
  private shouldScrollToBottom = false;

  // Signals
  isOpen = signal<boolean>(false);
  messages = signal<ChatMessage[]>([]);
  isTyping = signal<boolean>(false);

  // Properties
  currentMessage = '';
  quickSuggestions = [
    '¿Cómo estará el clima?',
    '¿Debería cancelar mi actividad?',
    '¿Qué ropa recomiendas?',
    '¿Cuál es la mejor hora?'
  ];

  constructor(private openAIService: OpenAIService) {
    // Effect para inicializar el chat cuando hay datos del clima
    effect(() => {
      if (this.weatherData && this.messages().length === 0) {
        this.initializeChat();
      }
    });
  }

  ngAfterViewChecked() {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get hasWeatherData(): boolean {
    return !!this.weatherData;
  }

  toggleChat() {
    this.isOpen.update(value => !value);
    
    if (this.isOpen() && this.messageInput) {
      setTimeout(() => {
        this.messageInput.nativeElement.focus();
      }, 100);
    }
  }

  private initializeChat() {
    if (!this.weatherData || !this.date) return;

    const welcomeMessage: ChatMessage = {
      role: 'assistant',
      content: `¡Hola! 👋 Tengo información del clima para tu ${this.activity} el ${this.formatDate(this.date)} de ${this.startTime} a ${this.endTime}. ¿En qué puedo ayudarte?`,
      timestamp: new Date()
    };

    this.messages.set([welcomeMessage]);
    this.shouldScrollToBottom = true;
  }

  sendMessage() {
    if (!this.currentMessage.trim() || this.isTyping()) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: this.currentMessage.trim(),
      timestamp: new Date()
    };

    // Agregar mensaje del usuario
    this.messages.update(messages => [...messages, userMessage]);
    this.shouldScrollToBottom = true;
    
    // Limpiar input
    const messageText = this.currentMessage;
    this.currentMessage = '';

    // Procesar respuesta
    this.processAIResponse(messageText);
  }

  sendQuickMessage(suggestion: string) {
    this.currentMessage = suggestion;
    this.sendMessage();
  }

  private processAIResponse(userMessage: string) {
    this.isTyping.set(true);

    // Preparar contexto del sistema
    const systemContext = this.openAIService.createWeatherContext(
      this.weatherData,
      this.date!,
      this.startTime,
      this.endTime,
      this.activity,
      this.probabilities
    );

    // Preparar mensajes para la API
    const apiMessages: ChatMessage[] = [
      { role: 'system', content: systemContext },
      ...this.messages().slice(-5), // Últimos 5 mensajes para contexto
      { role: 'user', content: userMessage }
    ];

    this.openAIService.sendMessage(apiMessages)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const botMessage: ChatMessage = {
            role: 'assistant',
            content: response.choices[0].message.content,
            timestamp: new Date()
          };

          this.messages.update(messages => [...messages, botMessage]);
          this.isTyping.set(false);
          this.shouldScrollToBottom = true;
        },
        error: (error) => {
          console.error('Error al obtener respuesta de OpenAI:', error);
          
          const errorMessage: ChatMessage = {
            role: 'assistant',
            content: 'Lo siento, hubo un error al procesar tu mensaje. Por favor intenta nuevamente.',
            timestamp: new Date()
          };

          this.messages.update(messages => [...messages, errorMessage]);
          this.isTyping.set(false);
          this.shouldScrollToBottom = true;
        }
      });
  }

  private scrollToBottom() {
    if (this.messagesContainer) {
      const element = this.messagesContainer.nativeElement;
      element.scrollTop = element.scrollHeight;
    }
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString('es-ES', { 
      weekday: 'long', 
      day: 'numeric', 
      month: 'long' 
    });
  }

  /**
   * Convierte Markdown básico a HTML para mostrar en el chat
   */
  formatMessage(content: string): string {
    if (!content) return '';
    
    return content
      // Convertir **texto** a <strong>texto</strong>
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // Convertir *texto* a <em>texto</em>
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      // Convertir saltos de línea a <br>
      .replace(/\n/g, '<br>')
      // Convertir listas con * a <ul><li>
      .replace(/^\* (.*$)/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      // Convertir listas con - a <ul><li>
      .replace(/^- (.*$)/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      // Convertir listas numeradas
      .replace(/^\d+\. (.*$)/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ol>$1</ol>');
  }
}