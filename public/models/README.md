# Folder Model 3D — AR GARML

Letakkan file model GLB (.glb) di folder ini. Nama file harus sesuai dengan `modelFile` yang didefinisikan di `src/data/modelRegistry.ts`.

Contoh struktur:
```
public/models/
  vacuum-tube.glb
  intel-4004.glb
  semiconductor.glb
  floppy-disk.glb
  intel-8086.glb
  ibm-pc-xt-5150.glb
  macintosh-classic.glb
  power-mac-g3.glb
```

Aplikasi akan memuat model dari path `/models/<modelFile>` secara lokal.
Jangan mengunduh model dari URL eksternal.
