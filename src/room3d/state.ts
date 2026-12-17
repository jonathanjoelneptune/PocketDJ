import type { NormalizedTrack } from "../state/types";
import type { SpotifyCatalogTrack } from "../spotify/spotifyClient";
import type { BeatTiming } from "../dj/beatClock";
import type { AlbumLightColors, RoomSpotlightSettings } from "../roomSpotlights";
import type { RoomLightBarSettings } from "../roomLightBars";
import type { RoomParticleSettings } from "../roomParticles";
import type { RoomPerformanceLightingSettings } from "../roomPerformanceLighting";
import type { PartyMode } from "../partyMode";

export type WallItem={title:string;artist:string;imageUrl:string};
export type Bulbs={enabled:boolean;glow:number;pulse:number;flicker:number;points:{x:number;y:number;size:number;phase:number;intensity:number}[]};
export interface RoomFrame {
  time:number;
  track:NormalizedTrack;
  timing:BeatTiming|null;
  upcomingId:string|null;
  holdSleeve:boolean;
  queue:readonly SpotifyCatalogTrack[];
  albumSlots:ReadonlyMap<number,WallItem>;
  image:(url:string)=>Promise<HTMLImageElement|null>;
  activeLine:string;
  lyricsStatus:string;
  lyricEnabled:boolean;
  marquee:{title:string;artist:string;albumLine:string};
  colors:AlbumLightColors;
  nod:boolean;
  speaking:boolean;
  winter:boolean;
  twinkle:boolean;
  showWall:boolean;
  warm:number;
  showCurrent:boolean;
  showCrate:boolean;
  showQueue:boolean;
  clock:boolean;
  speakerPulse:number;
  speakerScale:number;
  lightBars:RoomLightBarSettings;
  spot:RoomSpotlightSettings;
  particles:RoomParticleSettings;
  performance:RoomPerformanceLightingSettings;
  strings:Bulbs;
  party:{mode:PartyMode;effect:string;level:number};
}

export type RoomRenderer={render:(frame:RoomFrame)=>void; dispose:()=>void};
export const wants3D = new URLSearchParams(location.search).get("scene")!=="pixel";

