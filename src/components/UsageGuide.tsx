interface UsageGuideProps {
  mode: 'all' | 'individual';
}

export function UsageGuide({ mode }: UsageGuideProps) {
  const items =
    mode === 'all'
      ? [
          ['PUTAR', '1 jari untuk memutar'],
          ['PINDAH', '2 jari atau tombol'],
          ['ZOOM', 'cubit atau scroll'],
          ['PILIH', 'klik komponen'],
        ]
      : [
          ['PUTAR', 'seret 1 jari pada objek'],
          ['GESER', 'Shift + seret, atau tombol panah'],
          ['ZOOM', 'cubit 2 jari atau scroll'],
          ['RESET', '0 untuk komponen'],
        ];

  return (
    <div className="gesture-hints">
      {items.map(([label, text]) => (
        <span key={label} className="gesture-hint">
          <strong>{label}</strong>
          <small>{text}</small>
        </span>
      ))}
    </div>
  );
}
