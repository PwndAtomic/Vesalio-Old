// Fascia, aponeuroses, retinacula, intermuscular septa, bursae and tendon sheaths: connective tissue that is part of the muscle model but is not a muscle.
// They have their own switch under the muscle layer (tools.fascia) and stay hidden until it is on; a selected one always shows.
// The rules match whole words only, so muscles such as "Tensor fasciae latae" are never taken for fascia.

// Latin names start with the kind of tissue (Fascia lata, Retinaculum musculorum flexorum, Bursa subacromialis, Vagina tendinis ..., Tractus iliotibialis).
const LATIN = /^(fascia|fasciae|aponeurosis|aponeuroses|retinaculum|retinacula|bursa|bursae|vagina|vaginae|septum|septa|raphe|linea alba|tractus iliotibialis|galea aponeurotica)\b/i;
// English mesh names of Z-Anatomy (Antebrachial fascia, Extensor retinaculum of wrist, Subacromial bursa, Tendon sheath of ..., Iliotibial tract).
const ENGLISH = /\b(fascia|retinaculum|aponeurosis|bursae?|raphe|linea alba|iliotibial tract|galea aponeurotica|tendon sheath|fibrous sheath|intermuscular septum|rectus sheath)\b/i;

export function isFasciaLike(s: { latin: string; meshName?: string }): boolean {
  const latin = (s.latin ?? '').replace(/^[\s(]+|[\s)]+$/g, '');
  if (LATIN.test(latin)) return true;
  const english = (s.meshName ?? '').replace(/[_.]+/g, ' ').trim();
  return english.length > 0 && ENGLISH.test(english);
}
