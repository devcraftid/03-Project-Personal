import * as ZXing from 'html5-qrcode/third_party/zxing-js.umd';

interface DecodeRequest {
  id: number;
  buffer: ArrayBuffer;
  width: number;
  height: number;
  tryHarder: boolean;
  tryInverted: boolean;
}

interface DecodeResponse {
  id: number;
  text: string | null;
}

interface FastMultiFormatReader {
  setHints: (hints: Map<unknown, unknown>) => void;
  decodeWithState: (bitmap: unknown) => { text?: string } | null;
}

type ZxingModule = {
  BarcodeFormat: typeof ZXing.BarcodeFormat;
  DecodeHintType: typeof ZXing.DecodeHintType;
  RGBLuminanceSource: new (
    luminances: Uint8ClampedArray,
    width: number,
    height: number
  ) => { invert: () => unknown };
  HybridBinarizer: new (source: unknown) => unknown;
  BinaryBitmap: new (binarizer: unknown) => unknown;
  MultiFormatReader: new (verbose: boolean, hints: Map<unknown, unknown>) => FastMultiFormatReader;
};

const ZX = ZXing as unknown as ZxingModule;

const ALL_FORMATS = [
  ZX.BarcodeFormat.QR_CODE,
  ZX.BarcodeFormat.CODE_128,
  ZX.BarcodeFormat.CODE_39,
  ZX.BarcodeFormat.CODE_93,
  ZX.BarcodeFormat.DATA_MATRIX,
  ZX.BarcodeFormat.AZTEC,
  ZX.BarcodeFormat.PDF_417,
  ZX.BarcodeFormat.EAN_13,
  ZX.BarcodeFormat.EAN_8,
  ZX.BarcodeFormat.ITF,
  ZX.BarcodeFormat.CODABAR,
  ZX.BarcodeFormat.UPC_A,
  ZX.BarcodeFormat.UPC_E,
  ZX.BarcodeFormat.MAXICODE,
  ZX.BarcodeFormat.RSS_14,
  ZX.BarcodeFormat.RSS_EXPANDED,
  ZX.BarcodeFormat.UPC_EAN_EXTENSION,
];

function createReader(tryHarder: boolean): FastMultiFormatReader {
  const hints = new Map<unknown, unknown>();
  hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS, ALL_FORMATS);
  hints.set(ZX.DecodeHintType.TRY_HARDER, tryHarder);
  const reader = new ZX.MultiFormatReader(false, hints);
  reader.setHints(hints);
  return reader;
}

const fastReader = createReader(false);
const harderReader = createReader(true);

let cachedGray: Uint8ClampedArray | null = null;

function rgbaToGrayscale(rgba: Uint8ClampedArray, pixelCount: number): Uint8ClampedArray {
  if (!cachedGray || cachedGray.length !== pixelCount) {
    cachedGray = new Uint8ClampedArray(pixelCount);
  }
  const gray = cachedGray;
  for (let i = 0, p = 0; i < pixelCount; i++, p += 4) {
    // Fast integer luminance approximation (25% R + 50% G + 25% B)
    gray[i] = (rgba[p] + (rgba[p + 1] << 1) + rgba[p + 2]) >> 2;
  }
  return gray;
}

self.onmessage = (event: MessageEvent<DecodeRequest>) => {
  const { id, buffer, width, height, tryHarder, tryInverted } = event.data;
  const rgba = new Uint8ClampedArray(buffer);
  const gray = rgbaToGrayscale(rgba, width * height);
  const source = new ZX.RGBLuminanceSource(gray, width, height);
  const reader = tryHarder ? harderReader : fastReader;

  let text: string | null = null;

  try {
    const bitmap = new ZX.BinaryBitmap(new ZX.HybridBinarizer(source));
    const result = reader.decodeWithState(bitmap);
    if (result?.text) {
      text = result.text;
    }
  } catch {
    // Not found in normal orientation/contrast
  }

  if (!text && tryInverted) {
    try {
      const invertedBitmap = new ZX.BinaryBitmap(new ZX.HybridBinarizer(source.invert()));
      const result = fastReader.decodeWithState(invertedBitmap);
      if (result?.text) {
        text = result.text;
      }
    } catch {
      // Not found in inverted pass
    }
  }

  const response: DecodeResponse = { id, text };
  self.postMessage(response);
};
