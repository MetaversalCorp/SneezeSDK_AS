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

// The wire-format test guest. It exercises every subsystem once and reports what
// it reads back through CONSOLE, so test/host.mjs can assert on both directions:
// the packets this module sends, and the values it decodes from what the mock
// host writes into guest memory.

import * as SNEEZE from "../../assembly/index";

class TEST_MODULE extends SNEEZE.INSTANCE
{
   Init () : void
   {
      // No fabric yet at Init; nothing to say until Open.
   }

   Open (pFabric: SNEEZE.FABRIC) : void
   {
      let pConsole = pFabric.Console ();

      pConsole.Log ("hello from wasm");
      pConsole.Log ("sdk " + SNEEZE.getSDKVersion ());
      pConsole.Assert (false, "assert message");
      pConsole.Group ("group");
      pConsole.Group_End ();

      this.Storage (pFabric);
      this.Data (pFabric);
      this.Scene (pFabric);
      this.Chrono (pFabric);
      this.Snapshot (pFabric);

      pFabric.Timer ().Set (250, SNEEZE.eSNEEZE_ABI_TIMER_UNIT.kSNEEZE_ABI_TIMER_UNIT_MS, 0xDEADBEEF);
      pFabric.Timer ().Interval (16, SNEEZE.eSNEEZE_ABI_TIMER_UNIT.kSNEEZE_ABI_TIMER_UNIT_TICK, 7);
      pFabric.Timer ().Clear (9);
   }

   Close (pFabric: SNEEZE.FABRIC) : void
   {
      pFabric.Console ().Log ("closed " + pFabric.Index ().toString ());
   }

   Shutdown () : void
   {
   }

   Timer (pFabric: SNEEZE.FABRIC, twTimerIx: u64, qwParam: u64) : void
   {
      pFabric.Console ().Log ("timer " + twTimerIx.toString () + " " + qwParam.toString ());
   }

   private Storage (pFabric: SNEEZE.FABRIC) : void
   {
      let pStorage = pFabric.Storage ();
      let eScope   = SNEEZE.eSNEEZE_ABI_SILO_SCOPE.kSNEEZE_ABI_SILO_SCOPE_PERMANENT_CONTAINER;

      pStorage.Set (eScope, "seat/count", "4");
      pStorage.Has (eScope, "seat/count");
      pStorage.Remove (eScope, "seat/spare");

      let sValue = pStorage.Get (eScope, "seat/count");

      pFabric.Console ().Log ("storage " + (sValue == null ? "(null)" : sValue));
   }

   private Data (pFabric: SNEEZE.FABRIC) : void
   {
      let pData = pFabric.Data ();

      pData.Has ("Stool/Height");

      let sValue = pData.Get ("Stool/Height");

      pFabric.Console ().Log ("data " + (sValue == null ? "(null)" : sValue));
   }

   private Scene (pFabric: SNEEZE.FABRIC) : void
   {
      let pScene = pFabric.Scene ();
      let pRoot  = SNEEZE.SNEEZE_ABI_MAPOBJECT.Physical ();

      pRoot.Name ("Stool").Reference ("assets/Stool.glb").Position (1.0, 2.0, 3.0).Scale (2.5).Type (12).Subtype (3);

      let pNode = pScene.Node_Root (pRoot);

      pFabric.Console ().Log ("node " + pNode.Composed ().toString () + " class " + pNode.Class ().toString () + " ix " + pNode.ObjectIx ().toString () + " valid " + (pNode.IsValid () ? "1" : "0"));

      pNode.Position (4.0, 5.0, 6.0);
      pNode.Rotation (0.0, 0.0, 0.0, 1.0);
      pNode.Scale (3.0);
      pNode.Scale_Axes (1.0, 2.0, 3.0);
      pNode.Bound (10.0, 11.0, 12.0);
      pNode.Name ("Stool_Renamed");
      pNode.Resource ("assets/Stool_2.glb");
      pNode.Panel ("<rml/>");

      let pChild = SNEEZE.SNEEZE_ABI_MAPOBJECT.Light ();

      pChild.Parent (73, 5).ObjectIx (9).Properties_Light (30.0, 45.0, 0xFF8800, 2.0);
      pScene.Node_Open (pChild);

      let pCelestial = SNEEZE.SNEEZE_ABI_MAPOBJECT.Celestial ();

      pCelestial.Orbit (1.5, 2.5, 64000, 128).Properties_Celestial (5.0, 9.8, 0x00FF00, 1.0, 0.5).Bound (7.0, 8.0, 9.0).Scale_Axes (2.0, 3.0, 4.0).Rotation (0.1, 0.2, 0.3, 0.4);
      pScene.Node_Open (pCelestial);

      pScene.Node_Map ("Data/Map");
      pScene.Node_Close (pNode);
   }

   private Chrono (pFabric: SNEEZE.FABRIC) : void
   {
      let pConsole = pFabric.Console ();
      let pChrono  = pFabric.Chrono ();

      pConsole.Log ("time " + pChrono.Time ().toString () + " date " + pChrono.Date ().toString ());

      let pMoment = pChrono.Now ();

      pConsole.Log ("iso " + pMoment.String_Iso ());
      pConsole.Log ("utc " + pMoment.Year_Utc ().toString () + "/" + pMoment.Month_Utc ().toString () + "/" + pMoment.Day_Utc ().toString () + " " + pMoment.Hour_Utc ().toString () + ":" + pMoment.Minute_Utc ().toString () + ":" + pMoment.Second_Utc ().toString () + " ms " + pMoment.Milli_Utc ().toString () + " tick " + pMoment.Tick_Utc ().toString () + " weekday " + pMoment.Weekday_Utc ().toString ());
      pConsole.Log ("local " + pMoment.Year ().toString () + "/" + pMoment.Month ().toString () + "/" + pMoment.Day ().toString () + " " + pMoment.Hour ().toString () + ":" + pMoment.Minute ().toString () + ":" + pMoment.Second ().toString () + " ms " + pMoment.Milli ().toString () + " zone " + pMoment.Zone_Offset ().toString ());
      pConsole.Log ("scalars " + pMoment.Time ().toString () + " " + pMoment.Date ().toString () + " valid " + (pMoment.IsValid () ? "1" : "0"));

      pMoment.Year_Set (2027);
      pMoment.Milli_Utc_Set (250);
      pMoment.Date_Set (1000);

      SNEEZE.MOMENT.From_Time (64);
      SNEEZE.MOMENT.From_Date (1000);
      SNEEZE.MOMENT.From_Parts (2026, 7, 4, 12, 30, 15, SNEEZE.eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_UTC);
      SNEEZE.MOMENT.Parse ("2026-08-04T23:36:51Z", SNEEZE.eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_UTC);

      pConsole.Log ("format " + pMoment.Format (SNEEZE.eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_UTC, "%Y"));

      let pPerformance = pFabric.Performance ();

      pConsole.Log ("performance " + pPerformance.Now ().toString ());
      pPerformance.Origin ();
   }

   private Snapshot (pFabric: SNEEZE.FABRIC) : void
   {
      let pConsole   = pFabric.Console ();
      let pResource  = pFabric.Resource ();
      let pContainer = pFabric.Container ();
      let pSignature = pFabric.Signature ();
      let pAgent     = pFabric.Agent ();
      let pLocation  = pFabric.Location ();

      pConsole.Log ("resource " + pResource.Id ().toString () + " " + pResource.Name ());
      pConsole.Log ("container " + pContainer.DisplayName () + " org " + pContainer.DisplayOrganization () + " trust " + pContainer.Trust ().toString () + " persona " + pContainer.Persona () + " fingerprint " + pContainer.Fingerprint ());
      pConsole.Log ("signature " + pSignature.Algorithm () + " " + (pSignature.IsValid () ? "1" : "0") + (pSignature.IsChainTrusted () ? "1" : "0") + (pSignature.IsChainExpired () ? "1" : "0"));
      pConsole.Log ("agent " + pAgent.Browser_Name () + " " + pAgent.Browser_Version () + " " + pAgent.Engine_Name () + " " + pAgent.Platform () + " " + pAgent.Language ());
      pConsole.Log ("location " + pLocation.Protocol () + " " + pLocation.Host () + " " + pLocation.Pathname () + " " + pLocation.Origin ());

      let aService = pFabric.Services ();

      for (let nIz = 0; nIz < aService.length; nIz++)
      {
         let pService = aService[nIz];

         pConsole.Log ("service " + pService.Name () + " " + pService.Type () + " " + pService.Endpoint () + " modules " + pService.Modules ().join (","));
      }

      let aModule = pFabric.Modules ();

      for (let nIz = 0; nIz < aModule.length; nIz++)
      {
         pConsole.Log ("module " + aModule[nIz].Url () + " " + aModule[nIz].Hash ());
      }
   }
}

SNEEZE.Instance_Register (new TEST_MODULE ());

export function Init     ()                                         : void { SNEEZE.Init (); }
export function Open     (twFabricIx: u64, nOffset: i32, nSize: i32) : void { SNEEZE.Open (twFabricIx, nOffset, nSize); }
export function Close    (twFabricIx: u64)                           : void { SNEEZE.Close (twFabricIx); }
export function Shutdown ()                                          : void { SNEEZE.Shutdown (); }
export function Alloc    (nSize: i32)                                : i32  { return SNEEZE.Alloc (nSize); }
export function Free     (nOffset: i32, nSize: i32)                  : void { SNEEZE.Free (nOffset, nSize); }
export function Notify   (nOffset: i32, nSize: i32)                  : i64  { return SNEEZE.Notify (nOffset, nSize); }
