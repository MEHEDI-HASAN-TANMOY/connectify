
export type User = {
  id: string;
  name: string;
};

export type Msg = {
  id: string;
  from: string;
  to: string;
  text: string;
  at: string;
  deliveredAt: string | null;
  seenAt: string | null;
};

export interface ServerEvents {
  online: (ids: string[]) => void;
  message: (m: Msg) => void;
  typing: (from: string) => void;

  // Message status updates
  delivered: (messageId: string) => void;
  seen: (messageId: string) => void;
}

export interface ClientEvents {
  searchUsers: (query: string, ack: (users: User[]) => void) => void;
  recentChats: (ack: (users: User[]) => void) => void;
  history: (peer: string, ack: (msgs: Msg[]) => void) => void;
  send: (
    data: { to: string; text: string },
    ack: (ok: boolean) => void
  ) => void;
  typing: (to: string) => void;

  // Client sends delivery/read confirmation
  delivered: (messageId: string) => void;
  seen: (messageId: string) => void;
}
