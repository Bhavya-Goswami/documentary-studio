import { execSync } from 'node:child_process';
import fs from 'node:fs';

const cues = [
  [1, 1300, 7.02], [2, 11300, 9.62], [3, 24300, 8.92], [4, 39200, 12.12], [5, 57200, 7.09], [6, 73000, 9.82],
];
for (const [i] of cues) {
  if (!fs.existsSync(`out/audio/vo${i}.aiff`)) throw new Error(`missing vo${i}.aiff`);
}
const chains = cues.map(([i, ms, dur]) =>
  `[${i - 1}:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:st=0:d=0.05,afade=t=out:st=${(dur - 0.12).toFixed(2)}:d=0.12,adelay=${ms}|${ms}[v${i}]`);
const voIn = cues.map(([i]) => `[v${i}]`).join('');
const filter = [
  ...chains,
  `${voIn}amix=inputs=6:normalize=0,volume=2.1,apad=whole_dur=90,alimiter=limit=0.95[vo]`,
  '[vo]asplit=2[voA][voB]',
  '[6:a]aresample=48000,volume=0.85[mus]',
  '[mus][voB]sidechaincompress=threshold=0.02:ratio=7:attack=70:release=800:makeup=1[musd]',
  '[musd][voA]amix=inputs=2:normalize=0:duration=longest[mix]',
  '[mix]loudnorm=I=-16:TP=-1.5:LRA=9,alimiter=limit=0.92:level=false[out]',
].join(';');

const inputs = cues.map(([i]) => `-i out/audio/vo${i}.aiff`).join(' ');
execSync(`ffmpeg -y -loglevel error ${inputs} -i out/audio/score.wav -filter_complex "${filter}" -map "[out]" -t 90 -ar 48000 -ac 2 out/audio/film.wav`, { stdio: 'inherit' });
const st = fs.statSync('out/audio/film.wav');
console.log('film.wav', (st.size / 1e6).toFixed(1), 'MB');
