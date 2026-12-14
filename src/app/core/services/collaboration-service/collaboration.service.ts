import { inject, Injectable } from '@angular/core';
import { AuthService } from '@core/services/auth-service/auth.service';
import { Subject } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface CodeUpdate {
  code: string;
  language: string;
}

@Injectable({ providedIn: 'root' })
export class CollaborationService {
  private apiUrl = environment.apiGatewayUrl;
  private ws: WebSocket | null = null;
  private keepAlive?: ReturnType<typeof setInterval>;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private retries = 0;

  private codeUpdateSubject = new Subject<CodeUpdate>();
  onCodeUpdate$ = this.codeUpdateSubject.asObservable();

  private chatMessageSubject = new Subject<{ sender: string; text: string }>();
  onChatMessage$ = this.chatMessageSubject.asObservable();

  private authService = inject(AuthService);

  connect(sessionId: string): void {
    this.disconnect();
    this.retries = 0;
    this.open(sessionId);
  }

  private open(sessionId: string): void {
    // Browsers cannot set headers on a WebSocket, so the token travels in the URL.
    const token = encodeURIComponent(this.authService.getToken() ?? '');
    // `collabUrl` is only set for the AWS serverless deployment.
    const url = environment.collabUrl
      ? `${environment.collabUrl}?sessionId=${sessionId}&token=${token}`
      : `${this.apiUrl.replace(/^http/, 'ws')}/collab/${sessionId}?token=${token}`;
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.retries = 0;
      // Hosted gateways drop idle sockets (API Gateway after 10 minutes).
      this.keepAlive = setInterval(() => this.send({ type: 'ping' }), 5 * 60_000);
    };

    this.ws.onclose = (event) => {
      clearInterval(this.keepAlive);
      // 1008 means access was refused, so retrying would not help.
      if (event.code !== 1008 && this.retries < 5) {
        this.retries++;
        this.retryTimer = setTimeout(() => this.open(sessionId), 2000 * this.retries);
      }
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        switch (data.type) {
          case 'code_update':
            this.codeUpdateSubject.next({
              code: data.code,
              language: data.language,
            });
            break;
          case 'chat_message':
            this.chatMessageSubject.next({
              sender: data.sender,
              text: data.text,
            });
            break;
        }
      } catch {
        // ignore malformed messages
      }
    };
  }

  sendCodeUpdate(code: string, language: string): void {
    this.send({ type: 'code_update', code, language });
  }

  sendChatMessage(text: string, sender: string): void {
    this.send({ type: 'chat_message', text, sender });
  }

  disconnect(): void {
    clearInterval(this.keepAlive);
    clearTimeout(this.retryTimer);
    if (this.ws) {
      this.ws.onclose = null; // closing on purpose: do not reconnect
      this.ws.close();
      this.ws = null;
    }
  }

  private send(data: object): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }
}
