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

// NETWORK methods (not implemented yet host-side).
export const kSNEEZE_ABI_METHOD_NETWORK_FETCH               : u16 = 1;

// VIEWPORT methods (not implemented yet host-side).
export const kSNEEZE_ABI_METHOD_VIEWPORT_POSITION_GET       : u16 = 1;
export const kSNEEZE_ABI_METHOD_VIEWPORT_POSITION_SET       : u16 = 2;
export const kSNEEZE_ABI_METHOD_VIEWPORT_ROTATION_GET       : u16 = 3;
export const kSNEEZE_ABI_METHOD_VIEWPORT_ROTATION_SET       : u16 = 4;

// SCENE methods (globals 5..10 not implemented yet host-side).
export const kSNEEZE_ABI_METHOD_SCENE_NODE_ROOT             : u16 = 1;
export const kSNEEZE_ABI_METHOD_SCENE_NODE_MAP              : u16 = 2;
export const kSNEEZE_ABI_METHOD_SCENE_NODE_OPEN             : u16 = 3;
export const kSNEEZE_ABI_METHOD_SCENE_NODE_CLOSE            : u16 = 4;
export const kSNEEZE_ABI_METHOD_SCENE_AMBIENT_GET           : u16 = 5;
export const kSNEEZE_ABI_METHOD_SCENE_AMBIENT_SET           : u16 = 6;
export const kSNEEZE_ABI_METHOD_SCENE_DIRECTIONAL_GET       : u16 = 7;
export const kSNEEZE_ABI_METHOD_SCENE_DIRECTIONAL_SET       : u16 = 8;
export const kSNEEZE_ABI_METHOD_SCENE_BACKGROUND_GET        : u16 = 9;
export const kSNEEZE_ABI_METHOD_SCENE_BACKGROUND_SET        : u16 = 10;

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
