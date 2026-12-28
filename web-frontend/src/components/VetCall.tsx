import { HMSRoomProvider } from '@100mslive/react-sdk';
import { HMSPrebuilt } from '@100mslive/roomkit-react';

const VetCall = ({ roomCode, onLeave }: { roomCode: string; onLeave: () => void }) => (
  <HMSRoomProvider>
    <HMSPrebuilt roomCode={roomCode} onLeave={onLeave} />
  </HMSRoomProvider>
);

export default VetCall;
