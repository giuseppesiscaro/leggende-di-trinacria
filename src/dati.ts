// Raccoglie tutti i file di dati JSON del gioco in un unico posto.
// Per modificare il gioco basta cambiare i file nella cartella "dati/".
import paletteJson from '../dati/palette.json';
import tileJson from '../dati/grafica/tile.json';
import spriteJson from '../dati/grafica/sprite.json';
import fontJson from '../dati/grafica/font.json';
import personaggiJson from '../dati/personaggi.json';
import cataniaJson from '../dati/mappe/catania.json';
import type {
  ColorePalette,
  DatiFont,
  DefinizioneMappa,
  DefinizionePersonaggio,
  DefinizioneSprite,
  DefinizioneTile,
} from './tipi';

export const PALETTE: ColorePalette[] = paletteJson.colori;
export const TILE: Record<string, DefinizioneTile> = tileJson.tile as Record<string, DefinizioneTile>;
export const SPRITE: Record<string, DefinizioneSprite> = spriteJson.sprite as Record<string, DefinizioneSprite>;
export const FONT: DatiFont = fontJson as unknown as DatiFont;
export const PROTAGONISTI = personaggiJson.protagonisti as DefinizionePersonaggio[];
export const AIUTANTI = personaggiJson.aiutanti as DefinizionePersonaggio[];
export const MAPPE: Record<string, DefinizioneMappa> = {
  catania: cataniaJson as unknown as DefinizioneMappa,
};
