import sharp from 'sharp';

/** Width / height of an encoded image, or null when it has no usable size. */
export async function imageAspect(image: Buffer): Promise<number | null> {
  const { width, height } = await sharp(image).metadata();
  return width && height ? width / height : null;
}
