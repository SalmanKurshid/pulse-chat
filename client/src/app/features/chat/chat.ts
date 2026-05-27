import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ChatService } from '../../core/services/chat.service';
import { SocketService } from '../../core/services/socket.service';
import type { Channel, Message } from '../../core/models';

@Component({
  selector: 'app-chat',
  imports: [FormsModule, DatePipe],
  templateUrl: './chat.html',
  styleUrl: './chat.scss',
})
export class Chat implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly chat = inject(ChatService);
  private readonly socket = inject(SocketService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly user = this.auth.user;

  protected readonly channels = signal<Channel[]>([]);
  protected readonly activeChannelId = signal<string | null>(null);
  protected readonly messages = signal<Message[]>([]);
  protected readonly typingUsers = signal<string[]>([]);
  protected readonly draft = signal('');
  protected readonly loadingMessages = signal(false);

  // New-channel form state
  protected readonly showNewChannel = signal(false);
  protected readonly newChannelName = signal('');

  protected readonly activeChannel = computed(() =>
    this.channels().find((c) => c.id === this.activeChannelId()) ?? null
  );

  private readonly scrollAnchor = viewChild<ElementRef<HTMLDivElement>>('scrollAnchor');
  private typingTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Scroll to the latest message whenever the list changes after render.
    afterNextRender(() => this.scrollToBottom());
  }

  async ngOnInit(): Promise<void> {
    this.socket.connect();
    this.subscribeToSocketEvents();
    this.channels.set(await this.chat.listChannels());
    if (this.channels().length > 0) {
      await this.selectChannel(this.channels()[0].id);
    }
  }

  private subscribeToSocketEvents(): void {
    this.socket
      .on<Message>('message:new')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((message) => {
        if (message.channel === this.activeChannelId()) {
          this.messages.update((list) => [...list, message]);
          queueMicrotask(() => this.scrollToBottom());
        }
      });

    this.socket
      .on<{ username: string }>('typing:start')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ username }) => {
        this.typingUsers.update((u) => (u.includes(username) ? u : [...u, username]));
      });

    this.socket
      .on<{ username: string }>('typing:stop')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ username }) => {
        this.typingUsers.update((u) => u.filter((name) => name !== username));
      });
  }

  async selectChannel(channelId: string): Promise<void> {
    if (channelId === this.activeChannelId()) return;
    const previous = this.activeChannelId();
    if (previous) this.socket.leaveChannel(previous);

    this.activeChannelId.set(channelId);
    this.typingUsers.set([]);
    this.loadingMessages.set(true);
    this.socket.joinChannel(channelId);

    try {
      this.messages.set(await this.chat.loadMessages(channelId));
    } finally {
      this.loadingMessages.set(false);
    }
  }

  async send(): Promise<void> {
    const body = this.draft().trim();
    const channelId = this.activeChannelId();
    if (!body || !channelId) return;

    this.draft.set('');
    this.stopTyping();
    const res = await this.socket.sendMessage(channelId, body);
    if (!res.ok) {
      // Restore the draft so the user can retry.
      this.draft.set(body);
    }
  }

  onDraftInput(): void {
    const channelId = this.activeChannelId();
    if (!channelId) return;
    this.socket.startTyping(channelId);
    if (this.typingTimer) clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => this.stopTyping(), 1500);
  }

  private stopTyping(): void {
    const channelId = this.activeChannelId();
    if (channelId) this.socket.stopTyping(channelId);
    if (this.typingTimer) {
      clearTimeout(this.typingTimer);
      this.typingTimer = null;
    }
  }

  async createChannel(): Promise<void> {
    const name = this.newChannelName().trim();
    if (!name) return;
    const channel = await this.chat.createChannel(name, '');
    this.channels.update((list) => [channel, ...list]);
    this.newChannelName.set('');
    this.showNewChannel.set(false);
    await this.selectChannel(channel.id);
  }

  isOwnMessage(message: Message): boolean {
    return message.author.id === this.user()?.id;
  }

  logout(): void {
    this.socket.disconnect();
    this.auth.logout();
  }

  private scrollToBottom(): void {
    this.scrollAnchor()?.nativeElement.scrollIntoView({ behavior: 'smooth' });
  }
}
