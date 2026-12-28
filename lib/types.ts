
export type User = { id: string; name: string };

export type Msg = {
  id: string;
  from: string;
  to: string;
  text: string;
  at: string;
};

export interface ServerEvents {
  online: (ids: string[]) => void;
  message: (m: Msg) => void;
  typing: (from: string) => void;
}

export interface ClientEvents {
  searchUsers: (query: string, ack: (users: User[]) => void) => void;
  recentChats: (ack: (users: User[]) => void) => void;
  history: (peer: string, ack: (msgs: Msg[]) => void) => void;
  send: (data: { to: string; text: string }, ack: (ok: boolean) => void) => void;
  typing: (to: string) => void;
}
