import { Toaster } from 'react-hot-toast';

const STYLE = { borderRadius: 0, border: '1px solid #20242C', color: '#20242C', maxWidth: 420 };

/** Short messages after an action, below the header */
export const Toasts = () => (
  <Toaster
    position="top-right"
    containerStyle={{ zIndex: 10100, top: 76 }}
    toastOptions={{ style: STYLE, success: { iconTheme: { primary: '#3F6650', secondary: '#fff' } }, error: { iconTheme: { primary: '#9A4536', secondary: '#fff' } } }}
  />
);
