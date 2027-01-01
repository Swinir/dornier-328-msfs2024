/** A screen shown a second time outside the simulator: words to a program that listens on this computer, only when
 * they change. Nobody may be listening, so a socket that is closed is tried again now and then. */
export interface Socket {
  readonly readyState: number;                              // 0 opening, 1 open, 2 closing, 3 closed
  send(words: string): void;
}

/** Seconds between two tries: estimate. */
export const WAIT = 5;

export class Mirror {
  private socket?: Socket;
  private tried = -Infinity;
  private sent = "";
  private readonly url: string;
  private readonly open: (url: string) => Socket;

  constructor(url: string, open: (url: string) => Socket) {
    this.url = url;
    this.open = open;
  }

  /** `now` in seconds. */
  show(words: string, now: number): void {
    if (!this.socket || this.socket.readyState > 1) {
      if (now - this.tried < WAIT) return;
      [this.tried, this.sent] = [now, ""];
      try {
        this.socket = this.open(this.url);
      } catch {
        this.socket = undefined;
        return;
      }
    }
    if (this.socket.readyState !== 1 || words === this.sent) return;
    this.socket.send(words);
    this.sent = words;
  }
}
