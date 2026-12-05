import type { IOComponent, MaterialTopic } from '@/types';

export const ioComponents: IOComponent[] = [
  {
    id: 'io-module',
    label: 'I/O Module',
    modelFile: 'Circuit_Board.glb',
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: 1,
    },
    labelOffset: [0, -0.95, 0],
    function: 'Antarmuka antara CPU dan perangkat eksternal',
    description: 'Modul I/O menghubungkan CPU dengan perangkat input/output. Modul ini menerima perintah dari CPU, mengubah format data, mengontrol sinkronisasi, dan mengelola aliran data antara prosesor dan dunia luar. Circuit board pada model ini mewakili jalur komunikasi inti sistem I/O.',
    color: '#eab308',
  },
  {
    id: 'cpu',
    label: 'CPU',
    modelFile: 'pc_cpu.glb',
    transform: {
      position: [-1.6, 1.0, 0],
      rotation: [0, 0, 0],
      scale: 1,
    },
    labelOffset: [-1.05, 0.15, 0],
    function: 'Pemroses instruksi dan pengendali sistem I/O',
    description: 'CPU (Central Processing Unit) adalah otak komputer yang mengeksekusi instruksi program. Dalam konteks sistem I/O, CPU mengirim perintah ke modul I/O, membaca status perangkat, dan memproses data yang diterima. Metode akses I/O yang digunakan CPU meliputi programmed I/O, interrupt-driven I/O, dan DMA.',
    color: '#3b82f6',
  },
  {
    id: 'memory',
    label: 'Memory',
    modelFile: 'Memory.glb',
    transform: {
      position: [1.6, 1.0, 0],
      rotation: [0, 0, 0],
      scale: 1,
    },
    labelOffset: [1.05, 0.15, 0],
    function: 'Penyimpanan data sementara dan target transfer DMA',
    description: 'Memori (RAM) menyimpan data dan instruksi yang sedang diproses CPU. Dalam sistem I/O, memori menjadi tujuan transfer data dari perangkat eksternal melalui modul I/O. DMA (Direct Memory Access) memungkinkan transfer data langsung antara perangkat I/O dan memori tanpa melibatkan CPU per byte.',
    color: '#22c55e',
  },
  {
    id: 'input-device',
    label: 'Input Device',
    modelFile: 'computer_keyboard.glb',
    transform: {
      position: [-1.6, -1.0, 0],
      rotation: [0, 0, 0],
      scale: 1,
    },
    labelOffset: [-1.05, -0.15, 0],
    function: 'Perangkat input yang mengirim data ke CPU melalui modul I/O',
    description: 'Keyboard adalah perangkat input eksternal yang mengubah penekanan tombol menjadi sinyal listrik. Sinyal ini dikirim ke modul I/O, diterjemahkan menjadi kode karakter, dan diteruskan ke CPU. Keyboard adalah contoh perangkat input yang menggunakan interrupt-driven I/O — setiap penekanan tombol memicu interrupt agar CPU segera membaca data.',
    color: '#06b6d4',
  },
  {
    id: 'output-device',
    label: 'Output Device',
    modelFile: 'monitor.glb',
    transform: {
      position: [1.6, -1.0, 0],
      rotation: [0, 0, 0],
      scale: 1,
    },
    labelOffset: [1.05, -0.15, 0],
    function: 'Perangkat output yang menampilkan data dari CPU melalui modul I/O',
    description: 'Monitor adalah perangkat output eksternal yang menampilkan informasi visual kepada pengguna. CPU mengirim data gambar melalui modul I/O ke monitor. Monitor menerima sinyal digital, mengubahnya menjadi tampilan visual. Transfer data ke monitor sering menggunakan DMA atau saluran I/O khusus karena volume data yang besar.',
    color: '#a855f7',
  },
];

export const materialTopics: MaterialTopic[] = [
  {
    id: 'external-devices',
    title: 'Perangkat Eksternal',
    color: '#2563eb',
    content:
      'Perangkat eksternal (external devices) adalah komponen di luar sistem komputer yang berhubungan dengan CPU melalui modul I/O. Contohnya: keyboard, monitor, mouse, printer, dan storage. Setiap perangkat memiliki format data dan kecepatan transfer yang berbeda.',
  },
  {
    id: 'io-module',
    title: 'Modul I/O',
    color: '#0891b2',
    content:
      'Modul I/O adalah komponen antarmuka antara CPU dan perangkat eksternal. Modul ini menerima perintah dari CPU, mengubah format data, dan mengontrol sinkronisasi. Tanpa modul I/O, CPU harus menangani semua detail tiap perangkat secara langsung.',
  },
  {
    id: 'programmed-io',
    title: 'Programmed I/O',
    color: '#059669',
    content:
      'Programmed I/O adalah metode transfer data di mana CPU secara aktif mengecek status perangkat I/O melalui polling. CPU membaca register status, menunggu perangkat siap, lalu menulis/membaca data. Metode ini sederhana tetapi memboroskan siklus CPU.',
  },
  {
    id: 'interrupt-io',
    title: 'Interrupt-Driven I/O',
    color: '#65a30d',
    content:
      'Interrupt-Driven I/O menghemat waktu CPU. Alih-alih polling terus-menerus, perangkat I/O mengirim sinyal interrupt ketika siap. CPU mengerjakan tugas lain dan baru menangani I/O saat interrupt datang. Ini lebih efisien untuk perangkat lambat.',
  },
  {
    id: 'dma',
    title: 'DMA',
    color: '#ca8a04',
    content:
      'Direct Memory Access (DMA) memungkinkan transfer data antara perangkat I/O dan memori tanpa intervensi CPU per byte. Kontroler DMA mengelola transfer blok data secara langsung, membebaskan CPU untuk tugas lain. Sangat efisien untuk transfer data besar.',
  },
  {
    id: 'io-channels',
    title: 'Saluran I/O dan Prosesor',
    color: '#ea580c',
    content:
      'Saluran I/O (I/O channels) adalah prosesor khusus yang mengelola operasi I/O secara mandiri. Channel memiliki instruksi sendiri (channel program) dan dapat menangani banyak perangkat sekaligus. Digunakan pada sistem mainframe dan server berkinerja tinggi.',
  },
  {
    id: 'external-interface',
    title: 'Interface Eksternal',
    color: '#dc2626',
    content:
      'Interface eksternal mendefinisikan standar koneksi fisik dan protokol antara modul I/O dan perangkat. Contoh: USB, RS-232, SCSI, SATA. Setiap interface menentukan jenis kabel, sinyal, kecepatan, dan cara data ditransmisikan.',
  },
  {
    id: 'summary',
    title: 'Ringkasan',
    color: '#9333ea',
    content:
      'Sistem I/O menghubungkan CPU dan memori dengan dunia luar. Modul I/O berperan sebagai jembatan, menggunakan metode transfer seperti programmed I/O, interrupt-driven I/O, DMA, dan I/O channels. Pemilihan metode tergantung kecepatan perangkat, volume data, dan efisiensi CPU yang dibutuhkan.',
  },
];
