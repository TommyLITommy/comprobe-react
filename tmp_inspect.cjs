"use strict";

// tmp_inspect.ts
var import_fs = require("fs");

// src/utils/constants.ts
var BTSNOOP_MAGIC = new Uint8Array([98, 116, 115, 110, 111, 111, 112, 0]);
var HCI_TYPES = {
  1: { name: "Command", color: "#0066cc", direction: "Host -> Controller" },
  2: { name: "ACL Data", color: "#009900", direction: "Bidirectional" },
  3: { name: "SCO Data", color: "#cc6600", direction: "Bidirectional" },
  4: { name: "Event", color: "#9900cc", direction: "Controller -> Host" }
};

// src/utils/hciCommands.ts
var OGF_NAMES = {
  1: "Link Control",
  2: "Link Policy",
  3: "Host Controller & Baseband",
  4: "Informational Parameters",
  5: "Status Parameters",
  6: "Testing",
  7: "Vendor Specific",
  8: "LE Controller",
  62: "Debug",
  63: "Vendor Specific"
};
var HCI_COMMANDS = {
  // Link Control (OGF 0x01)
  1025: "Inquiry",
  1026: "Inquiry Cancel",
  1027: "Periodic Inquiry Mode",
  1028: "Exit Periodic Inquiry Mode",
  1029: "Create Connection",
  1030: "Disconnect",
  1031: "Add SCO Connection",
  1032: "Create Connection Cancel",
  1033: "Accept Connection Request",
  1034: "Reject Connection Request",
  1035: "Link Key Request Reply",
  1036: "Link Key Request Negative Reply",
  1037: "PIN Code Request Reply",
  1038: "PIN Code Request Negative Reply",
  1039: "Change Connection Packet Type",
  1040: "Authentication Requested",
  1041: "Set Connection Encryption",
  1042: "Change Connection Link Key",
  1043: "Master Link Key",
  1044: "Remote Name Request",
  1045: "Remote Name Request Cancel",
  1046: "Read Remote Supported Features",
  1047: "Read Remote Extended Features",
  1048: "Read Remote Version Information",
  1049: "Read Clock Offset",
  1050: "Read LMP Handle",
  1051: "Setup Synchronous Connection",
  1052: "Accept Synchronous Connection Request",
  1053: "Reject Synchronous Connection Request",
  1054: "IO Capability Request Reply",
  1055: "User Confirmation Request Reply",
  1056: "User Passkey Request Reply",
  1057: "Remote OOB Data Request Reply",
  1058: "IO Capability Request Negative Reply",
  1059: "User Confirmation Request Negative Reply",
  1060: "User Passkey Request Negative Reply",
  1061: "Remote OOB Data Request Negative Reply",
  1062: "IO Capability Response Negative Reply",
  1063: "Setup Synchronous Connection",
  1064: "Enhanced Setup Synchronous Connection",
  1065: "Enhanced Accept Synchronous Connection Request",
  1066: "Truncated Page",
  1067: "Truncated Page Cancel",
  1068: "Set Connectionless Slave Broadcast",
  1069: "Set Connectionless Slave Broadcast Receive",
  1070: "Start Synchronization Train",
  1071: "Receive Synchronization Train",
  1072: "Remote OOB Extended Data Request Reply",
  1073: "Remote OOB Extended Data Request Negative Reply",
  // Link Policy (OGF 0x02)
  2049: "Hold Mode",
  2050: "Sniff Mode",
  2051: "Exit Sniff Mode",
  2052: "Park State",
  2053: "Exit Park State",
  2054: "QoS Setup",
  2055: "Role Discovery",
  2056: "Switch Role",
  2057: "Write Link Policy Settings",
  2058: "Read Default Link Policy Settings",
  2059: "Flow Specification",
  2060: "Sniff Subrating",
  // Host Controller & Baseband (OGF 0x03)
  3073: "Set Event Mask",
  3075: "Reset",
  3074: "Set Event Filter",
  3077: "Flush",
  3080: "Read PIN Type",
  3081: "Write PIN Type",
  3082: "Create New Unit Key",
  3083: "Read Stored Link Key",
  3084: "Write Stored Link Key",
  3085: "Delete Stored Link Key",
  3086: "Write Local Name",
  3087: "Read Local Name",
  3088: "Read Connection Accept Timeout",
  3089: "Write Connection Accept Timeout",
  3090: "Read Page Timeout",
  3091: "Write Page Timeout",
  3092: "Read Scan Enable",
  3093: "Write Scan Enable",
  3094: "Read Page Scan Activity",
  3095: "Write Page Scan Activity",
  3096: "Read Inquiry Scan Activity",
  3097: "Write Inquiry Scan Activity",
  3098: "Read Authentication Enable",
  3099: "Write Authentication Enable",
  3100: "Read Encryption Mode",
  3101: "Write Encryption Mode",
  3102: "Read Class Of Device",
  3103: "Write Class Of Device",
  3104: "Read Voice Setting",
  3105: "Write Voice Setting",
  3106: "Read Automatic Flush Timeout",
  3107: "Write Automatic Flush Timeout",
  3108: "Read Num Broadcast Retransmissions",
  3109: "Write Num Broadcast Retransmissions",
  3110: "Read Hold Mode Activity",
  3111: "Write Hold Mode Activity",
  3112: "Read Transmit Power Level",
  3113: "Read Synchronous Flow Control Enable",
  3114: "Write Synchronous Flow Control Enable",
  3115: "Set Controller To Host Flow Control",
  3116: "Host Buffer Size",
  3117: "Host Number Of Completed Packets",
  3118: "Read Link Supervision Timeout",
  3119: "Write Link Supervision Timeout",
  3120: "Read Number Of Supported IAC",
  3121: "Read Current IAC LAP",
  3122: "Write Current IAC LAP",
  3123: "Read Page Scan Period Mode",
  3124: "Write Page Scan Period Mode",
  3125: "Read Page Scan Mode",
  3126: "Write Page Scan Mode",
  3127: "Set AFH Host Channel Classification",
  3128: "Read Inquiry Scan Type",
  3129: "Write Inquiry Scan Type",
  3130: "Read Inquiry Mode",
  3131: "Write Inquiry Mode",
  3132: "Read Page Scan Type",
  3133: "Write Page Scan Type",
  3134: "Read AFH Channel Assessment Mode",
  3135: "Write AFH Channel Assessment Mode",
  3154: "Read Extended Inquiry Response",
  3155: "Write Extended Inquiry Response",
  3156: "Refresh Encryption Key",
  3157: "Read Simple Pairing Mode",
  3158: "Write Simple Pairing Mode",
  3159: "Read Local OOB Data",
  3160: "Read Inquiry Response Transmit Power Level",
  3161: "Write Inquiry Transmit Power Level",
  3162: "Send Keypress Notification",
  3163: "Read Default Erroneous Data Reporting",
  3164: "Write Default Erroneous Data Reporting",
  3167: "Enhanced Flush",
  3168: "Read Logical Link Accept Timeout",
  3169: "Write Logical Link Accept Timeout",
  3170: "Set Event Mask Page 2",
  3171: "Read Location Data",
  3172: "Write Location Data",
  3173: "Read Flow Control Mode",
  3174: "Write Flow Control Mode",
  3175: "Read Enhanced Transmit Power Level",
  3176: "Read Best Effort Flush Timeout",
  3177: "Write Best Effort Flush Timeout",
  3178: "Short Range Mode",
  3179: "Read LE Host Support",
  3180: "Write LE Host Support",
  3181: "Set MWS Channel Parameters",
  3182: "Set External Frame Configuration",
  3183: "Set MWS Signaling",
  3184: "Set MWS Transport Layer",
  3185: "Set MWS Scan Frequency Table",
  3186: "Set MWS Pattern Configuration",
  3187: "Set Reserved LT_ADDR",
  3188: "Delete Reserved LT_ADDR",
  3189: "Set Connectionless Slave Broadcast Data",
  3190: "Read Synchronization Train Parameters",
  3191: "Write Synchronization Train Parameters",
  3192: "Read Secure Connections Host Support",
  3193: "Write Secure Connections Host Support",
  3194: "Read Authenticated Payload Timeout",
  3195: "Write Authenticated Payload Timeout",
  3196: "Read Local Version Information",
  3197: "Read Local Supported Commands",
  3198: "Read Local Supported Features",
  3199: "Read Local Extended Features",
  3200: "Read Buffer Size",
  3201: "Read BD ADDR",
  3202: "Read Data Block Size",
  3203: "Read Local Supported Codecs",
  3204: "Read Local Simple Pairing Options",
  3205: "Read Local Supported Codecs V2",
  3206: "Read Local Supported Codec Capabilities",
  3207: "Read Local Supported Controller Delay",
  3208: "Configure Data Path",
  3209: "Read Local Supported Vendor Specific Features",
  // Informational (OGF 0x04)
  4097: "Read Local Version Information",
  4098: "Read Local Supported Commands",
  4099: "Read Local Supported Features",
  4100: "Read Local Extended Features",
  4101: "Read Buffer Size",
  4105: "Read BD ADDR",
  4106: "Read Data Block Size",
  // Status (OGF 0x05)
  5121: "Read Failed Contact Counter",
  5122: "Reset Failed Contact Counter",
  5123: "Get Link Quality",
  5124: "Read RSSI",
  5125: "Read AFH Channel Map",
  5126: "Read Clock",
  5127: "Read Encryption Key Size",
  5128: "Read Local AMP Info",
  5129: "Read Local AMP ASSOC",
  5130: "Write Remote AMP ASSOC",
  5131: "Get MWS Transport Layer Configuration",
  5132: "Set Triggered Clock Capture",
  5133: "Truncated Page",
  5134: "Truncated Page Cancel",
  5135: "Set Connectionless Slave Broadcast",
  5136: "Set Connectionless Slave Broadcast Receive",
  5137: "Start Synchronization Train",
  5138: "Receive Synchronization Train",
  5139: "Set Reserved LT_ADDR",
  5140: "Delete Reserved LT_ADDR",
  5141: "Set Connectionless Slave Broadcast Data",
  5142: "Read Synchronization Train Parameters",
  5143: "Write Synchronization Train Parameters",
  5144: "Remote OOB Extended Data Request Reply",
  5145: "Read Secure Connections Host Support",
  5146: "Write Secure Connections Host Support",
  5147: "Read Authenticated Payload Timeout",
  5148: "Write Authenticated Payload Timeout",
  5149: "Read Local Version Information",
  5150: "Read Local Supported Features",
  5151: "Read Buffer Size",
  5152: "Read BD ADDR",
  // Testing (OGF 0x06)
  6145: "Read Loopback Mode",
  6146: "Write Loopback Mode",
  6147: "Enable Device Under Test Mode",
  6148: "Write Simple Pairing Debug Mode",
  6149: "Enable AMP Receiver Reports",
  6150: "AMP Test End",
  6151: "AMP Test",
  6152: "Write Secure Connections Test Mode",
  // LE Controller (OGF 0x08)
  8193: "LE Set Event Mask",
  8194: "LE Read Buffer Size",
  8195: "LE Read Local Supported Features",
  8196: "LE Set Random Address",
  8197: "LE Set Advertising Parameters",
  8198: "LE Read Advertising Channel Tx Power",
  8199: "LE Set Advertising Data",
  8200: "LE Set Scan Response Data",
  8201: "LE Set Advertise Enable",
  8202: "LE Set Scan Parameters",
  8203: "LE Set Scan Enable",
  8204: "LE Create Connection",
  8205: "LE Create Connection Cancel",
  8206: "LE Read White List Size",
  8207: "LE Clear White List",
  8208: "LE Add Device To White List",
  8209: "LE Remove Device From White List",
  8210: "LE Connection Update",
  8211: "LE Set Host Channel Classification",
  8212: "LE Read Channel Map",
  8213: "LE Read Remote Features",
  8214: "LE Encrypt",
  8215: "LE Rand",
  8216: "LE Start Encryption",
  8217: "LE Long Term Key Request Reply",
  8218: "LE Long Term Key Request Negative Reply",
  8219: "LE Read Supported States",
  8220: "LE Receiver Test",
  8221: "LE Transmitter Test",
  8222: "LE Test End",
  8223: "LE Remote Connection Parameter Request Reply",
  8224: "LE Remote Connection Parameter Request Negative Reply",
  8225: "LE Set Data Length",
  8226: "LE Read Suggested Default Data Length",
  8227: "LE Write Suggested Default Data Length",
  8228: "LE Read Local P-256 Public Key",
  8229: "LE Generate DHKey",
  8230: "LE Add Device To Resolving List",
  8231: "LE Remove Device From Resolving List",
  8232: "LE Clear Resolving List",
  8233: "LE Read Resolving List Size",
  8234: "LE Read Peer Resolvable Address",
  8235: "LE Read Local Resolvable Address",
  8236: "LE Set Address Resolution Enable",
  8237: "LE Set Resolvable Private Address Timeout",
  8238: "LE Read Maximum Data Length",
  8239: "LE Read PHY",
  8240: "LE Set Default PHY",
  8241: "LE Set PHY",
  8242: "LE Receiver Test v2",
  8243: "LE Transmitter Test v2",
  8244: "LE Set Advertising Set Random Address",
  8245: "LE Set Extended Advertising Parameters",
  8246: "LE Set Extended Advertising Data",
  8247: "LE Set Extended Scan Response Data",
  8248: "LE Set Extended Advertising Enable",
  8249: "LE Read Maximum Advertising Data Length",
  8250: "LE Read Number of Supported Advertising Sets",
  8251: "LE Remove Advertising Set",
  8252: "LE Clear Advertising Sets",
  8253: "LE Set Periodic Advertising Parameters",
  8254: "LE Set Periodic Advertising Data",
  8255: "LE Set Periodic Advertising Enable",
  8256: "LE Set Extended Scan Parameters",
  8257: "LE Set Extended Scan Enable",
  8258: "LE Extended Create Connection",
  8259: "LE Periodic Advertising Create Sync",
  8260: "LE Periodic Advertising Create Sync Cancel",
  8261: "LE Periodic Advertising Terminate Sync",
  8262: "LE Add Device To Periodic Advertising List",
  8263: "LE Remove Device From Periodic Advertising List",
  8264: "LE Clear Periodic Advertising List",
  8265: "LE Read Periodic Advertising List Size",
  8266: "LE Read Transmit Power",
  8267: "LE Read RF Path Compensation",
  8268: "LE Write RF Path Compensation",
  8269: "LE Set Privacy Mode",
  8270: "LE Receiver Test v3",
  8271: "LE Transmitter Test v3",
  8272: "LE Set Connectionless CTE Transmit Parameters",
  8273: "LE Set Connectionless CTE Transmit Enable",
  8274: "LE Set Connectionless IQ Sampling Enable",
  8275: "LE Set Connection CTE Receive Parameters",
  8276: "LE Set Connection CTE Transmit Parameters",
  8277: "LE Connection CTE Request Enable",
  8278: "LE Connection CTE Response Enable",
  8279: "LE Read Antenna Information",
  8280: "LE Set Periodic Advertising Receive Enable",
  8281: "LE Periodic Advertising Sync Transfer",
  8282: "LE Periodic Advertising Set Info Transfer",
  8283: "LE Set Periodic Advertising Sync Transfer Parameters",
  8284: "LE Set Default Periodic Advertising Sync Transfer Parameters",
  8285: "LE Generate DHKey v2",
  8286: "LE Modify Sleep Clock Accuracy",
  8287: "LE Read Buffer Size v2",
  8288: "LE Read ISO TX Sync",
  8289: "LE Set CIG Parameters",
  8290: "LE Set CIG Parameters Test",
  8291: "LE Create CIS",
  8292: "LE Remove CIG",
  8293: "LE Accept CIS Request",
  8294: "LE Reject CIS Request",
  8295: "LE Create BIG",
  8296: "LE Create BIG Test",
  8297: "LE Terminate BIG",
  8298: "LE BIG Create Sync",
  8299: "LE BIG Terminate Sync",
  8300: "LE Request Peer SCA",
  8301: "LE Setup ISO Data Path",
  8302: "LE Remove ISO Data Path",
  8303: "LE ISO Transmit Test",
  8304: "LE ISO Receive Test",
  8305: "LE ISO Read Test Counters",
  8306: "LE ISO Test End",
  8307: "LE Set Host Feature",
  8308: "LE Read ISO Link Quality",
  8309: "LE Enhanced Read Transmit Power Level",
  8310: "LE Read Remote Transmit Power Level",
  8311: "LE Set Path Loss Reporting Parameters",
  8312: "LE Set Path Loss Reporting Enable",
  8313: "LE Set Transmit Power Reporting Enable",
  8314: "LE Set Data Related Address Changes",
  8315: "LE Set Default Subrate",
  8316: "LE Subrate Request",
  8317: "LE Set Extended Advertising Parameters v2",
  8318: "LE Set Periodic Advertising Subevent Data",
  8319: "LE Set Periodic Advertising Response Data",
  8320: "LE Set Periodic Sync Subevent",
  8321: "LE Extended Create Connection v2",
  8322: "LE Set Periodic Advertising Parameters v2"
};
var HCI_EVENTS = {
  1: "Inquiry Complete",
  2: "Inquiry Result",
  3: "Connection Complete",
  4: "Connection Request",
  5: "Disconnection Complete",
  6: "Authentication Complete",
  7: "Remote Name Request Complete",
  8: "Encryption Change",
  9: "Change Connection Link Key Complete",
  10: "Master Link Key Complete",
  11: "Read Remote Supported Features Complete",
  12: "Read Remote Version Information Complete",
  13: "QoS Setup Complete",
  14: "Command Complete",
  15: "Command Status",
  16: "Hardware Error",
  17: "Flush Occurred",
  18: "Role Change",
  19: "Number Of Completed Packets",
  20: "Mode Change",
  21: "Return Link Keys",
  22: "PIN Code Request",
  23: "Link Key Request",
  24: "Link Key Notification",
  25: "Loopback Command",
  26: "Data Buffer Overflow",
  27: "Max Slots Change",
  28: "Read Clock Offset Complete",
  29: "Connection Packet Type Changed",
  30: "QoS Violation",
  31: "Page Scan Repetition Mode Change",
  32: "Flow Specification Complete",
  33: "Inquiry Result with RSSI",
  34: "Read Remote Extended Features Complete",
  35: "Synchronous Connection Complete",
  36: "Synchronous Connection Changed",
  37: "Sniff Subrating",
  38: "Extended Inquiry Result",
  39: "Encryption Key Refresh Complete",
  40: "IO Capability Request",
  41: "IO Capability Response",
  42: "User Confirmation Request",
  43: "User Passkey Request",
  44: "Remote OOB Data Request",
  45: "Simple Pairing Complete",
  46: "Link Supervision Timeout Changed",
  47: "Enhanced Flush Complete",
  48: "User Passkey Notification",
  49: "Keypress Notification",
  50: "Remote Host Supported Features Notification",
  56: "Synchronous Connection Complete",
  62: "LE Meta",
  255: "Vendor Specific"
};
var LE_META_SUBEVENTS = {
  1: "LE Connection Complete",
  2: "LE Advertising Report",
  3: "LE Connection Update Complete",
  4: "LE Read Remote Features Complete",
  5: "LE Long Term Key Request",
  6: "LE Remote Connection Parameter Request",
  7: "LE Data Length Change",
  8: "LE Read Local P-256 Public Key Complete",
  9: "LE Generate DHKey Complete",
  10: "LE Enhanced Connection Complete",
  11: "LE Directed Advertising Report",
  12: "LE PHY Update Complete",
  13: "LE Extended Advertising Report",
  14: "LE Periodic Advertising Sync Established",
  15: "LE Periodic Advertising Report",
  16: "LE Periodic Advertising Sync Lost",
  17: "LE Scan Timeout",
  18: "LE Advertising Set Terminated",
  19: "LE Scan Request Received",
  20: "LE Channel Selection Algorithm",
  21: "LE Connectionless IQ Report",
  22: "LE Connection IQ Report",
  23: "LE CTE Request Failed",
  24: "LE Periodic Advertising Sync Transfer Received",
  25: "LE CIS Established",
  26: "LE CIS Request",
  27: "LE Create BIG Complete",
  28: "LE Terminate BIG Complete",
  29: "LE BIG Sync Established",
  30: "LE BIG Sync Lost",
  31: "LE Request Peer SCA Complete",
  32: "LE Path Loss Threshold",
  33: "LE Transmit Power Reporting",
  34: "LE BIGInfo Advertising Report",
  35: "LE Subrate Change",
  36: "LE Periodic Advertising Sync Established v2",
  37: "LE Periodic Advertising Report v2",
  38: "LE Periodic Advertising Sync Transfer Received v2",
  39: "LE Periodic Advertising Subevent Data Request",
  40: "LE Periodic Advertising Response Report",
  41: "LE Enhanced Connection Complete v2"
};
var HCI_STATUS = {
  0: "Success",
  1: "Unknown HCI Command",
  2: "Unknown Connection Identifier",
  3: "Hardware Failure",
  4: "Page Timeout",
  5: "Authentication Failure",
  6: "PIN or Key Missing",
  7: "Memory Capacity Exceeded",
  8: "Connection Timeout",
  9: "Connection Limit Exceeded",
  10: "Synchronous Connection Limit Exceeded",
  11: "ACL Connection Already Exists",
  12: "Command Disallowed",
  13: "Connection Rejected due to Limited Resources",
  14: "Connection Rejected due to Security Reasons",
  15: "Connection Rejected due to Unacceptable BD_ADDR",
  16: "Connection Accept Timeout Exceeded",
  17: "Unsupported Feature or Parameter Value",
  18: "Invalid HCI Command Parameters",
  19: "Remote User Terminated Connection",
  20: "Remote Device Terminated Connection due to Low Resources",
  21: "Remote Device Terminated Connection due to Power Off",
  22: "Connection Terminated by Local Host",
  23: "Repeated Attempts",
  24: "Pairing Not Allowed",
  25: "Unknown LMP PDU",
  26: "Unsupported Remote Feature",
  27: "SCO Offset Rejected",
  28: "SCO Interval Rejected",
  29: "SCO Air Mode Rejected",
  30: "Invalid LMP Parameters",
  31: "Unspecified Error",
  32: "Unsupported LMP Parameter Value",
  33: "Role Change Not Allowed",
  34: "LMP Response Timeout",
  35: "LMP Error Transaction Collision",
  36: "LMP PDU Not Allowed",
  37: "Encryption Mode Not Acceptable",
  38: "Link Key Cannot Be Changed",
  39: "Requested QoS Not Supported",
  40: "Instant Passed",
  41: "Pairing with Unit Key Not Supported",
  42: "Different Transaction Collision",
  43: "Reserved",
  44: "QoS Unacceptable Parameter",
  45: "QoS Rejected",
  46: "Channel Classification Not Supported",
  47: "Insufficient Security",
  48: "Parameter Out Of Mandatory Range",
  49: "Reserved",
  50: "Role Switch Pending",
  51: "Reserved",
  52: "Reserved Slot Violation",
  53: "Role Switch Failed",
  54: "Extended Inquiry Response Too Large",
  55: "Secure Simple Pairing Not Supported By Host",
  56: "Host Busy - Pairing",
  57: "Connection Rejected due to No Suitable Channel Found",
  58: "Controller Busy",
  59: "Unacceptable Connection Parameters",
  60: "Advertising Timeout",
  61: "Connection Terminated due to MIC Failure",
  62: "Connection Failed to be Established",
  63: "MAC Connection Failed",
  64: "Coarse Clock Adjustment Rejected",
  65: "Type0 Submap Not Defined",
  66: "Unknown Advertising Identifier",
  67: "Limit Reached",
  68: "Operation Cancelled by Host",
  69: "Packet Too Long",
  70: "Too Late",
  71: "Too Early"
};
function getOgfName(ogf) {
  return OGF_NAMES[ogf] || `Vendor/Unknown (0x${ogf.toString(16).padStart(2, "0")})`;
}
function getCommandName(opcode) {
  return HCI_COMMANDS[opcode] || `Unknown Command (0x${opcode.toString(16).padStart(4, "0")})`;
}
function getEventName(code) {
  return HCI_EVENTS[code] || `Unknown Event (0x${code.toString(16).padStart(2, "0")})`;
}
function getStatusName(status) {
  return HCI_STATUS[status] || `Unknown (0x${status.toString(16).padStart(2, "0")})`;
}
function getLeMetaSubeventName(subevent) {
  return LE_META_SUBEVENTS[subevent] || `Unknown LE Meta (0x${subevent.toString(16).padStart(2, "0")})`;
}

// src/utils/protocol/bytes.ts
function u16le(data2, offset) {
  return data2[offset] | data2[offset + 1] << 8;
}
function u16be(data2, offset) {
  return data2[offset] << 8 | data2[offset + 1];
}
function hex8(value) {
  return `0x${value.toString(16).padStart(2, "0")}`;
}
function hex16(value) {
  return `0x${value.toString(16).padStart(4, "0")}`;
}
function bytesToHex(data2, maxBytes = data2.length) {
  const shown = data2.slice(0, maxBytes);
  const hex = Array.from(shown).map((b) => b.toString(16).padStart(2, "0")).join(" ");
  return data2.length > maxBytes ? `${hex} ... (${data2.length} B)` : hex;
}
function bytesToAscii(data2) {
  return Array.from(data2).map((b) => b >= 32 && b <= 126 ? String.fromCharCode(b) : ".").join("");
}
function printableText(data2) {
  return Array.from(data2).filter((b) => b === 13 || b === 10 || b >= 32 && b <= 126).map((b) => String.fromCharCode(b)).join("").trim();
}

// src/utils/protocol/profiles.ts
var L2CAP_PSM_INFO = {
  1: { psm: 1, protocol: "SDP", profile: "SDP", label: "SDP" },
  3: { psm: 3, protocol: "RFCOMM", profile: "RFCOMM Profiles", label: "RFCOMM" },
  5: { psm: 5, protocol: "Data", profile: "TCS BIN", label: "TCS BIN" },
  7: { psm: 7, protocol: "Data", profile: "TCS BIN Cordless", label: "TCS BIN Cordless" },
  17: { psm: 17, protocol: "Data", profile: "Object Push / FTP", label: "OBEX" },
  19: { psm: 19, protocol: "Data", profile: "BIP", label: "BIP" },
  21: { psm: 21, protocol: "HID", profile: "HID Control", label: "HID Control" },
  23: { psm: 23, protocol: "AVCTP", profile: "AVRCP / HID Interrupt", label: "AVCTP / HID Interrupt" },
  25: { psm: 25, protocol: "AVDTP", profile: "A2DP", label: "AVDTP" },
  27: { psm: 27, protocol: "AVCTP Browsing", profile: "AVRCP Browsing", label: "AVCTP Browsing" },
  29: { psm: 29, protocol: "Data", profile: "UDI C-Plane", label: "UDI C-Plane" },
  31: { psm: 31, protocol: "Data", profile: "UDI ME-Plane", label: "UDI ME-Plane" },
  257: { psm: 257, protocol: "SMP", profile: "SMP BR/EDR", label: "SMP BR/EDR" }
};
function psmInfo(psm) {
  return L2CAP_PSM_INFO[psm];
}
function psmName(psm) {
  return L2CAP_PSM_INFO[psm]?.label || "Unknown";
}

// src/utils/protocol/l2cap.ts
var L2CAP_CID_NAMES = {
  1: "L2CAP Signaling",
  2: "Connectionless",
  3: "AMP Manager",
  4: "ATT",
  5: "LE L2CAP Signaling",
  6: "Security Manager (SMP)"
};
var L2CAP_SIG = {
  1: "Command Reject",
  2: "Connection Request",
  3: "Connection Response",
  4: "Configure Request",
  5: "Configure Response",
  6: "Disconnection Request",
  7: "Disconnection Response",
  8: "Echo Request",
  9: "Echo Response",
  10: "Information Request",
  11: "Information Response",
  12: "Create Channel Request",
  13: "Create Channel Response",
  14: "Move Channel Request",
  15: "Move Channel Response",
  16: "Move Channel Confirmation Request",
  17: "Move Channel Confirmation Response"
};
var L2CAP_LE_SIG = {
  1: "Command Reject",
  18: "Connection Parameter Update Request",
  19: "Connection Parameter Update Response",
  20: "LE Credit Based Connection Request",
  21: "LE Credit Based Connection Response",
  22: "Flow Control Credit",
  23: "Credit Based Connection Request",
  24: "Credit Based Connection Response",
  25: "Credit Based Reconfigure Request",
  26: "Credit Based Reconfigure Response"
};
var L2CAP_CONN_RESULTS = {
  0: "Connection successful",
  1: "Connection pending",
  2: "PSM not supported",
  3: "Security block",
  4: "No resources available",
  6: "Invalid Source CID",
  7: "Source CID already allocated"
};
var L2CAP_CONFIG_RESULTS = {
  0: "Success",
  1: "Unacceptable parameters",
  2: "Rejected",
  3: "Unknown options",
  4: "Pending",
  5: "Flow spec rejected"
};
function getCidName(cid) {
  if (L2CAP_CID_NAMES[cid]) return L2CAP_CID_NAMES[cid];
  if (cid >= 64) return `Dynamically Allocated (0x${cid.toString(16).padStart(4, "0")})`;
  return `Reserved (0x${cid.toString(16).padStart(4, "0")})`;
}
function optionName(type) {
  const names = {
    1: "MTU",
    2: "Flush Timeout",
    3: "QoS",
    4: "Retransmission and Flow Control",
    5: "FCS",
    6: "Extended Flow Specification",
    7: "Extended Window Size"
  };
  return names[type] || `Unknown (${type})`;
}
function appendOptions(fields, payload, offset, limit) {
  let pos = offset;
  while (pos + 2 <= limit && pos + 2 <= payload.length) {
    const type = payload[pos] & 127;
    const hint = (payload[pos] & 128) !== 0;
    const len = payload[pos + 1];
    const end = Math.min(pos + 2 + len, payload.length, limit);
    let value = optionName(type);
    if (type === 1 && end - pos >= 4) {
      value += ` ${u16le(payload, pos + 2)}`;
    }
    if (hint) value += " (hint)";
    fields.push({ name: "Configuration Option", value, byteStart: pos, byteLength: end - pos });
    pos += 2 + len;
  }
}
function decodeL2capSignaling(payload, le = false) {
  if (payload.length < 4) return null;
  const code = payload[0];
  const id = payload[1];
  const len = payload[2] | payload[3] << 8;
  const name = (le ? L2CAP_LE_SIG : L2CAP_SIG)[code] || `Unknown (0x${code.toString(16).padStart(2, "0")})`;
  const paramEnd = Math.min(payload.length, 4 + len);
  const fields = [
    { name: "Command", value: name, byteStart: 0, byteLength: 1 },
    { name: "Identifier", value: String(id), byteStart: 1, byteLength: 1 },
    { name: "Command Length", value: String(len), byteStart: 2, byteLength: 2 }
  ];
  if (code === 2 && payload.length >= 8) {
    const psm = u16le(payload, 4);
    const scid = u16le(payload, 6);
    fields.push(
      { name: "PSM", value: `${hex16(psm)} (${psmName(psm)})`, byteStart: 4, byteLength: 2 },
      { name: "Source CID", value: hex16(scid), byteStart: 6, byteLength: 2 }
    );
  } else if (code === 3 && payload.length >= 10) {
    const dcid = u16le(payload, 4);
    const scid = u16le(payload, 6);
    const result = u16le(payload, 8);
    const status = payload.length >= 12 ? u16le(payload, 10) : 0;
    fields.push(
      { name: "Destination CID", value: hex16(dcid), byteStart: 4, byteLength: 2 },
      { name: "Source CID", value: hex16(scid), byteStart: 6, byteLength: 2 },
      { name: "Result", value: `${hex16(result)} (${L2CAP_CONN_RESULTS[result] || "Unknown"})`, byteStart: 8, byteLength: 2 },
      { name: "Status", value: hex16(status), byteStart: 10, byteLength: 2 }
    );
  } else if (code === 4 && payload.length >= 8) {
    const dcid = u16le(payload, 4);
    const flags = u16le(payload, 6);
    fields.push(
      { name: "Destination CID", value: hex16(dcid), byteStart: 4, byteLength: 2 },
      { name: "Flags", value: hex16(flags), byteStart: 6, byteLength: 2 }
    );
    appendOptions(fields, payload, 8, paramEnd);
  } else if (code === 5 && payload.length >= 10) {
    const scid = u16le(payload, 4);
    const flags = u16le(payload, 6);
    const result = u16le(payload, 8);
    fields.push(
      { name: "Source CID", value: hex16(scid), byteStart: 4, byteLength: 2 },
      { name: "Flags", value: hex16(flags), byteStart: 6, byteLength: 2 },
      { name: "Result", value: `${hex16(result)} (${L2CAP_CONFIG_RESULTS[result] || "Unknown"})`, byteStart: 8, byteLength: 2 }
    );
    appendOptions(fields, payload, 10, paramEnd);
  } else if ((code === 6 || code === 7) && payload.length >= 8) {
    fields.push(
      { name: "Destination CID", value: hex16(u16le(payload, 4)), byteStart: 4, byteLength: 2 },
      { name: "Source CID", value: hex16(u16le(payload, 6)), byteStart: 6, byteLength: 2 }
    );
  } else if (le && code === 18 && payload.length >= 12) {
    fields.push(
      { name: "Interval Min", value: String(u16le(payload, 4)), byteStart: 4, byteLength: 2 },
      { name: "Interval Max", value: String(u16le(payload, 6)), byteStart: 6, byteLength: 2 },
      { name: "Peripheral Latency", value: String(u16le(payload, 8)), byteStart: 8, byteLength: 2 },
      { name: "Timeout Multiplier", value: String(u16le(payload, 10)), byteStart: 10, byteLength: 2 }
    );
  } else if (le && code === 20 && payload.length >= 14) {
    const psm = u16le(payload, 4);
    fields.push(
      { name: "LE PSM", value: `${hex16(psm)} (${psmName(psm)})`, byteStart: 4, byteLength: 2 },
      { name: "Source CID", value: hex16(u16le(payload, 6)), byteStart: 6, byteLength: 2 },
      { name: "MTU", value: String(u16le(payload, 8)), byteStart: 8, byteLength: 2 },
      { name: "MPS", value: String(u16le(payload, 10)), byteStart: 10, byteLength: 2 },
      { name: "Initial Credits", value: String(u16le(payload, 12)), byteStart: 12, byteLength: 2 }
    );
  }
  return {
    name: le ? "LE L2CAP Signaling" : "L2CAP Signaling",
    tab: "L2CAP",
    color: "proto-l2cap",
    summary: name,
    fields,
    byteStart: 0,
    byteEnd: payload.length
  };
}
function decodeL2capHeader(payload) {
  if (payload.length < 4) return null;
  const pduLen = payload[0] | payload[1] << 8;
  const cid = payload[2] | payload[3] << 8;
  const inner = payload.slice(4);
  const cidName = getCidName(cid);
  const fields = [
    { name: "Length", value: String(pduLen), byteStart: 0, byteLength: 2 },
    { name: "Channel ID", value: `0x${cid.toString(16).padStart(4, "0")}`, byteStart: 2, byteLength: 2 },
    { name: "Channel", value: cidName }
  ];
  let signaling = null;
  if (cid === 1 || cid === 5) {
    signaling = decodeL2capSignaling(inner, cid === 5);
  }
  const layer = {
    name: "L2CAP",
    tab: "L2CAP",
    color: "proto-l2cap",
    summary: cidName,
    fields,
    children: signaling ? [signaling] : void 0
  };
  return { layer, inner, cid };
}

// src/utils/protocol/att.ts
var ATT_OPCODES = {
  1: "Error Response",
  2: "Exchange MTU Request",
  3: "Exchange MTU Response",
  4: "Find Information Request",
  5: "Find Information Response",
  6: "Find By Type Value Request",
  7: "Find By Type Value Response",
  8: "Read By Type Request",
  9: "Read By Type Response",
  10: "Read Request",
  11: "Read Response",
  12: "Read Blob Request",
  13: "Read Blob Response",
  14: "Read Multiple Request",
  15: "Read Multiple Response",
  16: "Read By Group Type Request",
  17: "Read By Group Type Response",
  18: "Write Request",
  19: "Write Response",
  22: "Prepare Write Request",
  23: "Prepare Write Response",
  24: "Execute Write Request",
  25: "Execute Write Response",
  27: "Handle Value Notification",
  29: "Handle Value Indication",
  30: "Handle Value Confirmation",
  82: "Write Command",
  208: "Signed Write Command",
  210: "Read Multiple Variable Length Request",
  211: "Read Multiple Variable Length Response"
};
var ATT_ERROR_NAMES = {
  1: "Invalid Handle",
  2: "Read Not Permitted",
  3: "Write Not Permitted",
  4: "Invalid PDU",
  5: "Insufficient Authentication",
  6: "Request Not Supported",
  7: "Invalid Offset",
  8: "Insufficient Authorization",
  9: "Prepare Queue Full",
  10: "Attribute Not Found",
  11: "Attribute Not Long",
  12: "Insufficient Encryption Key Size",
  13: "Invalid Attribute Value Length",
  14: "Unlikely Error",
  15: "Insufficient Encryption",
  16: "Unsupported Group Type",
  17: "Insufficient Resources",
  128: "Application Error",
  129: "Common Profile and Service Error"
};
function tryDecodeAtt(payload, cid) {
  if (cid !== 4 && cid < 64) return null;
  if (payload.length < 1) return null;
  const opcode = payload[0];
  const opName = ATT_OPCODES[opcode];
  if (!opName && cid !== 4) return null;
  const fields = [
    {
      name: "Opcode",
      value: `0x${opcode.toString(16).padStart(2, "0")} (${opName || "Unknown"})`,
      byteStart: 0,
      byteLength: 1
    }
  ];
  if (payload.length >= 3 && opcode !== 1) {
    const handle = u16le(payload, 1);
    fields.push({
      name: "Attribute Handle",
      value: hex16(handle),
      byteStart: 1,
      byteLength: 2
    });
  }
  if (opcode === 1 && payload.length >= 5) {
    const err = payload[1];
    const h = u16le(payload, 3);
    fields.push(
      { name: "Error Code", value: `${hex8(err)} (${ATT_ERROR_NAMES[err] || "Unknown"})`, byteStart: 1, byteLength: 1 },
      { name: "Handle", value: hex16(h), byteStart: 3, byteLength: 2 }
    );
  } else if (opcode === 2 && payload.length >= 3) {
    fields.push({ name: "Client RX MTU", value: String(u16le(payload, 1)), byteStart: 1, byteLength: 2 });
  } else if (opcode === 3 && payload.length >= 3) {
    fields.push({ name: "Server RX MTU", value: String(u16le(payload, 1)), byteStart: 1, byteLength: 2 });
  } else if ((opcode === 4 || opcode === 5) && payload.length >= 5) {
    fields.push({
      name: "Format",
      value: `${hex8(payload[3])} ${hex8(payload[4])}`,
      byteStart: 3,
      byteLength: 2
    });
  } else if (opcode === 6 && payload.length >= 7) {
    fields.push(
      { name: "Attribute", value: bytesToHex(payload.slice(3), 32), byteStart: 3, byteLength: payload.length - 3 }
    );
  } else if (opcode === 8 || opcode === 16) {
    if (payload.length >= 5) {
      fields.push({
        name: "Attribute Group Type",
        value: hex16(u16le(payload, 1)),
        byteStart: 1,
        byteLength: 2
      });
    }
  } else if (opcode === 18 || opcode === 82 || opcode === 208) {
    if (payload.length >= 4) {
      fields.push({
        name: "Value",
        value: bytesToHex(payload.slice(3), 32),
        byteStart: 3,
        byteLength: payload.length - 3
      });
    }
  } else if (opcode === 24 && payload.length >= 3) {
    fields.push({ name: "Execute Flags", value: hex8(payload[1]), byteStart: 1, byteLength: 1 });
  }
  return {
    name: "ATT",
    tab: "ATT",
    color: "proto-att",
    summary: opName || `Opcode 0x${opcode.toString(16)}`,
    fields
  };
}

// src/utils/protocol/sdp.ts
var SDP_PDU = {
  1: "Error Response",
  2: "Service Search Request",
  3: "Service Search Response",
  4: "Service Attribute Request",
  5: "Service Attribute Response",
  6: "Service Search Attribute Request",
  7: "Service Search Attribute Response"
};
var SDP_SHORT = {
  1: "Error Response",
  2: "Search Request",
  3: "Search Response",
  4: "Attribute Request",
  5: "Attribute Response",
  6: "Search Attribute Request",
  7: "Search Attribute Response"
};
function isSdpPduId(pduId) {
  return pduId >= 1 && pduId <= 7;
}
function looksLikeSdpPdu(payload) {
  if (payload.length < 5) return false;
  const pduId = payload[0];
  if (!isSdpPduId(pduId)) return false;
  const paramLen = payload[3] << 8 | payload[4];
  if (paramLen > 4096) return false;
  return payload.length >= 5 + paramLen;
}
function tryDecodeSdp(payload) {
  if (!looksLikeSdpPdu(payload)) return null;
  const pduId = payload[0];
  const tid = u16be(payload, 1);
  const paramLen = u16be(payload, 3);
  const pduName = SDP_PDU[pduId];
  const shortName = SDP_SHORT[pduId] || pduName;
  const fields = [
    { name: "PDU", value: pduName, byteStart: 0, byteLength: 1 },
    { name: "Transaction ID", value: hex16(tid), byteStart: 1, byteLength: 2 },
    { name: "Parameter Length", value: String(paramLen), byteStart: 3, byteLength: 2 }
  ];
  if (pduId === 2 && payload.length >= 10) {
    const svcLen = u16be(payload, 5);
    fields.push({ name: "Service Search Pattern Length", value: String(svcLen), byteStart: 4, byteLength: 2 });
  } else if ((pduId === 3 || pduId === 5 || pduId === 7) && payload.length >= 7) {
    const count = u16be(payload, 5);
    fields.push({ name: "Response Byte Count", value: String(count), byteStart: 5, byteLength: 2 });
  } else if (pduId === 4 && payload.length >= 11) {
    fields.push({ name: "Service Record Handle", value: hex16(u16be(payload, 5)), byteStart: 5, byteLength: 4 });
    fields.push({ name: "Maximum Attribute Byte Count", value: String(u16be(payload, 9)), byteStart: 9, byteLength: 2 });
  } else if (pduId === 6 && payload.length >= 9) {
    fields.push({ name: "Maximum Attribute Byte Count", value: String(u16be(payload, 5)), byteStart: 5, byteLength: 2 });
  }
  if (payload.length > 5) {
    const body = payload.slice(5);
    const text = printableText(body);
    if (text.length > 0) {
      fields.push({ name: "Printable Body", value: text.slice(0, 64), byteStart: 5, byteLength: body.length });
    } else {
      fields.push({ name: "Payload", value: bytesToHex(body, 32), byteStart: 5, byteLength: body.length });
    }
  }
  return {
    name: "SDP",
    tab: "SDP",
    color: "proto-sdp",
    summary: shortName,
    fields
  };
}

// src/utils/protocol/rfcomm.ts
var RFCOMM_FRAMES = {
  47: "UIH (UIH Frame)",
  239: "UIH (UIH Frame)",
  3: "DISC",
  67: "DM",
  15: "UA",
  1: "SABM"
};
var RFCOMM_MCC = {
  8: "PN (DLC Parameter Negotiation)",
  32: "RPN (Remote Port Negotiation)",
  40: "RLS (Remote Line Status)",
  56: "MSC (Modem Status Command)",
  4: "TEST",
  12: "FCON",
  20: "FCOFF",
  36: "NSC"
};
function serviceFromChannel(serverChannel) {
  if (serverChannel === 1) return "SDP";
  if (serverChannel >= 1 && serverChannel <= 30) return "RFCOMM DLC";
  return "";
}
function inferHandsFreeProfile(inner, serverChannel) {
  const text = printableText(inner).toUpperCase();
  if (text.includes("AT+BRSF") || text.includes("AT+CIND") || text.includes("AT+CMER") || text.includes("AT+CHLD") || text.includes("AT+BAC") || text.includes("AT+VGS") || text.includes("AT+VGM") || text.includes("AT+CLCC") || text.includes("AT+XAPL") || text.includes("+BRSF") || text.includes("+CIND") || text.includes("+CIEV") || text.includes("+CLCC")) {
    return "Hands-Free (HFP)";
  }
  if (text.includes("AT+CKPD")) return "Headset (HSP)";
  if (serverChannel >= 7 && serverChannel <= 30 && text.startsWith("AT")) return "Serial Port Profile";
  return "";
}
function tryDecodeRfcomm(payload) {
  if (payload.length < 3) return null;
  if (looksLikeSdpPdu(payload)) return null;
  const address = payload[0];
  if ((address & 1) !== 1) return null;
  const control = payload[1];
  const dlci = address >> 2 & 63;
  const cr = address >> 1 & 1;
  const frameType = control & 239;
  const frameName = RFCOMM_FRAMES[frameType] || `0x${frameType.toString(16)}`;
  let len = payload[2];
  let hdrLen = 3;
  if ((len & 1) === 0 && payload.length >= 4) {
    len = len >> 1 & 127 | (payload[3] & 127) << 7;
    hdrLen = 4;
  } else {
    len = len >> 1 & 127;
  }
  const serverChannel = dlci >> 1;
  const service = serviceFromChannel(serverChannel);
  const fields = [
    { name: "DLCI", value: `0x${dlci.toString(16).padStart(2, "0")}` },
    { name: "Server Channel", value: String(serverChannel) },
    { name: "C/R", value: cr ? "Command" : "Response" },
    { name: "Frame Type", value: frameName },
    { name: "Information Length", value: String(len) }
  ];
  const innerStart = hdrLen;
  const inner = payload.slice(innerStart, innerStart + len);
  const children = [];
  const inferredProfile = inferHandsFreeProfile(inner, serverChannel);
  if ((frameType === 47 || frameType === 239) && inner.length >= 1) {
    const payloadFields = [];
    let payloadSummary = `${inner.length} bytes`;
    if (dlci === 0 && inner.length >= 2) {
      const mccType = inner[0] & 252;
      const mccLen = inner[1] >> 1 & 127;
      payloadSummary = RFCOMM_MCC[mccType] || "Multiplexer Control";
      payloadFields.push(
        {
          name: "Multiplexer Command",
          value: RFCOMM_MCC[mccType] || `0x${mccType.toString(16)}`,
          byteStart: 0,
          byteLength: 1
        },
        { name: "MCC Length", value: String(mccLen), byteStart: 1, byteLength: 1 }
      );
      if (inner.length > 2) {
        payloadFields.push({
          name: "MCC Payload",
          value: bytesToHex(inner.slice(2), 32),
          byteStart: 2,
          byteLength: inner.length - 2
        });
      }
    } else {
      const text = printableText(inner);
      if (text.startsWith("AT")) {
        payloadSummary = "AT Command";
        payloadFields.push({ name: "AT Command", value: text, byteStart: 0, byteLength: inner.length });
      } else if (/^\+|^OK|^ERROR|^RING/.test(text)) {
        payloadSummary = "AT Response";
        payloadFields.push({ name: "AT Response", value: text, byteStart: 0, byteLength: inner.length });
      } else {
        payloadFields.push({
          name: "Data",
          value: inner.length <= 24 ? bytesToHex(inner) : `${inner.length} bytes`,
          byteStart: 0,
          byteLength: inner.length
        });
      }
    }
    children.push({
      name: "RFCOMM Payload",
      tab: "RFCOMM",
      color: "proto-rfcomm",
      summary: payloadSummary,
      fields: payloadFields
    });
  }
  return {
    name: "RFCOMM",
    tab: "RFCOMM",
    color: "proto-rfcomm",
    summary: inferredProfile ? `CH ${serverChannel} - ${inferredProfile} - ${frameName}` : service ? `CH ${serverChannel} - ${service} - ${frameName}` : `CH ${serverChannel} ${frameName}`,
    fields,
    children: children.length ? children : void 0
  };
}

// src/utils/protocol/avrcp.ts
var AVC_OPCODE = {
  0: "Vendor Dependent",
  48: "Unit Info",
  49: "Subunit Info",
  124: "Pass Through"
};
var AVRCP_METADATA_PDU = {
  16: "Get Capabilities",
  17: "List Player Application Setting Attributes",
  18: "List Player Application Setting Values",
  19: "Get Current Player Application Setting Value",
  20: "Set Player Application Setting Value",
  21: "Get Player Application Setting Attribute Text",
  22: "Get Player Application Setting Value Text",
  23: "Inform Displayable Character Set",
  24: "Inform Battery Status Of CT",
  32: "Get Element Attributes",
  48: "Get Play Status",
  49: "Register Notification",
  64: "Request Continuing Response",
  65: "Abort Continuing Response",
  80: "Set Absolute Volume",
  96: "Set Addressed Player",
  112: "Set Browsed Player",
  113: "Get Folder Items",
  114: "Change Path",
  115: "Get Item Attributes",
  116: "Play Item",
  117: "Search",
  118: "Add To Now Playing",
  119: "General Reject"
};
var PASS_THROUGH_OPS = {
  64: "Select",
  65: "Up",
  66: "Down",
  67: "Left",
  68: "Play",
  69: "Stop",
  70: "Pause",
  71: "Volume Up",
  72: "Volume Down",
  75: "Forward",
  76: "Backward",
  77: "Fast Forward",
  78: "Rewind",
  79: "Root Menu"
};
var CTYPE = {
  0: "Control",
  1: "Status",
  2: "Specific Inquiry",
  3: "Notify",
  4: "General Inquiry",
  8: "Not Implemented",
  9: "Accepted",
  10: "Rejected",
  11: "In Transition",
  12: "Implemented/Stable",
  13: "Changed",
  15: "Interim"
};
var PACKET_TYPE = {
  0: "Single",
  1: "Start",
  2: "Continue",
  3: "End"
};
function companyIdText(payload, offset) {
  const id = payload[offset] << 16 | payload[offset + 1] << 8 | payload[offset + 2];
  return `0x${id.toString(16).padStart(6, "0")}`;
}
function tryDecodeAvrcp(payload) {
  if (payload.length < 3) return null;
  const ctype = payload[0] & 15;
  const subunitType = payload[1] >> 3 & 31;
  const subunitId = payload[1] & 7;
  const opcode = payload[2];
  const opcodeName = AVC_OPCODE[opcode];
  if (!opcodeName) return null;
  const fields = [
    { name: "CType / Response", value: `${hex8(ctype)} (${CTYPE[ctype] || "Unknown"})`, byteStart: 0, byteLength: 1 },
    { name: "Subunit Type", value: hex8(subunitType), byteStart: 1, byteLength: 1 },
    { name: "Subunit ID", value: String(subunitId), byteStart: 1, byteLength: 1 },
    { name: "AV/C Opcode", value: `${hex8(opcode)} (${opcodeName})`, byteStart: 2, byteLength: 1 }
  ];
  let summary = opcodeName;
  if (opcode === 124 && payload.length >= 5) {
    const operation = payload[3] & 127;
    const state = (payload[3] & 128) !== 0 ? "Released" : "Pressed";
    summary = `Pass Through ${PASS_THROUGH_OPS[operation] || hex8(operation)} ${state}`;
    fields.push(
      {
        name: "Operation ID",
        value: `${hex8(operation)} (${PASS_THROUGH_OPS[operation] || "Unknown"})`,
        byteStart: 3,
        byteLength: 1
      },
      { name: "Button State", value: state, byteStart: 3, byteLength: 1 },
      { name: "Operation Data Length", value: String(payload[4]), byteStart: 4, byteLength: 1 }
    );
  } else if (opcode === 0 && payload.length >= 10) {
    const pduId = payload[6];
    const metaName = AVRCP_METADATA_PDU[pduId] || "Unknown Metadata PDU";
    const paramLen = payload[8] << 8 | payload[9];
    summary = metaName;
    fields.push(
      { name: "Company ID", value: companyIdText(payload, 3), byteStart: 3, byteLength: 3 },
      { name: "PDU ID", value: `${hex8(pduId)} (${metaName})`, byteStart: 6, byteLength: 1 },
      {
        name: "Packet Type",
        value: `${hex8(payload[7])} (${PACKET_TYPE[payload[7]] || "Unknown"})`,
        byteStart: 7,
        byteLength: 1
      }
    );
    if (payload.length >= 10) {
      fields.push({ name: "Parameter Length", value: String(paramLen), byteStart: 8, byteLength: 2 });
    }
    if (payload.length > 10) {
      fields.push({
        name: "Parameters",
        value: bytesToHex(payload.slice(10), 32),
        byteStart: 10,
        byteLength: payload.length - 10
      });
    }
  } else if (payload.length > 3) {
    fields.push({
      name: "Operands",
      value: bytesToHex(payload.slice(3), 32),
      byteStart: 3,
      byteLength: payload.length - 3
    });
  }
  return {
    name: "AVRCP",
    tab: "AVRCP",
    color: "proto-avrcp",
    summary,
    fields
  };
}

// src/utils/protocol/avctp.ts
var AVCTP_PKT = {
  0: "Command",
  1: "Response",
  2: "Reject",
  3: "Not Understood"
};
var BT_PROFILES = {
  4360: "HID",
  4362: "A2DP Source",
  4363: "A2DP Sink",
  4364: "AVRCP Target",
  4366: "AVRCP Controller",
  4370: "HSP HS",
  4383: "HFP AG",
  4400: "PBAP PSE",
  4608: "PnP Information"
};
function tryDecodeAvctp(payload, browsing = false) {
  if (payload.length < 3) return null;
  const hdr = payload[0];
  const pktType = hdr >> 2 & 3;
  const cr = hdr >> 1 & 1;
  const ipid = hdr & 1;
  const label = hdr >> 4 & 15;
  const pktName = AVCTP_PKT[pktType];
  if (pktName === void 0) return null;
  const pid = payload[1] << 8 | payload[2];
  const profileName = BT_PROFILES[pid] || "";
  const isAvrcp = pid === 4364 || pid === 4366;
  const fields = [
    { name: "Transaction Label", value: String(label) },
    { name: "Packet Type", value: pktName },
    { name: "C/R", value: cr ? "Response" : "Command" },
    { name: "IPID", value: ipid ? "Invalid PID" : "Valid" },
    { name: "Profile ID", value: hex16(pid) }
  ];
  if (profileName) fields.push({ name: "Profile", value: profileName });
  const children = [];
  if (payload.length > 3) {
    const avcPayload = payload.slice(3);
    const avrcp = isAvrcp ? tryDecodeAvrcp(avcPayload) : null;
    if (avrcp) {
      if (browsing) {
        avrcp.name = "AVRCP Browsing";
        avrcp.tab = "AVRCP Browsing";
      }
      children.push(avrcp);
    } else {
      children.push({
        name: isAvrcp ? browsing ? "AVRCP Browsing" : "AVRCP" : "AVCTP Payload",
        tab: isAvrcp ? browsing ? "AVRCP Browsing" : "AVRCP" : "AVCTP",
        color: isAvrcp ? "proto-avrcp" : "proto-avctp",
        summary: `${avcPayload.length} bytes`,
        fields: [
          {
            name: "PDU",
            value: avcPayload.length > 0 ? hex8(avcPayload[0]) : ""
          }
        ]
      });
    }
  }
  return {
    name: browsing ? "AVCTP Browsing" : "AVCTP",
    tab: browsing ? "AVRCP Browsing" : "AVCTP",
    color: "proto-avctp",
    summary: `${pktName} - ${profileName || `PID ${hex16(pid)}`}`,
    fields,
    children: children.length ? children : void 0
  };
}

// src/utils/protocol/avdtp.ts
var AVDTP_SIGNAL = {
  1: "Discover",
  2: "Get Capabilities",
  3: "Set Configuration",
  4: "Get Configuration",
  5: "Reconfigure",
  6: "Open",
  7: "Start",
  8: "Close",
  9: "Suspend",
  10: "Abort",
  11: "Security Control",
  12: "Get All Capabilities",
  13: "Delay Report"
};
var AVDTP_MSG_TYPE = {
  0: "Command",
  1: "General Reject",
  2: "Response Accept",
  3: "Response Reject"
};
function signalingHeader(payload) {
  if (payload.length < 2) return null;
  const b0 = payload[0];
  const transLabel = b0 >> 4 & 15;
  const pktType = b0 >> 2 & 3;
  const msgType = b0 & 3;
  const signalId = payload[1] & 63;
  const sigName = AVDTP_SIGNAL[signalId];
  if (!sigName || msgType > 3) return null;
  return { transLabel, pktType, msgType, signalId, sigName };
}
function looksLikeRtp(payload) {
  return payload.length >= 12 && payload[0] >> 6 === 2;
}
function acpSeid(payload, signalId, msgType) {
  if (payload.length < 3) return "";
  if (signalId === 1) {
    return msgType === 2 ? String(payload[2] >> 2) : "";
  }
  if ([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].includes(signalId)) {
    return msgType === 0 ? String(payload[2] >> 2) : "";
  }
  return "";
}
function tryDecodeAvdtp(payload) {
  const header = signalingHeader(payload);
  if (!header) {
    if (looksLikeRtp(payload)) {
      return {
        name: "AVDTP Media",
        tab: "AVDTP Media",
        color: "proto-avdtp",
        summary: `RTP media ${payload.length} bytes`,
        fields: [
          { name: "Media Payload", value: bytesToHex(payload, 32), byteStart: 0, byteLength: payload.length }
        ]
      };
    }
    return null;
  }
  const { transLabel, pktType, msgType, signalId, sigName } = header;
  const pktNames = ["Single", "Start", "Continue", "End"];
  const fields = [
    { name: "Transaction Label", value: String(transLabel), byteStart: 0, byteLength: 1 },
    { name: "Packet Type", value: pktNames[pktType] || String(pktType), byteStart: 0, byteLength: 1 },
    { name: "Message Type", value: AVDTP_MSG_TYPE[msgType] || String(msgType), byteStart: 0, byteLength: 1 },
    { name: "Signal Identifier", value: sigName || hex8(signalId), byteStart: 1, byteLength: 1 }
  ];
  const seid = acpSeid(payload, signalId, msgType);
  if (seid) {
    fields.push({ name: "ACP SEID", value: seid, byteStart: 2, byteLength: 1 });
  }
  if (signalId === 1 && msgType === 2 && payload.length >= 3) {
    fields.push({ name: "SEID In Use", value: payload[2] & 2 ? "Yes" : "No", byteStart: 2, byteLength: 1 });
  } else if ((signalId === 2 || signalId === 12) && msgType === 2 && payload.length >= 4) {
    fields.push({ name: "Service Category", value: hex8(payload[2]), byteStart: 2, byteLength: 1 });
  } else if (signalId === 3 && msgType === 0 && payload.length >= 4) {
    fields.push({ name: "INT SEID", value: String(payload[3] >> 2), byteStart: 3, byteLength: 1 });
  }
  const signaling = {
    name: "AVDTP Signaling",
    tab: "AVDTP Signaling",
    color: "proto-avdtp",
    summary: sigName,
    fields
  };
  return {
    name: "AVDTP",
    tab: "AVDTP",
    color: "proto-avdtp",
    summary: sigName || "AVDTP Signaling",
    fields,
    children: [signaling]
  };
}

// src/utils/protocol/smp.ts
var SMP_OPCODES = {
  1: "Pairing Request",
  2: "Pairing Response",
  3: "Pairing Confirm",
  4: "Pairing Random",
  5: "Pairing Failed",
  6: "Encryption Information",
  7: "Master Identification",
  8: "Identity Information",
  9: "Identity Address Information",
  10: "Signing Information",
  11: "Security Request",
  12: "Pairing Public Key",
  13: "Pairing DHKey Check",
  14: "Keypress Notification"
};
var IO_CAPABILITIES = {
  0: "DisplayOnly",
  1: "DisplayYesNo",
  2: "KeyboardOnly",
  3: "NoInputNoOutput",
  4: "KeyboardDisplay"
};
var OOB_FLAGS = {
  0: "OOB authentication data not present",
  1: "OOB authentication data present"
};
var PAIRING_FAILED_REASONS = {
  1: "Passkey Entry Failed",
  2: "OOB Not Available",
  3: "Authentication Requirements",
  4: "Confirm Value Failed",
  5: "Pairing Not Supported",
  6: "Encryption Key Size",
  7: "Command Not Supported",
  8: "Unspecified Reason",
  9: "Repeated Attempts",
  10: "Invalid Parameters",
  11: "DHKey Check Failed",
  12: "Numeric Comparison Failed",
  13: "BR/EDR Pairing In Progress",
  14: "Cross-transport Key Derivation Not Allowed"
};
function authReqText(value) {
  const bits = [];
  if (value & 1) bits.push("Bonding");
  if (value & 4) bits.push("MITM");
  if (value & 8) bits.push("Secure Connections");
  if (value & 16) bits.push("Keypress");
  if (value & 32) bits.push("CT2");
  return bits.length ? bits.join(", ") : "No bonding / unauthenticated";
}
function keyDistText(value) {
  const bits = [];
  if (value & 1) bits.push("LTK");
  if (value & 2) bits.push("IRK");
  if (value & 4) bits.push("CSRK");
  if (value & 8) bits.push("Link Key");
  return bits.length ? bits.join(", ") : "None";
}
function addPairingFields(fields, payload) {
  if (payload.length < 7) return;
  fields.push(
    {
      name: "IO Capability",
      value: `${hex8(payload[1])} (${IO_CAPABILITIES[payload[1]] || "Unknown"})`,
      byteStart: 1,
      byteLength: 1
    },
    {
      name: "OOB Data Flag",
      value: `${hex8(payload[2])} (${OOB_FLAGS[payload[2]] || "Unknown"})`,
      byteStart: 2,
      byteLength: 1
    },
    {
      name: "Authentication Requirements",
      value: `${hex8(payload[3])} (${authReqText(payload[3])})`,
      byteStart: 3,
      byteLength: 1
    },
    { name: "Maximum Encryption Key Size", value: String(payload[4]), byteStart: 4, byteLength: 1 },
    {
      name: "Initiator Key Distribution",
      value: `${hex8(payload[5])} (${keyDistText(payload[5])})`,
      byteStart: 5,
      byteLength: 1
    },
    {
      name: "Responder Key Distribution",
      value: `${hex8(payload[6])} (${keyDistText(payload[6])})`,
      byteStart: 6,
      byteLength: 1
    }
  );
}
function tryDecodeSmp(payload) {
  if (payload.length < 1) return null;
  const opcode = payload[0];
  const opName = SMP_OPCODES[opcode];
  if (!opName) return null;
  const fields = [
    { name: "Opcode", value: `${hex8(opcode)} (${opName})`, byteStart: 0, byteLength: 1 }
  ];
  if (opcode === 1 || opcode === 2) {
    addPairingFields(fields, payload);
  } else if (opcode === 5 && payload.length >= 2) {
    fields.push({
      name: "Reason",
      value: `${hex8(payload[1])} (${PAIRING_FAILED_REASONS[payload[1]] || "Unknown"})`,
      byteStart: 1,
      byteLength: 1
    });
  } else if (opcode === 7 && payload.length >= 11) {
    fields.push(
      { name: "EDIV", value: hex16(u16le(payload, 1)), byteStart: 1, byteLength: 2 },
      { name: "Random Number", value: bytesToHex(payload.slice(3, 11)), byteStart: 3, byteLength: 8 }
    );
  } else if (opcode === 9 && payload.length >= 8) {
    fields.push(
      { name: "Address Type", value: hex8(payload[1]), byteStart: 1, byteLength: 1 },
      { name: "BD_ADDR", value: bytesToHex(payload.slice(2, 8)), byteStart: 2, byteLength: 6 }
    );
  } else if (payload.length > 1) {
    fields.push({
      name: "Payload",
      value: bytesToHex(payload.slice(1), 32),
      byteStart: 1,
      byteLength: payload.length - 1
    });
  }
  return {
    name: "SMP",
    tab: "SMP",
    color: "proto-smp",
    summary: opName,
    fields
  };
}

// src/utils/protocol/hid.ts
var HID_HANDSHAKE = {
  0: "Successful",
  1: "Not Ready",
  2: "Err Invalid Report ID",
  3: "Err Unsupported Request",
  4: "Err Invalid Parameter",
  14: "Err Unknown",
  15: "Err Fatal"
};
var HID_MESSAGE_TYPES = {
  0: "Handshake",
  1: "HID Control",
  4: "Get Report",
  5: "Set Report",
  6: "Get Protocol",
  7: "Set Protocol",
  8: "Get Idle",
  9: "Set Idle",
  10: "Data",
  11: "Datc"
};
var HID_DATA_TYPES = {
  0: "Other",
  1: "Input",
  2: "Output",
  3: "Feature"
};
function tryDecodeHid(payload) {
  if (payload.length < 1) return null;
  const header = payload[0];
  const msgType = header >> 4 & 15;
  const param = header & 15;
  const msgName = HID_MESSAGE_TYPES[msgType];
  if (!msgName) return null;
  const fields = [
    { name: "Header", value: hex8(header), byteStart: 0, byteLength: 1 },
    { name: "Message Type", value: `${hex8(msgType)} (${msgName})`, byteStart: 0, byteLength: 1 }
  ];
  let summary = msgName;
  if (msgType === 0) {
    summary = `Handshake ${HID_HANDSHAKE[param] || hex8(param)}`;
    fields.push({ name: "Handshake Result", value: HID_HANDSHAKE[param] || hex8(param), byteStart: 0, byteLength: 1 });
  } else if (msgType === 10 || msgType === 11) {
    summary = `${msgName} ${HID_DATA_TYPES[param] || hex8(param)}`;
    fields.push({ name: "Report Type", value: HID_DATA_TYPES[param] || hex8(param), byteStart: 0, byteLength: 1 });
  } else {
    fields.push({ name: "Parameter", value: hex8(param), byteStart: 0, byteLength: 1 });
  }
  if (payload.length > 1) {
    fields.push({
      name: "Payload",
      value: bytesToHex(payload.slice(1), 32),
      byteStart: 1,
      byteLength: payload.length - 1
    });
  }
  return {
    name: "HID",
    tab: "HID",
    color: "proto-hid",
    summary,
    fields
  };
}

// src/utils/protocol/decodeStack.ts
function applyLayerRange(layer, absStart, payloadLen) {
  layer.byteStart = absStart;
  layer.byteEnd = absStart + payloadLen;
  if (layer.children) {
    for (const child of layer.children) {
      const rel = child.byteStart ?? 0;
      const relEnd = child.byteEnd ?? payloadLen;
      child.byteStart = absStart + rel;
      child.byteEnd = absStart + relEnd;
    }
  }
}
function wrapLayer(layer, absStart, payloadLen) {
  if (!layer) return [];
  applyLayerRange(layer, absStart, payloadLen);
  return [layer];
}
function decodeByHint(payload, cid, hint) {
  const proto = hint?.protocol || "";
  const profile = hint?.profile || "";
  if (proto === "SDP" || profile === "SDP") return tryDecodeSdp(payload);
  if (proto === "RFCOMM") return tryDecodeRfcomm(payload);
  if (proto === "AVCTP" || proto === "AVCTP Browsing" || profile.includes("AVRCP")) {
    return tryDecodeAvctp(payload, proto === "AVCTP Browsing" || profile.includes("Browsing"));
  }
  if (proto === "AVDTP" || profile.includes("A2DP")) return tryDecodeAvdtp(payload);
  if (proto === "ATT" || proto === "EATT" || profile.includes("GATT")) return tryDecodeAtt(payload, cid);
  if (proto === "SMP" || profile.includes("SMP") || profile.includes("Security")) return tryDecodeSmp(payload);
  if (proto === "HID" || profile.includes("HID")) return tryDecodeHid(payload);
  return null;
}
function fallbackLayerForHint(payload, hint) {
  if (!hint?.protocol && !hint?.profile) return null;
  const protocol = hint.protocol || hint.profile || "L2CAP Payload";
  const profile = hint.profile || "";
  let name = protocol;
  let tab = protocol;
  if (protocol === "AVDTP" || profile.includes("A2DP")) {
    name = "AVDTP Media";
    tab = "AVDTP Media";
  } else if (protocol === "AVCTP Browsing" || profile.includes("Browsing")) {
    name = "AVCTP Browsing";
    tab = "AVRCP Browsing";
  } else if (protocol === "AVCTP" || profile.includes("AVRCP")) {
    name = "AVCTP Payload";
    tab = "AVCTP";
  } else if (protocol === "SDP") {
    name = "SDP Payload";
    tab = "SDP";
  } else if (protocol === "RFCOMM") {
    name = "RFCOMM Payload";
    tab = "RFCOMM";
  }
  return {
    name,
    tab,
    color: tab === "SDP" ? "proto-sdp" : tab.startsWith("AVDTP") ? "proto-avdtp" : tab.startsWith("AVCTP") || tab === "AVRCP Browsing" ? "proto-avctp" : "text-gray-500",
    summary: `${payload.length} bytes${payload.length ? " (payload/fragment)" : ""}`,
    fields: [
      {
        name: "Payload",
        value: bytesToHex(payload, 32),
        byteStart: 0,
        byteLength: payload.length
      }
    ]
  };
}
function decodeFixedChannel(payload, cid) {
  if (cid === 4 || cid === 31 || cid === 39) return tryDecodeAtt(payload, cid);
  if (cid === 6) return tryDecodeSmp(payload);
  if (cid === 17 || cid === 19 || cid === 21) return tryDecodeHid(payload);
  if (cid === 23) return tryDecodeAvctp(payload);
  if (cid === 25) return tryDecodeAvdtp(payload);
  if (cid === 27) return tryDecodeAvctp(payload, true);
  return null;
}
function decodeUpperLayer(payload, cid, absStart, options = {}) {
  if (cid === 1 || cid === 5) return [];
  const hint = options.channelInfoByCid?.get(cid);
  const hinted = decodeByHint(payload, cid, hint);
  if (hinted) return wrapLayer(hinted, absStart, payload.length);
  if (hint?.protocol || hint?.profile) {
    return wrapLayer(fallbackLayerForHint(payload, hint), absStart, payload.length);
  }
  if (options.sdpChannelCids?.has(cid)) {
    const sdp = tryDecodeSdp(payload);
    if (sdp) return wrapLayer(sdp, absStart, payload.length);
  }
  const fixed = decodeFixedChannel(payload, cid);
  if (fixed) return wrapLayer(fixed, absStart, payload.length);
  const attempts = [
    () => tryDecodeSdp(payload),
    () => tryDecodeAvctp(payload),
    () => tryDecodeAvdtp(payload),
    () => tryDecodeRfcomm(payload),
    () => tryDecodeAtt(payload, cid),
    () => tryDecodeSmp(payload),
    () => tryDecodeHid(payload)
  ];
  for (const attempt of attempts) {
    const layer = attempt();
    if (layer) return wrapLayer(layer, absStart, payload.length);
  }
  if (payload.length > 0) {
    const rawLayer = {
      name: "L2CAP Payload",
      tab: "Data",
      color: "text-gray-500",
      summary: `${payload.length} bytes`,
      fields: [
        {
          name: "Hex",
          value: bytesToHex(payload, 32),
          byteStart: 0,
          byteLength: payload.length
        }
      ]
    };
    return wrapLayer(rawLayer, absStart, payload.length);
  }
  return [];
}
function profileFromLayer(layer, hint) {
  if (!layer) return hint?.profile || "";
  if (hint?.profile && hint.profile !== "RFCOMM Profiles") return hint.profile;
  if (layer.name === "ATT") return "GATT";
  if (layer.name === "SMP") return "Bluetooth Security";
  if (layer.name === "SDP") return "SDP";
  if (layer.name === "HID") return "HID";
  if (layer.name === "AVDTP" || layer.name === "AVDTP Media") return "A2DP";
  if (layer.name === "AVCTP Browsing" || layer.tab === "AVRCP Browsing") return "AVRCP Browsing";
  if (layer.name === "AVCTP" && (layer.summary.includes("AVRCP") || layer.children?.some((c) => c.tab === "AVRCP" || c.tab === "AVRCP Browsing"))) {
    return "AVRCP";
  }
  if (layer.name === "RFCOMM") {
    const summary = layer.summary.toLowerCase();
    const payloadText = JSON.stringify(layer.children ?? []).toLowerCase();
    if (summary.includes("hands-free") || summary.includes("hfp") || payloadText.includes("at+brsf") || payloadText.includes("at+cind")) {
      return "Hands-Free (HFP)";
    }
    if (summary.includes("headset") || summary.includes("hsp") || payloadText.includes("at+ckpd")) return "Headset (HSP)";
    if (summary.includes("serial")) return "Serial Port Profile (SPP)";
    return hint?.profile || "RFCOMM";
  }
  return hint?.profile || "";
}
function aclTypeSummary(l2cap, upper) {
  if (!upper) return l2cap.children?.[0]?.summary || l2cap.summary || l2cap.name;
  if (upper.name === "RFCOMM") return upper.summary;
  if (upper.summary && upper.summary !== upper.name) return upper.summary;
  return upper.name;
}
function decodeAclPayload(data2, options = {}) {
  const empty = {
    hciPayloadLen: 0,
    layers: [],
    topProtocol: "",
    profile: "",
    summary: ""
  };
  if (data2.length < 5) return empty;
  const hciPayloadLen = data2[3] | data2[4] << 8;
  const l2capData = data2.slice(5);
  if (l2capData.length < 4) {
    return { ...empty, hciPayloadLen, summary: "ACL (no L2CAP)" };
  }
  const l2capBase = 5;
  const l2 = decodeL2capHeader(l2capData);
  if (!l2) return { ...empty, hciPayloadLen, summary: "ACL" };
  const l2capTotal = Math.min(l2capData.length, 4 + l2.inner.length);
  applyLayerRange(l2.layer, l2capBase, l2capTotal);
  l2.layer.fields[0].byteStart = 0;
  l2.layer.fields[0].byteLength = 2;
  l2.layer.fields[1].byteStart = 2;
  l2.layer.fields[1].byteLength = 2;
  if (l2.layer.children?.[0]) {
    const sig = l2.layer.children[0];
    sig.byteStart = l2capBase + 4;
    sig.byteEnd = l2capBase + 4 + l2.inner.length;
  }
  const layers = [l2.layer];
  const upperBase = l2capBase + 4;
  const upper = decodeUpperLayer(l2.inner, l2.cid, upperBase, options);
  layers.push(...upper);
  const hint = options.channelInfoByCid?.get(l2.cid);
  const topLayer = upper[0] ?? l2.layer.children?.[0];
  const top = topLayer?.name || hint?.protocol || l2.layer.name;
  const profile = profileFromLayer(topLayer, hint);
  const summary = aclTypeSummary(l2.layer, topLayer);
  return {
    hciPayloadLen,
    l2cap: {
      pduLen: l2capData[0] | l2capData[1] << 8,
      cid: l2.cid,
      cidName: hint?.service || l2.layer.summary
    },
    layers,
    topProtocol: top,
    profile,
    summary
  };
}
function addLayerTags(layer, tags) {
  tags.add(layer.tab);
  if (layer.name === "AVDTP" || layer.name === "AVDTP Signaling" || layer.tab === "AVDTP Signaling") {
    tags.add("AVDTP");
    tags.add("AVDTP Signaling");
  }
  if (layer.name === "AVDTP Media" || layer.tab === "AVDTP Media") {
    tags.add("AVDTP");
    tags.add("AVDTP Media");
    tags.add("A2DP");
  }
  if (layer.name === "AVRCP" || layer.tab === "AVRCP") tags.add("AVRCP");
  if (layer.name === "AVRCP Browsing" || layer.tab === "AVRCP Browsing") {
    tags.add("AVRCP");
    tags.add("AVRCP Browsing");
  }
  if (layer.name === "ATT" || layer.tab === "ATT") tags.add("GATT");
  if (layer.name === "SMP" || layer.tab === "SMP") tags.add("SMP");
  if (layer.name === "LE L2CAP Signaling") tags.add("LE Signaling");
  if (layer.name === "HID" || layer.tab === "HID") tags.add("HID");
  layer.children?.forEach((c) => addLayerTags(c, tags));
}
function collectProtocolTags(typeCode, decoded) {
  const tags = /* @__PURE__ */ new Set(["HCI UART"]);
  if (typeCode === 1 || typeCode === 4) {
    tags.add("HCI");
    return [...tags];
  }
  if (typeCode === 3) {
    tags.add("HCI");
    tags.add("HCI SCO/eSCO");
    return [...tags];
  }
  if (typeCode !== 2) return [...tags];
  tags.add("HCI");
  tags.add("L2CAP");
  if (!decoded) return [...tags];
  if (decoded.layers.length === 0) {
    if (!decoded.summary.includes("no L2CAP")) tags.add("Data");
    return [...tags];
  }
  for (const layer of decoded.layers) {
    addLayerTags(layer, tags);
    if (layer.name === "RFCOMM") {
      tags.add("RFCOMM");
      if (/\bHFP\b|Hands-Free/i.test(layer.summary)) tags.add("Hands-Free");
      if (/Serial Port/i.test(layer.summary)) tags.add("SPP");
    }
  }
  if (decoded.profile) {
    const p = decoded.profile.toLowerCase();
    if (p.includes("avrcp")) tags.add("AVRCP");
    if (p.includes("browsing")) tags.add("AVRCP Browsing");
    if (p.includes("hfp") || p.includes("hands-free")) tags.add("Hands-Free");
    if (p.includes("hsp")) tags.add("HSP");
    if (p.includes("spp") || p.includes("serial port")) tags.add("SPP");
    if (p.includes("a2dp")) {
      tags.add("A2DP");
      tags.add("AVDTP");
    }
    if (p.includes("gatt")) tags.add("GATT");
    if (p.includes("hid")) tags.add("HID");
    if (p.includes("security") || p.includes("smp")) tags.add("SMP");
    if (p.includes("iap2")) tags.add("iAP2");
    else if (p.includes("iap")) tags.add("iAP");
    if (p.includes("iap1")) tags.add("iAP1 General");
  }
  if (decoded.layers.some((l) => l.tab === "Data" || l.name === "L2CAP Payload")) {
    tags.add("Data");
  }
  return [...tags];
}

// src/utils/hciDecode.ts
var BTSNOOP_DATALINK_H1 = 1001;
function readUInt32BE(data2, offset) {
  return (data2[offset] << 24 | data2[offset + 1] << 16 | data2[offset + 2] << 8 | data2[offset + 3]) >>> 0;
}
var BTSNOOP_UNIX_OFFSET_US = 0x00dcddb30f2f8000n;
function readInt64BEAsBigInt(data2, offset) {
  let v = 0n;
  for (let i = 0; i < 8; i++) {
    v = v << 8n | BigInt(data2[offset + i]);
  }
  if (v & 0x8000000000000000n) {
    v -= 1n << 64n;
  }
  return v;
}
function readBtsnoopTimestampUs(data2, offset) {
  const raw = readInt64BEAsBigInt(data2, offset);
  let unixUs = raw - BTSNOOP_UNIX_OFFSET_US;
  if (unixUs < 0n) return 0;
  const sec = unixUs / 1000000n;
  const usec = unixUs % 1000000n;
  return Number(sec) * 1e6 + Number(usec);
}
function isValidHciPacketType(type) {
  return type >= 1 && type <= 5;
}
function hciTypeFromBtsnoopFlags(flags) {
  const cmdEvent = flags >> 1 & 1;
  const direction = flags & 1;
  if (cmdEvent) {
    return direction ? 4 : 1;
  }
  return 2;
}
function normalizeHciPacket(payload, datalink, flags, explicitType) {
  if (payload.length === 0) return payload;
  if (isValidHciPacketType(payload[0])) {
    return payload;
  }
  let hciType = explicitType;
  if (hciType === void 0 || !isValidHciPacketType(hciType)) {
    if (datalink === BTSNOOP_DATALINK_H1) {
      hciType = hciTypeFromBtsnoopFlags(flags) ?? 2;
    } else {
      hciType = hciTypeFromBtsnoopFlags(flags) ?? void 0;
    }
  }
  if (hciType !== void 0 && isValidHciPacketType(hciType)) {
    const out = new Uint8Array(payload.length + 1);
    out[0] = hciType;
    out.set(payload, 1);
    return out;
  }
  return payload;
}
function getDirectionFromFlags(flags, typeCode) {
  if (typeCode === 1) return "Host -> Controller";
  if (typeCode === 4) return "Controller -> Host";
  if (typeCode === 2 || typeCode === 3) {
    return (flags & 1) === 0 ? "Host -> Controller" : "Controller -> Host";
  }
  return HCI_TYPES[typeCode]?.direction ?? "Unknown";
}
function parseCommandFields(data2) {
  if (data2.length < 4) return {};
  const opcode = data2[1] | data2[2] << 8;
  const ogf = opcode >> 10 & 63;
  const ocf = opcode & 1023;
  return {
    opcode: "0x" + opcode.toString(16).padStart(4, "0"),
    opcodeGroup: getOgfName(ogf),
    opcodeCommand: getCommandName(opcode),
    handle: "",
    event: "",
    status: `OCF: 0x${ocf.toString(16).padStart(3, "0")}`
  };
}
function parseEventFields(data2) {
  if (data2.length < 3) return {};
  const eventCode = data2[1];
  const paramLen = data2[2];
  const eventName = getEventName(eventCode);
  let status = "";
  let opcode = "0x" + eventCode.toString(16).padStart(2, "0");
  let opcodeCommand = eventName;
  let handle = "";
  if (eventCode === 14 && data2.length >= 7) {
    const st = data2[3];
    const embeddedOpcode = data2[5] | data2[6] << 8;
    status = getStatusName(st);
    opcode = "0x" + embeddedOpcode.toString(16).padStart(4, "0");
    const ogf = embeddedOpcode >> 10 & 63;
    opcodeCommand = getCommandName(embeddedOpcode);
    return {
      opcode,
      opcodeGroup: getOgfName(ogf),
      opcodeCommand,
      event: eventName,
      status,
      handle: ""
    };
  }
  if (eventCode === 15 && data2.length >= 5) {
    const st = data2[3];
    const embeddedOpcode = data2[4] | data2[5] << 8;
    status = getStatusName(st);
    opcode = "0x" + embeddedOpcode.toString(16).padStart(4, "0");
    const ogf = embeddedOpcode >> 10 & 63;
    opcodeCommand = getCommandName(embeddedOpcode);
    return {
      opcode,
      opcodeGroup: getOgfName(ogf),
      opcodeCommand,
      event: eventName,
      status,
      handle: ""
    };
  }
  if (eventCode === 3 && data2.length >= 11) {
    status = getStatusName(data2[3]);
    handle = "0x" + ((data2[5] | data2[6] << 8) & 4095).toString(16).padStart(4, "0");
  } else if (eventCode === 5 && data2.length >= 6) {
    status = getStatusName(data2[3]);
    handle = "0x" + ((data2[4] | data2[5] << 8) & 4095).toString(16).padStart(4, "0");
  } else if (eventCode === 62 && data2.length >= 4) {
    const sub = data2[3];
    opcodeCommand = getLeMetaSubeventName(sub);
    status = `Subevent 0x${sub.toString(16).padStart(2, "0")}`;
    if (sub === 1 && data2.length >= 13) {
      status = getStatusName(data2[4]);
      handle = "0x" + ((data2[5] | data2[6] << 8) & 4095).toString(16).padStart(4, "0");
    }
  } else if (data2.length >= 4) {
    status = getStatusName(data2[3]);
  }
  return {
    opcode,
    opcodeGroup: "Event",
    opcodeCommand,
    event: eventName,
    status: status || `Params: ${paramLen} bytes`,
    handle
  };
}
function parseAclFields(data2) {
  if (data2.length < 5) return {};
  const handleRaw = data2[1] | data2[2] << 8;
  const connHandle = handleRaw & 4095;
  const pbFlag = handleRaw >> 12 & 3;
  const pbf = pbFlag === 0 ? "First" : pbFlag === 1 ? "Continuing" : pbFlag === 2 ? "First+Auto" : "Complete";
  const decoded = decodeAclPayload(data2);
  return {
    opcode: decoded.l2cap ? `0x${decoded.l2cap.cid.toString(16).padStart(4, "0")}` : "",
    opcodeGroup: decoded.topProtocol || "ACL Data",
    opcodeCommand: decoded.summary || decoded.l2cap?.cidName || "",
    event: decoded.profile || "",
    status: decoded.l2cap ? `PDU ${decoded.l2cap.pduLen} B` : "",
    handle: "0x" + connHandle.toString(16).padStart(4, "0"),
    pbf,
    protocol: decoded.topProtocol,
    profile: decoded.profile,
    l2capChannel: decoded.l2cap?.cidName,
    protocolTags: collectProtocolTags(2, decoded)
  };
}
function parseScoFields(data2) {
  if (data2.length < 4) return {};
  const handleRaw = data2[1] | data2[2] << 8;
  const connHandle = handleRaw & 4095;
  return {
    opcodeGroup: "SCO Data",
    handle: "0x" + connHandle.toString(16).padStart(4, "0"),
    pbf: ""
  };
}
function enrichHCIFrame(base, options = {}) {
  const { data: data2, typeCode } = base;
  const hciInfo = HCI_TYPES[typeCode] || { name: "Unknown", color: "#666", direction: "Unknown" };
  let fields = {
    opcode: base.opcode ?? "",
    opcodeGroup: base.opcodeGroup ?? "",
    opcodeCommand: base.opcodeCommand ?? "",
    event: base.event ?? "",
    status: base.status ?? "",
    handle: base.handle ?? "",
    pbf: base.pbf ?? ""
  };
  let protocolTags = base.protocolTags;
  if (data2 && data2.length > 0) {
    switch (typeCode) {
      case 1:
        fields = { ...fields, ...parseCommandFields(data2) };
        protocolTags = collectProtocolTags(1);
        break;
      case 4:
        fields = { ...fields, ...parseEventFields(data2) };
        protocolTags = collectProtocolTags(4);
        break;
      case 2:
        fields = { ...fields, ...parseAclFields(data2) };
        protocolTags = fields.protocolTags ?? protocolTags;
        break;
      case 3:
        fields = { ...fields, ...parseScoFields(data2) };
        protocolTags = collectProtocolTags(3);
        break;
    }
  } else if (protocolTags === void 0) {
    protocolTags = collectProtocolTags(typeCode);
  }
  if (options.flags !== void 0 && !base.opcodeGroup) {
    fields.opcodeGroup = fields.opcodeGroup || hciInfo.direction;
  }
  const direction = options.directionLabel ?? (options.flags !== void 0 ? getDirectionFromFlags(options.flags, typeCode) : hciInfo.direction);
  const opcodeGroup = fields.opcodeGroup || (typeCode === 2 || typeCode === 3 ? "Data" : typeCode === 4 ? "Event" : "");
  return {
    ...base,
    type: hciInfo.name,
    direction,
    opcode: fields.opcode ?? "",
    opcodeGroup,
    opcodeCommand: fields.opcodeCommand ?? "",
    event: fields.event ?? "",
    status: fields.status ?? "",
    handle: fields.handle ?? "",
    pbf: fields.pbf ?? "",
    selected: base.selected ?? false,
    btsnoopFlags: options.flags,
    protocol: base.protocol ?? fields.protocol,
    profile: base.profile ?? fields.profile,
    l2capChannel: base.l2capChannel ?? fields.l2capChannel,
    protocolTags
  };
}
function buildHCIFrame(params) {
  const { data: data2, flags = 0 } = params;
  const hciType = data2[0] ?? 0;
  const hciInfo = HCI_TYPES[hciType] || { name: "Unknown", color: "#666", direction: "Unknown" };
  const payloadLen = Math.max(0, data2.length - 1);
  return enrichHCIFrame(
    {
      id: params.id,
      type: hciInfo.name,
      typeCode: hciType,
      direction: "",
      credits: "",
      length: payloadLen,
      timestamp: params.timestamp ?? 0,
      data: data2,
      selected: params.selected ?? false
    },
    { flags, directionLabel: flags !== void 0 ? getDirectionFromFlags(flags, hciType) : void 0 }
  );
}

// src/utils/protocol/sdpChannels.ts
var FIXED_CHANNELS = {
  1: { protocol: "L2CAP Signaling", service: "L2CAP Signaling" },
  4: { protocol: "ATT", profile: "GATT", service: "ATT" },
  5: { protocol: "LE L2CAP Signaling", service: "LE L2CAP Signaling" },
  6: { protocol: "SMP", profile: "Bluetooth Security", service: "Security Manager (SMP)" },
  17: { protocol: "HID", profile: "HID", service: "HID Control" },
  19: { protocol: "HID", profile: "HID", service: "HID Interrupt" },
  23: { protocol: "AVCTP", profile: "AVRCP", service: "AVCTP" },
  25: { protocol: "AVDTP", profile: "A2DP", service: "AVDTP" },
  27: { protocol: "AVCTP Browsing", profile: "AVRCP Browsing", service: "AVCTP Browsing" },
  39: { protocol: "ATT", profile: "GATT", service: "EATT" }
};
function createBaseContext() {
  const context = /* @__PURE__ */ new Map();
  for (const [cid, info] of Object.entries(FIXED_CHANNELS)) {
    context.set(Number(cid), { cid: Number(cid), ...info });
  }
  return context;
}
function frameConnHandle(frame) {
  if (frame.typeCode !== 2 || !frame.data || frame.data.length < 3) return null;
  return (frame.data[1] | frame.data[2] << 8) & 4095;
}
function createPerEndpointContext() {
  return {
    local: createBaseContext(),
    remote: createBaseContext()
  };
}
function recordProfileForCid(context, cid, profile) {
  if (!profile || profile === "RFCOMM Profiles") return;
  for (const endpoint of [context.local, context.remote]) {
    const hint = endpoint.get(cid);
    if (hint) setHint(endpoint, { ...hint, profile });
  }
}
function destinationEndpoint(frame) {
  return frame.direction === "Host -> Controller" ? "remote" : "local";
}
function sourceEndpoint(frame) {
  return destinationEndpoint(frame) === "local" ? "remote" : "local";
}
function removeCidFromBoth(context, cid) {
  removeCid(context.local, cid);
  removeCid(context.remote, cid);
}
function promoteRfcommProfile(context, profile) {
  for (const endpoint of [context.local, context.remote]) {
    for (const hint of endpoint.values()) {
      if (hint.protocol === "RFCOMM") {
        setHint(endpoint, { ...hint, profile });
      }
    }
  }
}
function hintFromPsm(cid, psm) {
  const info = psmInfo(psm);
  return {
    cid,
    psm,
    protocol: info?.protocol || "Data",
    profile: info?.profile,
    service: info ? `${info.label} (${hex16(psm)})` : `PSM ${hex16(psm)} (${psmName(psm)})`
  };
}
function getL2capCidFromHci(data2) {
  if (!data2 || data2.length < 9 || data2[0] !== 2) return void 0;
  return data2[7] | data2[8] << 8;
}
function getL2capInner(data2) {
  if (!data2 || data2.length < 9 || data2[0] !== 2) return null;
  return data2.slice(9);
}
function setHint(context, hint) {
  const existing = context.get(hint.cid);
  context.set(hint.cid, {
    ...existing,
    ...hint,
    protocol: hint.protocol || existing?.protocol,
    profile: hint.profile || existing?.profile,
    service: hint.service || existing?.service
  });
}
function removeCid(context, cid) {
  if (cid >= 64) context.delete(cid);
}
function updateDirectionalContextFromFrame(context, frame) {
  if (frame.typeCode !== 2 || !frame.data) return;
  const cid = getL2capCidFromHci(frame.data);
  const inner = getL2capInner(frame.data);
  if (cid === void 0 || !inner) return;
  const dest = destinationEndpoint(frame);
  const src = sourceEndpoint(frame);
  if (cid >= 64 && looksLikeSdpPdu(inner) && inner[0] === 2) {
    setHint(context[dest], { cid, protocol: "SDP", profile: "SDP", service: "SDP" });
  }
  if (cid !== 1 && cid !== 5) return;
  if (inner.length < 4) return;
  const code = inner[0];
  const paramLen = u16le(inner, 2);
  const params = inner.slice(4, 4 + paramLen);
  if ((code === 2 || code === 12) && params.length >= 4) {
    const psm = u16le(params, 0);
    const scid = u16le(params, 2);
    setHint(context[src], hintFromPsm(scid, psm));
  } else if ((code === 3 || code === 13) && params.length >= 8) {
    const dcid = u16le(params, 0);
    const scid = u16le(params, 2);
    const result = u16le(params, 4);
    const psm = context[dest].get(scid)?.psm ?? context[src].get(dcid)?.psm;
    if (result === 0 && psm !== void 0) {
      setHint(context[src], hintFromPsm(dcid, psm));
      setHint(context[dest], hintFromPsm(scid, psm));
      if (psm === 23 || psm === 25 || psm === 27) {
        const profile = psm === 23 ? "AVRCP / HID Interrupt" : psm === 25 ? "A2DP" : "AVRCP Browsing";
        recordProfileForCid(context, dcid, profile);
        recordProfileForCid(context, scid, profile);
      }
    }
  } else if ((code === 6 || code === 7) && params.length >= 4) {
    removeCidFromBoth(context, u16le(params, 0));
    removeCidFromBoth(context, u16le(params, 2));
  } else if (cid === 5 && code === 20 && params.length >= 10) {
    const psm = u16le(params, 0);
    const scid = u16le(params, 2);
    setHint(context[src], hintFromPsm(scid, psm));
  } else if (cid === 5 && code === 21 && params.length >= 10) {
    const dcid = u16le(params, 0);
    const result = u16le(params, 8);
    if (result === 0) {
      for (const hint of context[dest].values()) {
        if (hint.psm !== void 0) {
          setHint(context[src], hintFromPsm(dcid, hint.psm));
          break;
        }
      }
    }
  }
}
function pbfText(pbFlag) {
  return pbFlag === 0 ? "First" : pbFlag === 1 ? "Continuing" : pbFlag === 2 ? "First+Auto" : "Complete";
}
function applyProtocolContext(frames) {
  const contextsByHandle = /* @__PURE__ */ new Map();
  return frames.map((frame) => {
    if (frame.typeCode !== 2 || !frame.data || frame.data.length < 5) return frame;
    const connHandle = frameConnHandle(frame);
    let endpointContext = connHandle === null ? createPerEndpointContext() : contextsByHandle.get(connHandle);
    if (!endpointContext) {
      endpointContext = createPerEndpointContext();
      if (connHandle !== null) {
        contextsByHandle.set(connHandle, endpointContext);
      }
    }
    const dest = destinationEndpoint(frame);
    const channelInfoByCid = endpointContext[dest];
    const cid = getL2capCidFromHci(frame.data);
    const inner = getL2capInner(frame.data);
    const transientInfo = new Map(channelInfoByCid);
    const existingHint = cid !== void 0 ? channelInfoByCid.get(cid) : void 0;
    if (cid !== void 0 && cid >= 64 && inner && looksLikeSdpPdu(inner) && inner[0] === 2 && (!existingHint?.protocol || existingHint.protocol === "Data")) {
      transientInfo.set(cid, { cid, protocol: "SDP", profile: "SDP", service: "SDP" });
    }
    const sdpChannelCids = /* @__PURE__ */ new Set();
    for (const [knownCid, hint] of transientInfo) {
      if (hint.protocol === "SDP" || hint.profile === "SDP") sdpChannelCids.add(knownCid);
    }
    const decoded = decodeAclPayload(frame.data, { channelInfoByCid: transientInfo, sdpChannelCids });
    const handleRaw = frame.data[1] | frame.data[2] << 8;
    const frameHandle = handleRaw & 4095;
    const pbFlag = handleRaw >> 12 & 3;
    const enriched = {
      ...frame,
      opcode: decoded.l2cap ? hex16(decoded.l2cap.cid) : frame.opcode,
      opcodeGroup: decoded.topProtocol || frame.opcodeGroup,
      opcodeCommand: decoded.summary || frame.opcodeCommand,
      event: decoded.profile || frame.event,
      status: decoded.l2cap ? `PDU ${decoded.l2cap.pduLen} B` : frame.status,
      handle: hex16(frameHandle),
      pbf: pbfText(pbFlag),
      protocol: decoded.topProtocol || frame.protocol,
      profile: decoded.profile || frame.profile,
      l2capChannel: decoded.l2cap?.cidName || frame.l2capChannel,
      protocolTags: collectProtocolTags(2, decoded)
    };
    if (cid !== void 0 && decoded.topProtocol === "RFCOMM" && decoded.profile && decoded.profile !== "RFCOMM Profiles") {
      setHint(channelInfoByCid, {
        cid,
        protocol: "RFCOMM",
        profile: decoded.profile,
        service: channelInfoByCid.get(cid)?.service || enriched.l2capChannel || "RFCOMM"
      });
      promoteRfcommProfile(endpointContext, decoded.profile);
    }
    updateDirectionalContextFromFrame(endpointContext, frame);
    return enriched;
  });
}
function applySdpChannelContext(frames) {
  return applyProtocolContext(frames);
}

// src/utils/parsers.ts
var MIN_HEURISTIC_FRAMES = 20;
function readUInt32LE(data2, offset) {
  return data2[offset] | data2[offset + 1] << 8 | data2[offset + 2] << 16 | data2[offset + 3] << 24;
}
function readUInt16LE(data2, offset) {
  return data2[offset] | data2[offset + 1] << 8;
}
function readUInt64LE(data2, offset) {
  const low = readUInt32LE(data2, offset);
  const high = readUInt32LE(data2, offset + 4);
  return low + high * 4294967296;
}
function magicAt(data2, offset) {
  if (offset + 8 > data2.length) return false;
  for (let i = 0; i < 8; i++) {
    if (data2[offset + i] !== BTSNOOP_MAGIC[i]) return false;
  }
  return true;
}
function findAllBtsnoopOffsets(data2) {
  const offsets = [];
  for (let i = 0; i <= data2.length - 16; i++) {
    if (magicAt(data2, i)) offsets.push(i);
  }
  return offsets;
}
function findBtsnoopOffset(data2) {
  const all = findAllBtsnoopOffsets(data2);
  return all.length > 0 ? all[0] : -1;
}
function readBtsnoopFileHeader(data2, baseOffset = 0) {
  if (!magicAt(data2, baseOffset) || baseOffset + 16 > data2.length) return null;
  return {
    version: readUInt32BE(data2, baseOffset + 8),
    datalink: readUInt32BE(data2, baseOffset + 12),
    useAndroidHeader: false,
    baseOffset
  };
}
function detectAndroidRecordHeader(data2, fileInfo) {
  const recordStart = fileInfo.baseOffset + 16;
  if (data2.length < recordStart + 41) return false;
  const inclLen = readUInt32BE(data2, recordStart + 4);
  const payloadStart = recordStart + 24;
  if (inclLen > 0 && inclLen < 4096 && payloadStart + inclLen <= data2.length) {
    if (isValidHciPacketType(data2[payloadStart])) {
      return false;
    }
  }
  const hciType = data2[recordStart + 24];
  if (inclLen > 0 && inclLen < 4096 && isValidHciPacketType(hciType) && recordStart + 25 + inclLen <= data2.length) {
    const bodyStart = recordStart + 25;
    if (hciType === 1 && inclLen >= 3 && data2[bodyStart + 2] === inclLen - 3) {
      fileInfo.useAndroidHeader = true;
      return true;
    }
    if (hciType === 4 && inclLen >= 2 && data2[bodyStart + 1] === inclLen - 2) {
      fileInfo.useAndroidHeader = true;
      return true;
    }
  }
  return false;
}
function detectFileType(data2, filename) {
  if (findBtsnoopOffset(data2) >= 0) return "btsnoop";
  const lowerName = filename.toLowerCase();
  if (lowerName.endsWith(".cfa.gz")) return "cfa_gz";
  if (lowerName.endsWith(".cfa")) return "cfa";
  if (lowerName.endsWith(".log") || lowerName.endsWith(".hci") || lowerName.endsWith(".txt")) {
    return "hci_log";
  }
  return "unknown";
}
function parseBTSnoop(data2, baseOffset = 0) {
  const fileInfo = readBtsnoopFileHeader(data2, baseOffset);
  if (!fileInfo) return [];
  detectAndroidRecordHeader(data2, fileInfo);
  const frames = [];
  let offset = baseOffset + 16;
  let frameNum = 1;
  const recordHeaderSize = fileInfo.useAndroidHeader ? 25 : 24;
  while (offset + recordHeaderSize <= data2.length) {
    const inclLen = readUInt32BE(data2, offset + 4);
    const flags = readUInt32BE(data2, offset + 8);
    const tsMicros = readBtsnoopTimestampUs(data2, offset + 16);
    let payloadOffset = offset + recordHeaderSize;
    let explicitType;
    if (fileInfo.useAndroidHeader) {
      explicitType = data2[offset + 24];
      if (!isValidHciPacketType(explicitType)) {
        break;
      }
    }
    offset += recordHeaderSize;
    if (inclLen === 0 || payloadOffset + inclLen > data2.length) break;
    const rawPayload = data2.slice(payloadOffset, payloadOffset + inclLen);
    offset = payloadOffset + inclLen;
    const hciData = normalizeHciPacket(
      rawPayload,
      fileInfo.datalink,
      flags,
      explicitType
    );
    if (!hciData.length || !isValidHciPacketType(hciData[0])) {
      continue;
    }
    frames.push(
      buildHCIFrame({
        id: frameNum++,
        data: hciData,
        timestamp: tsMicros,
        flags
      })
    );
  }
  return frames;
}
function parseBestBtsnoop(data2) {
  const offsets = findAllBtsnoopOffsets(data2);
  let bestFrames = [];
  let bestOffset = 0;
  for (const off of offsets) {
    const frames = parseBTSnoop(data2, off);
    if (frames.length > bestFrames.length) {
      bestFrames = frames;
      bestOffset = off;
    }
  }
  return { frames: bestFrames, offset: bestOffset };
}
function finalizeFrames(frames) {
  return applySdpChannelContext(frames);
}
function parseCFA(data2) {
  const btsnoop = parseBestBtsnoop(data2);
  if (btsnoop.frames.length > 0) {
    const label = btsnoop.offset === 0 ? "BTSnoop HCI (file header)" : `BTSnoop HCI (embedded @ 0x${btsnoop.offset.toString(16)})`;
    return { frames: finalizeFrames(btsnoop.frames), parseSource: label };
  }
  const frames = tryCFAFormatV1(data2);
  if (frames.length >= MIN_HEURISTIC_FRAMES) {
    return { frames: finalizeFrames(frames), parseSource: "CFA heuristic V1" };
  }
  const framesV2 = tryCFAFormatV2(data2);
  if (framesV2.length >= MIN_HEURISTIC_FRAMES) {
    return { frames: finalizeFrames(framesV2), parseSource: "CFA heuristic scan" };
  }
  const framesRaw = tryCFARaw(data2);
  if (framesRaw.length >= MIN_HEURISTIC_FRAMES) {
    return { frames: finalizeFrames(framesRaw), parseSource: "Raw HCI stream scan" };
  }
  if (btsnoop.frames.length > 0) {
    return { frames: finalizeFrames(btsnoop.frames), parseSource: "BTSnoop (partial)" };
  }
  return {
    frames: finalizeFrames(framesRaw),
    parseSource: framesRaw.length > 0 ? "Raw HCI (low confidence)" : "none"
  };
}
function pushRawHciFrame(frames, hciData, timestamp, frameNum) {
  if (!hciData.length || !isValidHciPacketType(hciData[0])) return;
  frames.push(
    buildHCIFrame({
      id: frameNum.n++,
      data: hciData,
      timestamp
    })
  );
}
function tryCFAFormatV1(data2) {
  if (findBtsnoopOffset(data2) >= 0) return [];
  const frameNum = { n: 1 };
  const possibleHeaders = [0, 16, 32, 64, 128, 256];
  for (const headerSize of possibleHeaders) {
    if (headerSize >= data2.length) continue;
    let offset = headerSize;
    let successCount = 0;
    for (let i = 0; i < 10 && offset < data2.length - 10; i++) {
      if (offset + 7 <= data2.length) {
        const frameLen = readUInt16LE(data2, offset + 4);
        const hciType = data2[offset + 6];
        if (frameLen > 0 && frameLen < 2e3 && hciType >= 1 && hciType <= 4) {
          successCount++;
        }
      }
      offset += 8;
    }
    if (successCount >= 3) {
      offset = headerSize;
      const trial = [];
      while (offset < data2.length - 3) {
        let timestamp = 0;
        let frameLen = 0;
        let hciOffset = offset;
        if (offset + 7 <= data2.length) {
          timestamp = readUInt32LE(data2, offset);
          frameLen = readUInt16LE(data2, offset + 4);
          hciOffset = offset + 6;
          if (frameLen > 0 && frameLen < 2e3 && hciOffset + frameLen <= data2.length) {
            const hciType = data2[hciOffset];
            if (hciType >= 1 && hciType <= 4) {
              const hciData = data2.slice(hciOffset, hciOffset + frameLen);
              pushRawHciFrame(trial, hciData, timestamp, frameNum);
              offset = hciOffset + frameLen;
              continue;
            }
          }
        }
        if (offset + 11 <= data2.length) {
          timestamp = readUInt64LE(data2, offset);
          frameLen = readUInt16LE(data2, offset + 8);
          hciOffset = offset + 10;
          if (frameLen > 0 && frameLen < 2e3 && hciOffset + frameLen <= data2.length) {
            const hciType = data2[hciOffset];
            if (hciType >= 1 && hciType <= 4) {
              const hciData = data2.slice(hciOffset, hciOffset + frameLen);
              pushRawHciFrame(trial, hciData, timestamp, frameNum);
              offset = hciOffset + frameLen;
              continue;
            }
          }
        }
        offset++;
      }
      if (trial.length >= MIN_HEURISTIC_FRAMES) return trial;
      frameNum.n = 1;
    }
  }
  return [];
}
function sliceHciFrame(data2, offset, frameLen) {
  const total = 1 + frameLen;
  if (frameLen <= 0 || offset + total > data2.length) return null;
  return data2.slice(offset, offset + total);
}
function tryScanHciStream(data2, startOffset) {
  const frames = [];
  let offset = startOffset;
  let frameNum = 1;
  while (offset < data2.length) {
    const hciType = data2[offset];
    if (hciType < 1 || hciType > 4) {
      offset++;
      continue;
    }
    const remaining = data2.length - offset - 1;
    let frameLen = remaining;
    if (hciType === 2 && remaining >= 4) {
      frameLen = 4 + readUInt16LE(data2, offset + 3);
    } else if (hciType === 1 && remaining >= 3) {
      frameLen = 3 + data2[offset + 3];
    } else if (hciType === 4 && remaining >= 2) {
      frameLen = 2 + data2[offset + 2];
    } else if (hciType === 3 && remaining >= 3) {
      frameLen = 3 + data2[offset + 3];
    }
    if (frameLen <= 0 || frameLen > remaining || frameLen > 2e3) {
      offset++;
      continue;
    }
    const hciData = sliceHciFrame(data2, offset, frameLen);
    if (hciData) {
      frames.push(buildHCIFrame({ id: frameNum++, data: hciData, timestamp: 0 }));
    }
    offset += 1 + frameLen;
  }
  return frames;
}
function tryCFAFormatV2(data2) {
  let offset = 0;
  while (offset < data2.length && (data2[offset] < 1 || data2[offset] > 4)) {
    offset++;
  }
  const frames = tryScanHciStream(data2, offset);
  return frames.length >= MIN_HEURISTIC_FRAMES ? frames : [];
}
function tryCFARaw(data2) {
  let offset = 0;
  while (offset < data2.length && (data2[offset] < 1 || data2[offset] > 4)) {
    offset++;
  }
  const frames = tryScanHciStream(data2, offset);
  return frames.length >= MIN_HEURISTIC_FRAMES ? frames : [];
}
function parseHCILog(data2) {
  const frames = [];
  const text = new TextDecoder("utf-8", { fatal: false }).decode(data2);
  const lines = text.split(/\r?\n/);
  let frameNum = 1;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let hciType = 0;
    const lower = trimmed.toLowerCase();
    if (lower.includes("hci cmd") || lower.includes("hci command") || /\bcmd\b/.test(lower)) {
      hciType = 1;
    } else if (lower.includes("acl")) hciType = 2;
    else if (lower.includes("sco")) hciType = 3;
    else if (lower.includes("hci evt") || lower.includes("hci event") || /\bevt\b/.test(lower)) {
      hciType = 4;
    }
    const hexMatch = trimmed.match(/([0-9A-Fa-f]{2}[\s:]+){2,}[0-9A-Fa-f]{2}/);
    if (!hexMatch) continue;
    const bytes = hexMatch[0].split(/[\s:]+/).map((h) => parseInt(h, 16)).filter((b) => !Number.isNaN(b));
    if (bytes.length === 0) continue;
    let hciData;
    if (hciType > 0 && !isValidHciPacketType(bytes[0])) {
      hciData = new Uint8Array([hciType, ...bytes]);
    } else if (isValidHciPacketType(bytes[0])) {
      hciData = new Uint8Array(bytes);
    } else {
      continue;
    }
    frames.push(buildHCIFrame({ id: frameNum++, data: hciData, timestamp: 0 }));
  }
  return frames;
}
function parseGenericHCI(data2) {
  const embedded = parseBestBtsnoop(data2);
  if (embedded.frames.length > 0) return embedded.frames;
  let offset = 0;
  while (offset < data2.length && (data2[offset] < 1 || data2[offset] > 4)) {
    offset++;
  }
  return tryScanHciStream(data2, offset);
}
function parseFile(data2, filename) {
  const format = detectFileType(data2, filename);
  let frames = [];
  let parseSource = "";
  switch (format) {
    case "btsnoop": {
      const result = parseBestBtsnoop(data2);
      frames = result.frames;
      parseSource = result.offset === 0 ? "BTSnoop HCI (file header)" : `BTSnoop HCI (embedded @ 0x${result.offset.toString(16)})`;
      break;
    }
    case "cfa":
    case "cfa_gz": {
      const result = parseCFA(data2);
      frames = result.frames;
      parseSource = result.parseSource;
      break;
    }
    case "hci_log":
      frames = parseHCILog(data2);
      parseSource = "HCI text log";
      break;
    default:
      frames = parseGenericHCI(data2);
      parseSource = frames.length > 0 ? "Generic HCI / embedded BTSnoop" : "none";
  }
  frames = finalizeFrames(frames);
  return { format, frames, filename, size: data2.length, parseSource };
}

// src/utils/profileTable.ts
var AVRCP_CTYPE = {
  0: "Control",
  1: "Status",
  3: "Notify",
  4: "General Inquiry",
  8: "Not Implemented",
  9: "Accepted",
  10: "Rejected",
  11: "In Transition",
  12: "Stable",
  13: "Changed",
  15: "Interim"
};
var AVRCP_OPCODE = {
  0: "Vendor Dependent",
  48: "Unit Info",
  49: "Subunit Info",
  124: "Pass Through"
};
var AVRCP_PDU = {
  16: "Get Capabilities",
  32: "Get Element Attributes",
  48: "Get Play Status",
  49: "Register Notification",
  80: "Set Absolute Volume",
  96: "Set Addressed Player",
  112: "Set Browsed Player",
  113: "Get Folder Items",
  114: "Change Path",
  115: "Get Item Attributes",
  116: "Play Item",
  117: "Search",
  118: "Add To Now Playing"
};
var AVRCP_PASS_THROUGH = {
  68: "Play",
  69: "Stop",
  70: "Pause",
  71: "Volume Up",
  72: "Volume Down",
  75: "Forward",
  76: "Backward"
};
var AVDTP_SIGNAL2 = {
  1: "Discover",
  2: "Get Capabilities",
  3: "Set Configuration",
  4: "Get Configuration",
  5: "Reconfigure",
  6: "Open",
  7: "Start",
  8: "Close",
  9: "Suspend",
  10: "Abort",
  11: "Security Control",
  12: "Get All Capabilities",
  13: "Delay Report"
};
function avdtpHeader(payload) {
  if (payload.length < 2) return null;
  const msgType = payload[0] & 3;
  const signalId = payload[1] & 63;
  if (!AVDTP_SIGNAL2[signalId]) return null;
  return { msgType, signalId };
}
function avdtpAcpSeid(payload, signalId, msgType) {
  if (payload.length < 3) return "";
  if (signalId === 1) {
    return msgType === 2 ? String(payload[2] >> 2) : "";
  }
  if ([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].includes(signalId)) {
    return msgType === 0 ? String(payload[2] >> 2) : "";
  }
  return "";
}
var ATT_OPCODE = {
  1: "Error Response",
  2: "Exchange MTU Request",
  3: "Exchange MTU Response",
  4: "Find Information Request",
  5: "Find Information Response",
  6: "Find By Type Value Request",
  7: "Find By Type Value Response",
  8: "Read By Type Request",
  9: "Read By Type Response",
  10: "Read Request",
  11: "Read Response",
  12: "Read Blob Request",
  13: "Read Blob Response",
  16: "Read By Group Type Request",
  17: "Read By Group Type Response",
  18: "Write Request",
  19: "Write Response",
  22: "Prepare Write Request",
  23: "Prepare Write Response",
  24: "Execute Write Request",
  25: "Execute Write Response",
  27: "Handle Value Notification",
  29: "Handle Value Indication",
  30: "Handle Value Confirmation",
  82: "Write Command"
};
function aclInner(frame) {
  if (!frame.data || frame.data.length < 9 || frame.typeCode !== 2) return null;
  return frame.data.slice(9);
}
function directionRole(frame) {
  return frame.direction === "Host -> Controller" ? "Master" : frame.direction === "Controller -> Host" ? "Slave" : "";
}
function cleanText(text) {
  return text.replace(/\r/g, "\\r").replace(/\n/g, "\\n");
}
function rfcommInner(frame) {
  const payload = aclInner(frame);
  if (!payload || payload.length < 3) return null;
  if ((payload[0] & 1) !== 1) return null;
  const frameType = payload[1] & 239;
  if (frameType !== 47 && frameType !== 239) return null;
  let len = payload[2];
  let hdrLen = 3;
  if ((len & 1) === 0 && payload.length >= 4) {
    len = len >> 1 & 127 | (payload[3] & 127) << 7;
    hdrLen = 4;
  } else {
    len = len >> 1 & 127;
  }
  return payload.slice(hdrLen, hdrLen + len);
}
function parseAtLine(text) {
  const compact = text.replace(/\r/g, "\n");
  const lines = compact.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const responseLine = lines.find((line) => /^(OK|ERROR|RING|NO CARRIER|BUSY|NO ANSWER)\b/i.test(line)) || "";
  const indicationLine = lines.find((line) => /^\+[A-Z0-9]+(?:[:=].*)?$/i.test(line)) || lines.find((line) => /^\+[A-Z0-9]+(?:[:=].*)?/i.test(line)) || "";
  const atLine = lines.find((line) => /^AT[+A-Z0-9*#-]+/i.test(line)) || "";
  return {
    atCmd: atLine.match(/^AT[+A-Z0-9*#-]+/i)?.[0] || "",
    indication: indicationLine.replace(/\s+/g, " ").replace(/\\n/g, "\n"),
    response: responseLine.toUpperCase()
  };
}
function uuidFromAtt(payload, opcode) {
  if ((opcode === 6 || opcode === 8 || opcode === 16) && payload.length >= 7) {
    return payload.length >= 21 ? bytesToHex(payload.slice(5, 21)) : hex16(u16le(payload, 5));
  }
  if (opcode === 5 && payload.length >= 6) {
    const format = payload[1];
    return format === 1 ? "16-bit UUID list" : format === 2 ? "128-bit UUID list" : hex8(format);
  }
  return "";
}
function profileTableMode(protocolTab) {
  if (protocolTab === "AVRCP" || protocolTab === "AVRCP Browsing") return "avrcp";
  if (protocolTab === "Hands-Free") return "handsfree";
  if (protocolTab === "AVDTP Signaling") return "avdtpSignaling";
  if (protocolTab === "ATT" || protocolTab === "GATT") return "att";
  return "default";
}
function extractProfileTableFields(frame, mode) {
  const payload = aclInner(frame);
  if (!payload) return {};
  if (mode === "avrcp") {
    if (payload.length < 6) return { role: "", ctype: "", response: "", volume: "", opcode: "", pduId: "" };
    const avctpCr = payload[0] >> 1 & 1;
    const avrcp = payload.slice(3);
    const ctypeValue = avrcp[0] & 15;
    const opcode = avrcp[2];
    const pduId = opcode === 0 && avrcp.length >= 10 ? avrcp[6] : void 0;
    const operation = opcode === 124 && avrcp.length >= 4 ? avrcp[3] & 127 : void 0;
    let volume = "";
    if (pduId === 80 && avrcp.length >= 11) {
      volume = `${Math.round((avrcp[10] & 127) * 100 / 127)}%`;
    } else if (pduId === 49 && avrcp.length >= 12 && avrcp[10] === 13) {
      volume = `${Math.round((avrcp[11] & 127) * 100 / 127)}%`;
    } else if (operation !== void 0 && (operation === 71 || operation === 72)) {
      volume = AVRCP_PASS_THROUGH[operation];
    }
    return {
      role: avctpCr ? "TG" : "CT",
      ctype: ctypeValue < 8 ? AVRCP_CTYPE[ctypeValue] || hex8(ctypeValue) : "",
      response: ctypeValue >= 8 ? AVRCP_CTYPE[ctypeValue] || hex8(ctypeValue) : "",
      volume,
      opcode: AVRCP_OPCODE[opcode] || hex8(opcode),
      pduId: pduId !== void 0 ? `${hex8(pduId)} ${AVRCP_PDU[pduId] || ""}`.trim() : ""
    };
  }
  if (mode === "handsfree") {
    const inner = rfcommInner(frame);
    if (!inner) return {};
    const text = printableText(inner);
    const parsed2 = parseAtLine(text);
    return {
      role: directionRole(frame),
      handsFreeData: text ? cleanText(text) : bytesToAscii(inner),
      atCmd: parsed2.atCmd,
      indication: parsed2.indication,
      response: parsed2.response
    };
  }
  if (mode === "avdtpSignaling") {
    const header = avdtpHeader(payload);
    const signalId = header?.signalId;
    const acpSeid2 = header ? avdtpAcpSeid(payload, header.signalId, header.msgType) : "";
    return {
      role: directionRole(frame),
      acpSeid: acpSeid2,
      signalId: signalId !== void 0 ? `${hex8(signalId)} ${AVDTP_SIGNAL2[signalId] || ""}`.trim() : ""
    };
  }
  if (mode === "att") {
    const opcode = payload[0];
    const handle = opcode === 1 && payload.length >= 5 ? u16le(payload, 3) : payload.length >= 3 ? u16le(payload, 1) : void 0;
    return {
      attOpcode: `${hex8(opcode)} ${ATT_OPCODE[opcode] || ""}`.trim(),
      attHandle: handle !== void 0 ? hex16(handle) : "",
      uuid: uuidFromAtt(payload, opcode),
      frameSize: frame.data?.length ?? frame.length
    };
  }
  return {};
}

// src/utils/frameFilters.ts
function textHas(haystack, needle) {
  return haystack.toLowerCase().includes(needle.toLowerCase());
}
function frameMatchesProtocolTab(frame, protocolTab) {
  if (protocolTab === "HCI UART") return true;
  if (protocolTab === "HCI") {
    return frame.typeCode === 1 || frame.typeCode === 4;
  }
  const tags = frame.protocolTags ?? [];
  if (protocolTab === "HCI SCO/eSCO") {
    return frame.typeCode === 3 || tags.includes("HCI SCO/eSCO");
  }
  if (tags.includes(protocolTab)) return true;
  const profile = frame.profile ?? "";
  const protocol = frame.protocol ?? "";
  const opcodeGroup = frame.opcodeGroup ?? "";
  const opcodeCommand = frame.opcodeCommand ?? "";
  switch (protocolTab) {
    case "Hands-Free":
      return tags.includes("Hands-Free") || textHas(profile, "hfp") || textHas(profile, "hands-free") || textHas(opcodeCommand, "hfp") || textHas(opcodeGroup, "rfcomm") && textHas(opcodeCommand, "ch 3");
    case "AVRCP":
      return tags.includes("AVRCP") || textHas(profile, "avrcp");
    case "AVRCP Browsing":
      return tags.includes("AVRCP Browsing") || textHas(profile, "browsing");
    case "AVCTP":
      return tags.includes("AVCTP") || protocol === "AVCTP" || opcodeGroup === "AVCTP";
    case "AVDTP":
      return tags.includes("AVDTP") || tags.includes("AVDTP Signaling") || tags.includes("AVDTP Media") || protocol === "AVDTP" || opcodeGroup === "AVDTP";
    case "AVDTP Signaling":
      return tags.includes("AVDTP Signaling");
    case "AVDTP Media":
      return tags.includes("AVDTP Media");
    case "A2DP":
      return tags.includes("A2DP") || textHas(profile, "a2dp") || tags.includes("AVDTP") && textHas(profile, "a2dp");
    case "iAP":
      return tags.includes("iAP") || textHas(profile, "iap") || textHas(opcodeCommand, "iap");
    case "iAP2":
      return tags.includes("iAP2") || textHas(profile, "iap2") || textHas(opcodeCommand, "iap2");
    case "iAP1 General":
      return tags.includes("iAP1 General") || textHas(profile, "iap1") || textHas(opcodeCommand, "iap1");
    case "Data":
      return tags.includes("Data") || protocol === "L2CAP Payload";
    case "GATT":
      return tags.includes("GATT") || textHas(profile, "gatt") || protocol === "ATT";
    case "SMP":
      return tags.includes("SMP") || protocol === "SMP" || textHas(profile, "security");
    case "HID":
      return tags.includes("HID") || protocol === "HID" || textHas(profile, "hid");
    case "HSP":
      return tags.includes("HSP") || textHas(profile, "hsp") || textHas(opcodeCommand, "hsp");
    case "SPP":
      return tags.includes("SPP") || textHas(profile, "serial port") || textHas(opcodeCommand, "serial");
    case "L2CAP":
      return frame.typeCode === 2 && (tags.includes("L2CAP") || protocol === "L2CAP" || !protocol);
    case "SDP":
      return tags.includes("SDP") || protocol === "SDP" || opcodeGroup === "SDP";
    case "ATT":
      return tags.includes("ATT") || protocol === "ATT" || opcodeGroup === "ATT";
    case "RFCOMM":
      return tags.includes("RFCOMM") || protocol === "RFCOMM" || opcodeGroup === "RFCOMM";
    default:
      return protocol === protocolTab || opcodeGroup === protocolTab || textHas(profile, protocolTab);
  }
}
function filterFramesByProtocolTab(frames, protocolTab) {
  if (protocolTab === "HCI UART") return frames;
  return frames.filter((f) => frameMatchesProtocolTab(f, protocolTab));
}

// tmp_inspect.ts
var data = new Uint8Array((0, import_fs.readFileSync)("2026-05-04-01-45-26-749-COM14.cfa"));
var parsed = parseFile(data, "2026-05-04-01-45-26-749-COM14.cfa");
var tabs = ["AVRCP", "Hands-Free", "AVDTP Signaling", "ATT", "GATT"];
var profileRows = Object.fromEntries(
  tabs.map((tab) => {
    const mode = profileTableMode(tab);
    const rows = filterFramesByProtocolTab(parsed.frames, tab).slice(0, 12).map((f) => ({
      id: f.id,
      direction: f.direction,
      protocol: f.protocol,
      profile: f.profile,
      data: Array.from(f.data.slice(0, 48)).map((b) => b.toString(16).padStart(2, "0")).join(" "),
      fields: extractProfileTableFields(f, mode)
    }));
    return [tab, rows];
  })
);
var interesting = parsed.frames.filter(
  (f) => ["SDP", "AVCTP", "AVDTP", "RFCOMM", "ATT", "SMP", "HID"].includes(f.protocol || "") || /AVRCP|Hands-Free|HFP|SDP|RFCOMM/.test(f.profile || f.opcodeCommand || "")
);
console.log(JSON.stringify({
  format: parsed.format,
  source: parsed.parseSource,
  total: parsed.frames.length,
  profileRows,
  protocols: parsed.frames.reduce((acc, f) => {
    const key = `${f.protocol || f.opcodeGroup || "unknown"}|${f.profile || ""}`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {}),
  interesting: interesting.slice(0, 80).map((f) => ({
    id: f.id,
    type: f.type,
    direction: f.direction,
    opcodeGroup: f.opcodeGroup,
    cmd: f.opcodeCommand,
    status: f.status,
    protocol: f.protocol,
    profile: f.profile,
    cid: f.opcode,
    channel: f.l2capChannel,
    tags: f.protocolTags,
    data: Array.from(f.data.slice(0, 32)).map((b) => b.toString(16).padStart(2, "0")).join(" ")
  }))
}, null, 2));
