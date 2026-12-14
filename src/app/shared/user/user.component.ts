import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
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
  userInitials = computed(() => {
    const name = this.authService.currentUser()?.name?.trim();
    if (!name) return 'U';

    const nameParts = name.split(/\s+/);
    const firstInitial = nameParts[0]?.[0] ?? '';
    const lastInitial =
      nameParts.length > 1 ? (nameParts[nameParts.length - 1]?.[0] ?? '') : '';

    return `${firstInitial}${lastInitial}`.toUpperCase();
  });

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
