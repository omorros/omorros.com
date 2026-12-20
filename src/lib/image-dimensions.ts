import { readFileSync } from 'node:fs'
import path from 'node:path'

// The pixel size of a JPEG or PNG in public/, read from the file's header
// when the page is built. Project data stores images as a path and an alt
// only, and photos sharing a row need their sizes to line up at one height
// and to keep their space while they load. The site's images carry no EXIF
// rotation, so the stored size is the size they show at.
export function imageDimensions(src: string): { width: number; height: number } {
  const file = readFileSync(path.join(process.cwd(), 'public', src))

  // PNG: the width and height sit in the IHDR chunk, right after the signature.
  if (file.readUInt32BE(0) === 0x89504e47) {
    return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) }
  }

  // JPEG: walk the segments until the start-of-frame one, which holds the size.
  if (file[0] === 0xff && file[1] === 0xd8) {
    let i = 2
    while (i + 9 < file.length) {
      if (file[i] !== 0xff) {
        i++
        continue
      }
      const marker = file[i + 1]
      // Fill bytes and markers that carry no length.
      if (marker === 0xff) {
        i++
        continue
      }
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
        i += 2
        continue
      }
      // Start-of-frame markers are C0 to CF, except the table markers C4, C8 and CC.
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: file.readUInt16BE(i + 5), width: file.readUInt16BE(i + 7) }
      }
      i += 2 + file.readUInt16BE(i + 2)
    }
  }

  throw new Error(`Cannot read the size of ${src}: only JPEG and PNG files are supported`)
}
