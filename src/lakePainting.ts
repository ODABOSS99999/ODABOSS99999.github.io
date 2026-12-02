import * as T from 'three';

// An original 32 × 20 landscape of a setting sun over a spruce-lined lake.
const pixels = [
  'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
  'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'pppppppppppppppppppllllppppppppp',
  'ppppppppppppppppppllllllpppppppf',
  'sssfssssssssssssssllllllsssssssf',
  'sssfssssvvssssssssllllllssssssff',
  'ssfffsvvvvvvsssssssllllsvvssssff',
  'ddfffvvvvvvvvvssssssssvvvvvvffff',
  'dfffffvfvvvvvvvvvvssvvvvddddffff',
  'dfffffdfvvvvvvvvvvvvdddddddfffff',
  'fffffffffdddvvvvdddddddddddfffda',
  'dddaddfffdddddddddddddddddfffffa',
  'bbbabfffffbbccccccssssccbbbbabba',
  'ggbabbbabbbbbbbbcccssssccbbbabba',
  'tttaggbabbbbbbcssscccbbbbbbbabgg',
  'ggggtttabcccssscccbbbbbbbbggattg',
  'gggggggaggcccccbbbbbbbbbggggaggg',
  'gggggggattggbbbbbbbbbbgggttttggg',
];

const palette: Record<string, number> = {
  n: 0x695979, m: 0xaf7885, p: 0xe8a380, s: 0xf4c58b, l: 0xffe5a4,
  v: 0x887387, d: 0x555e73, b: 0x65818b, c: 0xb8a393,
  f: 0x294841, a: 0x503c39, g: 0x364d46, t: 0x6b765b,
};

export function lakePaintingMaterial() {
  const width = pixels[0].length;
  const data = new Uint8Array(width * pixels.length * 4);
  pixels.forEach((row, y) => {
    Array.from(row).forEach((key, x) => {
      const color = palette[key];
      data.set([color >> 16, (color >> 8) & 255, color & 255, 255], 4 * (y * width + x));
    });
  });
  const texture = new T.DataTexture(data, width, pixels.length);
  texture.flipY = true;
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.NearestFilter;
  texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  const material = new T.MeshLambertMaterial({ map: texture });
  material.addEventListener('dispose', () => texture.dispose());
  return material;
}
