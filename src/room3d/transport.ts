import { DeckAssignment, type DeckSide, type DeckTrack } from "../dj/vinylMath.ts";

type Reveal = { id: string; url: string; side: DeckSide; predicted: boolean; elapsed: number };
type Input = DeckTrack & { isPlaying: boolean };
type Upcoming = { id: string; albumArtUrl: string | null };

// Playback owns the deck assignment. A pre-roll can preview the queued LP
// but never advances the alternating deck until playback confirms its ID.
export class Transport {
  private decks = new DeckAssignment();
  readonly vinyl: Record<DeckSide, string | null> = { left: null, right: null };
  current: DeckSide = "right";
  flight: Reveal | null = null;
  sleeve: string | null = null;
  private hadTrack = false;
  update(
    dt: number,
    track: Input,
    queued: Upcoming | undefined,
    verified: string | null,
    decoded: boolean,
    remaining: number,
    reduced = false,
  ) {
    if (!track.trackId || track.source === "none") {
      this.flight = null;
      this.hadTrack = false;
      this.sleeve = null;
      this.decks = new DeckAssignment();
      this.vinyl.left = this.vinyl.right = null;
      return;
    }
    const change = this.decks.accept(track);
    if (change) {
      this.current = change.side;
      if (this.flight?.id === track.trackId) this.flight.predicted = false;
      else
        this.flight =
          this.hadTrack && track.albumArtUrl && track.isPlaying && !reduced
            ? { id: track.trackId, url: track.albumArtUrl, side: change.side, predicted: false, elapsed: 0 }
            : null;
      this.hadTrack = true;
      this.vinyl[this.current] = track.albumArtUrl;
    }
    if (this.flight?.predicted && (remaining > 5300 || queued?.id !== this.flight.id)) this.flight = null;
    if (
      !this.flight &&
      decoded &&
      track.isPlaying &&
      remaining > 300 &&
      remaining <= 5000 &&
      verified &&
      verified !== track.trackId &&
      queued?.id === verified &&
      queued.albumArtUrl &&
      !reduced
    ) {
      this.flight = {
        id: verified,
        url: queued.albumArtUrl,
        side: this.decks.peekNextSide(),
        predicted: true,
        elapsed: 0,
      };
    }
    if (this.flight && track.isPlaying) this.flight.elapsed += dt;
    if (reduced || (this.flight && !this.flight.predicted && this.flight.elapsed >= 3.65)) this.flight = null;
    if (track.albumArtUrl) this.vinyl[this.current] = track.albumArtUrl;
    if (!this.flight) this.sleeve = track.albumArtUrl;
    else if (this.flight.elapsed > 3.32) this.sleeve = this.flight.url;
  }
}
