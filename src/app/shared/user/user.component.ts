import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '@core/services/auth-service/auth.service';

@Component({
  selector: 'app-user',
  imports: [CommonModule, RouterModule],
  templateUrl: './user.component.html',
  styleUrl: './user.component.css'
})
export class UserComponent {
  authService = inject(AuthService);
  private host = inject(ElementRef);
  isOpen = signal(false);

  toggle(): void {
    this.isOpen.update((open) => !open);
  }

  signOut(): void {
    this.isOpen.set(false);
    this.authService.logout();
  }

  @HostListener('document:click', ['$event.target'])
  closeOnOutsideClick(target: Node): void {
    if (!this.host.nativeElement.contains(target)) this.isOpen.set(false);
  }
}
