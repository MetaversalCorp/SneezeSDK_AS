// Copyright 2026 Metaversal Corporation
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

// ABI constants, mirrored from sdk/include/sneeze_abi.h (the single source of
// truth). Keep the two in lockstep: a wMethod number is permanent, monotonic,
// and append-only.

export const SNEEZE_ABI_VERSION                             : u32 = 1;

// wType - subsystem registry.
export const kSNEEZE_ABI_TYPE_DATA                          : u16 =  1;
export const kSNEEZE_ABI_TYPE_CONSOLE                       : u16 =  2;
export const kSNEEZE_ABI_TYPE_STORAGE                       : u16 =  3;
export const kSNEEZE_ABI_TYPE_NETWORK                       : u16 =  4;
export const kSNEEZE_ABI_TYPE_VIEWPORT                      : u16 =  5;
export const kSNEEZE_ABI_TYPE_SCENE                         : u16 =  6;
export const kSNEEZE_ABI_TYPE_FABRIC                        : u16 =  7;
export const kSNEEZE_ABI_TYPE_NODE                          : u16 =  8;
export const kSNEEZE_ABI_TYPE_CHRONO                        : u16 =  9;
export const kSNEEZE_ABI_TYPE_PERFORMANCE                   : u16 = 10;
export const kSNEEZE_ABI_TYPE_TIMER                         : u16 = 11;
export const kSNEEZE_ABI_TYPE_SERVICES                      : u16 = 12;

// CONSOLE methods.
export const kSNEEZE_ABI_METHOD_CONSOLE_LOG                 : u16 = 1;
export const kSNEEZE_ABI_METHOD_CONSOLE_DEBUG               : u16 = 2;
export const kSNEEZE_ABI_METHOD_CONSOLE_INFO                : u16 = 3;
export const kSNEEZE_ABI_METHOD_CONSOLE_WARN                : u16 = 4;
export const kSNEEZE_ABI_METHOD_CONSOLE_ERROR               : u16 = 5;
export const kSNEEZE_ABI_METHOD_CONSOLE_ASSERT              : u16 = 6;
export const kSNEEZE_ABI_METHOD_CONSOLE_GROUP               : u16 = 7;
export const kSNEEZE_ABI_METHOD_CONSOLE_GROUP_COLLAPSED     : u16 = 8;
export const kSNEEZE_ABI_METHOD_CONSOLE_GROUP_END           : u16 = 9;
export const kSNEEZE_ABI_METHOD_CONSOLE_COUNT               : u16 = 10;
export const kSNEEZE_ABI_METHOD_CONSOLE_COUNT_RESET         : u16 = 11;
export const kSNEEZE_ABI_METHOD_CONSOLE_TIME                : u16 = 12;
export const kSNEEZE_ABI_METHOD_CONSOLE_TIME_END            : u16 = 13;
export const kSNEEZE_ABI_METHOD_CONSOLE_TIME_LOG            : u16 = 14;

// STORAGE methods.
export const kSNEEZE_ABI_METHOD_STORAGE_HAS                 : u16 = 1;
export const kSNEEZE_ABI_METHOD_STORAGE_GET                 : u16 = 2;
export const kSNEEZE_ABI_METHOD_STORAGE_SET                 : u16 = 3;
export const kSNEEZE_ABI_METHOD_STORAGE_REMOVE              : u16 = 4;

// NETWORK methods - two contiguous blocks with reserve space after each, so a
// method we did not think of lands beside its relatives instead of at the end:
// 1-29 REQUEST (an XHR-shaped HTTP request), 30-59 SOCKET (a WebSocket). The
// COMPLETED/PROGRESS and SOCKET_OPENED/RECEIVED/FAILED/CLOSED numbers are host
// -> guest Notify events, not calls.
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_OPEN        : u16 =  1;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_HEADER_SET  : u16 =  2;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_TIMEOUT_SET : u16 =  3;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_SEND        : u16 =  4;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_ABORT       : u16 =  5;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_CLOSE       : u16 =  6;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_STATE       : u16 =  7;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_STATUS      : u16 =  8;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_STATUS_TEXT : u16 =  9;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_URL         : u16 = 10;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_HEADER_GET  : u16 = 11;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_HEADER_ALL  : u16 = 12;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_BODY        : u16 = 13;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_SIZE        : u16 = 14;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_CONTENT_TYPE: u16 = 15;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_ERROR       : u16 = 16;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_IS_CACHED   : u16 = 17;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_COMPLETED   : u16 = 18;
export const kSNEEZE_ABI_METHOD_NETWORK_REQUEST_PROGRESS    : u16 = 19;

export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_OPEN         : u16 = 30;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_SEND_TEXT    : u16 = 31;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_SEND_BINARY  : u16 = 32;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_CLOSE        : u16 = 33;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_STATE        : u16 = 34;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_BUFFERED     : u16 = 35;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_PROTOCOL     : u16 = 36;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_URL          : u16 = 37;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_RECV         : u16 = 38;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_ERROR        : u16 = 39;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_OPENED       : u16 = 40;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_RECEIVED     : u16 = 41;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_FAILED       : u16 = 42;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_CLOSED       : u16 = 43;
export const kSNEEZE_ABI_METHOD_NETWORK_SOCKET_FREE         : u16 = 44;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_OPEN             : u16 = 60;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_TEXT        : u16 = 61;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_BINARY      : u16 = 62;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_TEXT_EX     : u16 = 63;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_BINARY_EX   : u16 = 64;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_CLOSE            : u16 = 65;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_STATE            : u16 = 66;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_BUFFERED         : u16 = 67;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_URL              : u16 = 68;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_RECV_EVENT       : u16 = 69;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_RECV             : u16 = 70;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_RECV_ACK         : u16 = 71;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_ERROR            : u16 = 72;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_OPENED           : u16 = 73;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_RECEIVED         : u16 = 74;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_FAILED           : u16 = 75;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_CLOSED           : u16 = 76;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_ACKED            : u16 = 77;
export const kSNEEZE_ABI_METHOD_NETWORK_IO_FREE             : u16 = 78;

// VIEWPORT methods (not implemented yet host-side).
export const kSNEEZE_ABI_METHOD_VIEWPORT_POSITION_GET       : u16 = 1;
export const kSNEEZE_ABI_METHOD_VIEWPORT_POSITION_SET       : u16 = 2;
export const kSNEEZE_ABI_METHOD_VIEWPORT_ROTATION_GET       : u16 = 3;
export const kSNEEZE_ABI_METHOD_VIEWPORT_ROTATION_SET       : u16 = 4;

// SCENE methods. All four node methods are DEPRECATED in favour of the FABRIC
// block below and will be removed; the host still honours them, logging a
// warning. The scene-global methods (ambient / directional / background) are
// staged but not numbered yet: they take 1..6 once the deprecated four are gone.
export const kSNEEZE_ABI_METHOD_SCENE_NODE_ROOT             : u16 = 1;
export const kSNEEZE_ABI_METHOD_SCENE_NODE_MAP_DATA         : u16 = 2;
export const kSNEEZE_ABI_METHOD_SCENE_NODE_OPEN             : u16 = 3;
export const kSNEEZE_ABI_METHOD_SCENE_NODE_CLOSE            : u16 = 4;

// FABRIC methods - the node-tree API, superseding the deprecated SCENE_NODE_*
// methods. The first two hand the fabric to a browser-assigned map service,
// after which the guest no longer mutates that fabric's nodes itself; the rest
// are the guest-assigned node-tree calls.
export const kSNEEZE_ABI_METHOD_FABRIC_NODE_MAP_SERVICE     : u16 = 1;
export const kSNEEZE_ABI_METHOD_FABRIC_NODE_MAP_SERVICE_EX  : u16 = 2;
export const kSNEEZE_ABI_METHOD_FABRIC_NODE_MAP_DATA        : u16 = 3;
export const kSNEEZE_ABI_METHOD_FABRIC_NODE_ROOT            : u16 = 4;
export const kSNEEZE_ABI_METHOD_FABRIC_NODE_OPEN            : u16 = 5;
export const kSNEEZE_ABI_METHOD_FABRIC_NODE_CLOSE           : u16 = 6;

// NODE methods.
export const kSNEEZE_ABI_METHOD_NODE_POSITION               : u16 = 1;
export const kSNEEZE_ABI_METHOD_NODE_ROTATION               : u16 = 2;
export const kSNEEZE_ABI_METHOD_NODE_SCALE                  : u16 = 3;
export const kSNEEZE_ABI_METHOD_NODE_SCALE_AXES             : u16 = 4;
export const kSNEEZE_ABI_METHOD_NODE_BOUND                  : u16 = 5;
export const kSNEEZE_ABI_METHOD_NODE_NAME                   : u16 = 6;
export const kSNEEZE_ABI_METHOD_NODE_RESOURCE               : u16 = 7;
export const kSNEEZE_ABI_METHOD_NODE_PANEL                  : u16 = 8;

// DATA methods (read-only; the immutable analog of STORAGE).
export const kSNEEZE_ABI_METHOD_DATA_HAS                    : u16 = 1;
export const kSNEEZE_ABI_METHOD_DATA_GET                    : u16 = 2;

// CHRONO methods (wall clock + host-owned civil logic; fills a MOMENT).
export const kSNEEZE_ABI_METHOD_CHRONO_TIME                 : u16 = 1;
export const kSNEEZE_ABI_METHOD_CHRONO_DATE                 : u16 = 2;
export const kSNEEZE_ABI_METHOD_CHRONO_NOW                  : u16 = 3;
export const kSNEEZE_ABI_METHOD_CHRONO_MOMENT               : u16 = 4;
export const kSNEEZE_ABI_METHOD_CHRONO_SET                  : u16 = 5;
export const kSNEEZE_ABI_METHOD_CHRONO_PARSE                : u16 = 6;
export const kSNEEZE_ABI_METHOD_CHRONO_FORMAT               : u16 = 7;

// PERFORMANCE methods (monotonic high-resolution clock).
export const kSNEEZE_ABI_METHOD_PERFORMANCE_NOW             : u16 = 1;
export const kSNEEZE_ABI_METHOD_PERFORMANCE_ORIGIN          : u16 = 2;

// TIMER methods. SET/CLEAR are guest -> host; FIRED is the host -> guest Notify.
export const kSNEEZE_ABI_METHOD_TIMER_SET                   : u16 = 1;
export const kSNEEZE_ABI_METHOD_TIMER_CLEAR                 : u16 = 2;
export const kSNEEZE_ABI_METHOD_TIMER_FIRED                 : u16 = 3;

// SERVICES methods. The fabric's declared services, read-only and keyed by
// service name (the DATA model, one level by name rather than a dotted path).
export const kSNEEZE_ABI_METHOD_SERVICES_HAS                : u16 = 1;
export const kSNEEZE_ABI_METHOD_SERVICES_GET                : u16 = 2;

// TRUST levels - the container's verification standing (Container.eTrust in the
// Open snapshot). Ordered least-to-most trusted.
export const kSNEEZE_ABI_TRUST_NONE                         : i32 = 0;
export const kSNEEZE_ABI_TRUST_UNTRUSTED                    : i32 = 1;
export const kSNEEZE_ABI_TRUST_UNVERIFIED                   : i32 = 2;
export const kSNEEZE_ABI_TRUST_EXPIRED                      : i32 = 3;
export const kSNEEZE_ABI_TRUST_VERIFIED                     : i32 = 4;
export const kSNEEZE_ABI_TRUST_ROOT                         : i32 = 5;

// SILO scope - selects one of a SILO's four storage units.
export enum eSNEEZE_ABI_SILO_SCOPE
{
   kSNEEZE_ABI_SILO_SCOPE_PERMANENT_ORG                           = 0,
   kSNEEZE_ABI_SILO_SCOPE_PERMANENT_CONTAINER                     = 1,
   kSNEEZE_ABI_SILO_SCOPE_TEMPORARY_ORG                           = 2,
   kSNEEZE_ABI_SILO_SCOPE_TEMPORARY_CONTAINER                     = 3,
}

// TIMER_SET unit discriminant. TICK = 1/64 s count; MS = milliseconds; HZ =
// frequency (period is 1/nValue seconds).
export enum eSNEEZE_ABI_TIMER_UNIT
{
   kSNEEZE_ABI_TIMER_UNIT_TICK                                    = 0,
   kSNEEZE_ABI_TIMER_UNIT_MS                                      = 1,
   kSNEEZE_ABI_TIMER_UNIT_HZ                                      = 2,
}

// CHRONO zone selector: how SET interprets its civil input and which cached
// view FORMAT renders. (Getters read both views straight from the MOMENT.)
export enum eSNEEZE_ABI_CHRONO_ZONE
{
   kSNEEZE_ABI_CHRONO_ZONE_UTC                                    = 0,
   kSNEEZE_ABI_CHRONO_ZONE_LOCAL                                  = 1,
}

// REQUEST_OPEN's verb. GET is 0 because it is the default and the only verb that
// participates in the cache; the rest are always fetched fresh.
export enum eSNEEZE_ABI_REQUEST_VERB
{
   kSNEEZE_ABI_REQUEST_VERB_GET                                   = 0,
   kSNEEZE_ABI_REQUEST_VERB_POST                                  = 1,
   kSNEEZE_ABI_REQUEST_VERB_PUT                                   = 2,
   kSNEEZE_ABI_REQUEST_VERB_PATCH                                 = 3,
   kSNEEZE_ABI_REQUEST_VERB_DELETE                                = 4,
   kSNEEZE_ABI_REQUEST_VERB_HEAD                                  = 5,
}

// REQUEST_STATE, the analog of XHR's readyState. COMPLETE means the server
// answered, whatever it answered - a 404 is COMPLETE with a status of 404.
// FAILED means the transport never delivered a response at all.
export enum eSNEEZE_ABI_REQUEST_STATE
{
   kSNEEZE_ABI_REQUEST_STATE_IDLE                                 = 0,
   kSNEEZE_ABI_REQUEST_STATE_SENDING                              = 1,
   kSNEEZE_ABI_REQUEST_STATE_COMPLETE                             = 2,
   kSNEEZE_ABI_REQUEST_STATE_FAILED                               = 3,
   kSNEEZE_ABI_REQUEST_STATE_ABORTED                              = 4,
}

// SOCKET_STATE mirrors WebSocket.readyState exactly, values included.
export enum eSNEEZE_ABI_SOCKET_STATE
{
   kSNEEZE_ABI_SOCKET_STATE_CONNECTING                            = 0,
   kSNEEZE_ABI_SOCKET_STATE_OPEN                                  = 1,
   kSNEEZE_ABI_SOCKET_STATE_CLOSING                               = 2,
   kSNEEZE_ABI_SOCKET_STATE_CLOSED                                = 3,
}

export enum eSNEEZE_ABI_IO_STATE
{
   kSNEEZE_ABI_IO_STATE_CONNECTING                                = 0,
   kSNEEZE_ABI_IO_STATE_OPEN                                      = 1,
   kSNEEZE_ABI_IO_STATE_CLOSING                                   = 2,
   kSNEEZE_ABI_IO_STATE_CLOSED                                    = 3,
}

// The host answers a state read with an i64, so each conversion clamps an
// unexpected value onto the terminal state rather than inventing one: a request
// we cannot account for is FAILED, and a socket we cannot account for is CLOSED.
export function Request_State_From_Value (nValue: i64) : eSNEEZE_ABI_REQUEST_STATE
{
   let eState = eSNEEZE_ABI_REQUEST_STATE.kSNEEZE_ABI_REQUEST_STATE_FAILED;

   if      (nValue == 0) { eState = eSNEEZE_ABI_REQUEST_STATE.kSNEEZE_ABI_REQUEST_STATE_IDLE; }
   else if (nValue == 1) { eState = eSNEEZE_ABI_REQUEST_STATE.kSNEEZE_ABI_REQUEST_STATE_SENDING; }
   else if (nValue == 2) { eState = eSNEEZE_ABI_REQUEST_STATE.kSNEEZE_ABI_REQUEST_STATE_COMPLETE; }
   else if (nValue == 4) { eState = eSNEEZE_ABI_REQUEST_STATE.kSNEEZE_ABI_REQUEST_STATE_ABORTED; }

   return eState;
}

export function Socket_State_From_Value (nValue: i64) : eSNEEZE_ABI_SOCKET_STATE
{
   let eState = eSNEEZE_ABI_SOCKET_STATE.kSNEEZE_ABI_SOCKET_STATE_CLOSED;

   if      (nValue == 0) { eState = eSNEEZE_ABI_SOCKET_STATE.kSNEEZE_ABI_SOCKET_STATE_CONNECTING; }
   else if (nValue == 1) { eState = eSNEEZE_ABI_SOCKET_STATE.kSNEEZE_ABI_SOCKET_STATE_OPEN; }
   else if (nValue == 2) { eState = eSNEEZE_ABI_SOCKET_STATE.kSNEEZE_ABI_SOCKET_STATE_CLOSING; }

   return eState;
}

export function Io_State_From_Value (nValue: i64) : eSNEEZE_ABI_IO_STATE
{
   let eState = eSNEEZE_ABI_IO_STATE.kSNEEZE_ABI_IO_STATE_CLOSED;

   if      (nValue == 0) { eState = eSNEEZE_ABI_IO_STATE.kSNEEZE_ABI_IO_STATE_CONNECTING; }
   else if (nValue == 1) { eState = eSNEEZE_ABI_IO_STATE.kSNEEZE_ABI_IO_STATE_OPEN; }
   else if (nValue == 2) { eState = eSNEEZE_ABI_IO_STATE.kSNEEZE_ABI_IO_STATE_CLOSING; }

   return eState;
}

// MAP_OBJECT class ids.
export const kSNEEZE_ABI_MAP_OBJECT_CLASS_ROOT              : u16 = 70;
export const kSNEEZE_ABI_MAP_OBJECT_CLASS_CELESTIAL         : u16 = 71;
export const kSNEEZE_ABI_MAP_OBJECT_CLASS_TERRESTRIAL       : u16 = 72;
export const kSNEEZE_ABI_MAP_OBJECT_CLASS_PHYSICAL          : u16 = 73;
export const kSNEEZE_ABI_MAP_OBJECT_CLASS_PANEL             : u16 = 74;
export const kSNEEZE_ABI_MAP_OBJECT_CLASS_LIGHT             : u16 = 75;

// OBJECTIX sentinels + composition (macros in the C header, hence SNEEZE_* not
// kSNEEZE_ABI_*).
export const SNEEZE_OBJECTIX_ERROR                          : u64 = 0x0000FFFFFFFFFFFE;
export const SNEEZE_OBJECTIX_IDENTITY                       : u64 = 0x0000FFFFFFFFFFFF;

export function SNEEZE_OBJECTIX_COMPOSE (wClass: u16, twObjectIx: u64) : u64 { return ((<u64>wClass) << 48)  |  (twObjectIx & 0x0000FFFFFFFFFFFF); }
export function SNEEZE_OBJECTIX_CLASS   (             qwComposed: u64) : u16 { return <u16>(qwComposed >> 48); }
export function SNEEZE_OBJECTIX_INDEX   (             qwComposed: u64) : u64 { return qwComposed & 0x0000FFFFFFFFFFFF; }
