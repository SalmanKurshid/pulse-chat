export interface User {
  id: string;
  username: string;
  email: string;
  avatarColor: string;
  createdAt: string;
  updatedAt: string;
}

export interface Channel {
  id: string;
  name: string;
  description: string;
  createdBy: { id: string; username: string } | string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  channel: string;
  author: Pick<User, 'id' | 'username' | 'avatarColor'>;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
