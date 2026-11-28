import arnoldAudio from '../../../assets/demos/wavvy/i-ll-be-back.mp3?url&no-inline';
import patrickAudio from '../../../assets/demos/wavvy/is-mayonnaise-an-instrument.mp3?url&no-inline';
import homerAudio from '../../../assets/demos/wavvy/doh.mp3?url&no-inline';
import sheldonAudio from '../../../assets/demos/wavvy/bazinga.mp3?url&no-inline';
import leonidasAudio from '../../../assets/demos/wavvy/this-is-sparta.mp3?url&no-inline';

export const samples = [
  {
    id: 'i-ll-be-back',
    title: 'I’ll be back.',
    source: 'The Terminator',
    character: 'Arnold Schwarzenegger',
    audioUrl: arnoldAudio,
  },
  {
    id: 'is-mayonnaise-an-instrument',
    title: 'Is mayonnaise an instrument?',
    source: 'SpongeBob SquarePants',
    character: 'Patrick Star',
    audioUrl: patrickAudio,
  },
  {
    id: 'doh',
    title: 'D’oh!',
    source: 'The Simpsons',
    character: 'Homer Simpson',
    audioUrl: homerAudio,
  },
  {
    id: 'bazinga',
    title: 'Bazinga!',
    source: 'The Big Bang Theory',
    character: 'Sheldon Cooper',
    audioUrl: sheldonAudio,
  },
  {
    id: 'this-is-sparta',
    title: 'This is Sparta!',
    source: '300',
    character: 'King Leonidas',
    audioUrl: leonidasAudio,
  },
] as const;
