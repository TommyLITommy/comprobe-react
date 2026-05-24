import React from 'react';
import type { HCIFrame } from '@/types';
import { HCI_TYPES } from '@/utils/constants';
import { getCommandName, getEventName } from '@/utils/hciCommands';
import { decodeAclPayload } from '@/utils/protocol/decodeStack';
import {
  formatBtsnoopWallClock,
  formatTimestampDelta,
  isBtsnoopEpochMicros,
} from '@/utils/formatTime';

interface FrameDetailsProps {
  frame: HCIFrame | null;
  /** 捕获首帧 BTSnoop 时间戳（用于显示相对偏移） */
  captureTimeBase?: number;
}

const FrameDetails: React.FC<FrameDetailsProps> = ({ frame, captureTimeBase = 0 }) => {
  if (!frame) {
    return (
      <div className="w-80 flex flex-col bg-white border-l border-[#d4d4d4] overflow-hidden" style={{ minWidth: 200, maxWidth: 500 }}>
        <div className="bg-gradient-to-b from-[#f5f5f5] to-[#e8e8e8] px-2 py-1 text-xs font-semibold text-gray-700 border-b border-[#d4d4d4]">
          Frame Details
        </div>
        <div className="flex-1 overflow-auto p-2 text-xs">
          <div className="text-gray-500 italic">Select a frame to view details</div>
        </div>
      </div>
    );
  }

  const typeInfo = HCI_TYPES[frame.typeCode] || { name: frame.type, direction: 'Unknown', color: '#666' };

  return (
    <div className="w-80 flex flex-col bg-white border-l border-[#d4d4d4] overflow-hidden" style={{ minWidth: 200, maxWidth: 500 }}>
      <div className="bg-gradient-to-b from-[#f5f5f5] to-[#e8e8e8] px-2 py-1 text-xs font-semibold text-gray-700 border-b border-[#d4d4d4]">
        Frame Details
      </div>
      <div className="flex-1 overflow-auto p-2 text-xs space-y-2">
        {/* Frame Summary */}
        <div className="bg-[#f5f5f5] p-2 rounded border border-[#e0e0e0]">
          <div className="font-semibold text-gray-800 mb-1">Frame {frame.id} Summary</div>
          <div className="grid grid-cols-2 gap-1 text-xs">
            <span className="text-gray-500">Type:</span>
            <span className="font-mono" style={{ color: typeInfo.color }}>{frame.type}</span>
            <span className="text-gray-500">Direction:</span>
            <span className="font-mono text-gray-600">{frame.direction || typeInfo.direction}</span>
            {frame.opcodeCommand && (
              <>
                <span className="text-gray-500">Command/Event:</span>
                <span className="font-mono text-gray-800">{frame.opcodeCommand}</span>
              </>
            )}
            <span className="text-gray-500">Handle:</span>
            <span className="font-mono text-[#0066cc]">{frame.handle || 'N/A'}</span>
            <span className="text-gray-500">Length:</span>
            <span className="font-mono">{frame.length} bytes</span>
            <span className="text-gray-500">PBF:</span>
            <span className="font-mono">{frame.pbf || 'N/A'}</span>
            {frame.timestamp > 0 && (
              <>
                <span className="text-gray-500">Time:</span>
                <span className="font-mono text-gray-800 col-span-1">
                  {isBtsnoopEpochMicros(frame.timestamp)
                    ? formatBtsnoopWallClock(frame.timestamp)
                    : `${frame.timestamp} μs`}
                </span>
                {isBtsnoopEpochMicros(frame.timestamp) && (
                  <>
                    <span className="text-gray-500">Δ Capture:</span>
                    <span className="font-mono text-gray-600">
                      +{formatTimestampDelta(frame.timestamp, captureTimeBase)} s
                    </span>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* HCI Header */}
        {frame.data && frame.data.length > 0 && (
          <div className="bg-[#f5f5f5] p-2 rounded border border-[#e0e0e0]">
            <div className="font-semibold text-gray-800 mb-1">HCI Header</div>
            <div className="font-mono text-xs text-gray-600">
              {renderHCIHeader(frame)}
            </div>
          </div>
        )}

        {/* L2CAP Header */}
        {frame.typeCode === 2 && frame.data && frame.data.length >= 9 && (
          <div className="bg-[#f5f5f5] p-2 rounded border border-[#e0e0e0]">
            <div className="font-semibold text-gray-800 mb-1">L2CAP Header</div>
            <div className="font-mono text-xs text-gray-600">
              {renderL2CAPHeader(frame)}
            </div>
          </div>
        )}

        {/* Raw Data */}
        {frame.data && frame.data.length > 0 && (
          <div className="bg-[#f5f5f5] p-2 rounded border border-[#e0e0e0]">
            <div className="font-semibold text-gray-800 mb-1">Raw Data ({frame.data.length} bytes)</div>
            <div className="font-mono text-xs text-gray-600 break-all">
              {Array.from(frame.data).map(b => b.toString(16).padStart(2, '0')).join(' ')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function renderHCIHeader(frame: HCIFrame): React.ReactNode {
  if (!frame.data || frame.data.length === 0) return null;

  const type = frame.typeCode;
  const html: React.ReactNode[] = [];

  if (type === 2 && frame.data.length >= 5) {
    const handleRaw = frame.data[1] | (frame.data[2] << 8);
    const connHandle = handleRaw & 0x0FFF;
    const pbFlag = (handleRaw >> 12) & 0x03;
    const bcFlag = (handleRaw >> 14) & 0x03;
    const dataLen = frame.data[3] | (frame.data[4] << 8);
    html.push(
      <div key="1">Packet Type: 0x{frame.data[0].toString(16).padStart(2, '0')} (ACL Data)</div>,
      <div key="2">Connection Handle: 0x{connHandle.toString(16).padStart(4, '0')}</div>,
      <div key="3">PB Flag: {pbFlag} ({pbFlag === 0 ? 'First' : 'Continuing'})</div>,
      <div key="4">BC Flag: {bcFlag} ({bcFlag === 0 ? 'Point-to-point' : 'Broadcast'})</div>,
      <div key="5">Data Total Length: {dataLen}</div>,
    );
    if (frame.protocol) html.push(<div key="6">Protocol: {frame.protocol}</div>);
    if (frame.profile) html.push(<div key="7">Profile: {frame.profile}</div>);
  } else if (type === 1 && frame.data.length >= 4) {
    const opcode = frame.data[1] | (frame.data[2] << 8);
    html.push(
      <div key="1">Packet Type: 0x{frame.data[0].toString(16).padStart(2, '0')} (Command)</div>,
      <div key="2">Opcode: 0x{opcode.toString(16).padStart(4, '0')} — {getCommandName(opcode)}</div>,
      <div key="3">Parameter Length: {frame.data[3]}</div>,
    );
  } else if (type === 4 && frame.data.length >= 3) {
    const evt = frame.data[1];
    html.push(
      <div key="1">Packet Type: 0x{frame.data[0].toString(16).padStart(2, '0')} (Event)</div>,
      <div key="2">Event Code: 0x{evt.toString(16).padStart(2, '0')} — {getEventName(evt)}</div>,
      <div key="3">Parameter Length: {frame.data[2]}</div>,
    );
  } else {
    html.push(
      <div key="1">Packet Type: 0x{frame.data[0].toString(16).padStart(2, '0')}</div>,
      <div key="2">Raw Length: {frame.data.length} bytes</div>,
    );
  }

  return <>{html}</>;
}

function renderL2CAPHeader(frame: HCIFrame): React.ReactNode {
  if (!frame.data || frame.data.length < 9) return null;
  const cid = frame.data[7] | (frame.data[8] << 8);
  const decoded = decodeAclPayload(frame.data, {
    channelInfoByCid: new Map([
      [
        cid,
        {
          cid,
          protocol: frame.protocol,
          profile: frame.profile,
          service: frame.l2capChannel,
        },
      ],
    ]),
  });
  const lines: React.ReactNode[] = [];
  if (decoded.l2cap) {
    lines.push(
      <div key="l1">PDU Length: {decoded.l2cap.pduLen}</div>,
      <div key="l2">Channel ID: 0x{decoded.l2cap.cid.toString(16).padStart(4, '0')}</div>,
      <div key="l3">Channel: {decoded.l2cap.cidName}</div>,
    );
  }
  for (const layer of decoded.layers) {
    if (layer.name === 'L2CAP') continue;
    lines.push(
      <div key={layer.name}>
        {layer.name}: {layer.summary}
      </div>,
    );
  }
  return <>{lines}</>;
}

export default FrameDetails;
