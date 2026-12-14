import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { AiMessage } from '@core/models/ai.model';
import { AiService } from '@core/services/ai-service/ai.service';
import { TimerService } from '@core/services/timer-service/timer.service';
import { AuthService } from '@core/services/auth-service/auth.service';
import { apiError } from '@core/utils/api-error';

@Injectable({ providedIn: 'root' })
export class InterviewService {
  private aiService = inject(AiService);
  private timerService = inject(TimerService);
  private authService = inject(AuthService);

  isInterviewMode = signal(false);
  conversationHistory = signal<AiMessage[]>([]);
  isAiThinking = signal(false);
  /** Set by the problem page so the navbar can start an interview about it. */
  problemContext = signal('');

  startInterview(): void {
    this.isInterviewMode.set(true);
    this.conversationHistory.set([]);
    if (!this.authService.isAuthenticated()) {
      this.addInterviewerMessage('Please sign in to start an AI interview.');
      return;
    }
    this.isAiThinking.set(true);
    // Set a 45-minute default interview duration if no timer is already set
    if (this.timerService.totalSeconds() === 0) {
      this.timerService.setDuration(45 * 60);
    } else {
      this.timerService.reset();
    }
    this.timerService.start();

    this.handleReply(
      this.aiService.getInterviewQuestion(this.problemContext(), []),
    );
  }

  endInterview(): void {
    this.isInterviewMode.set(false);
    this.conversationHistory.set([]);
    this.isAiThinking.set(false);
    this.timerService.pause();
  }

  addUserMessage(text: string, problemContext: string): void {
    if (!text.trim() || !this.authService.isAuthenticated()) return;

    const userMessage: AiMessage = {
      role: 'user',
      content: text.trim(),
      timestamp: new Date(),
    };

    // The new answer is sent separately, so the history excludes it.
    const previous = this.conversationHistory();
    this.conversationHistory.update((history) => [...history, userMessage]);
    this.isAiThinking.set(true);

    this.handleReply(
      this.aiService.respondToAnswer(text.trim(), problemContext, previous),
    );
  }

  private handleReply(reply: Observable<string>): void {
    reply.subscribe({
      next: (content) => {
        this.addInterviewerMessage(content);
        this.isAiThinking.set(false);
      },
      error: (err) => {
        this.addInterviewerMessage(
          apiError(err, 'The interviewer is unavailable right now. Please try again.'),
        );
        this.isAiThinking.set(false);
      },
    });
  }

  private addInterviewerMessage(content: string): void {
    this.conversationHistory.update((history) => [
      ...history,
      { role: 'interviewer' as const, content, timestamp: new Date() },
    ]);
  }
}
