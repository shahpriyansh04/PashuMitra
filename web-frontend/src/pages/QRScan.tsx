import { ReactNode, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertOctagon, CheckCircle2 } from 'lucide-react';
import { Loading } from '../components/shared/Loading';

interface QRData {
  role: string;
  name: string;
  userId: string;
  enteredAt: string;
  purpose: string;
}

/** One sheet, readable at arm's length on the visitor's phone */
const Slip = ({ children }: { children: ReactNode }) => (
  <main className="min-h-screen bg-white px-4 py-6 text-ink sm:flex sm:items-center sm:justify-center">
    <div className="w-full max-w-lg sm:border sm:border-ink sm:p-8">
      <p className="notranslate mb-8 font-display text-[23px] font-medium leading-none">PashuMitra</p>
      {children}
    </div>
  </main>
);

export default function QRScan() {
  const [searchParams] = useSearchParams();
  const [qrData, setQrData] = useState<QRData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dataParam = searchParams.get('data');
    
    if (!dataParam) {
      setError('No QR code data found');
      return;
    }

    try {
      // Decode the data if it's URL encoded
      const decodedData = decodeURIComponent(dataParam);
      const parsedData: QRData = JSON.parse(decodedData);
      
      // Validate required fields
      if (!parsedData.role || !parsedData.name || !parsedData.userId || !parsedData.enteredAt) {
        setError('Invalid QR code data format');
        return;
      }

      setQrData(parsedData);
    } catch (err) {
      console.error('Error parsing QR data:', err);
      setError('Failed to parse QR code data');
    }
  }, [searchParams]);

  if (error) {
    return (
      <Slip>
        <h1 className="flex items-center gap-3 font-display text-[28px] font-medium text-brick">
          <AlertOctagon className="h-7 w-7 flex-none" aria-hidden /> Error
        </h1>
        <p className="mt-2 text-lg">{error}</p>
      </Slip>
    );
  }

  if (!qrData) return <Slip><Loading>Loading QR code data...</Loading></Slip>;

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  return (
    <Slip>
      <h1 className="flex items-center gap-3 font-display text-[32px] font-medium leading-tight">
        <CheckCircle2 className="h-8 w-8 flex-none text-leaf" aria-hidden /> Entry Registered
      </h1>
      <p className="mt-1 text-stone">QR code scanned successfully</p>

      <dl className="mt-6 border-t-[1.5px] border-ink">
        {[
          ['Name', qrData.name],
          ['Role', qrData.role.charAt(0).toUpperCase() + qrData.role.slice(1)],
          ['Entered At', formatDate(qrData.enteredAt)],
          ['Purpose', qrData.purpose && qrData.purpose.charAt(0).toUpperCase() + qrData.purpose.slice(1)],
          ['User ID', qrData.userId],
        ].map(([label, value]) => (
          <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-4 border-b border-rule py-3">
            <dt className="text-stone">{label}</dt>
            <dd className="break-words text-lg font-semibold leading-snug">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-6 font-semibold text-leaf">Entry logged successfully!</p>
      <p className="text-stone">This visit has been recorded in the system</p>
    </Slip>
  );
}
