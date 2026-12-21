#!/usr/bin/env python3
"""Generate simple PNG icons (rounded square + sidebar glyph) with stdlib only."""
import struct, zlib, os

def chunk(typ, data):
    c = struct.pack('>I', len(data)) + typ + data
    return c + struct.pack('>I', zlib.crc32(typ + data) & 0xffffffff)

def make_png(size, path):
    # colors
    bg = (38, 40, 92)       # deep indigo
    panel = (124, 140, 255) # accent
    dot = (255, 215, 94)
    px = []
    r = max(2, size // 6)  # corner radius
    for y in range(size):
        row = [b'\x00']
        for x in range(size):
            # rounded corner mask
            cx = min(x, size - 1 - x); cy = min(y, size - 1 - y)
            inside = not (cx < r and cy < r and (r - cx) ** 2 + (r - cy) ** 2 > r * r)
            if not inside:
                row.append(struct.pack('BBBB', 0, 0, 0, 0)); continue
            # sidebar: left strip ~30% width
            if x < size * 0.32:
                if size * 0.18 < y < size * 0.30 or size * 0.42 < y < size * 0.54 or size * 0.66 < y < size * 0.78:
                    col = dot if x > size * 0.08 else panel
                else:
                    col = panel
                row.append(struct.pack('BBBB', col[0], col[1], col[2], 255))
            else:
                row.append(struct.pack('BBBB', bg[0], bg[1], bg[2], 255))
        px.append(b''.join(row))
    raw = b''.join(px)
    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(raw))
    png += chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)

os.makedirs(os.path.join(os.path.dirname(__file__), 'icons'), exist_ok=True)
base = os.path.join(os.path.dirname(__file__), 'icons')
for s in (16, 32, 48, 128):
    make_png(s, os.path.join(base, f'icon{s}.png'))
print('icons written')
