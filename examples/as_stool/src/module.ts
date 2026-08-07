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

// A minimal guest module: implement the lifecycle hooks you need and link the SDK
// at compile time. The SDK emits the seven raw ABI exports and routes Open here.
// The twin of SneezeSDK_C/examples/cstool/src/module.c and the Rust doc example.

import * as SNEEZE from "../../../assembly/index";

class AS_STOOL extends SNEEZE.INSTANCE
{
   Init () : void
   {
      // One-time setup before any fabric opens (nothing required for this example).
   }

   Open (pFabric: SNEEZE.FABRIC) : void
   {
      let pRoot = SNEEZE.SNEEZE_ABI_MAPOBJECT.Physical ();
      let pNode : SNEEZE.NODE;

      pFabric.Console ().Log ("hello from wasm");

      pRoot.Name ("Stool").Reference ("assets/Stool.glb");

      pNode = pFabric.Scene ().Node_Root (pRoot);

      if (pNode.IsValid ())
      {
         pNode.Scale (2.0);
      }
   }

   Shutdown () : void
   {
      // Keeps the Shutdown export distinct from Init under -O3 (asc otherwise aliases them
      // when both lifecycle hooks are empty and only Open does work).
      memory.size ();
   }
}

SNEEZE.Instance_Register (new AS_STOOL ());

export function Init     ()                                          : void { SNEEZE.Init (); }
export function Open     (twFabricIx: u64, nOffset: i32, nSize: i32) : void { SNEEZE.Open (twFabricIx, nOffset, nSize); }
export function Close    (twFabricIx: u64)                           : void { SNEEZE.Close (twFabricIx); }
export function Shutdown ()                                          : void { SNEEZE.Shutdown (); }
export function Alloc    (nSize: i32)                                : i32  { return SNEEZE.Alloc (nSize); }
export function Free     (nOffset: i32, nSize: i32)                  : void { SNEEZE.Free (nOffset, nSize); }
export function Notify   (nOffset: i32, nSize: i32)                  : i64  { return SNEEZE.Notify (nOffset, nSize); }
