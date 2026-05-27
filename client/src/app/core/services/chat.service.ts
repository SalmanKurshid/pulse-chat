import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { Channel, Message } from '../models';

/** REST access to channels and message history. */
@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/channels`;

  listChannels(): Promise<Channel[]> {
    return firstValueFrom(
      this.http.get<{ channels: Channel[] }>(this.base)
    ).then((r) => r.channels);
  }

  createChannel(name: string, description: string): Promise<Channel> {
    return firstValueFrom(
      this.http.post<{ channel: Channel }>(this.base, { name, description })
    ).then((r) => r.channel);
  }

  loadMessages(channelId: string): Promise<Message[]> {
    return firstValueFrom(
      this.http.get<{ messages: Message[] }>(`${this.base}/${channelId}/messages`)
    ).then((r) => r.messages);
  }
}
