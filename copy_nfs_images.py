"""Run this script once to copy NFS key art images into public/nfs/ so Next.js can serve them."""
import os
import shutil
import pathlib

src = pathlib.Path(r"c:\Projects\PM CC\NFS Images")
dst = pathlib.Path(r"c:\Projects\PM CC\public\nfs")
dst.mkdir(parents=True, exist_ok=True)

name_map = {
    "TU77_Keyart_Thumb~4x.png": "hero-car.png",
    "tu78_lts1~4x.png": "car-78.png",
    "tu79_lts1~4x.png": "car-79.png",
    "tu80_lts1~4x.png": "car-80.png",
    "tu81_lts1~4x.png": "car-81.png",
    "tu82_lts1~4x.png": "car-82.png",
    "tu84_lts1~4x.png": "car-84.png",
}

for old_name, new_name in name_map.items():
    src_file = src / old_name
    dst_file = dst / new_name
    if src_file.exists():
        shutil.copy2(src_file, dst_file)
        print(f"  ✓  {old_name}  →  public/nfs/{new_name}")
    else:
        print(f"  ✗  NOT FOUND: {old_name}")

print("\nDone! Restart `npm run dev` if it was already running.")
